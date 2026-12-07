package com.cashlock.api.crypto

import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.boot.ApplicationArguments
import org.springframework.boot.ApplicationRunner
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.stereotype.Component
import java.util.UUID

/**
 * Encrypts any value in an [EncryptedColumn] that is still plaintext: rows written
 * before field encryption existed, or by a client that bypassed the API.
 *
 * It's idempotent: encrypted values carry the `enc1:` prefix and are skipped, and each
 * UPDATE only applies if the row still holds the plaintext it read. Once the database
 * is fully migrated it's a few cheap queries on startup.
 * Disable it with `cashlock.encryption.backfill=false`.
 */
@Component
class EncryptionBackfillRunner(
    private val jdbc: JdbcTemplate,
    private val cipher: FieldCipher,
    @Value("\${cashlock.encryption.backfill:true}") private val enabled: Boolean,
) : ApplicationRunner {

    private val log = LoggerFactory.getLogger(EncryptionBackfillRunner::class.java)

    override fun run(args: ApplicationArguments) {
        if (!enabled) return
        EncryptedColumn.entries.forEach { column ->
            val count = backfill(column)
            if (count > 0) log.info("Encrypted {} existing value(s) in app.{}", count, column.context)
        }
    }

    fun backfill(column: EncryptedColumn): Int {
        // Identifiers come from the enum, never from user input.
        val select = """
            SELECT id, ${column.column} FROM app.${column.table}
            WHERE ${column.column} IS NOT NULL AND ${column.column} NOT LIKE '${FieldCipher.PREFIX}%'
            LIMIT $BATCH_SIZE
        """.trimIndent()
        val update = """
            UPDATE app.${column.table} SET ${column.column} = ?
            WHERE id = ? AND ${column.column} = ?
        """.trimIndent()

        var total = 0
        while (true) {
            val rows = jdbc.query(select) { rs, _ ->
                rs.getObject("id", UUID::class.java) to rs.getString(column.column)
            }
            if (rows.isEmpty()) return total
            val args = rows.map { (id, plain) -> arrayOf<Any>(cipher.encrypt(plain, column.context), id, plain) }
            val updated = jdbc.batchUpdate(update, args).sum()
            total += updated
            // Stop if nothing changed (rows edited concurrently) so this can never spin.
            if (updated == 0 || rows.size < BATCH_SIZE) return total
        }
    }

    private companion object {
        const val BATCH_SIZE = 500
    }
}
