import { Vector3 as V, CurvePath, LineCurve3, QuadraticBezierCurve3 } from 'three'
import { clearRay } from './flight.ts'
import type { Game } from './game.ts'
import { ground, nearbyBlocks } from './layout.ts'

// Calls are optional. Only the first completion of each changes public trust.
export const bulletins = [
  {
    title: 'Runaway taxi',
    place: 'Midtown',
    summary: 'Catch the cab and web its brakes.',
    headline: 'Three strands stop a runaway taxi',
    report:
      'A driver and two passengers walked away after Spider-Man slowed a taxi with a broken brake line.',
  },
  {
    title: 'Above the smoke',
    place: 'West 28th',
    summary: 'Web three people off a fire escape.',
    headline: 'All three residents safe',
    report:
      'A fire closed both stairwells. A web line from the fire escape got everyone down before the ladder truck arrived.',
  },
  {
    title: 'Blackout',
    place: 'The rooftops',
    summary: 'Reconnect four rooftop transmitters.',
    headline: 'A neighborhood gets its signal back',
    report:
      'The rooftop transmitters are online again. Dispatchers say the first call through was a thank-you from the clinic.',
  },
]
export const ledges = [new V(-266, 7.4, 298.18), new V(-252, 14.6, 298.18), new V(-238, 23, 298.18)]
export const towers = [
  [-337, 337],
  [-383, 311],
  [-311, 193],
  [-266, 310],
].map(([x, z]) => new V(x, ground(x, z) + 2.9, z))
// Pick only real roof corners with a clear line and room to perch near each radio.
const cornersByTower = towers.map((p) => {
  const roof = nearbyBlocks(p.x, p.z, 0).find(
    (b) => Math.abs(p.x - b.x) < b.w / 2 && Math.abs(p.z - b.z) < b.d / 2,
  )!
  const points: V[] = []
  for (const sx of [1, -1])
    for (const sz of [1, -1]) {
      const v = new V(roof.x + (sx * roof.w) / 2, roof.h, roof.z + (sz * roof.d) / 2)
      if (v.distanceTo(p) < 17.9 && ground(v.x, v.z, 0.19) <= roof.h) points.push(v)
    }
  return points
})
const starts = [new V(-433, 0, 444), new V(-265, 0, 277), new V(-274, ground(-274, 324), 324)]
const street = (x: number, z: number) => new V(x, 0.84, z)
const path = new CurvePath<V>()
const corners = [street(-430, 434), street(-430, 218), street(-214, 218), street(-214, 434)]
for (let i = 0; i < 4; i++) {
  const here = corners[i],
    next = corners[(i + 1) % 4],
    prev = corners[(i + 3) % 4]
  const exit = here.clone().lerp(next, 0.041)
  path.add(new QuadraticBezierCurve3(here.clone().lerp(prev, 0.041), here, exit))
  path.add(new LineCurve3(exit, next.clone().lerp(here, 0.041)))
}
const length = path.getLength()
const key = 'skyline.city.calls.1'
export class CityCalls {
  id = -1
  count = 0
  distance = 0
  speed = 0
  angle = Math.PI
  cooldown = 0
  win = 0
  completed = 0
  last = -1
  point = new V()
  evacuations: { from: V; to: V; age: number }[] = []
  constructor() {
    try {
      const data = JSON.parse(localStorage.getItem(key) ?? '{}')
      this.completed = (data.completed | 0) & 7
      if (bulletins[data.last]) this.last = data.last
    } catch {}
  }
  get active() {
    return this.id >= 0
  }
  get rating() {
    return bulletins.reduce((n, _, i) => n + ((this.completed >> i) & 1) * 7, 0)
  }
  get range() {
    return [36, 26, 18][this.id]
  }
  get total() {
    return this.id === 2 ? 4 : 3
  }
  get title() {
    return bulletins[this.id]?.title
  }
  get prompt() {
    return this.win
      ? 'Area secure'
      : this.cooldown > 0.01
        ? 'Web recharging'
        : ['Web brakes', 'Rescue', 'Connect relay'][this.id]
  }
  get objective() {
    const instructions = [
      'Follow the taxi • use Web',
      'Aim for the fire escape • use Web',
      'Reach the roof • use Web',
    ]
    return this.win ? 'Call complete' : instructions[this.id] + '   ' + this.count + '/' + this.total
  }
  stop() {
    this.id = -1
    this.evacuations = []
    this.win = this.cooldown = this.count = 0
  }
  start(g: Game, id: number) {
    if (
      !bulletins[id] ||
      (g.story.active && !(g.outing && g.story.life.beat === 'duty')) ||
      g.inside ||
      g.fight.active
    )
      return
    g.teleport(starts[id])
    g.civilian = false
    g.drones = []
    g.story.modal = ''
    this.id = id
    // Let the cab accelerate out of the intersection so a touch player can read the prompt.
    this.distance = 12
    this.speed = 2.25
    this.target()
    g.story.life.face(g, this.point)
    g.pitch = [0.095, -0.23, 0.477][id]
    g.message(bulletins[id].summary, 2.8)
  }
  target() {
    if (this.id === 0) {
      const u = this.distance / length
      path.getPoint(u, this.point)
      const f = path.getTangent(u)
      this.angle = Math.atan2(f.x, f.z)
    } else this.point.copy(this.id === 1 ? ledges[this.count] : towers[this.count])
  }
  inReach(g: Game) {
    return (
      this.active &&
      !this.win &&
      !(this.id === 2 && g.flight.zip) &&
      g.distance <= this.range &&
      clearRay(g.p.clone().add(new V(0, 1.42, 0)), this.point)
    )
  }
  approach(g: Game) {
    if (this.id !== 2 || this.win || g.flight.zip || this.inReach(g)) return null
    let ledge: V | null = null
    let best = 185
    for (const v of cornersByTower[this.count]) {
      const d = v.distanceTo(g.p)
      if (d < best && d > 2 && clearRay(g.p.clone().add(new V(0, 0.08, 0)), v)) {
        best = d
        ledge = v
      }
    }
    return ledge
  }
  web(g: Game) {
    if (!this.inReach(g)) return false
    if (this.cooldown) return true
    const from = g.p.clone().add(new V(0, 1.38, 0))
    g.fight.webPose = 0.46
    g.facing = Math.atan2(this.point.x - from.x, from.z - this.point.z)
    g.effect('web', from, this.point)
    g.effect(this.id === 2 ? 'arc' : 'purify', this.point)
    if (this.id === 1) {
      this.evacuations.push({ from: this.point.clone(), to: new V(-266 + this.count * 14, 0, 281), age: 0 })
    }
    this.count++
    if (this.id === 0) this.speed *= 0.8
    this.cooldown = this.id === 0 ? 1.45 : 1.05
    if (this.count === this.total) {
      this.win = 1.8
      g.message(['Brakes secured', 'Everyone is down', 'All four transmitters online'][this.id], 1.7)
    } else {
      this.target()
      if (this.id !== 0) {
        g.yaw = Math.atan2(this.point.x - g.p.x, g.p.z - this.point.z)
        g.pitch = Math.max(
          -0.58,
          Math.min(
            0.5,
            Math.atan2(g.p.y + 1.8 - this.point.y, Math.hypot(g.p.x - this.point.x, g.p.z - this.point.z)),
          ),
        )
      }
    }
    return true
  }
  step(g: Game, dt: number) {
    this.cooldown = Math.max(0, this.cooldown - dt)
    if (this.id === 0) {
      const limit = [15.6, 12, 8, 0][this.count]
      this.speed += Math.max(-10 * dt, Math.min(1.55 * dt, limit - this.speed))
      this.distance = (this.distance + dt * this.speed) % length
      this.target()
    }
    this.evacuations.forEach((e) => (e.age += dt))
    if (!this.win) return
    this.win -= dt
    if (this.win > 0) return
    const entry = bulletins[this.id]
    this.last = this.id
    this.completed |= 1 << this.id
    try {
      localStorage.setItem(key, JSON.stringify({ completed: this.completed, last: this.id }))
    } catch {}
    this.stop()
    g.drones = []
    if(g.story.between){
      g.story.life.award(g,8)
      g.story.endShift(g,entry.headline,entry.report)
      return
    }
    if (g.outing) {
      g.story.life.nextShift(g)
      g.story.life.show(
        g,
        'Next morning   /   ' + g.story.life.clock,
        entry.headline,
        entry.report + ' Check the scanner for the next call.',
      )
      return
    }
    g.deploy()
    g.story.life.show(
      g,
      'Channel 8   /   ' + entry.place,
      entry.headline,
      entry.report + '   •   Public trust ' + this.trust(g) + '%',
    )
  }
  trust(g: Game) {
    return Math.min(100, this.rating + g.story.life.rep)
  }
}
