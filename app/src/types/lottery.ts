export interface PrizeItem {
    id: string
    label: string
    emoji: string
    probability: number
}

export interface DrawResult {
    isWin: boolean
    prize: PrizeItem | null
    symbols: [string,string,string]
    couponCode: string | null
}