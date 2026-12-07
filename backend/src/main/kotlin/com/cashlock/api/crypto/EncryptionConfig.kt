package com.cashlock.api.crypto

import org.springframework.beans.factory.annotation.Value
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration

@Configuration
class EncryptionConfig {

    /**
     * Fails startup when no key is configured. Falling back to plaintext would
     * silently write unprotected data, which is worse than not starting.
     */
    @Bean
    fun fieldCipher(@Value("\${cashlock.encryption.keyset:}") keysetJson: String): FieldCipher {
        check(keysetJson.isNotBlank()) {
            "CASHLOCK_ENCRYPTION_KEYSET is not set. Generate a keyset with " +
                "`./gradlew -q generateEncryptionKeyset` and put it in backend/.env (see SECURITY.md)."
        }
        return FieldCipher.fromJsonKeyset(keysetJson)
    }
}
