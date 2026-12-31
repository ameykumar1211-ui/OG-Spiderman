import { Vector3 as V, LineCurve3, CurvePath, QuadraticBezierCurve3 } from 'three'
import type { Game } from './game.ts'
import { clearRay } from './flight.ts'
import { clamp } from './layout.ts'

// Each transmission can be recovered during the story or by replaying that
// same scene. Story saves and the player's best times have separate lifetimes.
export const recordings = [
  {
    chapter: 4,
    name: 'The last M14',
    place: 'Midtown',
    summary: 'Chase a runaway bus and pull its doors open.',
    result: 'Luis   /   M14 driver',
    line: '“Ye neela lunch bag pehchaana! June har Tuesday meri bus leti hain. Mera spare radio lo, transit band abhi bhi chalta hai.”',
  },
  {
    chapter: 9,
    name: 'An open channel',
    place: 'City Hall',
    summary: 'As Miles, catch three falling recorders from the blast.',
    result: 'Officer Morales   /   Recovered tape',
    line: '“Miles, kitchen ka toota receiver yaad hai? Maine har clinic joda hai. Dispatch chup ho toh channel chaudah lagaana.”',
  },
  {
    chapter: 11,
    name: 'Across the dark',
    place: 'East River',
    summary: 'Ride the bridge cables and reconnect three emergency aerials.',
    result: 'Rina   /   College radio',
    line: '“Dono kinaare connect ho gaye! Hamaara lab receiver puraane band pe isolated patient tak bhi message bhej sakta hai.”',
  },
]
export const juneLines = [
  'Peter, lunch phir bhool gaye! Luis ko neela bag de diya hai. Aaj se dabba bhi bus se jaayega.',
  'Hamaara signal yaad hai? Radiator pe teen taps. Meri night shift hoti thi, phir bhi pata chal jaata tha tum ghar aa gaye.',
  'Peter, June bol rahi hoon. Khidki ki light jala di hai. Kisi ki madad kar rahe ho toh aaraam se aana. Light jalti rahegi.',
]
export const safeEnding = [
  'Rina   /   Channel 14|Clinic ke puraane speaker pe taps bhej rahi hoon. Ek. Do. Teen.',
  'Miles|Shehar laut raha hai. Queens tak har dispatch desk sunaai de raha hai. Ruko, Peter. Volume badhaao.',
  'Midtown Clinic|Room chaudah se jawaab aaya. Teen taps. June jaag gayi hain!',
  'Peter|Main aise unhein bataata tha ki ghar pahunch gaya. Kabhi socha nahi tha jawaab ka intezaar main karoonga.',
  'Miles|Unhein bolo tum aa rahe ho. Late shift meri.',
  'Peter|Naashta leke aata hoon. Miles, tumhare dad ki tape suni. Unhone poore shehar ko ghar pahunchaya.',
  'June   /   Two weeks later, 14B|Kal raat radiator suna? Tum bachche the tab aisi awaaz aati thi.',
  'Peter|Mujhe laga aap so gayi hongi.',
  'June|So gayi thi. Teen taps sune aur chain se phir so gayi. Neela bag dena zara?',
  'Peter|Pack kar diya. Do logon ka lunch hai. Aaj bus tak saath chalte hain.',
]
export const bridgePoints = [new V(78, 15, -77), new V(144, 26, -67), new V(218, 17, -77)]
// Land outside the fallout, facing the drop instead of directly underneath it.
const approaches = [new V(-468, 0, 181), new V(-451, 0, 204), new V(-412, 0, 216)]
const drops = [new V(-465, 0, 199), new V(-437, 0, 213), new V(-395, 0, 219)]
const route = new CurvePath<V>()
const corners = [new V(-432, 1.6, 434), new V(-644, 1.6, 434), new V(-644, 1.6, 362), new V(-432, 1.6, 362)]
for (let i = 0; i < 4; i++) {
  const p = corners[i],
    next = corners[(i + 1) % 4],
    prev = corners[(i + 3) % 4]
  const exit = p.clone().lerp(next, 0.072)
  route.add(new QuadraticBezierCurve3(p.clone().lerp(prev, 0.072), p, exit))
  route.add(new LineCurve3(exit, next.clone().lerp(p, 0.072)))
}
const length = route.getLength()
const key = 'skyline.frequency.1'
export class Frequency {
  id = -1
  count = 0
  elapsed = 0
  age = 0
  hold = 0
  tuning = 0
  docked = false
  angle = 0
  distance = 0
  point = new V()
  collected = [0, 0, 0]
  won = false
  constructor() {
    try {
      const data = JSON.parse(localStorage.getItem(key) ?? '{}')
      this.collected = this.collected.map((_, i) =>
        Number.isFinite(data.best?.[i]) && data.best[i] > 0 ? data.best[i] : 0,
      )
      this.won = data.won === true
    } catch {}
  }
  save() {
    try {
      localStorage.setItem(key, JSON.stringify({ best: this.collected, won: this.won }))
    } catch {}
  }
  get unlocked() {
    return this.collected.every(Boolean)
  }
  get total() {
    return this.collected.filter(Boolean).length
  }
  get active() {
    return this.id >= 0
  }
  get mission() {
    return recordings[this.id]
  }
  get goal() {
    if (this.id === 0)
      return this.count === 3
        ? 'Get within 12 m • pull the doors'
        : 'Chase the bus • Web brakes  ' + this.count + '/3'
    if (this.id === 1) return 'Catch below 15 m • ' + this.count + '/3'
    if (this.id === 2 && this.tuning > 0 && this.docked) return 'Hold position • tuning aerial'
    return 'Connect aerials  ' + this.count + '/3'
  }
  get range() {
    return this.id === 0 ? (this.count === 3 ? 12 : 34) : this.id === 1 ? 27 : 14
  }
  close(g: Game) {
    return (
      this.active &&
      !g.flight.zip &&
      !(this.id === 1 && this.point.y > 15) &&
      g.distance <= this.range &&
      clearRay(g.p.clone().add(new V(0, 1.42, 0)), this.point)
    )
  }
  get zip() {
    if (this.id === 2) return this.point.clone().add(new V(-3, -1.6, 0))
    if (this.id === 0)
      return this.point.clone().add(new V(-2.75, -1.6, 6.6).applyAxisAngle(new V(0, 1, 0), this.angle))
    return approaches[this.count].clone()
  }
  prompt(g: Game) {
    if (!this.active || g.flight.zip) return ''
    if (this.id === 1 && this.point.y > 15 && Math.hypot(this.point.x - g.p.x, this.point.z - g.p.z) < 20)
      return 'Falling • ' + Math.ceil(this.point.y) + ' m'
    if (this.close(g) && this.id === 2 && this.tuning > 0) return 'Tuning • ' + this.tuning.toFixed(1) + 's'
    if (this.close(g))
      return this.hold > 0
        ? 'Web • ' + this.hold.toFixed(1) + 's'
        : this.id === 0
          ? this.count === 3
            ? 'Pull doors open'
            : 'Web brakes'
          : this.id === 1
            ? 'Catch recorder'
            : 'Link aerial'
    if (g.distance < 135 && clearRay(g.p.clone().add(new V(0, 1, 0)), this.zip.clone().add(new V(0, 0.4, 0))))
      return this.id === 2 ? 'Zip to cable' : 'Zip closer'
    return ''
  }
  setup(g: Game, index: number) {
    this.id = recordings.findIndex((r) => r.chapter === index)
    this.count = this.elapsed = this.age = this.hold = 0
    this.tuning = 0
    this.docked = false
    this.distance = 29
    if (!this.active) return
    g.story.life.hour = [17.45, 18.12, 21.15][this.id]
    g.rain = this.id === 2
    if (this.id === 2) g.teleport(new V(9, 3, -72))
    this.track()
    g.story.life.face(g, this.point)
    g.pitch = this.id === 1 ? -0.31 : this.id === 2 ? -0.15 : 0.085
  }
  track() {
    if (this.id === 0) {
      const u = (this.distance % length) / length
      route.getPoint(u, this.point)
      const f = route.getTangent(u)
      this.angle = Math.atan2(-f.x, -f.z)
    } else if (this.id === 1) {
      this.point.copy(drops[this.count])
      this.point.y = 1.4 + Math.max(0, 26 - this.age * this.age * 1.67)
      this.point.x += 2 * Math.sin(this.age * 1.52)
    } else if (this.id === 2) this.point.copy(bridgePoints[this.count])
  }
  step(g: Game, dt: number) {
    this.elapsed += dt
    this.age += dt
    this.hold = Math.max(0, this.hold - dt)
    if (this.id === 0) {
      // The driver coasts if the player falls behind. No forced arena return.
      this.distance += dt * [11.7, 8.7, 5.8, 0][this.count] * clamp((65 - g.distance) / 25, 0.23, 1)
    }
    if (this.id === 2) {
      const pad = this.zip
      if (
        !g.flight.zip &&
        g.v.y <= 0 &&
        g.p.distanceTo(pad) < 1.1 &&
        Math.hypot(g.v.x, g.v.z) < 1.4 &&
        !g.anchor
      ) {
        if (!this.docked) {
          this.tuning = 1.25
          g.message('Tune the relay • stay close', 1)
        }
        this.docked = true
        g.p.y = pad.y
        g.v.y = 0
        g.grounded = true
        g.jumps = 0
      } else this.docked = false
      if (this.close(g)) this.tuning = Math.max(0, this.tuning - dt)
      else this.tuning = 1.25
    }
    if (this.id === 1 && this.age > 4.1) {
      g.effect('blast', this.point)
      this.age = 0
      g.message('Another recorder falling • tap Web', 1.3)
    }
    this.track()
  }
  use(g: Game) {
    if (!this.active || g.flight.zip) return false
    if (!this.close(g)) {
      const action = this.prompt(g)
      if (!action) return false
      if (!action.startsWith('Zip')) return true
      g.story.life.face(g, this.point)
      g.pitch = this.id === 1 ? -0.34 : this.id === 2 ? -0.13 : 0.05
      g.flight.zipTo(g, this.zip)
      g.effect('web', g.p.clone().add(new V(0, 1.4, 0)), this.zip)
      return true
    }
    if (this.hold > 0 || this.tuning > 0) return true
    const from = g.p.clone().add(new V(0, 1.33, 0))
    g.fight.webPose = 0.41
    g.cast = 0.42
    g.effect('web', from, this.point)
    g.effect(this.id === 2 ? 'arc' : 'hit', this.point, from)
    this.count++
    this.age = 0
    this.hold = this.id === 0 ? 2.7 : 0.4
    if (this.count < (this.id === 0 ? 4 : 3)) {
      this.track()
      this.docked = false
      g.story.life.face(g, this.point)
      if (this.id === 1) g.pitch = -0.32
      if (this.id === 2) {
        g.pitch = -0.12
        g.v.y = Math.max(6, g.v.y)
      }
      g.message(
        this.id === 0
          ? this.count === 3
            ? 'Bus secure • open the doors'
            : 'Brake line attached'
          : this.id === 1
            ? 'Audio recovered'
            : 'Aerial connected',
        1.15,
      )
      return true
    }
    const finished = this.mission
    const time = Math.max(0.1, Math.round(this.elapsed * 10) / 10)
    this.collected[this.id] = Math.min(time, this.collected[this.id] || Infinity)
    this.save()
    this.id = -1
    g.energy = 100
    g.health = 100
    g.effect('purify', g.p)
    g.story.life.face(g, g.story.stage.at)
    g.story.life.show(
      g,
      finished.result,
      finished.name + '   /   ' + time + 's',
      finished.line + '    •    ' + this.total + ' of 3 signals restored',
    )
    if (!g.story.rehearsal) g.story.restoredTravel = g.story.index
    g.story.save()
    return true
  }
}
