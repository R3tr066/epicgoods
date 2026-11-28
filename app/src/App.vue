<script lang="ts">
import { defineComponent } from 'vue'
import type { DrawResult, PrizeItem } from '@/types/lottery'
import {
  createDefaultPrizes,
  drawLottery,
  getTotalWinProbability,
  validatePrizes,
} from '@/utils/lotteryEngine'
import PrizeConfigurator from '@/components/PrizeConfigurator.vue'
import ScratchCardModal from '@/components/ScratchCardModal.vue'

export default defineComponent({
  name: 'App',

  components: {
    PrizeConfigurator,
    ScratchCardModal,
  },

  data() {
    return {
      prizes: createDefaultPrizes() as PrizeItem[],
      currentDraw: null as DrawResult | null,
    }
  },

  computed: {
    totalWinProbability(): number {
      return getTotalWinProbability(this.prizes)
    },

    lossProbability(): number {
      const diff = 100 - this.totalWinProbability
      return diff > 0 ? Math.round(diff * 100) / 100 : 0
    },

    validationError(): string | null {
      return validatePrizes(this.prizes)
    },

    isConfigValid(): boolean {
      return this.validationError === null
    },
  },

  methods: {
    handleOpenScratch() {
      if (!this.isConfigValid) return
      this.currentDraw = drawLottery(this.prizes)
    },

    handleCloseScratch() {
      this.currentDraw = null
    },

    handleResetDefaults() {
      this.prizes = createDefaultPrizes()
      this.currentDraw = null
    },
  },
})
</script>

<template>
  <main class="min-h-screen bg-slate-100 px-4 py-8 sm:py-12">
    <PrizeConfigurator
        v-model:prizes="prizes"
        :total-win-probability="totalWinProbability"
        :loss-probability="lossProbability"
        :validation-error="validationError"
        :is-config-valid="isConfigValid"
        @open-scratch="handleOpenScratch"
        @reset-defaults="handleResetDefaults"
    />

    <ScratchCardModal
        v-if="currentDraw"
        :draw-result="currentDraw"
        :prizes="prizes"
        @close="handleCloseScratch"
        @redraw="handleOpenScratch"
    />
  </main>
</template>