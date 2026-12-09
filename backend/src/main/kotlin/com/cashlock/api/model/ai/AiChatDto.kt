package com.cashlock.api.model.ai

import jakarta.validation.Valid
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotEmpty
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size

/**
 * One turn of the conversation. Assistant turns come back from the browser, so they are treated
 * as untrusted: capped in size, and earlier reasoning is not accepted at all.
 */
data class AiChatMessageDto(
    @field:NotBlank
    @field:Pattern(regexp = "user|assistant")
    val role: String,

    @field:NotBlank
    @field:Size(max = MAX_ASSISTANT_CHARS)
    val content: String,
) {
    companion object {
        const val MAX_USER_CHARS = 1_000
        /** About the most a 2,048-token reply can be. */
        const val MAX_ASSISTANT_CHARS = 8_000
    }
}

data class AiChatRequestDto(
    @field:NotEmpty
    @field:Size(max = MAX_MESSAGES)
    @field:Valid
    val messages: List<AiChatMessageDto>,
) {
    companion object {
        /** Five earlier exchanges plus the new question. */
        const val MAX_MESSAGES = 11
        /** All message content together. */
        const val MAX_TOTAL_CHARS = 24_000
        /** Raw request body limit, checked before the JSON is parsed (see `AiRequestSizeFilter`). */
        const val MAX_BODY_BYTES = 256 * 1024L
    }
}
