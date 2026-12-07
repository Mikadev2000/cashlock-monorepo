package com.cashlock.api.config

import com.fasterxml.jackson.databind.ObjectMapper
import io.jsonwebtoken.JwtException
import io.jsonwebtoken.Jwts
import jakarta.annotation.PostConstruct
import jakarta.servlet.FilterChain
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.stereotype.Component
import org.springframework.web.filter.OncePerRequestFilter
import java.math.BigInteger
import java.net.URI
import java.security.AlgorithmParameters
import java.security.KeyFactory
import java.security.PublicKey
import java.security.spec.ECGenParameterSpec
import java.security.spec.ECParameterSpec
import java.security.spec.ECPoint
import java.security.spec.ECPublicKeySpec
import java.util.Base64
import java.util.Collections
import java.util.UUID

@Component
class SupabaseJwtFilter(
    @Value("\${supabase.url}") private val supabaseUrl: String,
    private val jdbc: JdbcTemplate,
) : OncePerRequestFilter() {

    private val log = LoggerFactory.getLogger(SupabaseJwtFilter::class.java)
    private var verificationKey: PublicKey? = null

    // Tracks user IDs known to exist in app.users — avoids a DB hit on every request.
    private val syncedUsers: MutableSet<UUID> = Collections.newSetFromMap(java.util.concurrent.ConcurrentHashMap())

    @PostConstruct
    fun loadJwks() {
        tryLoadJwks()
    }

    private fun tryLoadJwks() {
        if (supabaseUrl.isBlank()) {
            log.warn("SUPABASE_URL is not set — JWT verification disabled")
            return
        }
        try {
            val jwksUrl = "$supabaseUrl/auth/v1/.well-known/jwks.json"
            val json = URI.create(jwksUrl).toURL().openStream().use { it.readBytes().toString(Charsets.UTF_8) }
            val root = ObjectMapper().readTree(json)
            val keyNode = root.get("keys")?.firstOrNull { it.get("use")?.asText() == "sig" }
                ?: root.get("keys")?.get(0)
                ?: error("No keys found in JWKS response")

            verificationKey = when (keyNode.get("kty")?.asText()) {
                "EC" -> buildEcPublicKey(keyNode.get("x").asText(), keyNode.get("y").asText())
                else -> error("Unsupported key type: ${keyNode.get("kty")?.asText()}")
            }
            log.info("Loaded Supabase public key (${keyNode.get("alg")?.asText() ?: "EC"}) from JWKS")
        } catch (e: Exception) {
            log.error("Failed to load Supabase JWKS from {}: {}", supabaseUrl, e.message)
        }
    }

    private fun buildEcPublicKey(xB64: String, yB64: String): PublicKey {
        val x = BigInteger(1, Base64.getUrlDecoder().decode(xB64))
        val y = BigInteger(1, Base64.getUrlDecoder().decode(yB64))
        val params = AlgorithmParameters.getInstance("EC")
        params.init(ECGenParameterSpec("secp256r1"))
        val ecParams = params.getParameterSpec(ECParameterSpec::class.java)
        val keySpec = ECPublicKeySpec(ECPoint(x, y), ecParams)
        return KeyFactory.getInstance("EC").generatePublic(keySpec)
    }

    override fun doFilterInternal(
        request: HttpServletRequest,
        response: HttpServletResponse,
        chain: FilterChain
    ) {
        val token = request.getHeader("Authorization")?.removePrefix("Bearer ")

        if (verificationKey == null) tryLoadJwks()

        if (token != null && verificationKey != null) {
            try {
                // Signature alone isn't enough: the token must also be an end-user access
                // token issued by this project's Supabase Auth.
                val claims = Jwts.parser()
                    .verifyWith(verificationKey)
                    .requireIssuer("$supabaseUrl/auth/v1")
                    .requireAudience("authenticated")
                    .build()
                    .parseSignedClaims(token)
                    .payload

                val userId = UUID.fromString(claims.subject)
                SecurityContextHolder.getContext().authentication =
                    UsernamePasswordAuthenticationToken(userId, null, emptyList())

                if (userId !in syncedUsers) {
                    val email = claims.get("email", String::class.java) ?: ""
                    jdbc.update(
                        "INSERT INTO app.users (id, email, created_at) VALUES (?, ?, NOW()) ON CONFLICT (id) DO NOTHING",
                        userId, email
                    )
                    syncedUsers.add(userId)
                }

            } catch (e: JwtException) {
                log.warn("JWT [{}]: validation failed — {}", request.requestURI, e.message)
            } catch (e: IllegalArgumentException) {
                log.warn("JWT [{}]: malformed claim — {}", request.requestURI, e.message)
            }
        }

        chain.doFilter(request, response)
    }
}
