package com.cashlock.api.service

import org.junit.jupiter.api.Test
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class TermMatcherTest {

    private fun matches(text: String, term: String) =
        TermMatcher.contains(TermMatcher.words(text), TermMatcher.words(term))

    @Test
    fun `ignores case, accents and punctuation`() {
        assertTrue(matches("Morning LATTE!", "latte"))
        assertTrue(matches("café breakfast", "cafe"))
        assertTrue(matches("Sainsbury's top-up", "sainsburys"))
    }

    @Test
    fun `matches whole words only`() {
        assertFalse(matches("steak dinner", "tea"))
        assertFalse(matches("parking", "park"))
    }

    @Test
    fun `matches phrases as neighbouring words`() {
        assertTrue(matches("two flat whites", "flat white"))
        assertFalse(matches("white flat paint", "flat white"))
    }

    @Test
    fun `allows plurals either way`() {
        assertTrue(matches("lattes", "latte"))
        assertTrue(matches("sandwich", "sandwiches"))
        assertTrue(matches("pastries", "pastry"))
        assertFalse(matches("notes", "not"))
    }

    @Test
    fun `allows one typo inside a long word`() {
        assertTrue(matches("cappucino", "cappuccino"))
        assertTrue(matches("capuccino", "cappuccino"))
        assertTrue(matches("americnao", "americano"))
    }

    @Test
    fun `doesn't treat a different word as a typo`() {
        assertFalse(matches("American Express fee", "americano"))
        assertFalse(matches("toffee", "coffee"))
        assertFalse(matches("later", "latte"))
        assertFalse(matches("capucino", "cappuccino")) // two letters out
    }
}
