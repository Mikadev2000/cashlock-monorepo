package com.cashlock.api.controller

import com.cashlock.api.model.Transaction
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.math.BigDecimal
import java.time.LocalDate
import java.util.UUID

@RestController
@RequestMapping("/api/v1/transactions")
class TransactionController {

    private val seedUserId = UUID.fromString("00000000-0000-0000-0000-000000000001")
    private val seedCategoryId = UUID.fromString("00000000-0000-0000-0000-000000000010")
    private val seedCardId = UUID.fromString("00000000-0000-0000-0000-000000000020")

    private val seededTransactions = listOf(
        Transaction(
            id = UUID.fromString("00000000-0000-0000-0000-000000000101"),
            userId = seedUserId,
            amount = BigDecimal("-42.50"),
            categoryId = seedCategoryId,
            cardId = seedCardId,
            date = LocalDate.now().minusDays(1),
            note = "Groceries"
        ),
        Transaction(
            id = UUID.fromString("00000000-0000-0000-0000-000000000102"),
            userId = seedUserId,
            amount = BigDecimal("-9.99"),
            categoryId = seedCategoryId,
            cardId = null,
            date = LocalDate.now().minusDays(2),
            note = "Spotify"
        ),
        Transaction(
            id = UUID.fromString("00000000-0000-0000-0000-000000000103"),
            userId = seedUserId,
            amount = BigDecimal("2500.00"),
            categoryId = null,
            cardId = null,
            date = LocalDate.now().minusDays(3),
            note = "Salary"
        ),
    )

    @GetMapping
    fun getTransactions(): ResponseEntity<List<Transaction>> =
        ResponseEntity.ok(seededTransactions)
}
