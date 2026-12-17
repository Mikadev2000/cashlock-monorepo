package com.cashlock.api.service

import com.cashlock.api.model.UpdateUserSettingsDto
import com.cashlock.api.model.UserSettings
import com.cashlock.api.model.UserSettingsDto
import com.cashlock.api.model.toDto
import com.cashlock.api.repository.UserSettingsRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

@Service
class UserSettingsService(
    private val repo: UserSettingsRepository,
) {

    @Transactional(readOnly = true)
    fun get(userId: UUID): UserSettingsDto =
        repo.findById(userId).orElse(null)?.toDto() ?: UserSettingsDto(monthStartDay = 1)

    @Transactional
    fun update(userId: UUID, dto: UpdateUserSettingsDto): UserSettingsDto {
        val settings = repo.findById(userId).orElse(null) ?: UserSettings(userId = userId)
        settings.monthStartDay = dto.monthStartDay
        return repo.save(settings).toDto()
    }

    /** The user's budgeting periods; calendar months until they pick a start day. */
    @Transactional(readOnly = true)
    fun periodsFor(userId: UUID): PayPeriods = PayPeriods(get(userId).monthStartDay)
}
