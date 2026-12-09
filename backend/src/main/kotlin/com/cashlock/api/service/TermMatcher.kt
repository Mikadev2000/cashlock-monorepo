package com.cashlock.api.service

import java.text.Normalizer
import java.util.Locale

/**
 * Word matching for the Ask AI spending search. Case and accents are ignored, a term matches
 * whole words only ("tea" is not in "steak"), and plurals and small typos are allowed.
 */
object TermMatcher {

    /** Shorter words are too often one letter away from a different word ("latte", "later"). */
    private const val MIN_TYPO_LENGTH = 7

    private val ACCENTS = Regex("\\p{M}+")
    private val APOSTROPHES = Regex("['’]")
    private val SEPARATORS = Regex("[^\\p{L}\\p{N}]+")

    fun words(text: String): List<String> =
        Normalizer.normalize(text, Normalizer.Form.NFD)
            .replace(ACCENTS, "")
            .replace(APOSTROPHES, "")
            .lowercase(Locale.ROOT)
            .split(SEPARATORS)
            .filter { it.isNotEmpty() }

    /** True if [term]'s words appear next to each other, in order, in [text]. */
    fun contains(text: List<String>, term: List<String>): Boolean =
        term.isNotEmpty() && text.windowed(term.size).any { window ->
            window.indices.all { sameWord(window[it], term[it]) }
        }

    private fun sameWord(a: String, b: String) = a == b || isPlural(a, b) || isPlural(b, a) || isTypo(a, b)

    private fun isPlural(plural: String, single: String): Boolean = when {
        plural == single + "s" -> true
        plural == single + "es" -> listOf("s", "x", "z", "ch", "sh", "o").any { single.endsWith(it) }
        single.endsWith("y") -> plural == single.dropLast(1) + "ies"
        else -> false
    }

    /**
     * One letter added, dropped, changed or swapped, inside a long word. The first and last letters
     * must agree, so "american" doesn't count as a typo of "americano".
     */
    private fun isTypo(a: String, b: String): Boolean {
        if (minOf(a.length, b.length) < MIN_TYPO_LENGTH) return false
        if (a.first() != b.first() || a.last() != b.last()) return false
        if (!a.all(Char::isLetter) || !b.all(Char::isLetter)) return false

        val prefix = a.commonPrefixWith(b).length
        val x = a.substring(prefix)
        val y = b.substring(prefix)
        val changed = x.drop(1) == y.drop(1)
        val addedOrDropped = x.drop(1) == y || x == y.drop(1)
        val swapped = x.length >= 2 && y.length >= 2 && x[0] == y[1] && x[1] == y[0] && x.drop(2) == y.drop(2)
        return changed || addedOrDropped || swapped
    }
}
