package com.cashlock.api.crypto

import jakarta.persistence.AttributeConverter
import jakarta.persistence.Converter

/*
 * JPA converters that encrypt on write and decrypt on read, so services and DTOs only
 * ever see plaintext. Hibernate gets them from Spring (SpringBeanContainer), which is
 * what makes constructor injection of FieldCipher work.
 *
 * There is one subclass per column because a converter is not told which column it
 * is converting, and the column name is part of the associated data.
 *
 * To encrypt a new column: add it to EncryptedColumn, add a converter here, annotate
 * the entity field with @Convert, and make sure the column is TEXT.
 */

abstract class EncryptedStringConverter(
    private val cipher: FieldCipher,
    private val column: EncryptedColumn,
) : AttributeConverter<String?, String?> {
    override fun convertToDatabaseColumn(attribute: String?): String? =
        attribute?.let { cipher.encrypt(it, column.context) }

    override fun convertToEntityAttribute(dbData: String?): String? =
        dbData?.let { cipher.decrypt(it, column.context) }
}

abstract class EncryptedDoubleConverter(
    private val cipher: FieldCipher,
    private val column: EncryptedColumn,
) : AttributeConverter<Double?, String?> {
    override fun convertToDatabaseColumn(attribute: Double?): String? =
        attribute?.let { cipher.encrypt(it.toString(), column.context) }

    override fun convertToEntityAttribute(dbData: String?): Double? =
        dbData?.let { cipher.decrypt(it, column.context).toDouble() }
}

@Converter
class TransactionDescriptionConverter(cipher: FieldCipher) :
    EncryptedStringConverter(cipher, EncryptedColumn.TRANSACTION_DESCRIPTION)

@Converter
class LocationAddressConverter(cipher: FieldCipher) :
    EncryptedStringConverter(cipher, EncryptedColumn.LOCATION_ADDRESS)

@Converter
class LocationLatitudeConverter(cipher: FieldCipher) :
    EncryptedDoubleConverter(cipher, EncryptedColumn.LOCATION_LATITUDE)

@Converter
class LocationLongitudeConverter(cipher: FieldCipher) :
    EncryptedDoubleConverter(cipher, EncryptedColumn.LOCATION_LONGITUDE)
