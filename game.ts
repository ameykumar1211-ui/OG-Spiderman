import { Meeting } from './meeting.ts'
import { cut } from './opening.ts'
import { clearBins } from './lanes.ts'
import { cadence } from './stride.ts'
import { RoadContact } from './traffic.ts'
import { CityCalls } from './calls.ts'
import { Vector3 as V } from 'three'
import { BOUND, ground, inRiver, onBridge, route, spawn, clamp } from './layout.ts'

import { Flight } from './flight.ts'
import { Fight, Enemy } from './combat.ts'
export type Action =
  | 'identity'
  | 'pull'
  | 'glide'
  | 'dive'
  | 'trick'
  | 'zip'
  | 'web'
  | 'strike'
  | 'uppercut'
  | 'dodge'
  | 'parry'
  | 'finish'
  | 'trial'
  | 'wheel'
  | 'slot0'
  | 'slot1'
  | 'slot2'
  | 'slot3'
  | 'slot4'
  | 'slot5'
  | 'swing'
  | 'jump'
  | 'power'
  | 'special'
  | 'switch'
  | 'menu'
  | 'map'
  | 'suit'
  | 'reset'
  | 'weather'
export type Move = { x: number; z: number; swing: boolean }
export type Drone = Enemy
export type Bolt = { pos: V; velocity: V; life: number }
export type FX = {
  from: V
  to: V
  life: number
  delay: number
  kind:
    | 'arc'
    | 'blast'
    | 'hit'
    | 'gate'
    | 'shift'
    | 'impact'
    | 'evade'
    | 'web'
    | 'blade'
    | 'nova'
    | 'purify'
    | 'pull'
}
const forward = new V(),
  move = new V()
const angle = (a: number, b: number, k: number, dt: number) =>
  a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * (1 - Math.exp(-k * dt))

import { WebPull } from './yank.ts'
import { Campaign } from './story.ts'
export class Game {
  story = new Campaign()
  road = new RoadContact()
  floor() {
    const { x, y, z } = this.p
    const height = ground(x, z, 0.18)
    return Math.abs(x + 461) < 2.15 && z > 455.16 && z < 458.28 && Math.max(y, this.road.previous.y) >= 47.62
      ? Math.max(48, height)
      : height
  }
  calls = new CityCalls()
  inside = false
  civilian = false
  dressing = 0
  pull = new WebPull()
  stride = 0
  landing = 0
  get outing() {
    return this.story.stage?.task === 'errand' || this.story.backToClass
  }
  identity() {
    if (this.story.active && !this.outing) return
    if (this.dressing || this.pull.cargo || this.hero || !this.grounded || this.inside || this.fight.wheel)
      return
    if (this.outing) return
    if (this.fight.active && !this.civilian) return
    if (this.contact?.action === 'Talk') {
      this.message('Move away from witnesses before changing')
      return
    }
    this.story.life.school.daily = false
    this.dressing = 0.72
    this.v.set(0, 0, 0)
    this.invulnerable = 1.2
    this.effect('shift', this.p)
  }
  readonly meeting = new Meeting()
  speaker: number | null = null
  contact: null | {
    action: string
    message: string
    service?: number
    speaker?: number
    spot?: [number, number]
  } = null
  interact() {
    if (!this.contact) return
    const { message, service } = this.contact
    if (service === 0) this.health = 100
    if (service === 1) this.energy = 100
    if (service === 2) this.fight.focus = 100
    this.message(message, this.contact.action === 'Talk' ? Math.max(4, message.length / 13) : 3)
    this.speaker = this.contact.speaker ?? null
    if (this.speaker !== null && this.contact.spot)
      this.meeting.startLine(this, this.speaker, ...this.contact.spot)
  }
  p = spawn.clone()
  v = new V()
  yaw = 0
  pitch = 0.172
  facing = 0.25
  health = 100
  energy = 100
  grounded = true
  onWall = false
  airborne = 0
  guide = 0
  jumps = 0
  hero = 0
  suits = [0, 0]
  targetIndex = 0
  laps = 0
  hits = 0
  best = 0
  lapStart = -1
  filmTime = cut
  filmFace = new V()
  speech = -1
  time = 0
  rain = false
  flight = new Flight()
  fight = new Fight()
  steer = 0
  get anchor() {
    return this.flight.anchor
  }
  get cableAge() {
    return this.flight.age
  }
  get rope() {
    return this.flight.rope
  }
  cast = 0
  special = 0
  invulnerable = 0
  drones: Drone[] = []
  bolts: Bolt[] = []
  effects: FX[] = []
  notice = ''
  noticeTime = 0
  constructor() {
    this.deploy()
  }
  get target() {
    if (this.story.night.active) return this.story.night.target(this)
    if (this.calls.active) return this.calls.point
    if (this.civilian && !this.story.active && this.story.life.school.daily)
      return this.story.life.school.destination(this)
    return this.story.destination ?? route[this.targetIndex]
  }
  get distance() {
    return this.target.distanceTo(this.p)
  }
  get cloak() {
    return this.hero === 1 && this.special > 0
  }
  get tethers() {
    return this.hero === 0 && (this.special > 0 || this.fight.surge > 0 || this.suits[0] === 2)
  }
  message(text: string, duration = 2) {
    this.speaker = null
    this.notice = text
    this.noticeTime = duration
  }
  effect(kind: FX['kind'], from: V, to = from, delay = 0) {
    this.effects.push({ kind, delay, from: from.clone(), to: to.clone(), life: 1 })
  }
  deploy() {
    for (let i = 0; i < 3; i++) this.drones.push(new Enemy('drone', this.target, i))
    this.drones = this.drones.slice(-6)
  }
  teleport(pos: V) {
    this.meeting.reset()
    this.speaker = null
    this.road.count = 0
    this.calls.stop()
    this.story.life.school.ride = 0
    this.inside = false
    this.dressing = this.landing = this.stride = 0
    this.pull = new WebPull()
    this.p.copy(pos)
    this.v.set(0, 0, 0)
    this.flight = new Flight()
    const wasTrial = this.fight.active
    this.fight = new Fight()
    if (wasTrial) {
      this.drones = []
      this.deploy()
    }
    this.grounded = this.p.y <= ground(pos.x, pos.z)
    this.facing = 0.25
    this.yaw = 0
    this.pitch = 0.172
    this.health = 100
    this.energy = 100
    this.jumps = 0
    this.onWall = false
    this.airborne = 0
    this.guide = 0
    this.bolts = []
    this.effects = []
    this.invulnerable = 1
    this.special = 0
    this.cast = 0
  }
  restart() {
    this.civilian = false
    this.teleport(spawn)
    this.targetIndex = 0
    this.lapStart = -1
    this.drones = []
    this.deploy()
    this.message('Relay restarted')
  }
  forward() {
    return forward.set(Math.sin(this.yaw), 0, -Math.cos(this.yaw))
  }
  act(a: Action) {
    if (this.story.modal || this.story.siege?.defeated) return
    if (this.inside || this.dressing || this.story.life.school.ride) return
    if (this.story.night.active && (a === 'web' || a === 'strike')) {
      this.story.night.use(this)
      return
    }
    if (a === 'web' && this.story.siege?.overload(this)) return
    if (a === 'web' && this.story.collapse) {
      this.story.brace(this)
      return
    }
    if (this.calls.active && a === 'identity') return
    if (a === 'web' && this.outing && this.story.life.training) {
      this.story.life.practice(this)
      return
    }
    if (a === 'web' && this.story.frequency.active && this.story.frequency.use(this)) return
    if (a === 'web' && this.calls.web(this)) return
    if (a === 'identity') {
      this.identity()
      return
    }
    if (this.outing && a === 'switch') return
    if (this.civilian && !['strike', 'dodge', 'parry', 'weather', 'reset'].includes(a)) {
      this.message(this.outing ? 'Follow the gold marker' : 'Change into your suit first', 0.9)
      return
    }
    if ((a === 'pull' || a === 'web') && this.outing && this.story.opening === 'bag') {
      this.pull.fire(this, this.story.destination)
      return
    }
    if (a === 'pull') {
      this.pull.fire(this)
      return
    }
    if (this.story.active && (a === 'trial' || a === 'reset')) return
    if (this.fight.wheel && !a.startsWith('slot') && !['wheel', 'switch', 'trial'].includes(a)) return
    if (
      ['strike', 'web', 'uppercut', 'dodge', 'parry', 'finish', 'trial', 'wheel'].includes(a) ||
      a.startsWith('slot')
    ) {
      this.fight.act(this, a)
      return
    }
    if (a === 'reset') {
      this.restart()
      return
    }
    if (a === 'weather') {
      this.rain = !this.rain
      this.message(this.rain ? 'Rainfall' : 'Golden hour')
      return
    }
    if (a === 'switch') {
      this.hero = 1 - this.hero
      this.fight.surge = this.fight.pinions = this.fight.slam = 0
      this.special = 0
      this.cast = 0
      this.effect('shift', this.p)
      return
    }
    if (['jump', 'dive', 'zip', 'trick', 'glide'].includes(a)) {
      this.flight.act(this, a)
      return
    }
    if (a === 'special' && this.special <= 0) {
      if (this.energy < 35) {
        this.message('Charging', 0.8)
        return
      }
      this.energy -= 35
      this.special = this.hero ? 6 : 4
      this.effect('shift', this.p)
      this.message(this.hero ? 'Cloak active' : 'Tethers active', 1.5)
    }
    if (a === 'power' && this.cast <= 0.05) {
      if (this.energy < 25) {
        this.message('Charging', 0.8)
        return
      }
      this.energy -= 25
      this.cast = 0.49
      this.effect('blast', this.p)
      if (this.hero === 0) {
        this.v.addScaledVector(this.forward(), this.fight.active ? 9 : 28)
        this.v.y = Math.max(this.v.y, 6)
        this.grounded = false
      } else this.special = 0
      for (const d of this.drones) {
        if (d.hp && this.p.distanceTo(d.pos) < (this.hero === 1 ? 54 : 36)) this.strike(d)
      }
    }
  }
  strike(d: Drone) {
    this.fight.hit(this, d, 40, 7, 4, 0.75)
    this.effect('arc', this.p, d.pos)
  }
  step(dt: number, input: Move) {
    if (this.story.modal) return
    const fight = this.fight
    const scale = fight.slowFactor
    if (!fight.wheel) {
      fight.slow = Math.max(0, fight.slow - dt)
      fight.impact = Math.max(0, fight.impact - dt)
    }
    dt *= scale
    this.steer = input.x
    this.time += dt
    if (this.inside && this.story.life.zone === 'flat') this.story.life.june.step(this, dt)
    this.story.life.tick(
      dt,
      this.story.active &&
        (!this.story.challenge || this.story.origin) &&
        !(this.story.index === 0 && ['college', 'sample'].includes(this.story.life.beat)),
    )
    if (this.story.life.school.ride) {
      this.story.life.school.advance(this, dt)
      return
    }
    this.guide = Math.max(0, this.guide - dt)
    if (!input.swing || Math.abs(input.x) > 0.2) this.guide = 0
    if (this.guide > 0) {
      const yaw = Math.atan2(this.target.x - this.p.x, this.p.z - this.target.z)
      this.yaw = angle(this.yaw, yaw, 2.64, dt)
    }
    this.energy = Math.min(100, this.energy + dt * 10)
    this.invulnerable = Math.max(0, this.invulnerable - dt)
    this.special = Math.max(0, this.special - dt)
    this.cast = Math.max(0, this.cast - dt)
    this.noticeTime = Math.max(0, this.noticeTime - dt)
    if (!this.noticeTime) this.speaker = null
    const f = this.forward()
    move.set(-f.z * input.x + f.x * input.z, 0, f.x * input.x + f.z * input.z)
    if (move.lengthSq() > 1) move.normalize()
    if (this.inside) {
      this.story.life.walk(this, move, input.z, dt)
      this.stride += cadence(this.v.length()) * dt * Math.PI * 2
      return
    }
    if (this.dressing) {
      const was = this.dressing
      this.dressing = Math.max(0, this.dressing - dt)
      if (was > 0.36 && this.dressing <= 0.36) {
        this.civilian = !this.civilian
        if (!this.civilian) {
          this.suits[0] = 6
        } else {
          this.special = this.cast = 0
          this.fight.surge = this.fight.pinions = 0
        }
        this.message(this.civilian ? 'Peter Parker' : 'Spider-Man  /  Classic', 1)
      }
      move.set(0, 0, 0)
    }
    if (this.dressing) move.set(0, 0, 0)
    if (this.civilian) input = { ...input, swing: false }
    const moving = move.lengthSq() > 0.003
    if (this.lapStart < 0 && (moving || input.swing || !this.grounded)) this.lapStart = this.time
    fight.move.copy(move)
    this.road.record(this)
    this.flight.step(this, input, move, dt)
    const speed = Math.hypot(this.v.x, this.v.z)
    if (speed > 0.25 && !fight.dodge && !fight.attack)
      this.facing = angle(this.facing, Math.atan2(this.v.x, -this.v.z), 12, dt)
    this.landing = Math.max(0, this.landing - 3.35 * dt)

    this.p.y += this.v.y * dt
    const lastWall = this.onWall
    this.onWall = this.flight.stuck
    for (const axis of ['x', 'z'] as const) {
      const before = this.p[axis]
      this.p[axis] = clamp(before + this.v[axis] * dt, -BOUND + 4, BOUND - 4)
      const floor = this.floor()
      if (floor > this.p.y + 0.42) {
        this.p[axis] = before
        this.flight.contact(this, axis, Math.sign(this.v[axis]), move, input)
        if (!lastWall) this.airborne = 0
        this.v[axis] = 0
      }
    }
    clearBins(this.p)
    this.road.resolve(this, dt)
    if (this.anchor) this.flight.pendulum.commit(this.p, this.anchor, this.v)
    if (this.grounded) {
      const r = this.road.previous
      this.stride += cadence(Math.hypot(this.p.x - r.x, this.p.z - r.z) / dt) * dt * Math.PI * 2
    }
    const floor = this.road.onRoof ? this.p.y : this.floor()
    this.grounded =
      this.p.y <= floor + (this.grounded && this.v.y <= 0 && floor > 3 ? 0.062 : 0.001) && !this.onWall
    if (this.grounded) {
      if (this.airborne > 0.14 && this.v.y < -3) this.landing = clamp(-this.v.y / 24, 0.38, 1)
      this.flight.land()
      this.p.y = floor
      this.v.y = 0
      this.jumps = 0
      this.airborne = 0
      if (inRiver(this.p.x) && !onBridge(this.p.z)) {
        this.v.y = 29
        this.v.addScaledVector(this.forward(), 9)
        this.grounded = false
        this.message('River boost', 1.2)
        this.effect('shift', this.p)
      }
    } else this.airborne += dt
    if (this.p.y > 365) {
      this.p.y = 365
      this.v.y = Math.min(0, this.v.y)
    }
    fight.step(this, dt)
    this.pull.step(this, dt)
    for (const fx of this.effects) {
      if (fx.delay > 0) fx.delay -= dt
      else fx.life -= dt * (fx.kind === 'arc' ? 2.3 : fx.kind === 'impact' ? 4.7 : 1.85)
    }
    this.effects = this.effects.filter((fx) => fx.life > 0)
    if (this.outing && this.calls.active) {
      this.calls.step(this, dt)
      return
    }
    if (this.story.active) {
      this.story.step(this, dt)
      return
    }
    if (this.calls.active) {
      this.calls.step(this, dt)
      return
    }
    if (fight.active || this.civilian) return
    if (
      Math.hypot(this.p.x - this.target.x, this.p.z - this.target.z) < 18 &&
      Math.abs(this.p.y - this.target.y) < 38
    ) {
      this.effect('gate', this.target)
      this.health = Math.min(100, this.health + 22)
      this.energy = 100
      this.targetIndex++
      if (input.swing) this.guide = 2.8
      if (this.targetIndex === route.length) {
        this.laps++
        const time = this.time - this.lapStart
        if (!this.best || this.best > time) this.best = time
        this.message('Relay complete  ·  ' + time.toFixed(1) + ' s', 4)
        this.targetIndex = 0
        this.lapStart = this.time
      } else this.message('Beacon ' + this.targetIndex + ' / ' + route.length + ' activated')
      this.deploy()
    }
  }
}
