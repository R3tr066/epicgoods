import type { DrawResult, PrizeItem } from '@/types/lottery'

export const AVAILABLE_EMOJIS = [
    '🍋', '🍒', '🍉', '🍇', '🍓', '🍍',
    '🎁', '💎', '⭐', '🔥', '⚡', '👑',
    '🍀', '🎯', '🚀', '🎉', '💰', '🛍️',
]

const FALLBACK_LOSS_EMOJIS = ['🍀', '⭐', '🎲', '🔔', '⚡', '🍉']

export function generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function createDefaultPrizes(): PrizeItem[] {
    return [
        { id: generateId(), label: 'Zľava 1 €', emoji: '🍋', probability: 25 },
        { id: generateId(), label: 'Zľava 3 €', emoji: '🍒', probability: 15 },
        { id: generateId(), label: 'Zľava 7 €', emoji: '💎', probability: 5 },
        { id: generateId(), label: 'Darček zadarmo', emoji: '🎁', probability: 10 },
    ]
}

export function getTotalWinProbability(prizes: PrizeItem[]): number {
    const sum = prizes.reduce((acc, item) => acc + (Number(item.probability) || 0), 0)
    return Math.round(sum * 100) / 100
}

export function validatePrizes(prizes: PrizeItem[]): string | null {
    if (prizes.length === 0) {
        return 'Pridaj aspoň jednu výhru.'
    }

    for (const prize of prizes) {
        if (typeof prize.probability !== 'number' || !Number.isFinite(prize.probability)) {
            return 'Pravdepodobnosť musí byť konečné číslo.'
        }
        if (prize.probability < 0 || prize.probability > 100) {
            return 'Pravdepodobnosť musí byť medzi 0 a 100 %.'
        }
    }

    const total = getTotalWinProbability(prizes)
    if (total > 100) {
        return `Súčet pravdepodobností je ${total} %. Maximum je 100 %.`
    }

    const usedEmojis = new Set<string>()
    for (const prize of prizes) {
        if (!prize.label.trim()) {
            return 'Každá výhra musí mať zadaný názov.'
        }
        if (!prize.emoji) {
            return 'Každá výhra musí mať priradené emoji.'
        }
        if (usedEmojis.has(prize.emoji)) {
            return `Emoji ${prize.emoji} je použité viackrát. Každá výhra musí mať unikátne emoji.`
        }
        usedEmojis.add(prize.emoji)
    }

    return null
}

function generateCouponCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    let code = ''
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return `EPIC-${code}`
}

function generateLosingSymbols(prizes: PrizeItem[]): [string, string, string] {
    const activeEmojis = prizes.map((p) => p.emoji).filter(Boolean)
    const pool = Array.from(new Set([...activeEmojis, ...FALLBACK_LOSS_EMOJIS]))

    const first = pool[Math.floor(Math.random() * pool.length)]!
    const remaining = pool.filter((e) => e !== first)
    const second = remaining[Math.floor(Math.random() * remaining.length)] ?? '🎲'

    const trio: [string, string, string] = [first, first, second]
    for (let i = trio.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        const temp = trio[i]!
        trio[i] = trio[j]!
        trio[j] = temp
    }
    return trio
}

export function drawLottery(prizes: PrizeItem[]): DrawResult {
    const roll = Math.random() * 100
    let cumulative = 0

    for (const prize of prizes) {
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
        symbols: generateLosingSymbols(prizes),
        couponCode: null,
    }
}