package com.plugin.player

object Diag {
    @Volatile var failTitle: String = ""
    @Volatile var failMsg: String = ""
    @Volatile var failAt: Long = 0
}