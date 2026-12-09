package com.cashlock.api.service

import com.cashlock.api.model.Transaction
import com.cashlock.api.model.TransactionType
import com.cashlock.api.repository.BrandRepository
import com.cashlock.api.repository.CategoryRepository
import com.cashlock.api.repository.SubcategoryRepository
import com.cashlock.api.repository.TransactionRepository
import org.springframework.data.domain.PageRequest
import org.springframework.stereotype.Service
import java.math.BigDecimal
import java.time.LocalDate
import java.time.temporal.ChronoUnit
import java.util.UUID

/** Spending matched by one search term. */
data class TermSpending(val term: String, val count: Int, val total: BigDecimal)

/** Numbers only: nothing from a transaction's own text is returned. */
data class SpendingSearchResult(
    val from: String,
    val to: String,
    /** Each matching transaction counted once, however many terms it matched. */
    val total: BigDecimal,
    val transactionCount: Int,
    val byTerm: List<TermSpending>,
)

/** A search the caller got wrong; the message is safe to send back to the model. */
class InvalidSearchException(message: String) : RuntimeException(message)

/** An expense reduced to what a search needs: its amount and the words of its note and names. */
class SearchableExpense(val amount: BigDecimal, val texts: List<List<String>>)

/**
 * Expenses already loaded for one reply, by date range, so the model's further searches of the
 * same dates don't load and decrypt them again. Make one per reply and let it go when the reply ends.
 */
class SpendingSearchCache {
    internal val ranges = HashMap<Pair<LocalDate, LocalDate>, List<SearchableExpense>>()
}

/**
 * Adds up the expenses whose note, category, subcategory or brand mentions any of the terms.
 *
 * Notes are encrypted, so SQL can't search them: the rows are loaded, decrypted and matched here.
 */
@Service
class SpendingSearchService(
    private val txRepo: TransactionRepository,
    private val categoryRepo: CategoryRepository,
    private val subcategoryRepo: SubcategoryRepository,
    private val brandRepo: BrandRepository,
) {

    companion object {
        const val MAX_TERMS = 20
        const val MIN_TERM_CHARS = 2
        const val MAX_TERM_CHARS = 40

        /** Rows one search may load; bounds the memory and decryption a search can cost. */
        const val MAX_ROWS = 20_000
    }

    /**
     * Searches [userId]'s expenses. Pass the same [cache] for every search in one reply.
     * The cache must only ever hold [userId]'s rows.
     */
    fun search(
        userId: UUID,
        terms: List<String>,
        from: LocalDate,
        to: LocalDate,
        cache: SpendingSearchCache = SpendingSearchCache(),
    ): SpendingSearchResult {
        val wanted = parseTerms(terms)
        checkRange(from, to)

        val expenses = cache.ranges.getOrPut(from to to) { load(userId, from, to) }
        val matched = wanted.map { (term, words) ->
            term to expenses.filter { expense -> expense.texts.any { TermMatcher.contains(it, words) } }
        }
        // Each expense is its own object, so identity tells two matches of the same one apart.
        val distinct = matched.flatMap { it.second }.distinct()

        return SpendingSearchResult(
            from = from.toString(),
            to = to.toString(),
            total = distinct.sumOf { it.amount },
            transactionCount = distinct.size,
            byTerm = matched.map { (term, rows) -> TermSpending(term, rows.size, rows.sumOf { it.amount }) },
        )
    }

    /** Each term with its words, without duplicates such as "Latte" and "latte". */
    private fun parseTerms(terms: List<String>): List<Pair<String, List<String>>> {
        if (terms.isEmpty() || terms.size > MAX_TERMS) {
            throw InvalidSearchException("give between 1 and $MAX_TERMS terms")
        }
        return terms.map { raw ->
            val term = raw.trim()
            val words = TermMatcher.words(term)
            if (term.length !in MIN_TERM_CHARS..MAX_TERM_CHARS || words.isEmpty()) {
                throw InvalidSearchException("each term needs $MIN_TERM_CHARS to $MAX_TERM_CHARS characters")
            }
            term to words
        }.distinctBy { it.second }
    }

    private fun checkRange(from: LocalDate, to: LocalDate) {
        if (from.isAfter(to)) throw InvalidSearchException("from must be on or before to")
        if (ChronoUnit.DAYS.between(from, to) > AnalyticsService.MAX_RANGE_DAYS) {
            throw InvalidSearchException("date range cannot exceed ${AnalyticsService.MAX_RANGE_DAYS} days")
        }
    }

    private fun load(userId: UUID, from: LocalDate, to: LocalDate): List<SearchableExpense> {
        // Applies the same exclude-from-analytics rules as the totals elsewhere in the app.
        val transactions = txRepo.findTopByAmountForPeriod(
            userId, from, to, TransactionType.EXPENSE, null, PageRequest.of(0, MAX_ROWS + 1),
        )
        if (transactions.size > MAX_ROWS) {
            throw InvalidSearchException("too many transactions in this range; search a shorter one")
        }
        return searchable(transactions)
    }

    /** The words of each transaction's note and names, kept apart so a phrase can't span two of them. */
    private fun searchable(transactions: List<Transaction>): List<SearchableExpense> {
        val categories = categoryRepo.findAllById(transactions.mapNotNull { it.categoryId }.toSet())
            .associate { it.id to it.name }
        val subcategories = subcategoryRepo.findAllById(transactions.mapNotNull { it.subcategoryId }.toSet())
            .associate { it.id to it.name }
        val brands = brandRepo.findAllById(transactions.mapNotNull { it.brandId }.toSet())
            .associate { it.id to it.name }

        return transactions.map { tx ->
            SearchableExpense(
                tx.amount,
                listOfNotNull(
                    tx.description,
                    categories[tx.categoryId],
                    subcategories[tx.subcategoryId],
                    brands[tx.brandId],
                ).map(TermMatcher::words),
            )
        }
    }
}
