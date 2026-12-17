package com.cashlock.api.repository

import com.cashlock.api.model.UserSettings
import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface UserSettingsRepository : JpaRepository<UserSettings, UUID>
