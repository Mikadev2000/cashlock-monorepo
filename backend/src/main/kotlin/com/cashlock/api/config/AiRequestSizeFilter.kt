package com.cashlock.api.config

import com.cashlock.api.model.ai.AiChatRequestDto
import jakarta.servlet.FilterChain
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Component
import org.springframework.web.filter.OncePerRequestFilter

/**
 * Refuses oversized Ask AI request bodies before Jackson parses them. Bean validation only runs
 * after the whole body has been read into memory, and Tomcat's post-size limit doesn't apply to JSON.
 * A body without a Content-Length (chunked) is refused too, since its size can't be checked up front.
 */
@Component
class AiRequestSizeFilter : OncePerRequestFilter() {

    companion object {
        private const val PATH_PREFIX = "/api/v1/ai/"
    }

    override fun shouldNotFilter(request: HttpServletRequest): Boolean =
        !request.requestURI.startsWith(PATH_PREFIX) || request.method != "POST"

    override fun doFilterInternal(
        request: HttpServletRequest,
        response: HttpServletResponse,
        filterChain: FilterChain,
    ) {
        val length = request.contentLengthLong
        when {
            length < 0 -> response.sendError(HttpStatus.LENGTH_REQUIRED.value())
            length > AiChatRequestDto.MAX_BODY_BYTES -> response.sendError(HttpStatus.CONTENT_TOO_LARGE.value())
            else -> filterChain.doFilter(request, response)
        }
    }
}
