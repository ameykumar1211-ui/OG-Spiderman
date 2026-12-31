import { MathUtils, Vector3, type PerspectiveCamera } from 'three'
import type { Game } from './game.ts'
import { clearRay } from './flight.ts'
import type { Walker } from './sidewalkLife.ts'

// The walking path and traffic lights keep their shared simulation time.
// Hold a local pose for conversation and close the gap on foot afterwards.
const curb = (n: number) => Math.abs(MathUtils.euclideanModulo(n + 36, 72) - 36)
export function onSidewalk(x: number, z: number) {
  return curb(x) > 7.55 && curb(z) > 7.55
}

export class Meeting {
  id: number | null = null
  private here = new Vector3()
  private listener = new Vector3()
  private lens = new Vector3()
  private along = new Vector3()
  private look = new Vector3()
  private start = 0
  private last = 0
  speed = 0
  private released = -1
  private active = false
  private seen = false
  private face = new Vector3()
  focus = 0
  framing = false
  weight = 0
  private side = 1

  startLine(g: Game, id: number, x: number, z: number) {
    this.reset()
    if (!onSidewalk(x, z) || !g.grounded || g.inside || g.fight.active || g.story.modal || g.story.active)
      return
    this.id = id
    this.here.set(x, g.p.y, z)
    this.listener.copy(g.p)
    this.start = this.last = g.time
    this.released = -1
    this.active = true
    this.seen = false
    this.side = id % 2 ? 1 : -1
  }
  end() {
    this.active = false
    this.framing = false
    this.weight = 0
  }
  reset() {
    this.end()
    this.id = null
  }
  beginFrame(g: Game) {
    this.seen = false
    if (this.id === null) return
    if (g.inside || this.here.distanceToSquared(g.p) > 225 || g.time < this.last) {
      this.reset()
      return
    }
    if (
      g.speaker !== this.id ||
      g.story.modal ||
      g.story.active ||
      !g.grounded ||
      g.fight.active ||
      g.v.lengthSq() > 1.5 ||
      g.p.distanceToSquared(this.listener) > 0.16 ||
      g.noticeTime < 0.13
    )
      this.end()
    if (!this.active && this.released < 0) this.released = g.time
    this.weight = this.active ? MathUtils.smoothstep(g.time - this.start, 0, 0.34) : 0
  }
  position(p: Walker, time: number) {
    if (p.id !== this.id) return false
    const dt = MathUtils.clamp(time - this.last, 0, 0.18)
    this.last = time
    this.speed = 0
    if (!this.active) {
      const x = p.x - this.here.x,
        z = p.z - this.here.z
      const gap = Math.hypot(x, z)
      if (gap < 0.04 || gap > 18 || time - this.released > 14) {
        this.reset()
        return false
      }
      this.speed = Math.min(2.65, gap / Math.max(dt, 0.016))
      const step = Math.min(1, (dt * this.speed) / gap)
      this.here.x += step * x
      this.here.z += step * z
    }
    p.x = this.here.x
    p.z = this.here.z
    p.fixed = this.active
    return this.active
  }
  see(id: number, x: number, y: number, z: number) {
    if (this.id !== id || !this.active) return
    this.face.set(x, y, z)
    this.seen = true
  }
  // Only the render camera changes. Movement, web aim and chase yaw are
  // untouched, and any player look input immediately exits the shot.
  compose(g: Game, camera: PerspectiveCamera) {
    this.framing = false
    if (!this.active || !this.seen || this.weight < 0.36) return false
    this.along.subVectors(g.p, this.face).setY(0)
    if (this.along.lengthSq() < 0.28) return false
    this.along.normalize()
    const side = this.side,
      width = Math.min(1, camera.aspect)
    const distance = 1.31 + 0.29 * (1 - width) - 0.092 * MathUtils.smoothstep(g.time - this.start, 0.1, 4.3)
    this.lens.copy(this.face).addScaledVector(this.along, distance)
    this.lens.x += side * this.along.z * 0.19
    this.lens.z -= side * this.along.x * 0.19
    this.lens.y += 0.038
    if (!clearRay(this.face, this.lens)) return false
    this.look.copy(this.face)
    this.look.y -= 1.8
    this.along.subVectors(this.lens, this.face)
    if (g.road.cameraLimit(this.look, this.along) < 0.99) return false
    this.look.copy(this.face)
    this.look.y -= 0.119
    this.look.x += side * this.along.z * 0.13 * width
    this.look.z -= side * this.along.x * 0.13 * width
    camera.position.copy(this.lens)
    camera.lookAt(this.look)
    camera.fov = 34 + 9 * (1 - width)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    this.focus = this.face.distanceTo(this.lens) - 0.083
    this.framing = true
    return true
  }
}
