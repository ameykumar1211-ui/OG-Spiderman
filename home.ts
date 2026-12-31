import { Vector3 as V } from 'three'
import { clamp } from './layout.ts'
import type { Game } from './game.ts'

// The flat sits on the top floor of the south-west corner building in Midtown.
export const flat = new V(-462, 48, 462.15)
export const lobby = new V(-465.55, 0, 456.42)
export const door = flat.clone().add(new V(-3.58, 0, -3.57))
export const aunt = flat.clone().add(new V(2.32, 0, -1.72))
export const arrival = flat.clone().add(new V(0.1, 0, 1.58))
export const fixtures = [
  [-4.32, 1.18, 0.62, 1.63],
  [-2.47, 1.14, 0.54, 1.04],
  [4.62, -1.85, 0.46, 2.05],
  [2.94, -3.44, 1.44, 0.38],
  [2.47, -0.65, 0.95, 0.43],
  [4.5, 2.33, 0.62, 1.54],
  [-0.53, 3.54, 1.64, 0.34],
  [-4.63, -2.54, 0.27, 0.65],
]
export function homePosition(g: Game, back = false) {
  g.teleport(back ? door.clone().add(new V(0, 0, 0.94)) : arrival)
  g.inside = true
  g.story.life.zone = 'flat'
  g.story.life.june = new JuneRoutine()
  g.grounded = true
  g.civilian = true
  g.hero = 0
  g.suits[0] = 6
  g.drones = []
  g.noticeTime = 0
  g.yaw = g.facing = back ? 2.18 : Math.atan2(door.x - g.p.x, g.p.z - door.z)
  g.pitch = 0.16
}
export function doorway(g: Game) {
  if (g.inside) {
    g.teleport(lobby.clone().add(new V(0, 0, -2.6)))
    g.drones = []
    g.yaw = g.facing = 0.85
    g.pitch = 0.07
    g.message('Midtown    /    Apartment 14B')
  } else homePosition(g, true)
}
export function moveInside(g: Game, dir: V, dt: number) {
  const { p, v } = g
  const blend = 1 - Math.exp(-15 * dt)
  v.lerp(dir.multiplyScalar(2.45), blend)
  for (const axis of ['x', 'z'] as const) {
    const r = axis === 'x' ? 4.66 : 3.42
    const last = p[axis]
    p[axis] = clamp(last + v[axis] * dt, flat[axis] - r, flat[axis] + r)
    if (
      p.distanceToSquared(g.story.life.june.p) < 0.2 ||
      fixtures.some(
        ([x, z, w, d]) => Math.abs(p.x - flat.x - x) < w + 0.23 && Math.abs(p.z - flat.z - z) < d + 0.23,
      )
    ) {
      p[axis] = last
      v[axis] = 0
    }
  }
  if (v.lengthSq() > 0.015) {
    const delta = Math.atan2(v.x, -v.z) - g.facing
    g.facing += Math.atan2(Math.sin(delta), Math.cos(delta)) * blend
  }
}

// Coordinates are relative to the flat. The narrow passage west of the dining
// table is shared with Peter, so June yields before stepping into his path.
const rounds = [
  [2.32, -1.72, Math.PI, 3.1],
  [3.66, -1.54, -Math.PI / 2, 4.8],
  [3.38, -2.4, 0, 2.3],
  [1.34, -2.75, 0, 3.9],
  [0.47, -2.32, 0, 0],
  [0.55, 0.27, 0, 0],
  [-1.29, 0.74, Math.PI / 2, 3.2],
  [0.55, 0.27, 0, 0],
  [0.55, -1.76, 0, 0],
]
export class JuneRoutine {
  p = aunt.clone()
  yaw = Math.PI
  index = 0
  wait = 0.65
  pace = 0
  cycle = 0
  working = 0
  greeting = false
  step(g: Game, dt: number) {
    const { p } = this
    const distance = p.distanceTo(g.p)
    this.greeting = distance < (this.greeting ? 1.52 : 1.27)
    let [x, z, angle, delay] = rounds[this.index]
    let speed = 0
    if (this.greeting) angle = Math.atan2(p.x - g.p.x, p.z - g.p.z)
    else if (this.wait > 0) this.wait = Math.max(0, this.wait - dt)
    else {
      const dx = flat.x + x - p.x,
        dz = flat.z + z - p.z,
        d = Math.hypot(dx, dz)
      if (d < 0.012) {
        this.index = (this.index + 1) % rounds.length
        ;[x, z, angle, delay] = rounds[this.index]
      } else {
        angle = Math.atan2(-dx, -dz)
        const step = Math.min(
          d,
          dt *
            Math.min(1.05, this.pace + dt * 4, Math.sqrt(6 * d)) *
            clamp(1.5 + Math.cos(angle - this.yaw), 0.28, 1),
        )
        p.x += (dx * step) / d
        p.z += (dz * step) / d
        speed = step / Math.max(0.0001, dt)
        this.cycle += step * 5.03
        if (d - step < 0.012) this.wait = delay
      }
    }
    this.pace = speed || Math.max(0, this.pace - dt * 6)
    this.working += ((this.wait > 0 && !this.greeting ? 1 : 0) - this.working) * (1 - Math.exp(-6 * dt))
    this.yaw += Math.atan2(Math.sin(angle - this.yaw), Math.cos(angle - this.yaw)) * (1 - Math.exp(-7 * dt))
  }
}
