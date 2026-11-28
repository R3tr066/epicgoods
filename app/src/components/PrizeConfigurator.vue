<script lang="ts">
import { defineComponent, type PropType } from 'vue'
import type { PrizeItem } from '@/types/lottery'
import { AVAILABLE_EMOJIS, generateId } from '@/utils/lotteryEngine'

export default defineComponent({
  name: 'PrizeConfigurator',

  props: {
    prizes: {
      type: Array as PropType<PrizeItem[]>,
      required: true,
    },
    totalWinProbability: {
      type: Number,
      required: true,
    },
    lossProbability: {
      type: Number,
      required: true,
    },
    validationError: {
      type: String as PropType<string | null>,
      default: null,
    },
    isConfigValid: {
      type: Boolean,
      required: true,
    },
  },

  emits: ['update:prizes', 'open-scratch', 'reset-defaults'],

  data() {
    return {
      availableEmojis: AVAILABLE_EMOJIS,
    }
  },

  methods: {
    addRow() {
      const usedEmojis = new Set(this.prizes.map((p) => p.emoji))
      const nextEmoji = this.availableEmojis.find((e) => !usedEmojis.has(e)) ?? '🍀'

      const updated: PrizeItem[] = [
        ...this.prizes,
        {
          id: generateId(),
          label: '',
          emoji: nextEmoji,
          probability: 5,
        },
      ]
      this.$emit('update:prizes', updated)
    },

    removeRow(id: string) {
      this.$emit(
          'update:prizes',
          this.prizes.filter((item) => item.id !== id),
      )
    },

    updateField<K extends keyof PrizeItem>(id: string, key: K, value: PrizeItem[K]) {
      const updated = this.prizes.map((item) =>
          item.id === id ? { ...item, [key]: value } : item,
      )
      this.$emit('update:prizes', updated)
    },

    isEmojiUsedElsewhere(emoji: string, currentId: string): boolean {
      return this.prizes.some((item) => item.id !== currentId && item.emoji === emoji)
    },
  },
})
</script>

<template>
  <div class="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
    <div class="flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <span class="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
          Admin konfigurácia
        </span>
        <h1 class="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
          Nastavenie stieracieho žrebu
        </h1>
        <p class="mt-0.5 text-sm text-slate-500">
          Definuj výhry, priraď im emoji a nastav percentuálnu šancu na výhru.
        </p>
      </div>

      <button
          type="button"
          class="self-start rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 sm:self-auto"
          @click="$emit('reset-defaults')"
      >
        Obnoviť ukážkové dáta
      </button>
    </div>

    <div class="mt-6 space-y-3">
      <div
          v-for="(prize, index) in prizes"
          :key="prize.id"
          class="grid grid-cols-12 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 sm:gap-3"
      >
        <div class="col-span-4 sm:col-span-2">
          <label :for="`emoji-${prize.id}`" class="sr-only">Emoji</label>
          <select
              :id="`emoji-${prize.id}`"
              :value="prize.emoji"
              class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-center text-xl shadow-2xs focus:border-slate-900 focus:outline-none"
              @change="updateField(prize.id, 'emoji', ($event.target as HTMLSelectElement).value)"
          >
            <option
                v-for="emoji in availableEmojis"
                :key="emoji"
                :value="emoji"
                :disabled="isEmojiUsedElsewhere(emoji, prize.id)"
            >
              {{ emoji }} {{ isEmojiUsedElsewhere(emoji, prize.id) ? '(obsadené)' : '' }}
            </option>
          </select>
        </div>

        <div class="col-span-8 sm:col-span-6">
          <label :for="`label-${prize.id}`" class="sr-only">Názov výhry</label>
          <input
              :id="`label-${prize.id}`"
              type="text"
              :value="prize.label"
              :placeholder="`Výhra #${index + 1} (napr. Zľava 2 €)`"
              class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              @input="updateField(prize.id, 'label', ($event.target as HTMLInputElement).value)"
          />
        </div>

        <div class="col-span-9 sm:col-span-3">
          <label :for="`prob-${prize.id}`" class="sr-only">Pravdepodobnosť v %</label>
          <div class="relative">
            <input
                :id="`prob-${prize.id}`"
                type="number"
                min="0"
                max="100"
                step="0.5"
                :value="prize.probability"
                class="w-full rounded-lg border border-slate-300 bg-white py-2 pr-8 pl-3 text-right text-sm font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
                @input="updateField(prize.id, 'probability', Number(($event.target as HTMLInputElement).value))"
            />
            <span class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-slate-400">
              %
            </span>
          </div>
        </div>

        <div class="col-span-3 flex justify-end sm:col-span-1">
          <button
              type="button"
              title="Odstrániť výhru"
              class="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
              @click="removeRow(prize.id)"
          >
            <svg class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path
                  fill-rule="evenodd"
                  d="M8.75 1A2.75 2.75 0 006 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 10.23 1.482l.149-.022.841 10.518A2.75 2.75 0 007.596 19h4.807a2.75 2.75 0 002.742-2.53l.841-10.52.149.023a.75.75 0 00.23-1.482A41.03 41.03 0 0014 4.193V3.75A2.75 2.75 0 0011.25 1h-2.5zM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4zM8.58 7.72a.75.75 0 00-1.5.06l.3 7.5a.75.75 0 101.5-.06l-.3-7.5zm4.34.06a.75.75 0 10-1.5-.06l-.3 7.5a.75.75 0 101.5.06l.3-7.5z"
                  clip-rule="evenodd"
              />
            </svg>
          </button>
        </div>
      </div>

      <div class="flex items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm">
        <div class="flex items-center gap-2.5 text-slate-600">
          <span class="text-lg">🎲</span>
          <span>Nevyhrávaš nič <span class="text-xs text-slate-400">(automaticky dopočítané)</span></span>
        </div>
        <span class="shrink-0 whitespace-nowrap font-semibold text-slate-700">{{ lossProbability }} %</span>
      </div>
    </div>

    <div class="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <button
          type="button"
          class="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          @click="addRow"
      >
        <span class="text-base leading-none">+</span>
        Pridať ďalšiu výhru
      </button>

      <div class="flex items-center gap-3 text-xs text-slate-500">
        <span>Šanca na výhru: <strong class=" whitespace-nowrap text-slate-800">{{ totalWinProbability }} %</strong></span>
        <div class="h-2 w-28 overflow-hidden rounded-full bg-slate-200">
          <div
              class="h-full transition-all duration-300"
              :class="totalWinProbability > 100 ? 'bg-red-500' : 'bg-emerald-500'"
              :style="{ width: `${Math.min(totalWinProbability, 100)}%` }"
          />
        </div>
      </div>
    </div>

    <div
        v-if="validationError"
        class="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ validationError }}
    </div>

    <div class="mt-6 border-t border-slate-100 pt-6">
      <button
          type="button"
          :disabled="!isConfigValid"
          class="w-full rounded-xl bg-epic-pink px-6 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-epic-pink-dark disabled:cursor-not-allowed disabled:bg-slate-300"
          @click="$emit('open-scratch')"
      >
        Zobraziť žreb
      </button>
    </div>
  </div>
</template>