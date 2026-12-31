import { Pendulum } from './pendulum.ts'
import { Vector3 as V, Ray, Box3 } from 'three'
import { clamp, ground, nearbyBlocks } from './layout.ts'
import type { Game, Move } from './game.ts'

const up = new V(0, 1, 0)
export const tunnels = [
  { x: -216, start: 287, end: -610, y: 96, r: 24 },
  { x: -432, start: -1030, end: 664, y: 76, r: 18 },
  { x: -720, start: 1000, end: -1000, y: 105, r: 18 },
  { x: -144, start: 728, end: -422, y: 68, r: 16 },
]
export const tricks = ['Front roll', 'Barrel roll', 'Corkscrew']

// Exact segment / vertical prism intersection. Shrink each footprint by 2 cm
// to let a line graze an edge and terminate on the chosen roof corner.
export function clearRay(from: V, to: V, blocks = nearbyBlocks(from.x, from.z, from.distanceTo(to))) {
  const dx = to.x - from.x,
    dz = to.z - from.z,
    dy = to.y - from.y
  for (const b of blocks) {
    if (Math.min(from.y, to.y) > b.h - 0.02) continue
    const x = b.x - from.x,
      z = b.z - from.z,
      w = b.w / 2 - 0.02,
      d = b.d / 2 - 0.02
    if ((!dx && Math.abs(x) > w) || (!dz && Math.abs(z) > d)) continue
    const ax = dx ? (x - w) / dx : -Infinity,
      bx = dx ? (x + w) / dx : Infinity
    const az = dz ? (z - d) / dz : -Infinity,
      bz = dz ? (z + d) / dz : Infinity
    const lo = Math.max(0, Math.min(ax, bx), Math.min(az, bz)),
      hi = Math.min(1, Math.max(ax, bx), Math.max(az, bz))
    if (lo < hi && from.y + dy * (dy > 0 ? lo : hi) < b.h - 0.02) return false
  }
  return true
}
export function pickCorner(p: V, aim: V, zip = false, pitch = 0, skip: V | null = null, traceEdges = true) {
  const reach = zip ? 185 : 166,
    blocks = nearbyBlocks(p.x, p.z, reach)
  const eye = p.clone().addScaledVector(up, zip ? 0.43 : 1.42)
  let score = Infinity,
    best: V | null = null
  for (const b of blocks) {
    const h = b.h - p.y
    if (!zip && (h < 6 || h > 106)) continue
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const x = b.x + sx * b.w * 0.5,
          z = b.z + sz * b.d * 0.5
        const dx = x - p.x,
          dz = z - p.z
        const forward = dx * aim.x + dz * aim.z
        if (forward < 8) continue
        const lateral = Math.abs(dx * aim.z - dz * aim.x)
        const dist = Math.hypot(dx, dz, h)
        if (dist > reach || lateral > forward * (zip ? 0.72 : 1.06) + 5) continue
        const value = zip
          ? lateral * 1.9 + Math.abs(h + Math.sin(pitch) * dist) * 1.3 + Math.abs(forward - 52) * 0.42
          : Math.abs(forward - 43) * 0.85 + Math.abs(h - 38) * 0.65 + Math.abs(lateral - 14) * 0.89
        if (value >= score) continue
        const point = new V(x, b.h, z)
        if (skip?.equals(point) || !clearRay(eye, point, blocks)) continue
        if (zip && ground(x, z, 0.19) > b.h + 0.01) continue
        score = value
        best = point
      }
  }
  if (best || zip || !traceEdges) return best
  const ray = new Ray(eye, aim.clone().normalize()),
    bounds = new Box3(),
    hit = new V()
  for (const b of blocks) {
    const rise = b.h - eye.y
    if (rise < 6 || rise > 106) continue
    bounds.min.set(b.x - b.w * 0.5, 0, b.z - b.d * 0.5)
    bounds.max.set(b.x + b.w * 0.5, b.h, b.z + b.d * 0.5)
    if (!ray.intersectBox(bounds, hit)) continue
    hit.y = b.h
    const distance = hit.distanceTo(p)
    if (
      distance > reach ||
      distance >= score ||
      (skip && skip.distanceToSquared(hit) < 1) ||
      !clearRay(eye, hit, blocks)
    )
      continue
    best = hit.clone()
    score = distance
  }
  return best
}
export class Flight {
  anchor: V | null = null
  readonly pendulum = new Pendulum()
  private reelSpeed = 0
  rope = 0
  age = 0
  retry = 0
  last: V | null = null
  zip: V | null = null
  zipTime = 0
  perch = 0
  launch = 0
  wings = false
  autoWings = false
  diving = false
  trick = 0
  trickId = 0
  trickChain = 0
  wind = 0
  bank = 0
  wall = new V()
  wallPoint: V | null = null
  normal = new V()
  stuck = false
  grabbing = false
  aimWall(origin: V, dir: V, p: V) {
    this.wallPoint = null
    const ray = new Ray(origin, dir),
      bounds = new Box3(),
      hit = new V()
    let range = 116
    for (const b of nearbyBlocks(p.x, p.z, 135)) {
      bounds.min.set(b.x - b.w / 2, 0, b.z - b.d / 2)
      bounds.max.set(b.x + b.w / 2, b.h, b.z + b.d / 2)
      if (!ray.intersectBox(bounds, hit) || hit.distanceTo(origin) >= range) continue
      range = hit.distanceTo(origin)
      this.wallPoint = null
      if (hit.y < 2 || hit.y > b.h - 0.24 || range < 2) continue
      const x = hit.x - b.x,
        z = hit.z - b.z
      if (Math.abs(Math.abs(x) - b.w / 2) < 0.01) this.normal.set(Math.sign(x), 0, 0)
      else this.normal.set(0, 0, Math.sign(z))
      const dest = hit.clone().addScaledVector(this.normal, 0.42).addScaledVector(up, -1.04)
      if (clearRay(p.clone().addScaledVector(up, 0.35), dest) && ground(dest.x, dest.z, 0.22) < dest.y)
        this.wallPoint = dest
    }
  }
  attach(g: Game) {
    if (!this.wallPoint) return false
    this.cut()
    this.zip = this.wallPoint.clone()
    this.wall.copy(this.normal)
    this.zipTime = this.age = 0
    this.grabbing = true
    g.grounded = false
    g.jumps = 0
    g.effect('web', g.p.clone().addScaledVector(up, 1.3), this.zip.clone().addScaledVector(up, 1.2))
    return true
  }
  lock = 0
  held = false
  assist = false
  get line() {
    return this.zip ?? this.anchor
  }
  get gliding() {
    return this.wings || this.autoWings
  }
  cut() {
    this.pendulum.reset()
    this.stuck = this.grabbing = false
    this.last = this.anchor
    this.anchor = this.zip = null
    this.autoWings = this.wings = this.diving = false
    this.wind = this.trick = this.perch = 0
  }
  jump(g: Game) {
    if (this.zip && g.p.distanceTo(this.zip) > 23) {
      g.message('Jump closer to the corner', 0.65)
      return
    }
    const launch = this.perch > 0 || this.zip !== null
    if (!launch && !g.grounded && !g.onWall && g.jumps >= 2 && !this.anchor) return
    const wasAttached = !!this.anchor
    this.cut()
    this.lock = 0.23
    if (launch) {
      this.launch = 0.68
      g.v.copy(g.forward()).multiplyScalar(53)
      g.v.y = 24
      g.effect('shift', g.p)
      g.message('Point launch', 0.8)
      g.fight.earn(9)
      g.jumps = 1
    } else {
      g.jumps++
      g.v.y = Math.max(g.v.y * 0.45 + 15, g.grounded ? 19 : 16)
      if (g.onWall) g.v.addScaledVector(this.wall, 17)
      else g.v.addScaledVector(g.forward(), wasAttached ? 10 : 3)
    }
    g.grounded = g.onWall = false
  }
  zipTo(g: Game, point: V) {
    this.cut()
    this.zip = point.clone()
    this.zipTime = this.age = 0
    g.grounded = false
    g.jumps = 0
  }
  act(g: Game, a: string) {
    if (a === 'jump') {
      this.jump(g)
      return
    }
    if (a === 'zip') {
      const point = pickCorner(g.p, g.forward(), true, g.pitch)
      if (!point) {
        g.message('Aim at a visible roof', 1)
        return
      }
      this.zipTo(g, point)
      return
    }
    if (a === 'glide') {
      const active = this.gliding
      this.cut()
      if (active) {
        this.lock = 0.25
        return
      }
      if (g.grounded) {
        g.v.y = 8
        g.grounded = false
      }
      this.wings = true
      const f = g.forward()
      g.v.addScaledVector(f, Math.max(0, 24 - g.v.dot(f)))
    }
    if (a === 'dive' && !g.grounded) {
      const diving = this.diving
      this.cut()
      this.diving = !diving
      if (this.diving) {
        g.v.y = Math.min(-18, g.v.y)
        this.held = true
      }
    }
    if (a === 'trick' && !g.grounded && !g.onWall && !this.trick && !this.zip) {
      this.cut()
      this.lock = 0.58
      this.trick = 0.56
      this.trickId = g.steer < -0.2 ? 1 : g.steer > 0.2 ? 2 : this.trickChain % 3
    }
  }
  private grab(g: Game, aim: V) {
    const corner =
      pickCorner(g.p, aim, false, 0, this.last, !this.assist) ??
      (g.v.y < -15 ? pickCorner(g.p, g.forward(), false, 0, this.last, !this.assist) : null)
    if (!corner) {
      this.retry = 0.17
      return
    }
    this.last = null
    this.anchor = corner
    this.reelSpeed = 0
    this.age = 0
    this.rope = g.p.distanceTo(corner)
    const speed = Math.hypot(g.v.x, g.v.z)
    if (g.grounded) {
      g.v.y = 11
      g.grounded = false
    }
    // Bank a fraction of a fast descent into forward motion, bounded by
    // available kinetic energy. Remaining fall is resolved by rope tension.
    if (g.v.y < -15) {
      const fall = g.v.y
      g.v.y *= 0.48
      const bonus = Math.sqrt(speed * speed + 0.7 * fall * fall) - speed
      g.v.addScaledVector(aim, bonus)
    }
    g.v.addScaledVector(aim, Math.max(0, 22 - g.v.dot(aim)))
    g.jumps = 0
  }
  private glide(g: Game, aim: V, input: Move, dt: number, assisted: boolean) {
    const v = g.v,
      p = g.p
    this.wind = 0
    let lift = 0
    for (const tunnel of tunnels) {
      const { x, start, end, y, r } = tunnel
      if (p.z < Math.min(start, end) || p.z > Math.max(start, end)) continue
      const strength = 1 - Math.hypot(p.x - x, (p.y - y) * 0.68) / r
      if (strength > 0 && aim.z * (end - start) > 0) {
        this.wind = Math.max(this.wind, Math.sqrt(strength))
        lift = clamp((y + 5 - p.y) * 0.94, -6, 15) * this.wind
      }
    }
    const speed = Math.hypot(v.x, v.z)
    const descent = clamp(-g.pitch * 15 - 3.5 - input.z * 3, -17, 1.5)
    let sink = descent + lift
    if (assisted) {
      const cruising = g.distance < 160 ? g.target.y : 90
      sink = clamp((cruising - p.y) * 0.78, -22, 16) + lift * 0.35
    }
    v.y += (sink - v.y) * Math.min(1, dt * 3.1)
    const target = assisted ? 45 : clamp(33 - 1.25 * descent, 27, 52)
    const cruise = Math.max(target + this.wind * 24, speed - dt * 5)
    v.x += (aim.x * cruise - v.x) * dt * 3.6
    v.z += (aim.z * cruise - v.z) * dt * 3.6
  }
  step(g: Game, input: Move, move: V, dt: number) {
    const { p, v } = g
    if (this.anchor && !input.swing && this.held && this.lock <= 0)
      this.pendulum.release(v, input.z, this.age)
    else this.pendulum.reset()
    if (this.stuck) {
      if (input.swing || input.z < -0.35) {
        this.cut()
        v.addScaledVector(this.wall, 6)
      } else {
        g.onWall = true
        g.facing = Math.atan2(-this.wall.x, this.wall.z)
        v.set(0, 0, 0)
        if (input.z > 0.15) {
          if (ground(p.x - this.wall.x * 0.83, p.z - this.wall.z * 0.83) < p.y + 0.05) {
            this.cut()
            v.set(-this.wall.x * 4, 5, -this.wall.z * 4)
          } else v.y = 7 * input.z
        }
        return
      }
    }
    for (const key of ['lock', 'retry', 'launch', 'perch'] as const) this[key] = Math.max(0, this[key] - dt)
    this.bank += (input.x - this.bank) * dt * 5
    this.wind = 0
    if (this.trick > 0) {
      this.trick = Math.max(0, this.trick - dt)
      if (!this.trick && !g.grounded) {
        this.trickChain++
        const points = Math.min(15, 6 + this.trickChain * 2)
        g.fight.earn(points)
        g.message(tricks[this.trickId] + '  +' + points + ' focus', 0.85)
      }
    }
    if (input.swing && !this.held && !this.zip) {
      this.diving = this.wings = false
      this.retry = 0
    }
    this.held = input.swing
    const f = g.forward().clone(),
      aim = f.clone()
    const towards = g.target.clone().sub(p)
    towards.y = 0
    const distance = towards.length()
    const tracking = this.assist
    this.assist = false
    if (input.swing && Math.abs(input.x) < 0.2 && input.z > -0.2 && distance > 1) {
      towards.normalize()
      if (f.dot(towards) > (tracking ? 0.52 : 0.91) || g.guide > 0) {
        this.assist = true
        aim.lerp(towards, g.guide > 0 ? 0.92 : 0.985).normalize()
      }
    }
    if (Math.abs(input.x) > 0.1) aim.addScaledVector(new V(-f.z, 0, f.x), input.x * 0.65).normalize()
    if (this.zip) {
      this.zipTime += dt
      this.age += dt
      const dest = this.zip.clone().addScaledVector(up, this.grabbing ? 0 : 0.33),
        offset = dest.sub(p)
      const speed = Math.min(100, 37 + this.zipTime * 175)
      if (offset.length() < speed * dt + 0.12) {
        p.copy(this.zip)
        v.set(0, 0, 0)
        this.zip = null
        if (this.grabbing) {
          this.grabbing = false
          this.stuck = true
          g.onWall = true
          g.grounded = false
          g.message('Push up to climb • jump to release', 1.6)
          return
        }
        this.perch = 0.46
        g.grounded = true
        g.message('Jump to launch', 0.46)
      } else {
        v.copy(offset).normalize().multiplyScalar(speed)
        g.facing = Math.atan2(v.x, -v.z)
      }
      return
    }
    if (!input.swing || this.lock > 0 || this.diving || this.wings || this.perch > 0) {
      if (this.anchor) this.last = this.anchor
      this.anchor = null
      this.autoWings = false
    } else {
      if (!this.anchor && this.retry <= 0) this.grab(g, aim)
      this.autoWings = !this.anchor
      if (this.autoWings && g.grounded) {
        v.y = 16
        g.grounded = false
      }
    }
    if (this.anchor) {
      this.age += dt
      const arm = p.clone().sub(this.anchor),
        len = arm.length()
      const speed = Math.hypot(v.x, v.z)
      const side = new V(-aim.z, 0, aim.x)
      v.addScaledVector(up, -25 * dt)
      // Steering and the assisted pump act in the tangent plane. Gravity
      // stays in world space so descending into the arc still builds speed.
      arm.normalize()
      const pump = aim.clone().addScaledVector(arm, -aim.dot(arm))
      const throttle = 1 + 0.27 * Math.max(0, input.z) + 0.82 * Math.min(0, input.z)
      v.addScaledVector(pump, dt * throttle * clamp((45 - speed) * 2, -3, 26))
      const steering = -v.dot(side) * dt * (this.assist ? 4.2 : 1.85)
      v.addScaledVector(side.addScaledVector(arm, -side.dot(arm)), steering)
      const previous = this.rope
      const request = clamp(previous * 0.22, 4, 19) * (1 + 0.22 * Math.max(0, input.z))
      this.reelSpeed += (request - this.reelSpeed) * (1 - Math.exp(-dt * 17))
      this.rope = Math.max(8, previous - dt * this.reelSpeed)
      this.reelSpeed = (previous - this.rope) / dt
      const eye = p.clone().addScaledVector(up, 1.42)
      const blocked = !clearRay(eye, this.anchor)
      if (blocked || len < 7 || this.age > 2.35 || (arm.dot(aim) > 0.18 && this.age > 0.43)) {
        this.last = this.anchor
        this.anchor = null
        this.retry = 0.07
        // Release follows the real tangent. A manual jump adds a separate boost.
      }
    } else if (this.gliding) this.glide(g, aim, input, dt, this.autoWings && this.assist)
    else if (this.diving) {
      v.y = Math.max(-84, v.y - dt * 56)
      v.addScaledVector(aim, dt * 9)
    } else {
      if (g.grounded) {
        const accel = g.cast > 0.16 || g.fight.dodge > 0 ? 1.3 : 12
        const pace = g.civilian ? 5.8 : g.story.night.walkingSpeed(g, move.x)
        v.x += (move.x * pace - v.x) * (1 - Math.exp(-accel * dt))
        v.z += (move.z * pace - v.z) * (1 - Math.exp(-accel * dt))
      } else {
        v.addScaledVector(move, dt * 25)
        const drag = this.launch > 0 ? 0.035 : 0.19
        v.x *= 1 - drag * dt
        v.z *= 1 - drag * dt
      }
      v.y = Math.max(-84, v.y - 25 * dt)
    }
    const speed = Math.hypot(v.x, v.z)
    const max = this.wind ? 76 : this.launch || g.cast ? 71 : 65
    if (speed > max) {
      v.x *= max / speed
      v.z *= max / speed
    }
    if (this.anchor) this.pendulum.predict(p.clone().sub(this.anchor), v, this.rope, this.reelSpeed, dt)
  }
  contact(g: Game, axis: 'x' | 'z', direction: number, move: V, input: Move) {
    if (g.civilian) return
    this.zip = null
    this.grabbing = false
    if (this.lock > 0 || (!input.swing && move.lengthSq() < 0.002 && !this.wings && g.cast < 0.1)) return
    this.wall.set(0, 0, 0)
    this.wall[axis] = -direction
    this.anchor = null
    this.wings = this.autoWings = this.diving = false
    const other = axis === 'x' ? 'z' : 'x'
    const lateral = move[other]
    g.v[other] += (lateral * 21 - g.v[other]) * 0.16
    g.v.y = input.swing ? 31 : Math.max(3, 19 - 15 * Math.abs(lateral))
    g.jumps = 0
    g.onWall = true
  }
  land() {
    this.pendulum.reset()
    this.trick = this.trickChain = this.wind = 0
    this.wings = this.autoWings = this.diving = false
    this.anchor = null
  }
}
