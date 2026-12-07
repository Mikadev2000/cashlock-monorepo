package com.cashlock.api.crypto

import com.google.crypto.tink.InsecureSecretKeyAccess
import com.google.crypto.tink.KeysetHandle
import com.google.crypto.tink.TinkJsonProtoKeysetFormat
import com.google.crypto.tink.aead.AeadConfig
import com.google.crypto.tink.aead.PredefinedAeadParameters
import org.junit.jupiter.api.Test
import java.util.Base64
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNotEquals
import kotlin.test.assertTrue

class FieldCipherTest {

    init {
        AeadConfig.register()
    }

    private val context = EncryptedColumn.TRANSACTION_DESCRIPTION.context
    private fun newKeyset() = KeysetHandle.generateNew(PredefinedAeadParameters.AES256_GCM)
    private val cipher = FieldCipher(newKeyset())

    @Test
    fun `round-trips plaintext and never stores it`() {
        val stored = cipher.encrypt("Rent – flat 4B", context)

        assertTrue(stored.startsWith(FieldCipher.PREFIX))
        assertTrue("flat 4B" !in stored)
        assertEquals("Rent – flat 4B", cipher.decrypt(stored, context))
    }

    @Test
    fun `same plaintext encrypts differently each time (random nonce)`() {
        assertNotEquals(cipher.encrypt("coffee", context), cipher.encrypt("coffee", context))
    }

    @Test
    fun `ciphertext moved to another column is rejected`() {
        val stored = cipher.encrypt("51.5072", EncryptedColumn.LOCATION_LATITUDE.context)

        assertFailsWith<FieldDecryptionException> {
            cipher.decrypt(stored, EncryptedColumn.LOCATION_LONGITUDE.context)
        }
    }

    @Test
    fun `tampered ciphertext is rejected`() {
        val stored = cipher.encrypt("salary", context)
        val bytes = Base64.getDecoder().decode(stored.removePrefix(FieldCipher.PREFIX))
        bytes[bytes.size - 1] = (bytes.last().toInt() xor 1).toByte()
        val tampered = FieldCipher.PREFIX + Base64.getEncoder().encodeToString(bytes)

        assertFailsWith<FieldDecryptionException> { cipher.decrypt(tampered, context) }
    }

    @Test
    fun `ciphertext from a different key is rejected`() {
        val stored = FieldCipher(newKeyset()).encrypt("salary", context)

        assertFailsWith<FieldDecryptionException> { cipher.decrypt(stored, context) }
    }

    @Test
    fun `legacy plaintext passes through until backfilled`() {
        assertEquals("written before encryption", cipher.decrypt("written before encryption", context))
    }

    @Test
    fun `old ciphertext still decrypts after key rotation`() {
        val original = newKeyset()
        val before = FieldCipher(original).encrypt("pre-rotation", context)

        val rotated = KeysetHandle.newBuilder(original)
            .addEntry(KeysetHandle.generateEntryFromParameters(PredefinedAeadParameters.AES256_GCM).withRandomId().makePrimary())
            .build()
        val rotatedCipher = FieldCipher(rotated)
        val after = rotatedCipher.encrypt("post-rotation", context)

        assertEquals("pre-rotation", rotatedCipher.decrypt(before, context))
        assertEquals("post-rotation", rotatedCipher.decrypt(after, context))
        // The old key alone can't read data written with the new primary key.
        assertFailsWith<FieldDecryptionException> { FieldCipher(original).decrypt(after, context) }
    }

    @Test
    fun `loads a JSON keyset as produced by generateEncryptionKeyset`() {
        val json = TinkJsonProtoKeysetFormat.serializeKeyset(newKeyset(), InsecureSecretKeyAccess.get())
        val fromJson = FieldCipher.fromJsonKeyset(json)

        assertEquals("ok", fromJson.decrypt(fromJson.encrypt("ok", context), context))
    }

    @Test
    fun `refuses to start without a keyset`() {
        assertFailsWith<IllegalStateException> { EncryptionConfig().fieldCipher("") }
    }

    @Test
    fun `double converter round-trips coordinates`() {
        val converter = LocationLatitudeConverter(cipher)
        val stored = converter.convertToDatabaseColumn(51.50735)!!

        assertTrue(stored.startsWith(FieldCipher.PREFIX))
        assertEquals(51.50735, converter.convertToEntityAttribute(stored))
        assertEquals(51.5, converter.convertToEntityAttribute("51.5")) // legacy row
    }
}
