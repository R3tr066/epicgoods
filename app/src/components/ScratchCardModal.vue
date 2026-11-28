<script lang="ts">
import { defineComponent, type PropType } from 'vue'
import confetti from 'canvas-confetti'
import type { DrawResult, PrizeItem } from '@/types/lottery'
import { ScratchAudioController } from '@/utils/scratchAudio'
import ScratchCardCanvas from '@/components/ScratchCardCanvas.vue'

export default defineComponent({
  name: 'ScratchCardModal',

  components: {
    ScratchCardCanvas,
  },

  props: {
    drawResult: {
      type: Object as PropType<DrawResult>,
      required: true,
    },
    prizes: {
      type: Array as PropType<PrizeItem[]>,
      required: true,
    },
  },

  emits: ['close', 'redraw'],

  data() {
    return {
      isRevealed: false,
      copied: false,
      isMuted: false,
      roundKey: 0,
      previouslyFocused: null as HTMLElement | null,
      audio: new ScratchAudioController(),
    }
  },

  watch: {
    drawResult() {
      this.isRevealed = false
      this.copied = false
      this.roundKey++
    },
  },

  mounted() {
    if (document.activeElement instanceof HTMLElement) {
      this.previouslyFocused = document.activeElement
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', this.handleKeydown)
    this.$nextTick(() => {
      const closeButton = this.$refs.closeButtonRef as HTMLButtonElement | undefined
      closeButton?.focus()
    })
  },

  beforeUnmount() {
    document.body.style.overflow = ''
    window.removeEventListener('keydown', this.handleKeydown)
    this.audio.dispose()
    if (this.previouslyFocused?.isConnected) {
      this.previouslyFocused.focus()
    }
  },

  methods: {
    handleKeydown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        this.$emit('close')
        return
      }

      if (e.key !== 'Tab') return

      const dialog = this.$refs.dialogRef as HTMLDivElement | undefined
      if (!dialog) return

      const focusableElements = dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
      )
      const first = focusableElements[0]
      const last = focusableElements[focusableElements.length - 1]

      if (!first || !last) {
        e.preventDefault()
        dialog.focus()
      } else if (document.activeElement === dialog) {
        e.preventDefault()
        const nextFocus = e.shiftKey ? last : first
        nextFocus.focus()
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      } else if (!dialog.contains(document.activeElement)) {
        e.preventDefault()
        const nextFocus = e.shiftKey ? last : first
        nextFocus.focus()
      }
    },

    handleRevealed() {
      if (this.isRevealed) return
      this.isRevealed = true

      if (this.drawResult.isWin) {
        this.audio.playWinSound()
        navigator.vibrate?.([80, 40, 120])
        confetti({
          particleCount: 75,
          spread: 65,
          origin: { y: 0.6 },
          colors: ['#f5005e', '#ff9d00', '#08a66c', '#ffd1e3'],
        })
      } else {
        this.audio.playLoseSound()
      }
    },

    toggleMute() {
      this.isMuted = !this.isMuted
      this.audio.setMuted(this.isMuted)
    },

    async copyCoupon() {
      if (!this.drawResult.couponCode) return
      try {
        await navigator.clipboard.writeText(this.drawResult.couponCode)
        this.copied = true
        window.setTimeout(() => {
          this.copied = false
        }, 2000)
      } catch {
        this.copied = false
      }
    },
  },
})
</script>

<template>
  <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-epic-ink/60 p-4 backdrop-blur-xs"
      @click.self="$emit('close')"
  >
    <div
        ref="dialogRef"
        role="dialog"
        aria-modal="true"
        aria-labelledby="scratch-modal-title"
        tabindex="-1"
        class="relative w-full max-w-md overflow-hidden rounded-3xl border border-epic-line bg-white shadow-epic"
    >
      <div class="bg-epic-pink-soft px-6 pt-5 pb-4 text-center">
        <div class="flex items-center justify-between">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-epic-pink shadow-2xs">
            <span>🛍️</span> epicgoods.dev
          </span>

          <div class="flex items-center gap-1.5">
            <button
                type="button"
                :title="isMuted ? 'Zapnúť zvuk' : 'Stlmiť zvuk'"
                class="flex h-8 w-8 items-center justify-center rounded-full bg-white text-epic-muted transition hover:text-epic-ink"
                @click="toggleMute"
            >
              <span class="text-sm">{{ isMuted ? '🔇' : '🔊' }}</span>
            </button>

            <button
                ref="closeButtonRef"
                type="button"
                title="Zavrieť"
                class="flex h-8 w-8 items-center justify-center rounded-full bg-white text-epic-muted transition hover:text-epic-ink"
                @click="$emit('close')"
            >
              ✕
            </button>
          </div>
        </div>

        <h2 id="scratch-modal-title" class="mt-3 text-xl font-extrabold tracking-tight text-epic-ink sm:text-2xl">
          Ďakujeme za objednávku nad 50 €!
        </h2>
        <p class="mt-1 text-sm text-epic-muted">
          Nájdi <strong class="text-epic-ink">3 rovnaké symboly</strong> a získaj odmenu na ďalší nákup.
        </p>
      </div>

      <div class="p-6">
        <ScratchCardCanvas
            :key="roundKey"
            @scratch-move="audio.playScratchTick()"
            @scratch-end="audio.stopScratch()"
            @revealed="handleRevealed"
        >
          <div
              v-for="(symbol, idx) in drawResult.symbols"
              :key="idx"
              class="flex h-20 w-20 items-center justify-center rounded-2xl border border-epic-line bg-white text-4xl shadow-2xs transition-transform duration-500 sm:h-24 sm:w-24 sm:text-5xl"
              :class="isRevealed && drawResult.isWin ? 'scale-105 border-epic-green ring-2 ring-epic-green/30' : ''"
          >
            {{ symbol }}
          </div>
        </ScratchCardCanvas>

        <div v-if="isRevealed" class="mt-5 text-center">
          <div
              v-if="drawResult.isWin && drawResult.prize"
              class="rounded-2xl border border-epic-green/30 bg-emerald-50/70 p-4"
          >
            <p class="text-xs font-semibold tracking-wider text-epic-green uppercase">
              Gratulujeme! Vyhrávaš
            </p>
            <p class="mt-1 text-xl font-extrabold text-epic-ink">
              {{ drawResult.prize.emoji }} {{ drawResult.prize.label }}
            </p>

            <div class="mt-3 flex items-center justify-between gap-2 rounded-xl border border-epic-line bg-white px-3.5 py-2.5">
              <span class="font-mono text-sm font-bold tracking-wider text-epic-ink">
                {{ drawResult.couponCode }}
              </span>
              <button
                  type="button"
                  class="rounded-lg bg-epic-pink px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-epic-pink-dark"
                  @click="copyCoupon"
              >
                {{ copied ? 'Skopírované ✓' : 'Kopírovať kód' }}
              </button>
            </div>
          </div>

          <div
              v-else
              class="rounded-2xl border border-epic-line bg-epic-pink-pale p-4"
          >
            <p class="text-base font-bold text-epic-ink">
              Tentokrát to nevyšlo 😔
            </p>
            <p class="mt-1 text-xs text-epic-muted">
              Nepodarilo sa nájsť tri rovnaké symboly. Ďalší žreb získaš opäť pri objednávke nad 50 €.
            </p>
          </div>

          <div class="mt-4 flex gap-2">
            <button
                type="button"
                class="flex-1 rounded-xl border border-epic-line bg-white px-4 py-2.5 text-sm font-semibold text-epic-ink transition hover:bg-slate-50"
                @click="$emit('redraw')"
            >
              Nový pokus (Demo)
            </button>
            <button
                type="button"
                class="flex-1 rounded-xl bg-epic-pink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-epic-pink-dark"
                @click="$emit('close')"
            >
              Pokračovať v nákupe
            </button>
          </div>
        </div>

        <div v-else class="mt-5">
          <p class="mb-2 text-center text-xs font-medium text-epic-muted">
            Čo môžeš vyhrať (3× rovnaký symbol):
          </p>
          <div class="flex flex-wrap justify-center gap-1.5">
            <span
                v-for="prize in prizes"
                :key="prize.id"
                class="inline-flex items-center gap-1 rounded-full border border-epic-line bg-epic-pink-pale px-2.5 py-1 text-xs font-medium text-epic-ink"
            >
              <span>{{ prize.emoji }}</span>
              <span>{{ prize.label }}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>