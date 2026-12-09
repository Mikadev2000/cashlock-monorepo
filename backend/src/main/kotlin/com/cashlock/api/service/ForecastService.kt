package com.cashlock.api.service

import com.cashlock.api.model.*
import com.cashlock.api.repository.ForecastBillRepository
import com.cashlock.api.repository.ForecastIncomeRepository
import com.cashlock.api.repository.ForecastRepository
import com.cashlock.api.repository.TransactionRepository
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.server.ResponseStatusException
import com.cashlock.api.model.analytics.LastDateProjection
import java.math.BigDecimal
import java.time.LocalDate
import java.util.UUID

@Service
class ForecastService(
    private val forecastRepo: ForecastRepository,
    private val billRepo: ForecastBillRepository,
    private val incomeRepo: ForecastIncomeRepository,
    private val txRepo: TransactionRepository,
    private val ownership: OwnershipGuard,
) {

    @Transactional(readOnly = true)
    fun get(userId: UUID): ForecastDto {
        val forecast = forecastRepo.findByUserId(userId)
            ?: return ForecastDto(BigDecimal.ZERO, BigDecimal.ZERO, bills = emptyList())
        return forecast.toDto(
            billRepo.findByForecastIdOrderByPosition(forecast.id),
            incomeRepo.findByForecastIdOrderByPosition(forecast.id),
        )
    }

    /**
     * For each linked bill, the date of the newest matching expense (dates only, never amounts).
     * Bills without a link are omitted.
     */
    @Transactional(readOnly = true)
    fun billActivity(userId: UUID, today: LocalDate = LocalDate.now()): List<BillActivityDto> {
        val forecast = forecastRepo.findByUserId(userId) ?: return emptyList()
        val bills = billRepo.findByForecastIdOrderByPosition(forecast.id)

        fun lastDates(
            idOf: (ForecastBill) -> UUID?,
            query: (Set<UUID>) -> List<LastDateProjection>,
        ): Map<UUID, LocalDate> {
            val ids = bills.mapNotNull(idOf).toSet()
            return if (ids.isEmpty()) emptyMap() else query(ids).associate { it.id to it.lastDate }
        }

        val byCategory = lastDates({ it.categoryId }) { txRepo.lastExpenseDateByCategory(userId, it, today) }
        val bySubcategory = lastDates({ it.subcategoryId }) { txRepo.lastExpenseDateBySubcategory(userId, it, today) }
        val byBrand = lastDates({ it.brandId }) { txRepo.lastExpenseDateByBrand(userId, it, today) }

        return bills.mapNotNull { b ->
            when {
                b.subcategoryId != null -> BillActivityDto(b.id, bySubcategory[b.subcategoryId])
                b.brandId != null -> BillActivityDto(b.id, byBrand[b.brandId])
                b.categoryId != null -> BillActivityDto(b.id, byCategory[b.categoryId])
                else -> null
            }
        }
    }

    @Transactional
    fun save(userId: UUID, dto: UpdateForecastDto): ForecastDto {
        // Validate before touching any rows: a bill links to at most one item, and it must be the caller's.
        dto.bills.forEach { b ->
            if (listOfNotNull(b.categoryId, b.subcategoryId, b.brandId).size > 1) {
                throw ResponseStatusException(HttpStatus.BAD_REQUEST, "A bill can link to only one of category, subcategory or brand")
            }
            b.categoryId?.let { ownership.visibleCategory(userId, it) }
            b.subcategoryId?.let { ownership.visibleSubcategory(userId, it) }
            b.brandId?.let { ownership.visibleBrand(userId, it) }
        }

        val existing = forecastRepo.findByUserId(userId)
        val forecast = forecastRepo.save(
            Forecast(
                id = existing?.id ?: UUID.randomUUID(),
                userId = userId,
                baseIncome = dto.baseIncome,
                additionalIncome = dto.additionalIncome,
                createdAt = existing?.createdAt ?: java.time.Instant.now(),
            )
        )

        billRepo.deleteByForecastId(forecast.id)
        incomeRepo.deleteByForecastId(forecast.id)
        billRepo.flush()
        incomeRepo.flush()

        // Client-supplied ids must not collide with another user's rows (save() would merge into them).
        val ids = dto.bills.map { it.id }
        if (ids.size != ids.toSet().size || billRepo.findAllById(ids).isNotEmpty()) {
            throw ResponseStatusException(HttpStatus.CONFLICT, "Bill id already in use")
        }
        val incomeIds = dto.incomes.map { it.id }
        if (incomeIds.size != incomeIds.toSet().size || incomeRepo.findAllById(incomeIds).isNotEmpty()) {
            throw ResponseStatusException(HttpStatus.CONFLICT, "Income id already in use")
        }
        val incomes = incomeRepo.saveAll(
            dto.incomes.mapIndexed { index, i ->
                ForecastIncome(id = i.id, forecastId = forecast.id, name = i.name, amount = i.amount, position = index)
            }
        )
        val bills = billRepo.saveAll(
            dto.bills.mapIndexed { index, b ->
                ForecastBill(
                    id = b.id,
                    forecastId = forecast.id,
                    name = b.name,
                    amount = b.amount,
                    position = index,
                    categoryId = b.categoryId,
                    subcategoryId = b.subcategoryId,
                    brandId = b.brandId,
                )
            }
        )
        return forecast.toDto(bills, incomes)
    }
}
