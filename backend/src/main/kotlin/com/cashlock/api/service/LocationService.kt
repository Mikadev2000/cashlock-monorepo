package com.cashlock.api.service

import com.cashlock.api.model.CreateLocationDto
import com.cashlock.api.model.Location
import com.cashlock.api.model.LocationDto
import com.cashlock.api.model.toDto
import com.cashlock.api.model.toEntity
import com.cashlock.api.repository.LocationRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

@Service
class LocationService(private val repo: LocationRepository) {

    fun findByUser(userId: UUID): List<LocationDto> =
        repo.findByUserId(userId).map { it.toDto() }

    @Transactional
    fun create(dto: CreateLocationDto, userId: UUID): LocationDto =
        repo.save(dto.toEntity(userId)).toDto()

    @Transactional
    fun update(id: UUID, dto: CreateLocationDto, userId: UUID): LocationDto? {
        val existing = repo.findById(id).orElse(null) ?: return null
        if (existing.userId != userId) return null
        return repo.save(
            Location(
                id        = existing.id,
                userId    = existing.userId,
                name      = dto.name,
                address   = dto.address,
                latitude  = dto.latitude,
                longitude = dto.longitude,
                isDefault = existing.isDefault,
            )
        ).toDto()
    }

    @Transactional
    fun delete(id: UUID, userId: UUID): Boolean {
        val existing = repo.findById(id).orElse(null) ?: return false
        if (existing.userId != userId) return false
        repo.deleteById(id)
        return true
    }
}
