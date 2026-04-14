package com.cashlock.api

import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration
import org.springframework.boot.runApplication

@SpringBootApplication(exclude = [UserDetailsServiceAutoConfiguration::class])
class CashlockApiApplication

fun main(args: Array<String>) {
	runApplication<CashlockApiApplication>(*args)
}
