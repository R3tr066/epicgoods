<script lang="ts">
import {defineComponent} from 'vue'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  color: string
}

export default defineComponent({
  name: 'ScratchCardCanvas',

  emits: ['scratch-move', 'scratch-end', 'revealed'],

  data() {
    return {
      isRevealed: false,
      isDrawing: false,
      lastPoint: null as { x: number; y: number } | null,
      strokeCount: 0,
      particles: [] as Particle[],
      animFrameId: null as number | null,
      coinCursor: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='14' fill='%23ff9d00' stroke='%23ffffff' stroke-width='2'/%3E%3Ccircle cx='16' cy='16' r='10' fill='none' stroke='%23fff8fb' stroke-width='1.5' stroke-dasharray='3 2'/%3E%3Ctext x='16' y='21' font-size='14' font-family='sans-serif' font-weight='bold' fill='%23ffffff' text-anchor='middle'%3E€%3C/text%3E%3C/svg%3E") 16 16, pointer`,
    }
  },

  mounted() {
    this.setupCanvases()
    window.addEventListener('resize', this.handleResize)
  },

  beforeUnmount() {
    this.isDrawing = false
    window.removeEventListener('resize', this.handleResize)
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId)
    }
  },

  methods: {
    handleResize() {
      if (this.isRevealed) return
      this.lastPoint = null
      this.particles = []
      this.setupCanvases(true)
    },

    drawFoilCover(ctx: CanvasRenderingContext2D, width: number, height: number) {
      ctx.globalCompositeOperation = 'source-over'

      const gradient = ctx.createLinearGradient(0, 0, width, height)
      gradient.addColorStop(0, '#f5005e')
      gradient.addColorStop(0.5, '#ff2e7a')
      gradient.addColorStop(1, '#df0053')

      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, width, height)

      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)'
      for (let x = 16; x < width; x += 24) {
        for (let y = 16; y < height; y += 24) {
          ctx.beginPath()
          ctx.arc(x + (y % 48 === 0 ? 8 : 0), y, 2, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      ctx.fillStyle = '#ffffff'
      ctx.font = '600 15px system-ui, -apple-system, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('✨ Zotri žreb prstom alebo myšou ✨', width / 2, height / 2)
    },

    setupCanvases(preserveScratch = false) {
      const canvas = this.$refs.canvasRef as HTMLCanvasElement | undefined
      const fxCanvas = this.$refs.fxCanvasRef as HTMLCanvasElement | undefined
      const container = this.$refs.containerRef as HTMLDivElement | undefined
      if (!canvas || !fxCanvas || !container) return

      const rect = container.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return

      const dpr = window.devicePixelRatio || 1
      let previousCanvas: HTMLCanvasElement | null = null

      if (preserveScratch && canvas.width > 0 && canvas.height > 0) {
        previousCanvas = document.createElement('canvas')
        previousCanvas.width = canvas.width
        previousCanvas.height = canvas.height
        const previousContext = previousCanvas.getContext('2d')
        if (previousContext) {
          previousContext.drawImage(canvas, 0, 0)
        } else {
          previousCanvas = null
        }
      }

      canvas.width = rect.width * dpr
      canvas.height = rect.height * dpr
      fxCanvas.width = rect.width * dpr
      fxCanvas.height = rect.height * dpr

      const ctx = canvas.getContext('2d', {willReadFrequently: true})
      const fxCtx = fxCanvas.getContext('2d')
      if (!ctx || !fxCtx) return

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0)

      if (previousCanvas) {
        ctx.drawImage(previousCanvas, 0, 0, rect.width, rect.height)
      } else {
        this.drawFoilCover(ctx, rect.width, rect.height)
      }
    },

    spawnParticles(x: number, y: number) {
      const colors = ['#f5005e', '#ff9d00', '#ffd1e3', '#ffffff']
      for (let i = 0; i < 3; i++) {
        const angle = Math.random() * Math.PI * 2
        const speed = 1 + Math.random() * 2.5
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          size: 2 + Math.random() * 2.5,
          alpha: 1,
          color: colors[Math.floor(Math.random() * colors.length)]!,
        })
      }

      if (this.animFrameId === null) {
        this.animateParticles()
      }
    },

    animateParticles() {
      const fxCanvas = this.$refs.fxCanvasRef as HTMLCanvasElement | undefined
      const container = this.$refs.containerRef as HTMLDivElement | undefined
      if (!fxCanvas || !container) {
        this.animFrameId = null
        return
      }

      const fxCtx = fxCanvas.getContext('2d')
      if (!fxCtx) return

      const rect = container.getBoundingClientRect()
      fxCtx.clearRect(0, 0, rect.width, rect.height)

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i]!
        p.x += p.vx
        p.y += p.vy
        p.vy += 0.12 // jemná gravitácia
        p.alpha -= 0.045

        if (p.alpha <= 0) {
          this.particles.splice(i, 1)
          continue
        }

        fxCtx.globalAlpha = p.alpha
        fxCtx.fillStyle = p.color
        fxCtx.beginPath()
        fxCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        fxCtx.fill()
      }

      fxCtx.globalAlpha = 1

      if (this.particles.length > 0) {
        this.animFrameId = requestAnimationFrame(this.animateParticles)
      } else {
        this.animFrameId = null
      }
    },

    getRelativeCoords(e: PointerEvent): { x: number; y: number } | null {
      const canvas = this.$refs.canvasRef as HTMLCanvasElement | undefined
      if (!canvas) return null
      const rect = canvas.getBoundingClientRect()
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      }
    },

    scratchTo(point: { x: number; y: number }) {
      const canvas = this.$refs.canvasRef as HTMLCanvasElement | undefined
      if (!canvas || this.isRevealed) return
      const ctx = canvas.getContext('2d', {willReadFrequently: true})
      if (!ctx) return

      ctx.globalCompositeOperation = 'destination-out'
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.lineWidth = 42

      ctx.beginPath()
      if (this.lastPoint) {
        ctx.moveTo(this.lastPoint.x, this.lastPoint.y)
        ctx.lineTo(point.x, point.y)
      } else {
        ctx.arc(point.x, point.y, 21, 0, Math.PI * 2)
      }
      ctx.stroke()

      this.lastPoint = point
      this.spawnParticles(point.x, point.y)
      this.$emit('scratch-move')

      this.strokeCount++
      if (this.strokeCount % 6 === 0) {
        this.checkRevealProgress()
      }
    },

    checkRevealProgress() {
      const canvas = this.$refs.canvasRef as HTMLCanvasElement | undefined
      if (!canvas || this.isRevealed) return
      const ctx = canvas.getContext('2d', {willReadFrequently: true})
      if (!ctx) return

      const {width, height} = canvas
      const startX = Math.floor(width * 0.15)
      const startY = Math.floor(height * 0.2)
      const sampleW = Math.floor(width * 0.7)
      const sampleH = Math.floor(height * 0.6)

      const imageData = ctx.getImageData(startX, startY, sampleW, sampleH)
      const pixels = imageData.data

      let transparentPixels = 0
      let totalSampled = 0

      for (let i = 3; i < pixels.length; i += 64) {
        totalSampled++
        if ((pixels[i] ?? 255) < 128) {
          transparentPixels++
        }
      }

      if (transparentPixels / totalSampled >= 0.62) {
        this.triggerFullReveal()
      }
    },

    triggerFullReveal() {
      if (this.isRevealed) return
      this.isRevealed = true
      this.isDrawing = false
      this.$emit('scratch-end')
      this.$emit('revealed')
    },

    onPointerDown(e: PointerEvent) {
      if (this.isRevealed) return
      const canvas = this.$refs.canvasRef as HTMLCanvasElement | undefined
      if (canvas) {
        canvas.setPointerCapture(e.pointerId)
      }
      this.isDrawing = true
      this.lastPoint = null
      const pt = this.getRelativeCoords(e)
      if (pt) this.scratchTo(pt)
    },

    onPointerMove(e: PointerEvent) {
      if (!this.isDrawing || this.isRevealed) return
      const pt = this.getRelativeCoords(e)
      if (pt) this.scratchTo(pt)
    },

    onPointerUp(e: PointerEvent) {
      if (!this.isDrawing) return
      const canvas = this.$refs.canvasRef as HTMLCanvasElement | undefined
      if (canvas && canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId)
      }
      this.isDrawing = false
      this.lastPoint = null
      this.$emit('scratch-end')
      this.checkRevealProgress()
    },
  },
})
</script>

<template>
  <div
      ref="containerRef"
      class="relative h-40 w-full select-none overflow-hidden rounded-2xl border-2 border-epic-line bg-epic-pink-pale sm:h-44"
  >
    <div class="flex h-full w-full items-center justify-around px-4">
      <slot/>
    </div>

    <canvas
        ref="canvasRef"
        :style="{ cursor: coinCursor, touchAction: 'none' }"
        class="absolute inset-0 h-full w-full transition-opacity duration-500"
        :class="isRevealed ? 'pointer-events-none opacity-0' : 'opacity-100'"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
    />

    <canvas
        ref="fxCanvasRef"
        class="pointer-events-none absolute inset-0 h-full w-full"
    />
  </div>
</template>