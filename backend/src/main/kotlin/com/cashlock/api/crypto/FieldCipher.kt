package com.cashlock.api.crypto

import com.google.crypto.tink.Aead
import com.google.crypto.tink.Configuration
import com.google.crypto.tink.InsecureSecretKeyAccess
import com.google.crypto.tink.KeysetHandle
import com.google.crypto.tink.TinkJsonProtoKeysetFormat
import com.google.crypto.tink.RegistryConfiguration
import com.google.crypto.tink.aead.AeadConfig
import java.security.GeneralSecurityException
import java.util.Base64

/**
 * Authenticated encryption for individual database columns (AES-256-GCM via Google Tink).
 *
 * Stored format: `enc1:<base64(tink ciphertext)>`. The Tink ciphertext carries the
 * key id, a random 96-bit nonce and the GCM tag, so keys can be rotated by adding a
 * new primary key to the keyset while old ciphertext stays readable.
 *
 * `context` is passed as associated data and must identify the column
 * (e.g. `transactions.description`). A ciphertext copied into a different column
 * fails to decrypt instead of being silently accepted.
 */
class FieldCipher(keysetHandle: KeysetHandle) {

    private val aead: Aead = keysetHandle.getPrimitive(TINK_CONFIG, Aead::class.java)

    fun encrypt(plaintext: String, context: String): String {
        val ciphertext = aead.encrypt(plaintext.toByteArray(Charsets.UTF_8), context.toByteArray(Charsets.UTF_8))
        return PREFIX + Base64.getEncoder().encodeToString(ciphertext)
    }

    /**
     * Values written before encryption was introduced have no prefix and are returned
     * unchanged, so the app keeps working while [EncryptionBackfillRunner] migrates them.
     */
    fun decrypt(stored: String, context: String): String {
        if (!isEncrypted(stored)) return stored
        val ciphertext = Base64.getDecoder().decode(stored.substring(PREFIX.length))
        try {
            return String(aead.decrypt(ciphertext, context.toByteArray(Charsets.UTF_8)), Charsets.UTF_8)
        } catch (e: GeneralSecurityException) {
            // Never include the value itself in the message.
            throw FieldDecryptionException("Could not decrypt $context: wrong key, wrong column or tampered data", e)
        }
    }

    fun isEncrypted(value: String): Boolean = value.startsWith(PREFIX)

    companion object {
        const val PREFIX = "enc1:"

        /** Passed explicitly to every Tink call; AEAD key types are registered once below. */
        val TINK_CONFIG: Configuration = RegistryConfiguration.get()

        init {
            AeadConfig.register()
        }

        fun fromJsonKeyset(json: String): FieldCipher =
            FieldCipher(TinkJsonProtoKeysetFormat.parseKeyset(json, TINK_CONFIG, InsecureSecretKeyAccess.get()))
    }
}

class FieldDecryptionException(message: String, cause: Throwable) : RuntimeException(message, cause)
