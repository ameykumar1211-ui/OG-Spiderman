import { Vector3, Quaternion, MathUtils } from 'three'

// The simulation integrates position once, in Game.step, before resolving
// collisions. Feed it the chord for this tick and restore the tangent velocity
// at the end of the arc only if the player actually reached that endpoint.
export class Pendulum {
  tension = 0
  readonly angularVelocity = new Vector3()
  readonly acceleration = new Vector3()
  private impact = new Vector3()
  private radial = new Vector3()
  private chord = new Vector3()
  private next = new Vector3()
  private tangent = new Vector3()
  private turn = new Quaternion()
  private pending = false

  predict(offset: Vector3, velocity: Vector3, length: number, reelSpeed: number, dt: number) {
    this.reset()
    let radius = offset.length()
    if (radius < 1e-5 || length <= 0 || dt <= 0) return
    // A slack line can never push its rider.
    const free = this.chord.copy(offset).addScaledVector(velocity, dt)
    if (free.lengthSq() <= length * length) return
    // Solve |r + vt|² = (L - reelSpeed*t)². At first contact only the
    // outward component is impulsive. Integrate the remaining time on the arc.
    const start = length + reelSpeed * dt
    let delay = 0
    this.impact.copy(offset)
    if (radius < start - 1e-6) {
      const a = velocity.lengthSq() - reelSpeed * reelSpeed
      const b = offset.dot(velocity) + start * reelSpeed
      const c = radius * radius - start * start
      const root = Math.sqrt(Math.max(0, b * b - a * c))
      const t = b > 0 ? -c / (root + b) : (root - b) / a
      delay = MathUtils.clamp(Number.isFinite(t) ? t : 0, 0, dt)
      this.impact.addScaledVector(velocity, delay)
      radius = this.impact.length()
      if (radius < 1e-5) return
    }
    const radial = this.radial.copy(this.impact).multiplyScalar(1 / radius)
    const outward = velocity.dot(radial)
    const tangent = this.tangent.copy(velocity).addScaledVector(radial, -outward)
    // Integrate the angular displacement instead of projecting an Euler step
    // back to the sphere, which continually bleeds speed on short arcs.
    const speed = tangent.length()
    this.angularVelocity.crossVectors(radial, tangent).divideScalar(Math.max(0.001, length))
    const theta = (speed * (dt - delay)) / Math.max(0.001, 0.5 * (length + radius))
    const unit = this.next.copy(radial).multiplyScalar(Math.cos(theta))
    if (speed > 1e-7) unit.addScaledVector(tangent, Math.sin(theta) / speed)
    this.turn.setFromUnitVectors(radial, unit)
    this.tension = Math.max(0, (outward + reelSpeed) / dt + (speed * speed) / length)
    this.acceleration.copy(unit).multiplyScalar(-this.tension)
    tangent.applyQuaternion(this.turn).addScaledVector(unit, -Math.max(0, reelSpeed))
    velocity
      .copy(unit)
      .multiplyScalar(length)
      .sub(offset)
      .multiplyScalar(1 / dt)
    unit.multiplyScalar(length)
    this.pending = true
  }
  commit(position: Vector3, pivot: Vector3, velocity: Vector3) {
    if (!this.pending) return
    this.pending = false
    if (this.chord.subVectors(position, pivot).distanceToSquared(this.next) < 1e-7)
      velocity.copy(this.tangent)
    else this.reset()
  }
  // A forward pump preloads the line. On manual release spend the stored
  // elastic energy once, along the tangent. Never boost a slack line.
  release(velocity: Vector3, forward: number, age: number) {
    const load = MathUtils.smoothstep(this.tension, 9, 90) * MathUtils.smoothstep(age, 0.09, 0.39)
    const kick = load * (0.61 + 4.25 * MathUtils.clamp(forward, 0, 1))
    if (kick > 0 && this.angularVelocity.lengthSq() > 1e-7) {
      const direction = this.chord.crossVectors(this.acceleration, this.angularVelocity).normalize()
      velocity.addScaledVector(direction, kick)
    }
    this.reset()
  }
  reset() {
    this.angularVelocity.set(0, 0, 0)
    this.acceleration.set(0, 0, 0)
    this.pending = false
    this.tension = 0
  }
}

export function cableSag(length: number, distance: number, age: number) {
  // Small-sag expansion for the length of a parabola, capped when reeling.
  const extra = Math.max(0, length - distance)
  const bend = Math.sqrt(0.375 * distance * extra)
  return Math.min(bend, Math.min(5.8, distance * 0.15)) * MathUtils.smoothstep(age, 0, 0.17)
}
