// Short non-musical, synthesized effects. Browsers require a user gesture for audio.
export function effectsAudio() {
  let ctx: AudioContext | undefined
  let noise: AudioBuffer | undefined
  function enable() {
    try {
      ctx ??= new AudioContext()
      if (ctx.state === 'suspended') void ctx.resume()
      if (!noise) {
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
        const channel = noise.getChannelData(0)
        for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1
      }
    } catch {
      /* Audio is optional. */
    }
  }
  addEventListener('pointerdown', enable)
  addEventListener('keydown', enable)
  return (type: string) => {
    if (!ctx || !noise) return
    const t = ctx.currentTime
    if (type === 'knock' || type === 'answer' || type === 'pipe') {
      const count = type === 'knock' ? 1 : 3
      for (let i = 0; i < count; i++) {
        const start = t + (type === 'pipe' ? [0, 0.23, 0.72][i] : i * 0.38),
          length = type === 'pipe' && i === 2 ? 0.61 : 0.22,
          click = ctx.createBufferSource(),
          resonance = ctx.createBiquadFilter(),
          decay = ctx.createGain()
        click.buffer = noise
        resonance.type = 'bandpass'
        resonance.frequency.value = type === 'knock' ? 930 : 660
        resonance.Q.value = 7
        decay.gain.setValueAtTime(0.0001, start)
        decay.gain.exponentialRampToValueAtTime(0.84, start + 0.004)
        decay.gain.exponentialRampToValueAtTime(0.0001, start + length)
        click.connect(resonance).connect(decay).connect(ctx.destination)
        click.start(start)
        click.stop(start + length + 0.01)
      }
      return
    }
    const node = ctx.createBufferSource(),
      volume = ctx.createGain(),
      filter = ctx.createBiquadFilter()
    const [start, end, dur, amp] =
      type === 'crash'
        ? [500, 48, 1, 0.66]
        : type === 'web'
          ? [8600, 1220, 0.19, 0.27]
          : type === 'swing'
            ? [4600, 330, 0.48, 0.09]
            : type === 'jump'
              ? [700, 3500, 0.28, 0.09]
              : type === 'gate'
                ? [640, 6500, 0.57, 0.16]
                : type === 'power'
                  ? [4500, 86, 0.59, 0.39]
                  : [1900, 270, 0.3, 0.18]
    node.buffer = noise
    filter.type = 'bandpass'
    filter.Q.value = type === 'gate' ? 6 : 1
    filter.frequency.setValueAtTime(start, t)
    filter.frequency.exponentialRampToValueAtTime(end, t + dur)
    volume.gain.setValueAtTime(0.0001, t)
    volume.gain.exponentialRampToValueAtTime(amp, t + 0.03)
    volume.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    node.connect(filter).connect(volume).connect(ctx.destination)
    node.start()
    node.stop(t + dur)
  }
}
