import {computed, type Ref} from 'vue'
import type {DrawResult, PrizeItem} from '@/types/lottery'

// Emoji pallete available
export const AVAILABLE_EMOJIS = [
    '🍋', '🍒', '🍉', '🍇', '🍓', '🍍',
    '🎁', '💎', '⭐', '🔥', '⚡', '👑',
    '🍀', '🎯', '🚀', '🎉', '💰', '🛍️',
]

const FALLBACK_LOSS_EMOJIS = ['🍀', '⭐', '🎲', '🔔', '⚡', '🍉']

export function createDefaultPrizes(): PrizeItem[] {
    return [
        {id: crypto.randomUUID(), label: 'Zľava 1 €', emoji: '🍋', probability: 25},
        {id: crypto.randomUUID(), label: 'Zľava 3 €', emoji: '🍒', probability: 15},
        {id: crypto.randomUUID(), label: 'Zľava 7 €', emoji: '💎', probability: 5},
        {id: crypto.randomUUID(), label: 'Darček zadarmo', emoji: '🎁', probability: 10},
    ]
}

export function useLotteryEngine(prizes: Ref<PrizeItem[]>) {
    const totalWinProbability = computed(() => {
        const sum = prizes.value.reduce((acc, item) => acc + (Number(item.probability) || 0), 0)
        return Math.round(sum * 100) / 100
    })

    const lossProbability = computed(() => {
        const diff = 100 - totalWinProbability.value
        return diff > 0 ? Math.round(diff * 100) / 100 : 0
    })

    const validationError = computed<string | null>(() => {
        if (prizes.value.length === 0) {
            return 'Pridaj aspoň jednu výhru.'
        }
        if (totalWinProbability.value > 100) {
            return `Súčet pravdepodobností je ${totalWinProbability.value} %. Maximum je 100 %.`
        }

        const usedEmojis = new Set<string>()
        for (const prize of prizes.value) {
            if (!prize.label.trim()) {
                return 'Každá výhra musí mať zadaný názov.'
            }
            if (!prize.emoji) {
                return 'Každá výhra musí mať priradené emoji.'
            }
            if (prize.probability < 0) {
                return 'Pravdepodobnosť nemôže byť záporná.'
            }
            if (usedEmojis.has(prize.emoji)) {
                return `Emoji ${prize.emoji} je použité viackrát. Každá výhra musí mať unikátne emoji.`
            }
            usedEmojis.add(prize.emoji)
        }

        return null
    })

    const isConfigValid = computed(() => validationError.value === null)

    function generateCouponCode(): string {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
        let code = ''
        for (let i = 0; i < 6; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length))
        }
        return `EPIC-${code}`
    }

    function generateLosingSymbols(): [string, string, string] {
        // Poskladáme pool z aktívnych emoji + záložných symbolov (bez duplicít)
        const activeEmojis = prizes.value.map((p) => p.emoji).filter(Boolean)
        const pool = Array.from(new Set([...activeEmojis, ...FALLBACK_LOSS_EMOJIS]))

        // Vyberieme 2 rôzne symboly a poskladáme kombináciu [A, A, B] v náhodnom poradí (efekt "skoro výhra")
        const first = pool[Math.floor(Math.random() * pool.length)]!
        const remaining = pool.filter((e) => e !== first)
        const second = remaining[Math.floor(Math.random() * remaining.length)] ?? '🎲'

        const trio: [string, string, string] = [first, first, second]
        // Fisher-Yates zamiešanie
        for (let i = trio.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1))
            const temp = trio[i]!
            trio[i] = trio[j]!
            trio[j] = temp
        }
        return trio
    }

    function drawLottery(): DrawResult {
        const roll = Math.random() * 100
        let cumulative = 0

        for (const prize of prizes.value) {
            const prob = Number(prize.probability) || 0
            if (prob <= 0) continue

            cumulative += prob
            if (roll < cumulative) {
                return {
                    isWin: true,
                    prize,
                    symbols: [prize.emoji, prize.emoji, prize.emoji],
                    couponCode: generateCouponCode(),
                }
            }
        }

        return {
            isWin: false,
            prize: null,
            symbols: generateLosingSymbols(),
            couponCode: null,
        }
    }

    return {
        totalWinProbability,
        lossProbability,
        validationError,
        isConfigValid,
        drawLottery,
    }
}