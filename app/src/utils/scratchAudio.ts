export class ScratchAudioController {
    private audioCtx: AudioContext | null = null
    private scratchGain: GainNode | null = null
    private scratchSource: AudioBufferSourceNode | null = null
    private scratchFilter: BiquadFilterNode | null = null
    private isScratchInitialized = false
    private stopTimeout: number | null = null
    public isMuted = false

    private ensureContext(): AudioContext | null {
        if (this.isMuted) return null
        if (!this.audioCtx) {
            const AudioContextClass =
                window.AudioContext ||
                (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
            if (!AudioContextClass) return null
            this.audioCtx = new AudioContextClass()
        }
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume()
        }
        return this.audioCtx
    }

    private initScratchNoise(ctx: AudioContext) {
        if (this.isScratchInitialized) return
        this.isScratchInitialized = true

        const bufferSize = ctx.sampleRate * 2
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
        const output = noiseBuffer.getChannelData(0)
        for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1
        }

        const whiteNoise = ctx.createBufferSource()
        whiteNoise.buffer = noiseBuffer
        whiteNoise.loop = true
        this.scratchSource = whiteNoise

        const filter = ctx.createBiquadFilter()
        filter.type = 'bandpass'
        filter.frequency.value = 1800
        filter.Q.value = 1.4
        this.scratchFilter = filter

        this.scratchGain = ctx.createGain()
        this.scratchGain.gain.value = 0

        whiteNoise.connect(filter)
        filter.connect(this.scratchGain)
        this.scratchGain.connect(ctx.destination)
        whiteNoise.start(0)
    }

    playScratchTick() {
        const ctx = this.ensureContext()
        if (!ctx) return
        this.initScratchNoise(ctx)

        if (this.scratchGain) {
            this.scratchGain.gain.setTargetAtTime(0.08, ctx.currentTime, 0.015)
        }

        if (this.stopTimeout) {
            window.clearTimeout(this.stopTimeout)
        }
        this.stopTimeout = window.setTimeout(() => {
            this.stopTimeout = null
            this.stopScratch()
        }, 90)
    }

    stopScratch() {
        if (this.audioCtx && this.scratchGain) {
            this.scratchGain.gain.setTargetAtTime(0, this.audioCtx.currentTime, 0.02)
        }
    }

    dispose() {
        if (this.stopTimeout !== null) {
            window.clearTimeout(this.stopTimeout)
            this.stopTimeout = null
        }

        this.stopScratch()

        if (this.scratchSource) {
            try {
                this.scratchSource.stop()
            } catch {
                // The source may already have been stopped.
            }
            this.scratchSource.disconnect()
            this.scratchSource = null
        }

        this.scratchFilter?.disconnect()
        this.scratchFilter = null
        this.scratchGain?.disconnect()
        this.scratchGain = null
        this.isScratchInitialized = false

        if (this.audioCtx && this.audioCtx.state !== 'closed') {
            void this.audioCtx.close()
        }
        this.audioCtx = null
    }

    playWinSound() {
        this.stopScratch()
        const ctx = this.ensureContext()
        if (!ctx) return

        const notes = [523.25, 659.25, 783.99, 1046.5]
        notes.forEach((freq, index) => {
            const osc = ctx.createOscillator()
            const gain = ctx.createGain()
            osc.type = 'triangle'
            osc.frequency.value = freq

            const startTime = ctx.currentTime + index * 0.08
            gain.gain.setValueAtTime(0.001, startTime)
            gain.gain.exponentialRampToValueAtTime(0.14, startTime + 0.02)
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.35)

            osc.connect(gain)
            gain.connect(ctx.destination)
            osc.start(startTime)
            osc.stop(startTime + 0.36)
        })
    }

    playLoseSound() {
        this.stopScratch()
        const ctx = this.ensureContext()
        if (!ctx) return

        const notes = [349.23, 293.66]
        notes.forEach((freq, index) => {
            const osc = ctx.createOscillator()
            const gain = ctx.createGain()
            osc.type = 'sine'
            osc.frequency.value = freq

            const startTime = ctx.currentTime + index * 0.14
            gain.gain.setValueAtTime(0.001, startTime)
            gain.gain.exponentialRampToValueAtTime(0.1, startTime + 0.02)
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.3)

            osc.connect(gain)
            gain.connect(ctx.destination)
            osc.start(startTime)
            osc.stop(startTime + 0.32)
        })
    }

    setMuted(muted: boolean) {
        this.isMuted = muted
        if (muted) {
            this.stopScratch()
        }
    }
}