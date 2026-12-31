import { Vector3 as V } from 'three'
import type { Action, Game } from './game.ts'
import { clamp, ground, avenues } from './layout.ts'
import { clearRay } from './flight.ts'

export type Skill = { name: string; icon: string; info: string; cost: number; cooldown: number }
const gadgets: Skill[] = [
  { name: 'Snare', icon: 'snare', info: 'Bind a cluster at the nearest target', cost: 0, cooldown: 7 },
  { name: 'Repulsor', icon: 'burst', info: 'Blast nearby enemies away', cost: 0, cooldown: 6 },
  { name: 'Rebound', icon: 'bounce', info: 'Bounce a stun line between targets', cost: 0, cooldown: 8 },
]
export const skills: Skill[][] = [
  [
    {
      name: 'Steel pinions',
      icon: 'arms',
      info: 'Strike with four articulated blades',
      cost: 30,
      cooldown: 4,
    },
    { name: 'Overdrive', icon: 'surge', info: 'Amplify melee and lash out for 7s', cost: 55, cooldown: 15 },
    { name: 'Purify', icon: 'heal', info: 'Heal 35 HP and clear hostile fire', cost: 40, cooldown: 12 },
    ...gadgets,
  ],
  [
    {
      name: 'Chain arc',
      icon: 'bolt',
      info: 'Link up to five targets with lightning',
      cost: 30,
      cooldown: 4,
    },
    { name: 'Thunderfall', icon: 'slam', info: 'Slam down and launch nearby enemies', cost: 45, cooldown: 8 },
    { name: 'Inversion', icon: 'pull', info: 'Pull enemies to you and suspend them', cost: 35, cooldown: 7 },
    ...gadgets,
  ],
]
export type Kind = 'drone' | 'guard' | 'heavy'
import type { Boss } from './story.ts'
export class Enemy {
  name?: Boss
  pos: V
  home: V
  vel = new V()
  kind: Kind
  hp: number
  max: number
  next: number
  hit = 0
  stun = 0
  tell = 0
  orbit: number
  attack = 0
  bind = 0
  pinned = false
  air = 0
  constructor(kind: Kind, pos: V, index = 0) {
    this.pos = pos.clone()
    this.home = pos.clone()
    this.kind = kind
    this.hp = this.max = kind === 'drone' ? 28 : kind === 'heavy' ? 150 : 86
    this.next = 1.2 + index * 0.64
    this.orbit = index * 2.094
  }
  get heavy() {
    return this.kind === 'heavy'
  }
  get drone() {
    return this.kind === 'drone'
  }
}
const up = new V(0, 1, 0)
export const deck = avenues[0]
const distance = (g: Game, d: Enemy) => g.p.distanceTo(d.pos)
const chest = (p: V) => p.clone().addScaledVector(up, 1.15)
const flat = (a: V, b: V) => {
  const d = a.clone().sub(b)
  d.y = 0
  return d.normalize()
}
export type Attack = 'strike' | 'uppercut' | 'finish'
export class Fight {
  center = deck.clone()
  focus = 0
  combo = 0
  comboTime = 0
  chain = 0
  chainTime = 0
  dodge = 0
  dodgeLock = 0
  parry = 0
  parryLock = 0
  slow = 0
  impact = 0
  surge = 0
  webLock = 0
  webPose = 0
  pinions = 0
  slam = 0
  lash = 0
  rebounds: { target: Enemy; from: V; delay: number }[] = []
  wheel = false
  selected = 0
  cooling = Array(9).fill(0) as number[]
  wave = 0
  nextWave = 0
  victory = false
  lock: Enemy | null = null
  target: Enemy | null = null
  warning: Enemy | null = null
  incoming = Infinity
  attack: Attack | null = null
  queued: Attack | null = null
  elapsed = 0
  duration = 0
  connected = false
  danger = false
  move = new V()
  dodgeSide = 1
  get active() {
    return this.wave > 0
  }
  get slowFactor() {
    return this.wheel ? 0.06 : this.impact > 0 ? 0.1 : this.slow > 0 ? 0.28 : 1
  }
  earn(n: number) {
    this.focus = Math.min(100, this.focus + n)
  }
  start(g: Game) {
    if (this.active) {
      g.restart()
      return
    }
    g.teleport(deck.clone().add(new V(0, 0, 6)))
    g.facing = g.yaw = 0
    g.pitch = 0.18
    g.lapStart = -1
    g.drones = []
    g.fight.beginWave(g)
  }
  private beginWave(g: Game) {
    this.wave++
    this.nextWave = 0
    this.lock = this.target = null
    g.health = Math.min(100, g.health + 25)
    g.energy = 100
    const positions = [
      [-1, -1],
      [4, -4],
      [-6, -6],
      [6, -8],
      [-3, -10],
    ]
    g.drones = positions.slice(0, 2 + this.wave).map(([x, z], i) => {
      const kind = i === 1 || (this.wave === 3 && i === 3) ? 'heavy' : 'guard'
      return new Enemy(kind, deck.clone().add(new V(x, 0, z)), i)
    })
    this.target = g.drones[0]
    this.danger = true
    g.message('Street trial  ·  Wave ' + this.wave + ' / 3', 1.55)
  }
  private targets(g: Game, range: number) {
    const origin = chest(g.p)
    return g.drones
      .filter((d) => d.hp > 0 && distance(g, d) <= range && clearRay(origin, chest(d.pos)))
      .sort((a, b) => distance(g, a) - distance(g, b))
  }
  private select(g: Game, range: number) {
    const candidates = this.targets(g, range)
    if (this.lock && candidates.includes(this.lock) && this.comboTime > 0 && this.move.lengthSq() < 0.06)
      return this.lock
    const f = this.move.lengthSq() > 0.06 ? this.move : g.forward()
    return candidates.find((d) => flat(d.pos, g.p).dot(f) > 0.08) ?? candidates[0] ?? null
  }
  hit(g: Game, d: Enemy, damage: number, force = 0, lift = 0, stun = 0.38, count = true) {
    if (!d.hp) return
    if (d.name) {
      stun *= 0.45
      force *= 0.5
    }
    if (g.story.siege) {
      g.story.siege.impact(g, d, damage)
      lift *= 0.46
      force *= 0.34
    } else d.hp = Math.max(0, d.hp - damage)
    d.hit = 0.14
    if (!d.heavy || d.tell <= 0 || stun >= 0.7 || !d.hp) {
      d.tell = 0
      d.stun = Math.max(d.stun, stun)
      d.next = Math.max(d.next, 0.65)
      if (force) d.vel.copy(flat(d.pos, g.p)).multiplyScalar(force)
      if (lift) {
        d.vel.y = lift
        d.air = 0.28
      }
    }
    if (count) {
      this.combo++
      this.comboTime = 2.8
      this.earn(d.hp ? 10 : 14)
    }
    g.effect(d.hp ? 'impact' : 'hit', chest(d.pos))
    if (!d.hp) {
      g.hits++
      g.energy = Math.min(100, g.energy + 8)
    }
  }
  private begin(g: Game, kind: Attack) {
    if (this.attack) {
      if (this.attack !== 'finish' && kind !== 'finish') this.queued = kind
      return
    }
    if (kind === 'finish' && this.focus < 100) {
      g.message('Build 100 focus', 0.7)
      return
    }
    const chosen = this.select(
      g,
      g.civilian ? 4.6 : g.story.siege?.direct && g.drones[0]?.bind ? 32 : kind === 'finish' ? 16 : 12,
    )
    if (kind === 'finish' && !chosen) {
      g.message('Move closer', 0.7)
      return
    }
    if (kind === 'finish') {
      this.focus = 0
      g.invulnerable = 1.2
      this.slow = 0.38
      g.message('Focus finisher', 1.2)
    }
    if (g.hero) g.special = 0
    g.flight.cut()
    g.flight.lock = 0.22
    this.attack = kind
    this.lock = chosen
    this.chain = kind === 'strike' ? (this.chainTime > 0 ? (this.chain % 4) + 1 : 1) : 0
    this.chainTime = 0.85
    this.elapsed = 0
    this.connected = false
    this.duration = kind === 'finish' ? 0.76 : kind === 'uppercut' ? 0.39 : this.chain === 4 ? 0.38 : 0.255
    if (this.surge && kind === 'strike') this.duration *= 0.74
    if (chosen) {
      const toward = flat(chosen.pos, g.p)
      g.facing = Math.atan2(toward.x, -toward.z)
      g.v.x = g.v.z = 0
      if (Math.abs(chosen.pos.y - g.p.y) > 1.3) g.v.y = 0
    }
  }
  private animateAttack(g: Game, dt: number) {
    if (!this.attack) return
    const d = this.lock,
      kind = this.attack
    this.elapsed += dt
    const fraction = this.elapsed / this.duration
    if (d?.hp && !this.connected) {
      const offset = d.pos.clone().sub(g.p)
      const yieldPoint = kind === 'finish' ? 1.55 : 1.27
      const length = offset.length()
      if (length > yieldPoint) {
        const f = Math.min(
          length - yieldPoint,
          dt * (g.civilian ? 24 : g.story.siege?.direct && d.bind ? 310 : 93),
        )
        const end = g.p.clone().addScaledVector(offset, f / length)
        if (ground(end.x, end.z, 0.18) < end.y + 0.42) g.p.copy(end)
      }
      if (fraction >= (kind === 'finish' ? 0.55 : 0.45)) {
        this.connected = true
        if (distance(g, d) < 3.7) {
          const launch = kind === 'uppercut',
            finish = kind === 'finish',
            ender = this.chain === 4
          const juggle = !launch && !finish && !ender && (d.air > 0 || g.p.y > ground(g.p.x, g.p.z) + 1.2)
          const damage = finish
            ? d.name
              ? 116
              : d.max
            : (launch ? 19 : ender ? 35 : 16) * (this.surge ? 1.7 : 1)
          this.hit(
            g,
            d,
            damage,
            finish ? 0 : ender ? 19 : 1,
            launch ? 14 : juggle ? 6 : ender ? 7 : 0,
            launch ? 0.94 : 0.42,
            !finish,
          )
          if (launch || juggle) {
            g.v.y = launch ? 13.8 : 5.6
            g.grounded = false
            d.air = 0.58
            d.stun = 0.66
            g.message(launch ? 'Launcher' : 'Air chain  ×' + this.combo, 0.62)
          }
          if (finish) {
            g.effect('nova', chest(d.pos))
            g.health = Math.min(100, g.health + 20)
            this.slow = 0.63
          }
          this.impact = finish ? 0.08 : ender ? 0.055 : 0.024
        }
      }
    }
    if (fraction >= 1) {
      this.attack = null
      const queued = this.queued
      this.queued = null
      if (queued) this.begin(g, queued)
    }
  }
  private evade(g: Game, parry: boolean) {
    if (this.attack === 'finish' || (parry ? this.parryLock : this.dodgeLock) > 0) return
    this.queued = this.attack = null
    if (parry) {
      this.parry = 0.29
      this.parryLock = 0.66
      return
    }
    this.dodge = 0.32
    this.dodgeLock = 0.54
    g.invulnerable = 0.4
    const f = g.forward()
    const right = new V(-f.z, 0, f.x)
    const dir = this.move.lengthSq() > 0.03 ? this.move.clone().normalize() : right
    this.dodgeSide = dir.dot(right) < 0 ? -1 : 1
    g.flight.cut()
    g.flight.lock = 0.34
    g.v.x = dir.x * 18
    g.v.z = dir.z * 18
    g.effect('evade', g.p)
    if (this.incoming <= 0.205) {
      this.slow = 1.25
      this.earn(27)
      g.invulnerable = 0.52
      g.message('Perfect dodge', 0.76)
      if (this.warning) {
        this.warning.stun = 1.1
        this.warning.tell = 0
        this.warning.next = 1
      }
    }
  }
  coolIndex(g: Game, i: number) {
    return i < 3 ? i + 3 * g.hero : i + 3
  }
  cast(g: Game, i: number) {
    const skill = skills[g.hero][i],
      key = this.coolIndex(g, i)
    if (!skill || this.attack === 'finish') return
    if (this.cooling[key] > 0 || g.energy < skill.cost) {
      g.message(this.cooling[key] > 0 ? 'Recharging' : 'Low energy', 0.72)
      return
    }
    const group = this.targets(g, 30)
    const first = group[0]
    if (!first && (i === 3 || i === 5 || (i === 0 && g.hero === 1))) {
      g.message('No target in range', 0.88)
      return
    }
    this.cooling[key] = skill.cooldown
    g.energy -= skill.cost
    g.message(skill.name, 1)
    g.cast = 0.39
    if (g.hero) g.special = 0
    if (i === 3) {
      const center = first.pos.clone()
      center.y += 0.7
      for (const d of group) {
        if (d.pos.distanceTo(center) > 18) continue
        g.effect('web', chest(d.pos), center)
        this.hit(g, d, 10, 0, 0, 2.8)
        d.bind = 2.8
        d.vel.copy(center).sub(d.pos).multiplyScalar(4)
      }
    } else if (i === 4) {
      g.effect('blast', g.p)
      for (const d of group) if (distance(g, d) < 17) this.hit(g, d, 26, 37, 7, 0.9)
      g.bolts = g.bolts.filter((b) => b.pos.distanceTo(g.p) > 17)
    } else if (i === 5 || (g.hero === 1 && i === 0)) {
      const rebound = i === 5
      const available = g.drones.filter((d) => d.hp > 0)
      let last = chest(g.p)
      for (let j = 0; j < (rebound ? 4 : 5); j++) {
        const next = available
          .filter((d) => chest(d.pos).distanceTo(last) < (j ? 21 : 30) && clearRay(last, chest(d.pos)))
          .sort((a, b) => a.pos.distanceTo(last) - b.pos.distanceTo(last))[0]
        if (!next) break
        const to = chest(next.pos)
        if (rebound) this.rebounds.push({ target: next, from: last, delay: j * 0.115 })
        else {
          g.effect('arc', last, to)
          this.hit(g, next, 49 - j * 4, 3, 0, 1.05)
        }
        available.splice(available.indexOf(next), 1)
        last = to
      }
    } else if (g.hero === 0) {
      if (i === 0) {
        this.pinions = 1.1
        for (const d of group.slice(0, 4))
          if (distance(g, d) < 13) {
            g.effect('blade', chest(g.p), chest(d.pos))
            this.hit(g, d, 48, 10, 8, 1)
          }
      } else if (i === 1) {
        this.surge = 7
        this.lash = 0
        g.effect('nova', g.p)
      } else {
        g.health = Math.min(100, g.health + 35)
        g.invulnerable = 1.6
        g.bolts = []
        g.effect('purify', g.p)
        for (const d of group) if (distance(g, d) < 19) this.hit(g, d, 32, 14, 4, 1.8)
      }
    } else if (i === 1) {
      g.flight.cut()
      this.slam = 0.83
      g.invulnerable = 0.95
      g.v.set(0, g.grounded ? 9 : -67, 0)
      g.grounded = false
    } else {
      g.effect('pull', g.p)
      for (const d of group) {
        g.effect('arc', chest(d.pos), chest(g.p))
        this.hit(g, d, 24, 0, 9, 1.8)
        const vel = flat(g.p, d.pos).multiplyScalar(Math.max(0, distance(g, d) - 2.3) * 4)
        d.vel.x = vel.x
        d.vel.z = vel.z
        d.air = 0.63
      }
    }
  }
  private web(g: Game) {
    const siege = g.story.siege
    if (siege?.stranded) {
      if (g.p.distanceTo(siege.stranded) > 19) {
        g.message('Get within 19 m of the citizen')
        return
      }
      g.effect('web', chest(g.p), chest(siege.stranded))
      this.webPose = 0.36
      siege.evacuate(g)
      return
    }
    if (g.flight.wallPoint) {
      const enemy = this.select(g, 32)
      if (!enemy || g.forward().dot(flat(enemy.pos, g.p)) < 0.63 || g.pitch < -0.3) {
        if (g.flight.attach(g)) return
      }
    }
    if (this.webLock > 0) {
      g.message('Web refill   /   ' + Math.ceil(this.webLock) + 's', 0.75)
      return
    }
    const d = this.select(g, 32)
    if (!d) {
      g.message('No target in reach', 0.65)
      return
    }
    this.webLock = 6
    this.webPose = 0.38
    g.facing = Math.atan2(d.pos.x - g.p.x, g.p.z - d.pos.z)
    g.effect('web', chest(g.p), chest(d.pos))
    d.vel.set(0, 0, 0)
    d.tell = d.attack = d.air = 0
    if (!d.drone) d.pos.y = ground(d.pos.x, d.pos.z)
    d.pinned = true
    d.bind = 4
    d.stun = 4
    this.earn(15)
    if (g.story.stage?.task === 'theft' || g.outing) {
      d.hp = 0
      g.hits++
    } else {
      if (siege?.monster === 'Pitch') {
        siege.nextAttack = Math.max(siege.nextAttack, 5.45)
        g.story.hazards = g.story.hazards.filter((h) => h.source !== 'Pitch')
        g.effect('purify', d.pos)
      }
      this.hit(g, d, siege ? 64 : 22, 0, 0, 4)
      g.message('Webbed   /   Strike now', 1.26)
    }
  }
  act(g: Game, a: Action) {
    if (a === 'web') {
      this.web(g)
      return
    }
    if (a === 'trial') {
      this.start(g)
      return
    }
    if (a === 'wheel') {
      this.wheel = !this.wheel
      this.selected = 0
      return
    }
    if (a.startsWith('slot')) {
      this.wheel = false
      this.cast(g, Number(a.slice(-1)))
      return
    }
    if (a === 'parry' || a === 'dodge') this.evade(g, a === 'parry')
    if (a === 'strike' || a === 'uppercut' || a === 'finish') this.begin(g, a)
  }
  damage(g: Game, amount: number) {
    if (g.invulnerable > 0 || g.cloak) return
    if (g.story.siege) amount = Math.ceil(amount * 0.58)
    g.health = Math.max(0, g.health - amount)
    this.combo = this.comboTime = 0
    g.invulnerable = 0.64
    g.effect('hit', g.p)
  }
  private guard(g: Game, d: Enemy, i: number, dt: number) {
    const mobile = !!g.story.siege?.direct
    const previous = d.pos.clone()
    if (mobile && g.story.siege?.stranded) {
      d.tell = 0
      return
    }

    const dist = distance(g, d)
    if (d.tell > 0) {
      d.tell -= dt
      if (d.tell <= 0) {
        d.next = 1.75 + i * 0.23
        d.attack = 0.33
        if (dist < (d.heavy ? 4.9 : 3.65) && !g.cloak) {
          if (this.parry > 0) {
            this.hit(g, d, d.heavy ? 46 : 18, 12, 5, 2.1)
            this.earn(23)
            this.slow = 0.65
            d.attack = 0
            g.invulnerable = 0.35
            g.effect('nova', g.p)
            g.message(d.heavy ? 'Heavy parry' : 'Parry', 0.8)
          } else this.damage(g, d.heavy ? 28 : 12)
        }
      }
    } else if (d.stun <= 0 && d.air <= 0 && d.attack <= 0 && !g.cloak) {
      d.next -= dt
      if (
        dist < (d.heavy ? 3.6 : 2.6) &&
        d.next <= 0 &&
        !g.drones.some((other) => other.hp && other.tell > 0.2)
      ) {
        d.tell = d.heavy ? 1.04 : 0.73
      } else {
        const dir = flat(g.p, d.pos)
        const speed =
          mobile && dist > 6
            ? Math.min(44, 9 + dist * 0.63)
            : dist > (d.heavy ? 2.65 : 1.95)
              ? d.heavy
                ? 2.7
                : 4.6
              : dist < 1.35
                ? -2
                : 0
        d.pos.addScaledVector(dir, dt * speed)
        if (dist > 3.3) d.pos.addScaledVector(new V(-dir.z, 0, dir.x), dt * Math.sin(i * 3 + g.time) * 1.15)
      }
    }
    for (const other of g.drones) {
      if (other === d || !other.hp) continue
      const gap = d.pos.distanceTo(other.pos)
      if (gap < 1.5) d.pos.addScaledVector(flat(d.pos, other.pos), (1.5 - gap) * dt * 6)
    }
    if (g.story.siege && !mobile) {
      d.pos.x = clamp(d.pos.x, this.center.x - 19, this.center.x + 19)
      d.pos.z = clamp(d.pos.z, this.center.z - 19, this.center.z + 19)
    }
    // Chase along streets and over roofs without moving the player back to the starting street.
    const next = ground(d.pos.x, d.pos.z, 0.17)
    if (next > d.pos.y + 0.5) {
      d.pos.x = previous.x
      d.pos.z = previous.z
      if (mobile) {
        d.pos.y = Math.min(next, d.pos.y + dt * 29)
        d.vel.set(0, 0, 0)
        d.air = 0
        return
      } else if (d.name) d.vel.y = Math.max(d.vel.y, 12)
      else d.vel.set(0, 0, 0)
    }
    const floor = Math.max(0, ground(d.pos.x, d.pos.z, 0.17))
    if (mobile && d.air <= 0 && d.stun <= 0) {
      d.pos.y = Math.max(floor, d.pos.y + clamp(Math.max(g.p.y, floor) - d.pos.y, -26 * dt, 22 * dt))

      d.vel.y = 0
      return
    }
    d.vel.y -= dt * 25
    d.pos.y += d.vel.y * dt
    if (d.pos.y <= floor) {
      d.pos.y = floor
      d.vel.y = 0
      d.air = 0
    } else d.air = Math.max(0.01, d.air)
  }
  private patrol(g: Game, d: Enemy, current: boolean, dt: number) {
    const a = g.time * 0.52 + d.orbit
    if (d.stun > 0 || d.air > 0) {
      d.pos.y += d.vel.y * dt
      d.vel.y -= dt * 18
      d.pos.y = Math.max(ground(d.pos.x, d.pos.z) + 1.3, d.pos.y)
      return
    }
    if (current) {
      d.home.copy(g.target).add(new V(Math.cos(a) * 17, Math.sin(a * 2) * 5, Math.sin(a) * 17))
      d.pos.lerp(d.home, 1 - Math.exp(-7 * dt))
    } else {
      d.pos.addScaledVector(g.p.clone().sub(d.pos).normalize(), dt * 12)
      if (distance(g, d) > 125) {
        d.hp = 0
        return
      }
    }
    if (distance(g, d) > 65 || g.cloak) return
    d.next -= dt
    if (d.next <= 0) {
      g.bolts.push({
        pos: d.pos.clone(),
        velocity: g.p.clone().addScaledVector(g.v, 0.25).sub(d.pos).normalize().multiplyScalar(34),
        life: 2.4,
      })
      d.next = 2.5
    }
  }
  step(g: Game, dt: number) {
    for (const key of [
      'comboTime',
      'chainTime',
      'dodge',
      'dodgeLock',
      'parry',
      'parryLock',
      'webLock',
      'webPose',
      'surge',
      'pinions',
      'lash',
    ] as const)
      this[key] = Math.max(0, this[key] - dt)
    if (!this.comboTime) this.combo = 0
    for (let i = 0; i < this.cooling.length; i++) this.cooling[i] = Math.max(0, this.cooling[i] - dt)
    this.animateAttack(g, dt)
    for (const bounce of this.rebounds) {
      bounce.delay -= dt
      if (bounce.delay > 0 || !bounce.target.hp) continue
      const d = bounce.target
      g.effect('web', bounce.from, chest(d.pos))
      this.hit(g, d, 17, 3, 5, 2.1)
      d.bind = 2.1
    }
    this.rebounds = this.rebounds.filter((b) => b.delay > 0)
    if (this.slam > 0) {
      this.slam -= dt
      if (this.slam < 0.58) g.v.y = -70
      if (g.grounded || this.slam <= 0) {
        this.slam = 0
        g.effect('nova', g.p)
        for (const d of this.targets(g, 20)) {
          g.effect('arc', g.p, chest(d.pos))
          this.hit(g, d, 61, 15, 14, 1.3)
        }
      }
    }
    this.incoming = Infinity
    this.warning = null
    let nearby = false
    const lash = this.surge > 0 && !this.lash
    if (lash) this.lash = 0.84
    for (const [i, d] of g.drones.entries()) {
      if (!d.hp) continue
      for (const key of ['hit', 'stun', 'air', 'attack', 'bind'] as const) d[key] = Math.max(0, d[key] - dt)
      if (!d.bind) d.pinned = false
      if (d.pinned) {
        d.vel.set(0, 0, 0)
        d.tell = d.attack = 0
        d.stun = Math.max(d.stun, d.bind)
      }
      d.pos.x += d.vel.x * dt
      d.pos.z += d.vel.z * dt
      d.vel.x *= Math.exp(-4 * dt)
      d.vel.z *= Math.exp(-4 * dt)
      if (!d.pinned) {
        if (d.drone) this.patrol(g, d, i >= g.drones.length - 3, dt)
        else this.guard(g, d, i, dt)
      }
      const dist = distance(g, d)
      if (dist < 25) nearby = true
      if (d.tell > 0 && d.tell < this.incoming && dist < (d.heavy ? 5 : 4)) {
        this.incoming = d.tell
        this.warning = d
      }
      if ((lash && dist < 10) || (g.special > 0 && !g.hero && dist < 39 && d.next <= 2.5 && d.stun <= 0)) {
        this.hit(g, d, lash ? 13 : 31, 3, 0, 0.7)
        g.effect('web', chest(g.p), chest(d.pos))
      }
    }
    for (const b of g.bolts) {
      b.pos.addScaledVector(b.velocity, dt)
      b.life -= dt
      const to = g.p.clone().sub(b.pos),
        speed = b.velocity.length()
      const t = to.dot(b.velocity) / Math.max(0.1, speed * speed)
      if (t > 0 && t < this.incoming && to.clone().addScaledVector(b.velocity, -t).length() < 2.5) {
        this.incoming = Math.max(0.001, t - 2.45 / speed)
        this.warning = null
      }
      if (to.length() < 2.45) {
        this.damage(g, 14)
        b.life = 0
      }
    }
    g.bolts = g.bolts.filter((b) => b.life > 0)
    this.danger = this.active || nearby || this.incoming < 0.9
    this.target = this.danger ? this.select(g, 24) : null
    if (g.story.active) return
    if (!g.health) {
      g.restart()
      g.message('Recovered in Midtown')
      return
    }
    if (!this.active) return
    if (!g.drones.some((d) => d.hp > 0) && !this.victory) {
      if (this.wave === 3) {
        this.victory = true
        g.message('Street cleared', 4)
      } else if (!this.nextWave) this.nextWave = 2.1
      else {
        this.nextWave -= dt
        if (this.nextWave <= 0) this.beginWave(g)
      }
    }
  }
}
