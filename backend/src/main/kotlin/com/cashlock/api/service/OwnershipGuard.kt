package com.cashlock.api.service

import com.cashlock.api.model.Account
import com.cashlock.api.model.Brand
import com.cashlock.api.model.Category
import com.cashlock.api.model.Subcategory
import com.cashlock.api.repository.AccountRepository
import com.cashlock.api.repository.BrandRepository
import com.cashlock.api.repository.CategoryRepository
import com.cashlock.api.repository.SubcategoryRepository
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Component
import org.springframework.web.server.ResponseStatusException
import java.util.UUID

/**
 * Checks that IDs supplied in a request body belong to the caller before they are
 * stored or used. Without this, a client could link a record to another user's
 * account or category and read its name back in the response (an IDOR).
 *
 * Failures are 404, not 403, so the response doesn't confirm that the ID exists.
 */
@Component
class OwnershipGuard(
    private val accountRepo: AccountRepository,
    private val categoryRepo: CategoryRepository,
    private val subcategoryRepo: SubcategoryRepository,
    private val brandRepo: BrandRepository,
) {
    fun ownedAccount(userId: UUID, accountId: UUID): Account =
        accountRepo.findById(accountId).orElse(null)?.takeIf { it.userId == userId }
            ?: throw notFound("Account")

    /** The caller's own category, or a shared default (user_id IS NULL). */
    fun visibleCategory(userId: UUID, categoryId: UUID): Category =
        categoryRepo.findById(categoryId).orElse(null)?.takeIf { it.userId == null || it.userId == userId }
            ?: throw notFound("Category")

    /** The caller's own subcategory, or a shared default (user_id IS NULL). */
    fun visibleSubcategory(userId: UUID, subcategoryId: UUID): Subcategory =
        subcategoryRepo.findById(subcategoryId).orElse(null)?.takeIf { it.userId == null || it.userId == userId }
            ?: throw notFound("Subcategory")

    /** The caller's own brand, or a shared default (user_id IS NULL). */
    fun visibleBrand(userId: UUID, brandId: UUID): Brand =
        brandRepo.findById(brandId).orElse(null)?.takeIf { it.userId == null || it.userId == userId }
            ?: throw notFound("Brand")

    private fun notFound(entity: String) = ResponseStatusException(HttpStatus.NOT_FOUND, "$entity not found")
}
