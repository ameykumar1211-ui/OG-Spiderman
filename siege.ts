import { clearRay } from './flight.ts'
import { Vector3 as V } from 'three'
import { ground, inRiver } from './layout.ts'
import type { Game } from './game.ts'
import type { Enemy } from './combat.ts'

export type Beast = 'Sandman' | 'Pitch' | 'Nautilus'
export const antennaOffsets = [new V(-13, 0, -9), new V(13, 0, -9), new V(0, 0, 13)]
const attackOrders = {
  Sandman: [0, 1, 2, 0, 2, 1],
  Pitch: [1, 2, 0, 1, 0, 2],
  Nautilus: [2, 0, 1, 2, 1, 0],
}

// The monster and its moving melee core share one pool. Every intercepted
// transmission reflects one eighteenth of the attack back at the monster.
export class Siege {
  direct = false
  powerTime = 90
  assist: import('./neighborhood.ts').Neighbor = ''
  lastAid = -1
  supply: V
  spark = 0
  get generatorFight() {
    return this.direct && this.monster === 'Nautilus'
  }
  get powered() {
    return this.generatorFight && !this.defeated
  }
  get generator() {
    return this.powered ? this.supply : null
  }
  // The fixed supply owns the only health pool. The roaming claw can still
  // be staggered, parried or thrown back without killing the powered rig.
  overload(g: Game) {
    const d = this.unit
    if (!this.powered || !d) return false
    const from = g.p.clone().add(new V(0, 1.3, 0)),
      to = this.supply.clone().add(new V(0, 2.13, 0))
    if (g.p.distanceTo(this.supply) > 32 || !clearRay(from, to)) {
      g.message('Find a clear shot within 32 m of the generator')
      return true
    }
    if (g.fight.webLock > 0) return true
    g.fight.webLock = 2.8
    g.effect('web', from, to)
    g.effect('arc', to, from)
    g.effect('impact', to)
    g.facing = Math.atan2(to.x - from.x, from.z - to.z)
    g.fight.webPose = g.cast = 0.42
    this.spark = 0.34
    d.hp = Math.max(0, d.hp - 100)
    if (d.hp) {
      g.fight.earn(9)
      if (d.hp === 600) {
        this.nextAttack = 1
        g.message('Half power • watch for faster arm sweeps', 2)
      }
      return true
    }
    this.count = 18
    d.tell = d.attack = 0
    d.vel.set(0, 0, 0)
    g.story.hazards = []
    g.bolts = []
    g.invulnerable = 5
    g.hits++
    g.effect('blast', to)
    g.effect('nova', d.pos)
    g.message('Power supply destroyed • Nautilus down', 3)
    return true
  }
  unit: Enemy | null = null
  get healthPool() {
    return this.generatorFight
      ? 1200
      : this.monster === 'Sandman'
        ? 5400
        : this.monster === 'Pitch'
          ? 4950
          : 4500
  }
  get hpPct() {
    return this.unit ? Math.ceil((100 * this.unit.hp) / this.unit.max) : 100
  }
  monster: Beast
  nodes: V[]
  network = 100
  // Each phase brings down another corner and traps a citizen.
  escape: { start: V; landing: V; exit: V; age: number } | null = null
  stranded: V | null = null
  evacuated = 0
  wrecks: V[]
  rescueTime = 0
  collapsed = 0
  blastAge = 0
  lastStrike: V
  strike(g: Game, spot: V) {
    this.lastStrike.copy(spot)
    this.blastAge = 0
    g.effect('blast', spot)
    g.effect('impact', spot)
  }
  evacuate(g: Game) {
    if (!this.stranded) return
    const start = this.stranded.clone()
    const landing = start.distanceTo(g.p) > 3.15 ? g.p.clone().lerp(start, 0.13) : start.clone()
    landing.y = this.direct ? ground(landing.x, landing.z) : 0
    const exit = g.fight.center
      .clone()
      .add(new V(landing.x > g.fight.center.x ? 34 : -34, 0, landing.z > g.fight.center.z ? 9 : -9))
    this.escape = { start, landing, exit, age: 0 }
    g.effect('purify', this.stranded)
    this.evacuated++
    this.stranded = null
    g.health = Math.min(100, g.health + 32)
    g.fight.earn(35)
    this.network = Math.min(100, this.network + 10)
    g.message('Citizen safe   /   ' + this.evacuated + ' of 3', 1.65)
    this.nextAttack = 3.7
  }
  rise = 0
  fall = 0
  recoil = 0
  get defeated() {
    return this.count === 18
  }
  count = 0
  missed = 0
  elapsed = 0
  age = 0
  damage = 0
  charge = 0
  nextAttack = 3.6
  volley = 0
  constructor(monster: Beast, center: V, phase = 0) {
    this.monster = monster
    this.nodes = antennaOffsets.map((v) => v.clone().add(center))
    this.count = phase * 6
    this.wrecks = [
      [-6, -14],
      [15, 4],
      [-14, 8],
    ].map(([x, z]) => center.clone().add(new V(x, 0, z)))
    this.supply = center.clone().add(new V(-9, 0, -5))
    this.evacuated = phase
    this.lastStrike = center.clone().add(new V(10, 0, -15))
    this.collapsed = phase * 2
  }
  get phase() {
    return Math.min(2, Math.floor(this.count / 6))
  }
  get target() {
    return attackOrders[this.monster][(this.count + this.missed + this.phase * 2) % 6]
  }
  get pad() {
    return this.nodes[this.target]
  }
  get duration() {
    return 22 - this.phase
  }
  get required() {
    return 220 + 60 * this.phase + (this.monster === 'Nautilus' ? 35 : 0)
  }
  get broken() {
    return this.damage >= this.required
  }
  get ready() {
    return this.charge >= 1
  }
  get remaining() {
    if (this.stranded) return 26 - this.rescueTime
    return (this.ready ? 17 : this.duration) - this.age
  }
  impact(g: Game, d: Enemy, n: number) {
    if (this.direct) {
      if (this.generatorFight) {
        this.recoil = Math.min(0.45, n / 150)
        return
      }
      if (this.stranded) {
        g.message('Rescue first • tap Web', 0.9)
        return
      }
      this.damage += n
      this.recoil = Math.min(0.45, n / 150)
      const previous = this.phase
      const segment = d.max / 3
      // One rescue per phase. A finisher cannot skip the rescue or its checkpoint.
      const floor = (2 - previous) * segment
      d.hp = Math.max(floor + (this.evacuated === previous ? 1 : 0), d.hp - n)
      this.count = Math.floor((18 * (d.max - d.hp)) / d.max)
      if (d.hp === 0) {
        this.count = 18
        this.collapsed = 6
        g.story.hazards = []
        g.bolts = []
        g.invulnerable = 4
        g.effect('nova', d.pos)
        g.message(this.monster + ' down • civilians safe', 2)
      } else if (previous !== this.phase) {
        g.story.checkpoint = this.phase
        g.story.save()
        this.age = 0
        this.damage = 0
        this.nextAttack = 2.8
        this.collapsed = 2 * this.phase
        g.health = 100
        d.bind = d.stun = 0
        g.message('Phase ' + (this.phase + 1) + '   /   Checkpoint saved', 1.6)
      } else if (this.evacuated === previous && d.hp <= floor + segment * 0.72) {
        const spots = [this.wrecks[previous], ...this.wrecks]
        let spot = spots.find((p) => p.distanceTo(g.p) < 21 && p.distanceTo(g.p) > 4)
        if (!spot) {
          for (let i = 0; i < 16; i++) {
            const a = (i * Math.PI) / 8
            const p = g.p.clone().add(new V(6 * Math.sin(a), 0, 6 * Math.cos(a)))
            p.y = ground(p.x, p.z)
            if (Math.abs(p.y - g.p.y) < 6 && !inRiver(p.x) && ground(p.x, p.z, 0.4) === p.y) {
              spot = p
              break
            }
          }
        }
        // If fighting in midair over the river, defer the rescue until a safe landing.
        if (!spot) return
        this.stranded = spot.clone()
        this.rescueTime = 0
        this.collapsed = previous * 2 + 2
        this.strike(g, spot)
        g.story.hazards = []
        g.bolts = []
        d.tell = 0
        g.message('Tap Web to pull the citizen to safety', 2.1)
      }
      return
    }
    const was = this.broken
    this.damage += n
    if (!was && this.broken) {
      g.effect('nova', d.pos)
      g.message('Core cracked   /   Stand in the gold ring', 2)
      g.invulnerable = Math.max(g.invulnerable, 1.4)
      d.stun = 2.6
      d.tell = 0
    } else if (was && this.ready) {
      // Keeping the pressure on repairs damaged network links.
      this.network = Math.min(100, this.network + n * 0.012)
    }
  }
  private special(g: Game, d: Enemy) {
    const s = g.story,
      t = this.volley++,
      a = this.monster
    const add = (p: V, x: number, z: number, r: number, wait: number) => {
      const center = p.clone()
      center.y = this.direct ? ground(center.x, center.z) : s.stage.at.y
      s.hazards.push({ source: a, p: center.add(new V(x, 0, z)), age: 0, r, wait })
    }
    const p = g.p
    if (a === 'Sandman') {
      add(p, 0, 0, 3.4 + 0.42 * this.phase, 1.65)
      for (let i = 0; i <= this.phase; i++) {
        const angle = t + i * 2.094
        add(p, 5 * Math.sin(angle), 5 * Math.cos(angle), 3, 2.04 + i * 0.27)
      }
      if (t % 3 === 2) add(this.direct ? d.pos : this.pad, 0, 0, 4.6, 2.24)
    } else if (a === 'Pitch') {
      const away = (this.direct ? d.pos : this.pad).clone().sub(p).setY(0).normalize()
      for (let i = -1; i < 3; i++) add(p, i * away.x * 3, i * away.z * 3, 2.7, 1.32 + i * 0.18)
      if (t % 2 === 1) {
        g.v.addScaledVector(d.pos.clone().sub(p).normalize(), 11)
        g.effect('pull', p, d.pos)
      }
    } else {
      for (let i = -3; i <= 3; i++) add(p, t % 2 ? i * 3 : 0, t % 2 ? 0 : i * 3, 2.21, 1.5 + i * 0.115)
      if (this.phase && t % 2 === 0) {
        for (let i = -1; i <= 1; i++)
          g.bolts.push({
            pos: d.pos.clone().add(new V(0, 1.2, 0)),
            velocity: p
              .clone()
              .sub(d.pos)
              .normalize()
              .applyAxisAngle(new V(0, 1, 0), 0.42 * i)
              .multiplyScalar(10),
            life: 2.2,
          })
      }
    }
    this.nextAttack = this.powered && d.hp <= 600 ? 3.8 : 5.7 - this.phase * 0.68
  }
  step(g: Game, d: Enemy, dt: number) {
    this.recoil = Math.max(0, this.recoil - dt * 1.6)
    this.elapsed += dt
    if (this.assist === 'Rosa' && g.health > 0 && g.health < 45 && this.lastAid !== this.phase) {
      this.lastAid = this.phase
      g.health = Math.min(100, g.health + 40)
      g.effect('purify', g.p)
      g.message('Rosa • first aid   +40 HP', 2.2)
    }
    if (this.powered) {
      this.powerTime = Math.max(0, this.powerTime - dt)
      if (!this.powerTime) {
        g.story.modal = 'down'
        return true
      }
    }
    this.spark = Math.max(0, this.spark - dt)
    this.blastAge += dt
    if (this.escape) {
      this.escape.age += dt
      if (this.escape.age > 0.54 + this.escape.exit.distanceTo(this.escape.landing) / 5.25) this.escape = null
    }
    if (this.stranded) {
      if (this.direct) {
        d.stun = 0.28
        d.tell = 0
        return false
      }
      this.rescueTime += dt
      if (g.p.distanceTo(this.stranded) < 3.15) this.evacuate(g)
      else if (this.rescueTime >= 26) {
        this.network = Math.max(0, this.network - 25)
        this.rescueTime = 0
        g.message('Rescue blocked   /   Network hit')
        if (!this.network) g.story.modal = 'down'
      }
      return false
    }
    if (this.direct) {
      this.age += dt
      if (this.age >= 1.1 && this.collapsed === this.phase * 2) {
        this.collapsed++
        this.strike(g, d.pos.clone().add(new V(3, 0, -4)))
      }
      if (!d.bind && d.pos.distanceTo(g.p) < 36) this.nextAttack -= dt
      if (this.nextAttack <= 0) this.special(g, d)
      return false
    }
    this.age += dt
    if (this.age >= 1.1 && this.count % 6 === 0 && this.collapsed <= this.phase * 2) {
      this.collapsed = this.phase * 2 + 1
      this.strike(g, g.story.stage.at.clone().add(new V(11, 0, -14)))
    }
    if (!d.bind) this.nextAttack -= dt
    if (this.nextAttack <= 0) this.special(g, d)
    if (this.broken && !this.ready && g.p.distanceTo(this.pad) < 4.5) {
      this.charge = Math.min(1, this.charge + dt * 0.67)
      if (this.ready) {
        g.effect('purify', this.pad)
        g.health = Math.min(100, g.health + 29)
        g.energy = Math.min(100, g.energy + 40)
        g.message('Relay armed   /   Keep striking to repair', 1.7)
      }
    }
    if (this.remaining > 0) return false
    const from = this.pad.clone().add(new V(0, 3.7, 0))
    const to = g.story.stage.at.clone().add(new V(0, 10, -32))
    if (this.ready) {
      this.count++
      this.recoil = 1
      d.hp = d.max - this.count
      g.effect('arc', from, to)
      g.effect('nova', d.pos)
      if (!d.hp) {
        g.hits++
        g.story.hazards = []
        g.bolts = []
        g.message(this.monster + ' defeated   /   Relay secured', 2.45)
        g.invulnerable = 3
        g.effect('blast', to)
        return true
      }
      if (this.count % 6 === 1) {
        this.stranded = this.wrecks[this.phase]
        this.rescueTime = 0
        this.strike(g, this.stranded)
        this.collapsed = 2 + this.phase * 2
        d.stun = Math.max(d.stun, 4)
        g.story.hazards = []
        g.bolts = []
        g.message('Civilian trapped   /   Follow the rescue marker', 2.4)
      } else if (this.count % 6 === 0) {
        g.story.checkpoint = this.phase
        g.story.save()
        this.network = Math.min(100, this.network + 22)
        g.health = 100
        g.message('Phase ' + (this.phase + 1) + '   /   Checkpoint saved', 2)
      } else g.message('Attack reflected   /   ' + this.count + ' of 18', 1.8)
    } else {
      this.missed++
      this.strike(g, from)
      this.network = Math.max(0, this.network - 24 - this.phase * 3)
      g.effect('arc', to, from)
      g.effect('blast', from)
      g.message('Network hit   /   ' + Math.ceil(this.network) + '% left', 2)
      if (!this.network) g.story.modal = 'down'
    }
    this.age = this.damage = this.charge = 0
    this.nextAttack = 2.5
    d.bind = d.tell = d.air = 0
    d.stun = this.stranded ? 4 : 0
    d.vel.set(0, 0, 0)
    d.pos.copy(this.pad).lerp(g.story.stage.at, 0.36)
    d.next = 1.3
    g.effect('shift', d.pos)
    return false
  }
}
