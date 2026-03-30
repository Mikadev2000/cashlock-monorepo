package com.cashlock.api.event

import com.cashlock.api.model.Transaction

data class TransactionCreatedEvent(val transaction: Transaction)
