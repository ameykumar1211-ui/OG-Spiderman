import type { Action, Game, Move } from './game.ts'
import { clamp } from './layout.ts'
export type Mode = 'pad' | 'touch' | 'keys'
export const binds: Partial<Record<string, Action>> = {
  Space: 'jump',
  KeyP: 'identity',
  KeyR: 'pull',
  KeyG: 'glide',
  KeyV: 'dive',
  KeyZ: 'zip',
  KeyX: 'trick',
  KeyY: 'web',
  KeyJ: 'strike',
  KeyK: 'uppercut',
  KeyL: 'dodge',
  KeyI: 'parry',
  KeyU: 'finish',
  KeyB: 'trial',
  Tab: 'wheel',
  Digit1: 'slot0',
  Digit2: 'slot1',
  Digit3: 'slot2',
  Digit4: 'slot3',
  Digit5: 'slot4',
  Digit6: 'slot5',
  KeyE: 'power',
  KeyF: 'special',
  KeyQ: 'switch',
  KeyM: 'map',
  Escape: 'menu',
  KeyC: 'suit',
  KeyT: 'weather',
  Backspace: 'reset',
  ShiftLeft: 'swing',
  ShiftRight: 'swing',
}
const dead = (n: number) => (Math.abs(n) > 0.16 ? (n - 0.16 * Math.sign(n)) / 0.84 : 0)
const padButtons: Partial<Record<number, Action>> = {
  0: 'jump',
  1: 'dodge',
  2: 'strike',
  3: 'uppercut',
  4: 'switch',
  5: 'parry',
  6: 'wheel',
  7: 'swing',
  8: 'map',
  9: 'menu',
  10: 'dive',
  11: 'finish',
  12: 'glide',
  13: 'trial',
  14: 'trick',
  15: 'zip',
}
export class Input {
  mode: Mode = navigator.maxTouchPoints ? 'touch' : 'keys'
  keys = new Set<string>()
  x = 0
  z = 0
  dx = 0
  dy = 0
  mouseSwing = false
  look: { id: number; x: number; y: number } | null = null
  joystick: number | null = null
  touchSwing: number | null = null
  touchStrike: number | null = null
  previous: boolean[] = []
  padX = 0
  padZ = 0
  padSwing = false
  act: (a: Action) => void
  paused: () => boolean
  game: Game
  constructor(act: (a: Action) => void, paused: () => boolean, game: Game) {
    this.game = game
    this.act = act
    this.paused = paused
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (e.pointerType === 'touch') this.mode = 'touch'
      },
      true,
    )
    const screen = document.querySelector('#screen') as HTMLCanvasElement
    const stick = document.querySelector('#stick') as HTMLElement
    const thumb = document.querySelector('#thumb') as HTMLElement
    const moveThumb = (e: PointerEvent) => {
      const rect = stick.getBoundingClientRect()
      const x = e.clientX - rect.x - rect.width / 2,
        z = e.clientY - rect.y - rect.height / 2
      const scale = Math.max(Math.hypot(x, z), rect.width * 0.39)
      this.x = x / scale
      this.z = -z / scale
      thumb.style.transform = 'translate(' + this.x * 31 + 'px,' + -this.z * 31 + 'px)'
    }
    stick.onpointerdown = (e) => {
      if (this.joystick !== null) return
      this.mode = 'touch'
      this.joystick = e.pointerId
      stick.setPointerCapture(e.pointerId)
      moveThumb(e)
    }
    stick.onpointermove = (e) => {
      if (this.joystick === e.pointerId) moveThumb(e)
    }
    for (const btn of document.querySelectorAll<HTMLElement>('[data-hold]')) {
      btn.onpointerdown = (e) => {
        this.mode = 'touch'
        btn.setPointerCapture(e.pointerId)
        const a = btn.dataset.hold as Action
        if (a === 'swing') this.touchSwing = e.pointerId
        else {
          if (a === 'strike') this.touchStrike = e.pointerId
          this.act(a)
        }
      }
    }
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const a = binds[e.code]
      const fight = game.fight
      if (fight.wheel && ['Enter', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.code)) {
        e.preventDefault()
        if (e.code === 'Enter') this.act(('slot' + fight.selected) as Action)
        else fight.selected = (fight.selected + (['ArrowRight', 'ArrowDown'].includes(e.code) ? 1 : 5)) % 6
        return
      }
      if (a || e.code.startsWith('Arrow')) e.preventDefault()
      if (this.paused() && e.code === 'Enter') return
      this.mode = 'keys'
      if (!e.repeat && a && a !== 'swing') this.act(a)
      if (!this.paused()) this.keys.add(e.code)
    })
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))
    screen.oncontextmenu = (e) => e.preventDefault()
    screen.onpointerdown = (e) => {
      if (this.paused()) return
      this.mode = e.pointerType === 'touch' ? 'touch' : 'keys'
      if (this.mode === 'keys' && e.button === 2) {
        this.act('strike')
        return
      }
      if (this.mode === 'keys' && e.button === 0) this.mouseSwing = true
      if (!this.look) {
        this.look = { id: e.pointerId, x: e.clientX, y: e.clientY }
        screen.setPointerCapture(e.pointerId)
      }
    }
    screen.onpointermove = (e) => {
      if (this.look?.id !== e.pointerId || this.paused()) return
      const factor = 2.4 / Math.min(1050, Math.max(450, innerWidth))
      this.dx += (e.clientX - this.look.x) * factor
      this.dy += (e.clientY - this.look.y) * factor * 0.73
      this.look = { id: e.pointerId, x: e.clientX, y: e.clientY }
    }
    const release = (e: PointerEvent) => {
      if (e.pointerId === this.touchStrike) this.touchStrike = null
      if (e.pointerId === this.touchSwing) this.touchSwing = null
      if (e.pointerId === this.look?.id) this.look = null
      if (e.pointerType === 'mouse') this.mouseSwing = false
      if (e.pointerId === this.joystick) {
        this.joystick = null
        this.x = this.z = 0
        thumb.style.transform = ''
      }
    }
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    window.addEventListener('blur', () => this.clear())
  }
  clear() {
    this.keys.clear()
    this.mouseSwing = false
    this.touchSwing = this.touchStrike = null
    this.look = null
    this.joystick = null
    this.x = this.z = this.dx = this.dy = 0
    document.querySelector<HTMLElement>('#thumb')!.style.transform = ''
  }
  private pad(dt: number) {
    const pad = navigator.getGamepads?.().find((p) => p?.connected)
    if (!pad) {
      if (this.mode === 'pad') this.mode = navigator.maxTouchPoints ? 'touch' : 'keys'
      this.previous = []
      this.padSwing = false
      this.padX = this.padZ = 0
      return
    }
    const [x, y, dx, dy] = [0, 1, 2, 3].map((i) => dead(pad.axes[i] || 0))
    const pushed = pad.buttons.map((b) => b.pressed)
    if (x || y || dx || dy || pushed.some(Boolean)) this.mode = 'pad'
    this.padSwing = !!pushed[7]
    this.padX = x
    this.padZ = -y
    const fight = this.game.fight
    if (fight.wheel) {
      if (Math.hypot(dx, dy) > 0.38)
        fight.selected = (Math.round(Math.atan2(dx, -dy) / (Math.PI / 3)) + 7) % 6
      if (pushed[0] && !this.previous[0]) this.act(('slot' + fight.selected) as Action)
      else if ((pushed[1] && !this.previous[1]) || (pushed[6] && !this.previous[6])) this.act('wheel')
      else if (pushed[4] && !this.previous[4]) this.act('switch')
      else if (pushed[2] && !this.previous[2]) this.act('power')
      else if (pushed[3] && !this.previous[3]) this.act('special')
      else if (pushed[14] && !this.previous[14]) fight.selected = (fight.selected + 5) % 6
      else if (pushed[15] && !this.previous[15]) fight.selected = (fight.selected + 1) % 6
      this.previous = pushed
      return
    }
    for (let i = 0; i < pushed.length; i++) {
      if (!pushed[i] || this.previous[i]) continue
      if (this.paused() && [0, 1, 12, 13, 14, 15].includes(i)) {
        const choices = [
          ...document.querySelectorAll<HTMLButtonElement>('#panel button, #story button'),
        ].filter((b) => b.offsetWidth > 0)
        const k = choices.indexOf(document.activeElement as HTMLButtonElement)
        if (i === 0) choices[Math.max(0, k)]?.click()
        else if (i === 1) this.act('menu')
        else
          choices[
            (Math.max(k, 0) + (i === 12 || i === 14 ? -1 : 1) + choices.length) % choices.length
          ]?.focus()
      } else if (
        i === 15 &&
        this.game.grounded &&
        !this.paused() &&
        (this.game.fight.active ||
          this.game.pull.closest(this.game) >= 0 ||
          (this.game.outing && this.game.story.opening === 'bag')) &&
        !this.game.civilian
      )
        this.act('pull')
      else if (i === 14 && this.game.calls.active) this.act('web')
      else if (
        i === 14 &&
        !this.game.outing &&
        this.game.grounded &&
        !this.paused() &&
        (!fight.active || this.game.civilian) &&
        !this.game.hero
      )
        this.act('identity')
      else if (i === 14 && this.game.flight.wallPoint) this.act('web')
      else if (i === 14 && fight.danger) this.act('web')
      else if (padButtons[i]) this.act(padButtons[i]!)
    }
    this.previous = pushed
    this.dx += dx * 2.7 * dt
    this.dy += dy * 1.8 * dt
  }
  poll(dt: number): Move {
    this.pad(dt)
    if (this.game.fight.wheel) {
      this.dx = this.dy = 0
      return { x: 0, z: 0, swing: this.game.flight.held }
    }
    const siege = this.game.story.siege
    if (
      ((siege && !siege.stranded && (!siege.broken || siege.ready)) ||
        (this.game.outing && this.game.fight.active && this.game.story.opening === 'thief')) &&
      !this.paused() &&
      !this.game.fight.attack &&
      (this.keys.has('KeyJ') || this.touchStrike !== null || this.previous[2])
    )
      this.act('strike')
    const k = (key: string) => Number(this.keys.has(key))
    this.dx += (k('ArrowRight') - k('ArrowLeft')) * 2.1 * dt
    this.dy += (k('ArrowDown') - k('ArrowUp')) * 1.4 * dt
    return {
      x: clamp(k('KeyD') - k('KeyA') + this.padX + this.x, -1, 1),
      z: clamp(k('KeyW') - k('KeyS') + this.padZ + this.z, -1, 1),
      swing:
        this.mouseSwing || this.touchSwing !== null || this.padSwing || !!k('ShiftLeft') || !!k('ShiftRight'),
    }
  }
}
