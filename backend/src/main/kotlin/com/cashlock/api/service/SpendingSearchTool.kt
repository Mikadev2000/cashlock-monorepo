package com.cashlock.api.service

import com.cashlock.api.ai.ZaiTool
import com.cashlock.api.ai.ZaiToolCall
import org.springframework.stereotype.Component
import tools.jackson.databind.JsonNode
import tools.jackson.databind.json.JsonMapper
import java.time.LocalDate
import java.time.format.DateTimeParseException
import java.util.UUID

/**
 * The `sum_spending` function the model can call. Its arguments come from the model, so they are
 * untrusted; the user is always the one passed in by the caller, never one named in the arguments.
 */
@Component
class SpendingSearchTool(
    private val search: SpendingSearchService,
    private val mapper: JsonMapper,
) {

    companion object {
        const val NAME = "sum_spending"

        val DEFINITION = ZaiTool(
            name = NAME,
            description = "Adds up the user's expenses whose note, category, subcategory or brand contains any " +
                "of the terms, between two dates (inclusive, at most ${AnalyticsService.MAX_RANGE_DAYS} days). " +
                "Matches whole words, allowing plurals and small typos.",
            parameters = mapOf(
                "type" to "object",
                "properties" to mapOf(
                    "terms" to mapOf(
                        "type" to "array",
                        "items" to mapOf("type" to "string"),
                        "maxItems" to SpendingSearchService.MAX_TERMS,
                        "description" to "The word asked about plus other words the user might have written for it.",
                    ),
                    "from" to mapOf("type" to "string", "description" to "First day, YYYY-MM-DD."),
                    "to" to mapOf("type" to "string", "description" to "Last day, YYYY-MM-DD."),
                ),
                "required" to listOf("terms", "from", "to"),
            ),
        )
    }

    /**
     * Runs one call for [userId] and returns the JSON to give back to the model. Pass one [cache]
     * for every call in a reply.
     */
    fun run(userId: UUID, call: ZaiToolCall, cache: SpendingSearchCache = SpendingSearchCache()): String =
        try {
            if (call.name != NAME) throw InvalidSearchException("unknown function")
            val arguments = parse(call.arguments)
            val terms = arguments.get("terms")?.takeIf { it.isArray }
                ?: throw InvalidSearchException("terms must be a list of strings")
            val result = search.search(
                userId,
                (0 until terms.size()).map { terms.get(it).requireString() },
                date(arguments, "from"),
                date(arguments, "to"),
                cache,
            )
            mapper.writeValueAsString(result)
        } catch (e: InvalidSearchException) {
            error(e.message.orEmpty())
        }

    /** The JSON sent back when a search can't be run. */
    fun error(message: String): String = mapper.writeValueAsString(mapOf("error" to message))

    private fun parse(arguments: String): JsonNode =
        runCatching { mapper.readTree(arguments) }.getOrNull()
            ?: throw InvalidSearchException("arguments must be a JSON object")

    private fun JsonNode.requireString(): String =
        if (isString) asString() else throw InvalidSearchException("terms must be a list of strings")

    private fun date(arguments: JsonNode, field: String): LocalDate =
        try {
            LocalDate.parse(arguments.get(field)?.takeIf { it.isString }?.asString().orEmpty())
        } catch (_: DateTimeParseException) {
            throw InvalidSearchException("$field must be a date as YYYY-MM-DD")
        }
}
