package com.cashlock.api.service

import com.cashlock.api.model.*
import com.cashlock.api.repository.ForecastBillRepository
import com.cashlock.api.repository.ForecastRepository
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.server.ResponseStatusException
import java.math.BigDecimal
import java.util.UUID

@Service
class ForecastService(
    private val forecastRepo: ForecastRepository,
    private val billRepo: ForecastBillRepository,
) {

    @Transactional(readOnly = true)
    fun get(userId: UUID): ForecastDto {
        val forecast = forecastRepo.findByUserId(userId)
            ?: return ForecastDto(BigDecimal.ZERO, BigDecimal.ZERO, emptyList())
        return forecast.toDto(billRepo.findByForecastIdOrderByPosition(forecast.id))
    }

    @Transactional
    fun save(userId: UUID, dto: UpdateForecastDto): ForecastDto {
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
        billRepo.flush()

        // Client-supplied ids must not collide with another user's bills (save() would merge into them).
        val ids = dto.bills.map { it.id }
        if (ids.size != ids.toSet().size || billRepo.findAllById(ids).isNotEmpty()) {
            throw ResponseStatusException(HttpStatus.CONFLICT, "Bill id already in use")
        }
        val bills = billRepo.saveAll(
            dto.bills.mapIndexed { index, b ->
                ForecastBill(
                    id = b.id,
                    forecastId = forecast.id,
                    name = b.name,
                    amount = b.amount,
                    position = index,
                )
            }
        )
        return forecast.toDto(bills)
    }
}
