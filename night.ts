import { Vector3 as V } from 'three'
import type { Game } from './game.ts'
import type { Neighbor } from './neighborhood.ts'

// Walk east down the wide pavement along the M14. Distance along the
// pavement is the common coordinate for the feet, escorts and obstacles.
export const pathStart = new V(-488, 0, 442)
export const spans = [11.5, 26, 40.5]
export const nightStop = pathStart.clone().add(new V(-3.6, 0, -2.85))
export const nightClinic = pathStart.clone().add(new V(50, 0, 1.1))
export const nightBoxes = spans.map((d) => pathStart.clone().add(new V(d, 1.3, 1.7)))
export type NightAction = 'isolate' | 'rejoin' | 'lead' | 'wait' | 'arrive'
export class NightShift {
  active = false
  partner: Neighbor = ''
  progress = 0
  secured = 0
  age = 0
  lift = 0
  speed = 0
  lead = pathStart.clone()
  get reach() {
    return this.partner === 'Luis' ? 16 : 11
  }
  get blocked() {
    return this.secured < spans.length
  }
  get box() {
    return nightBoxes[this.secured]
  }
  start(g: Game) {
    Object.assign(this, new NightShift())
    this.active = true
    const s = g.story
    s.life.zone = 'street'
    s.life.hour = 19.38
    s.modal = 'dispatch'
    s.hazards = []
    s.returning = false
    s.siege = s.damage = null
    g.teleport(pathStart.clone().add(new V(-1.5, 0, -1.25)))
    g.civilian = false
    g.hero = 0
    g.suits[0] = 6
    g.rain = true
    g.grounded = true
    g.drones = []
    g.noticeTime = 0
    s.life.face(g, nightStop)
  }
  choose(g: Game, who: 'Luis' | 'Rosa') {
    if (!this.active || g.story.modal !== 'dispatch') return
    this.partner = who
    g.story.modal = ''
    // Let the initial held-forward direction follow the pavement instead of
    // pointing into the row of buildings behind the first breaker.
    g.yaw = g.facing = Math.PI / 2 + 0.04
    g.message('Luis  •  Saath rehna, main gin leta hoon.', 2.1)
    g.pitch = 0.32
  }
  // Match the front of the group when travelling in the route direction.
  // Turning off the path or taking to the air leaves normal movement intact.
  walkingSpeed(g: Game, forward: number) {
    if (!this.active || forward < 0.88 || Math.abs(g.p.z - pathStart.z) > 3.8 || this.action(g) === 'rejoin')
      return 13
    const gap = g.p.x - this.lead.x
    const pace = this.speed + Math.min(3.2, (3 - gap) * 1.7)
    const end = this.blocked ? spans[this.secured] - 1.9 : 50
    const room = pathStart.x + end - g.p.x
    return Math.max(0, Math.min(this.progress >= 48 ? 3 : pace, room * 3))
  }
  action(g: Game): NightAction {
    if (this.progress >= 48) return 'arrive'
    if (this.lead.distanceTo(g.p) > this.reach) return 'rejoin'
    if (this.partner === 'Rosa' && this.secured === 1 && this.box.distanceTo(g.p) < 5.5) return 'wait'
    if (
      !(this.partner === 'Rosa' && this.secured === 1) &&
      this.blocked &&
      this.box.distanceTo(g.p) <= 9 &&
      this.progress >= spans[this.secured] - 10
    )
      return 'isolate'
    if (this.blocked && this.progress >= spans[this.secured] - 3.5) return 'lead'
    if (g.p.x > this.lead.x + 6) return 'wait'
    return 'lead'
  }
  target(g: Game) {
    const a = this.action(g)
    return a === 'rejoin' || a === 'wait' ? this.lead : this.blocked ? this.box : nightClinic
  }
  use(g: Game) {
    if (!this.active || !this.partner || g.story.modal) return
    if (this.action(g) === 'arrive' && g.p.distanceTo(nightClinic) < 5) {
      this.finish(g)
      return
    }
    if (this.action(g) !== 'isolate') {
      g.message(
        this.action(g) === 'rejoin' ? 'Go back to the passengers' : 'Lead the group to the next light',
        1.2,
      )
      return
    }
    const at = this.box
    g.facing = Math.atan2(at.x - g.p.x, g.p.z - at.z)
    g.cast = g.fight.webPose = 0.48
    g.effect('web', g.p.clone().add(new V(0, 1.4, 0)), at)
    g.effect('impact', at)
    this.secured++
    this.lift = 1
    g.message(
      this.secured === 3
        ? 'Road clear • meet Rosa at the clinic'
        : this.partner === 'Luis'
          ? 'Luis • Bus ki lights ke peechhe aao!'
          : 'Rosa • Clinic ka radio chal raha hai.',
      1.6,
    )
  }
  step(g: Game, dt: number) {
    if (!this.partner) return
    this.age += dt
    this.lift = Math.max(0, this.lift - dt * 1.8)
    const limit = this.blocked ? spans[this.secured] - 3.5 : 48
    const close = Math.max(0, Math.min(1, (this.reach - this.lead.distanceTo(g.p)) * 0.82))
    const ahead = Math.max(0, Math.min(1, (g.p.x - this.lead.x + 2.65) * 0.62))
    const maxSpeed = (this.partner === 'Luis' ? 2.6 : 2.18) * close * ahead
    this.speed = Math.min((limit - this.progress) / dt, maxSpeed, this.speed + dt * 3.2)
    const prev = this.progress
    this.progress = Math.min(limit, this.progress + this.speed * dt)
    if (prev < 12 && this.progress >= 12) g.message('Nell  •  Beti clinic pe wait kar rahi hai.', 2.35)
    if (prev < 30 && this.progress >= 30) g.message('Rosa  •  Nell, use laal scarf dikh gaya!', 2.15)
    if (prev < 44 && this.progress >= 44) g.message('Luis  •  Ek, do, teen, chaar… paanchon hain!', 2.2)
    this.lead.copy(pathStart).x += this.progress
    if (
      this.blocked &&
      this.progress >= limit - 0.1 &&
      this.age > 4 &&
      this.partner === 'Rosa' &&
      this.secured === 1
    ) {
      g.effect('purify', this.box)
      this.secured++
      this.lift = 1
      g.message('Rosa • Radio chal gaya! Doosri line clear hai.', 2.6)
    }
  }
  finish(g: Game) {
    const s = g.story,
      who = this.partner
    const lead = who === 'Luis' ? 'The headlights stayed on' : 'A voice in the dark'
    const text =
      who === 'Luis'
        ? 'Luis counted five shadows in the headlights. “Papa tees saal ye route chalaate the. Aaj samjha woh do baar log kyun ginte the.”'
        : 'Rosa handed the last passenger her phone. “Beti ko phone karo, bolo safe ho. Maine promise kiya tha call tum hi karogi.”'
    this.active = false
    if (s.rehearsal) {
      s.life.show(g, 'The Midtown Record   /   Night shift', lead, text)
    } else {
      s.life.escort = who
      s.life.award(g, 9)
      s.endShift(
        g,
        lead,
        text +
          (who === 'Luis'
            ? ' Luis will help you start the next monster fight with full Focus.'
            : ' The clinic will send first aid in the next monster fight.'),
      )
    }
  }
}
