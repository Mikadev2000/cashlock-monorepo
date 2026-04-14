package com.cashlock.api

import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.runApplication

@SpringBootApplication
class CashlockApiApplication

fun main(args: Array<String>) {
	runApplication<CashlockApiApplication>(*args)
}
