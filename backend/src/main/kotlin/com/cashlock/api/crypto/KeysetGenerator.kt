package com.cashlock.api.crypto

import com.google.crypto.tink.InsecureSecretKeyAccess
import com.google.crypto.tink.KeysetHandle
import com.google.crypto.tink.TinkJsonProtoKeysetFormat
import com.google.crypto.tink.aead.AeadConfig
import com.google.crypto.tink.aead.PredefinedAeadParameters

/**
 * Prints a new AES-256-GCM keyset as single-line JSON, ready to use as
 * CASHLOCK_ENCRYPTION_KEYSET. Run it with `./gradlew -q generateEncryptionKeyset`.
 *
 * The output is a secret: put it in a secret manager or untracked .env file,
 * never in git.
 */
fun main() {
    println(generateKeysetJson())
}

fun generateKeysetJson(): String {
    AeadConfig.register()
    val handle = KeysetHandle.generateNew(PredefinedAeadParameters.AES256_GCM)
    return TinkJsonProtoKeysetFormat.serializeKeyset(handle, InsecureSecretKeyAccess.get())
}
