package com.cashlock.api.crypto

/**
 * Every encrypted column, in one place. The [context] is bound to each ciphertext as
 * associated data, so it must never change for an existing column.
 */
enum class EncryptedColumn(val table: String, val column: String) {
    TRANSACTION_DESCRIPTION("transactions", "description"),
    LOCATION_ADDRESS("locations", "address"),
    LOCATION_LATITUDE("locations", "latitude"),
    LOCATION_LONGITUDE("locations", "longitude");

    val context: String get() = "$table.$column"
}
