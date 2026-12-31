// Frame budgets use physical pixels. A phone can advertise DPR 4 on a
// narrow canvas with much less fill rate than a desktop at the same size.
export function pixelRatio(
  w: number,
  h: number,
  device: number,
  touch: boolean,
  level: number,
  ultra: boolean,
  scale: number,
) {
  const dpr = ultra ? (touch ? 1.65 : 2.1) : touch ? [0.94, 1.2, 1.48][level] : [0.85, 1, 1.55][level]
  const pixels = ultra
    ? touch
      ? 2180000
      : 8300000
    : touch
      ? [590000, 940000, 1540000][level]
      : [990000, 2010000, 3370000][level]
  return Math.min(dpr, device * (ultra ? 1.24 : 1), Math.sqrt(pixels / Math.max(1, w * h))) * scale
}

export class FrameBudget {
  private elapsed = 0
  private frames = 0
  private fast = 0
  private preset = -1
  adapt(dt: number, settings: { scale: number; level: number; quality: number }) {
    const { quality } = settings
    if (this.preset !== quality) {
      this.preset = quality
      this.frames = this.elapsed = this.fast = 0
      settings.scale = 1
    }
    if (dt <= 0 || dt > 0.38) return
    this.elapsed += dt
    this.frames++
    if (this.elapsed < 1.45 || this.frames < 10) return
    const fps = this.frames / this.elapsed
    this.elapsed = this.frames = 0
    this.fast = fps >= 58 ? this.fast + 1 : 0
    const adaptive = quality === 0
    const min = adaptive ? 0.7 : 0.76
    if (fps < (adaptive ? 51 : 39)) {
      if (settings.scale > min) settings.scale = Math.max(min, settings.scale - (fps < 29 ? 0.16 : 0.08))
      else if (adaptive && settings.level > 0) {
        settings.level--
        settings.scale = 0.84
      }
    } else if (this.fast >= 2) {
      this.fast = 0
      if (settings.scale < 1) settings.scale = Math.min(1, settings.scale + 0.085)
      else if (adaptive && settings.level < 2) {
        settings.level++
        settings.scale = 0.83
      }
    }
  }
}
