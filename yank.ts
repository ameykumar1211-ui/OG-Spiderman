import { Vector3 as V } from 'three'
import type { Game } from './game.ts'
import type { Enemy } from './combat.ts'
import { clearRay } from './flight.ts'
import { ground, inRiver, avenues } from './layout.ts'

export class WebPull {
  source = new V()
  item = new V()
  aim = new V()
  victim: Enemy | null = null
  elapsed = 0
  cooldown = 0
  cargo: 'car' | 'bus' | 'bag' | 'crate' | '' = ''
  props: V[] = []
  origin = new V(Infinity, 0, 0)
  spent = -1
  sync(g: Game) {
    if (g.outing || g.inside || g.story.modal === 'title' || g.p.y > 24 || inRiver(g.p.x)) {
      this.props = []
      this.origin.x = Infinity
      return
    }
    const center =
      g.fight.active && (!g.story.siege?.direct || g.fight.center.distanceTo(g.p) < 34)
        ? g.fight.center
        : (avenues.find((v) => v.distanceTo(g.p) < 34) ??
          new V(Math.round(g.p.x / 72) * 72, 0, Math.round(g.p.z / 72) * 72))
    if (center.equals(this.origin)) return
    this.origin.copy(center)
    this.props = []
    if (g.story.siege) {
      this.props.push(center.clone().add(new V(-7.5, 0.78, 3)), center.clone().add(new V(9, 1.6, -2.5)))
      return
    }
    for (const [x, z] of [
      [-8, 6],
      [8.5, -7],
      [-8, -7],
      [8, 8],
    ]) {
      const pos = new V(x, 0.37, z).add(center)
      if (!inRiver(pos.x) && ground(pos.x, pos.z, 0.48) === 0) this.props.push(pos)
    }
  }
  kind(g: Game, i: number) {
    return g.story.siege && i === 0 ? 'car' : g.story.siege && i === 1 ? 'bus' : 'crate'
  }
  closest(g: Game) {
    if (this.cargo || this.cooldown > 0 || g.inside || g.civilian) return -1
    let best = -1,
      min = Infinity
    const dir = g.forward(),
      from = g.p.clone().setY(g.p.y + 1.3)
    this.props.forEach((p, i) => {
      const delta = p.clone().sub(from),
        d = delta.length()
      const score = d * (1.4 - 0.58 * delta.normalize().dot(dir))
      if (d < 23 && score < min && clearRay(from, p)) {
        best = i
        min = score
      }
    })
    return best
  }
  fire(g: Game, bag?: V) {
    if (this.cargo || g.civilian || g.inside || g.story.siege?.defeated) return
    this.sync(g)
    const i = bag ? -1 : this.closest(g)
    if (!bag && i < 0) {
      g.message(this.cooldown ? 'Web pull charging' : 'Get closer to a marked crate', 0.96)
      return
    }
    const target = bag ?? this.props[i]
    if (
      bag &&
      (g.p.distanceTo(bag) > 28 ||
        !clearRay(g.p.clone().add(new V(0, 1.3, 0)), bag.clone().add(new V(0, 0.3, 0))))
    ) {
      g.message('Move within 28 m of the bag')
      return
    }
    this.cargo = bag ? 'bag' : this.kind(g, i)
    this.spent = i
    this.elapsed = 0
    this.source.copy(target)
    this.item.copy(target)
    this.victim = null
    g.fight.webPose = 0.52
    g.facing = Math.atan2(target.x - g.p.x, g.p.z - target.z)
  }
  step(g: Game, dt: number) {
    this.cooldown = Math.max(0, this.cooldown - dt)
    if (!this.cooldown && !this.cargo) this.spent = -1
    this.sync(g)
    if (!this.cargo) return
    const t = (this.elapsed += dt)
    const grip = g.p.clone().add(new V(0.64 * Math.cos(g.facing), 1.18, 0.64 * Math.sin(g.facing)))
    const heavy = this.cargo === 'bus' || this.cargo === 'car'
    if (heavy) grip.y += this.cargo === 'bus' ? 4.2 : 2.3
    if (t < 0.65) {
      const u = Math.max(0, (t - 0.14) / 0.51)
      this.item.lerpVectors(this.source, grip, u * u * (3 - 2 * u))
      this.item.y += Math.sin(Math.PI * u) * (heavy ? 2.6 : 1.37)
      return
    }
    if (this.cargo === 'bag') {
      this.cargo = ''
      g.story.recover(g)
      return
    }
    if (t - dt < 0.65) {
      this.source.copy(grip)
      const candidates = g.drones.filter(
        (d) => d.hp && d.pos.distanceTo(grip) < 31 && clearRay(grip, d.pos.clone().add(new V(0, 1, 0))),
      )
      this.victim = candidates.sort((a, b) => a.pos.distanceTo(grip) - b.pos.distanceTo(grip))[0] ?? null
      this.aim.copy(grip).addScaledVector(g.forward(), 13)
      if (!this.victim) {
        for (let n = 1; n <= 13; n++) {
          const pt = grip.clone().addScaledVector(g.forward(), n)
          if (ground(pt.x, pt.z, 0.5) > grip.y) {
            this.aim.copy(grip).addScaledVector(g.forward(), n - 0.85)
            break
          }
        }
        this.aim.y = Math.max(0.34, ground(this.aim.x, this.aim.z) + 0.34)
      }
      g.fight.webPose = 0.24
    }
    const u = Math.min(1, (t - 0.65) / 0.43)
    const d = this.victim
    if (d?.hp) this.aim.copy(d.pos).add(new V(0, d.drone ? 0 : 1.12, 0))
    this.item.lerpVectors(this.source, this.aim, u)
    this.item.y += Math.sin(Math.PI * u) * 1.26
    if (u >= 1) {
      if (d?.hp && clearRay(this.source, this.aim)) {
        const shatter = heavy && g.story.siege?.monster === 'Sandman'
        g.fight.hit(
          g,
          d,
          shatter ? g.story.siege!.required : this.cargo === 'bus' ? 205 : this.cargo === 'car' ? 155 : 85,
          9,
          2,
          1.15,
        )
        if (shatter) g.effect('nova', d.pos)
      }
      g.effect('impact', this.item)
      g.effect('blast', this.item)
      this.cargo = ''
      this.cooldown = heavy ? 7 : 4.6
    }
  }
}
