import type { Game } from './game.ts'

// Speak the same caption the player sees. Modal choices and skip never wait
// on an audio callback, so unavailable voices can't block a mission.
function caption(g: Game) {
  const s = g.story,
    l = s.life
  switch (s.modal) {
    case 'scene':
      return s.dialogue[s.line]?.split('|')[1] ?? ''
    case 'campus':
      return l.school.prompt
    case 'dispatch':
    case 'radio':
      return document.querySelector('#story p')?.textContent ?? ''
    case 'choice':
      return s.heard && !s.taps ? (document.querySelector('#story p')?.textContent ?? '') : ''
    case 'report': {
      const [by, title, body] = l.report
      if (title === 'A bite on the wrist') return document.querySelector('#biteCaption')?.textContent ?? ''
      const quote = body.match(/“([^”]+)”/)
      if (quote) return quote[1]
      if (/^(Neel|Zoya|Rina|Rosa|Dev|Prof|Clinic)/.test(by)) return body.split('   •')[0]
      return ''
    }
    default:
      if (s.modal || g.noticeTime <= 0) return ''
      if (/^(Rosa|Nell|Luis) +•/.test(g.notice)) return g.notice.split('•')[1]
      return g.notice.startsWith('“') ? g.notice : ''
  }
}
export function voiceMessages() {
  const native = (window as Window & { SkylineSpeech?: { say: (t: string) => void; stop: () => void } })
    .SkylineSpeech
  const engine = window.speechSynthesis
  let previous = '',
    serial = 0,
    playing = false,
    started = 0
  function stop() {
    serial++
    playing = false
    try {
      if (native) native.stop()
      else engine?.cancel()
    } catch {}
  }
  function read(text: string) {
    const ticket = serial
    started = performance.now()
    try {
      if (native) {
        native.say(text)
        playing = true
        return
      }
      if (!engine || typeof SpeechSynthesisUtterance === 'undefined') return
      const line = new SpeechSynthesisUtterance(text)
      const voices = engine.getVoices().filter((v) => v.localService)
      const pref =
        voices.find((v) => /^en[-_]IN/i.test(v.lang)) ??
        voices.find((v) => /^hi/i.test(v.lang)) ??
        voices.find((v) => /^en/i.test(v.lang))
      line.lang = pref?.lang ?? 'en-IN'
      if (pref) line.voice = pref
      line.rate = 1.02
      line.onstart = () => {
        if (ticket === serial) {
          playing = true
          started = performance.now()
        }
      }
      line.onend = line.onerror = () => {
        if (ticket === serial) playing = false
      }
      engine.speak(line)
    } catch {
      playing = false
    }
  }
  function cancel() {
    if (previous) stop()
    previous = ''
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancel()
  })
  window.addEventListener('pagehide', cancel)
  return (game: Game, enabled: boolean) => {
    const text = enabled && !document.hidden ? caption(game).replace(/[“”]/g, '').trim() : ''
    if (text !== previous) {
      if (previous) stop()
      previous = text
      if (text) read(text)
    }
    if (!text) return -1
    const t = (performance.now() - started) / 1000
    if (!playing || t > text.length / 12 + 1) return 0
    return (0.53 + 0.36 * Math.sin(26 * t) + 0.1 * Math.sin(17 * t)) * (0.76 + 0.24 * Math.sin(9 * t))
  }
}
