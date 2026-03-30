package com.cashlock.api.config

import io.jsonwebtoken.JwtException
import io.jsonwebtoken.Jwts
import io.jsonwebtoken.security.Keys
import jakarta.servlet.FilterChain
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.beans.factory.annotation.Value
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.stereotype.Component
import org.springframework.web.filter.OncePerRequestFilter
import java.util.Base64
import java.util.UUID

@Component
class SupabaseJwtFilter(
    @Value("\${supabase.jwt-secret}") private val jwtSecret: String
) : OncePerRequestFilter() {

    override fun doFilterInternal(
        request: HttpServletRequest,
        response: HttpServletResponse,
        chain: FilterChain
    ) {
        val token = request.getHeader("Authorization")?.removePrefix("Bearer ")

        if (token != null) {
            try {
                val keyBytes = Base64.getDecoder().decode(jwtSecret)
                val key = Keys.hmacShaKeyFor(keyBytes)

                val claims = Jwts.parser()
                    .verifyWith(key)
                    .build()
                    .parseSignedClaims(token)
                    .payload

                val userId = UUID.fromString(claims.subject)
                val auth = UsernamePasswordAuthenticationToken(userId, null, emptyList())
                SecurityContextHolder.getContext().authentication = auth

            } catch (e: JwtException) {
                // Invalid or expired token — Spring will return 401
            } catch (e: IllegalArgumentException) {
                // Malformed UUID in subject claim
            }
        }

        chain.doFilter(request, response)
    }
}
