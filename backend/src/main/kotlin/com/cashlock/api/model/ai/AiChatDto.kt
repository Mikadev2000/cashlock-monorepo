package com.cashlock.api.model.ai

import jakarta.validation.Valid
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotEmpty
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size

data class AiChatMessageDto(
    @field:NotBlank
    @field:Pattern(regexp = "user|assistant")
    val role: String,

    @field:NotBlank
    @field:Size(max = MAX_ASSISTANT_CHARS)
    val content: String,

    /** Reasoning returned with an earlier assistant reply, sent back unchanged. */
    @field:Size(max = MAX_REASONING_CHARS)
    val reasoning: String? = null,
) {
    companion object {
        const val MAX_USER_CHARS = 1_000
        const val MAX_ASSISTANT_CHARS = 20_000
        const val MAX_REASONING_CHARS = 60_000
    }
}

data class AiChatRequestDto(
    @field:NotEmpty
    @field:Size(max = MAX_MESSAGES)
    @field:Valid
    val messages: List<AiChatMessageDto>,
) {
    companion object {
        const val MAX_MESSAGES = 40
    }
}
