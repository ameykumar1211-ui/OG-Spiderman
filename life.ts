import { collegeLevel, upperY, professor, locker, collegeDoor, lectures } from './campus.ts'
import {
  Receiver,
  followup,
  newsBoxes,
  cornerStop,
  clinicVan,
  fieldStory,
  type Neighbor,
  type Feature,
} from './neighborhood.ts'
import { juneLines } from './frequency.ts'
import { bulletins } from './calls.ts'
import { Vector3 as V } from 'three'
import { Enemy, deck } from './combat.ts'
import type { Game } from './game.ts'
import { clamp } from './layout.ts'
import { flat, lobby, door, aunt, JuneRoutine, homePosition, moveInside } from './home.ts'

import { campus, School, west, east, labFriends } from './school.ts'
export { campus }
export const college = new V(0, 455, 0),
  room = new V(22, 455, 0),
  stair = new V(40, 455, 0)
const offset = (base: V, x: number, z: number) => base.clone().add(new V(x, 0, z))
export const lostBag = offset(deck, 3.5, 4),
  neighbor = offset(deck, -8.8, -4),
  pickup = new V(-430, 0, 359),
  clinic = new V(-362, 0, 425)
export const entrance = offset(flat, 2.6, 3.35),
  radio = offset(room, 2.46, -1.75),
  bed = offset(room, -2.5, 0),
  balcony = offset(room, 0, -5.59)
const paper = offset(flat, -2.47, 1.14),
  tv = offset(flat, -0.53, 3.42),
  back = offset(room, 0, 3.2)
export const bench = offset(college, 0, -1.65),
  labExit = collegeDoor
export const roofExit = new V(-461, 48, 456.2)
export const terrace = new V(-465, 48, 476)
export const waterTank = new V(-466, 51.6, 461)
const goals = {
  journal: 'Plan the day at your desk',
  terrace: 'Step out onto the terrace',
  jump: 'Test your jump • land on the roof',
  aim: 'Web the rooftop sensor',
  leaveRoof: 'Leap from the terrace to help Rosa',
  class: 'Meet Rina at the lab',
  handoff: 'Test the radio on the sidewalk',
  work: 'Meet Dev at the photo desk',
  duty: 'Respond to the emergency call',
  college: 'Walk to the college entrance',
  sample: 'Inspect the specimen at the lab bench',
  exit: 'Cross the atrium to the exit',
  home: 'Walk home to the blue awning',
  sleep: 'Get some sleep',
  radio: 'Check the police scanner',
  launch: 'Suit up at the balcony',
  thief: 'Stop the thief with a web or a strike',
  bag: 'Pull the red bag with a web',
  return: 'Return the bag to Rosa',
  aid: 'Collect the emergency medicine',
  delivery: 'Bring the medicine to the clinic',
  home2: 'Return home • use the private entrance',
  rest: 'Read the news or go to bed',
  alarm: 'Check the emergency frequency',
  launch2: 'Suit up at the balcony',
  respond: 'Investigate the Midtown tremors',
}
type Beat = keyof typeof goals
type Zone = 'street' | 'lab' | 'stairs' | 'flat' | 'bedroom'
export type StationClue = 'knocks' | 'map'
type Save = {
  escort?: Neighbor
  blackout?: number
  sandDay?: number
  partner?: Neighbor
  feature?: Feature
  clue?: StationClue
  connected?: boolean
  week?: number
  arrived?: boolean
  beat: Beat
  day: number
  hour: number
  rep: number
  zone: Zone
  calls: number
}
const stairCount = 14 * 20
export function stairPosition(step: number) {
  const a = (step * Math.PI) / 10
  return stair.clone().add(new V(-1.83 * Math.cos(a), (step * 48) / stairCount, -1.83 * Math.sin(a)))
}
export class Life {
  june = new JuneRoutine()
  get talkingToJune() {
    return this.zone === 'flat' && this.report[0] === 'Aunt June'
  }
  school = new School()
  partner: Neighbor = ''
  feature: Feature = ''
  clue?: StationClue = undefined
  connected = false
  receiver = new Receiver()
  escort: Neighbor = ''
  blackout = 0
  sandDay = 0
  readCity(data: {
    escort?: Neighbor
    blackout?: number
    sandDay?: number
    partner?: Neighbor
    feature?: Feature
    clue?: StationClue
    connected?: boolean
  }) {
    this.escort = data.escort === 'Rosa' || data.escort === 'Luis' ? data.escort : ''
    this.blackout = data.blackout || 0
    this.sandDay = data.sandDay || 0
    this.partner = data.partner === 'Luis' || data.partner === 'Rosa' ? data.partner : ''
    this.feature = data.feature === 'hero' || data.feature === 'crew' ? data.feature : ''
    this.clue = data.clue === 'knocks' || data.clue === 'map' ? data.clue : undefined
    this.connected = !!data.connected && !!this.partner
  }
  get article() {
    return fieldStory(this.feature, this.partner)
  }
  get helper() {
    return this.connected ? this.partner : ''
  }
  beat: Beat = 'college'
  zone: Zone = 'street'
  day = 1
  hour = 9
  rep = 0
  calls = 0
  steps = 0
  lift: { elapsed: number; down: boolean } | null = null
  get canRide() {
    return this.zone === 'stairs' && !this.lift && (this.steps === 0 || this.steps === stairCount)
  }
  rideLift(g: Game) {
    if (!this.canRide || !g.inside || g.story.modal) return
    this.lift = { elapsed: 0, down: this.steps > 0 }
    g.v.set(0, 0, 0)
    g.yaw = g.facing = 0
  }
  week = 1
  biteAt = -1
  wakeAt = 0
  airborne = false
  get training() {
    return ['jump', 'aim', 'leaveRoof'].includes(this.beat)
  }
  get study() {
    return this.beat === 'class' || this.beat === 'work'
  }
  get leaving() {
    return this.beat === 'college' || this.study
  }
  get firstMorning() {
    return this.zone === 'bedroom' && this.beat === 'college' && this.week === 1
  }
  get watch() {
    return this.week === 4
  }
  duty(g: Game) {
    g.inside = false
    this.zone = 'street'
    g.civilian = false
    this.beat = 'duty'
    g.rain = this.week === 5
    g.calls.start(g, this.week === 4 ? 0 : 1)
    g.story.save()
  }
  openRoof(g: Game) {
    this.place(g, 'street', terrace)
    g.civilian = false
    g.grounded = true
    this.airborne = false
    this.set(g, 'jump')
    g.pitch = 0.09
  }
  launch(g: Game) {
    this.place(g, 'street', roofExit)
    g.civilian = false
    this.set(g, this.week === 2 ? 'thief' : 'respond')
    if (this.week === 2) this.spawnThief(g)
    g.v.copy(g.forward()).multiplyScalar(12)
    g.v.y = 3
    g.pitch = 0.87
    g.message('Hold Swing to travel • tap Web to pin', 3)
  }
  practice(g: Game) {
    if (this.beat === 'jump') {
      if (g.grounded) {
        g.act('jump')
        g.v.x = g.v.z = 0
      }
    } else if (this.beat === 'aim') {
      if (g.p.distanceTo(waterTank) > 28) {
        this.openRoof(g)
        this.set(g, 'aim')
        return
      }
      g.effect('web', g.p.clone().add(new V(0, 1.32, 0)), waterTank)
      g.effect('hit', waterTank)
      g.cast = 0.48
      g.fight.webPose = 0.48
      this.set(g, 'leaveRoof')
      g.message('It stuck! Rosa needs help at the crossing.', 2)
    } else if (this.beat === 'leaveRoof') this.launch(g)
  }
  nextShift(g: Game) {
    this.week++
    this.day = Math.max(this.day + 1, this.week)
    this.hour = 7.35
    this.beat = 'alarm'
    this.place(g, 'bedroom', offset(room, 0, 1.45))
    this.award(g, 8)
  }
  thiefAt = offset(deck, -3, 6)
  report = ['', '', '']
  get clock() {
    return (
      'Day ' +
      this.day +
      '   /   ' +
      String(Math.floor(this.hour)).padStart(2, '0') +
      ':' +
      String(Math.floor(this.hour * 60) % 60).padStart(2, '0')
    )
  }
  get morning() {
    return this.zone === 'bedroom' && this.report[0].startsWith('Morning')
  }
  get daylight() {
    return clamp(0.47 + Math.cos(((this.hour - 12) * Math.PI) / 12) * 1.55, 0, 1)
  }
  tick(dt: number, storyClock = false) {
    this.hour += dt / 44
    if (storyClock) this.hour = Math.min(23.98, this.hour)
    if (this.hour >= 24) {
      this.day++
      this.hour -= 24
    }
  }
  snapshot(): Save {
    return {
      escort: this.escort,
      blackout: this.blackout,
      sandDay: this.sandDay,
      week: this.week,
      partner: this.partner,
      connected: this.connected,
      feature: this.feature,
      clue: this.clue,
      arrived: this.school.arrived,
      beat: this.beat,
      zone: this.zone,
      day: this.day,
      hour: this.hour,
      rep: this.rep,
      calls: this.calls,
    }
  }
  get goal() {
    if (this.beat === 'handoff') return 'Take the radio to ' + this.partner + ' • test the signal'
    if (this.lift) return this.lift.down ? 'Going down to the lobby' : 'Going up to apartment 14B'
    if (this.zone === 'stairs') return 'Forward to climb • back to descend'
    if (this.zone === 'flat' && this.leaving) return 'Take the lift down to the M14'
    if (this.zone === 'bedroom' && this.leaving) return 'Leave the bedroom • catch the M14'
    if (this.zone === 'street' && this.study)
      return this.school.arrived ? 'Enter college' : 'Ride the M14 to class'
    if (this.zone === 'bedroom' && this.beat === 'exit') return 'Return to the living room'
    if (this.zone === 'bedroom' && this.beat === 'alarm' && this.watch)
      return 'Tune the scanner for today’s call'
    if (this.zone === 'flat') return 'Walk to your bedroom'
    if (this.zone === 'bedroom' && ['home', 'home2', 'college'].includes(this.beat))
      return 'Return to the living room'
    if (
      this.zone === 'street' &&
      ['sleep', 'rest', 'radio', 'launch', 'alarm', 'launch2'].includes(this.beat)
    )
      return 'Go back to your apartment'
    if (this.zone === 'street' && this.beat === 'college' && !this.school.arrived)
      return 'Catch the M14 to college'
    if (this.zone === 'street' && this.beat === 'home' && this.school.arrived) return 'Cross to the M14 home'
    return goals[this.beat]
  }
  get target(): V {
    if (this.zone === 'stairs') return stairPosition(stairCount)
    if (this.beat === 'handoff') return this.partner === 'Luis' ? cornerStop : clinicVan
    if (this.training) return this.beat === 'leaveRoof' ? deck : waterTank
    if (this.study && this.zone === 'lab') return labFriends[this.beat === 'class' ? 0 : 1]
    if (this.study && this.zone === 'street') return this.school.arrived ? campus : west
    if (this.zone === 'flat') return this.leaving ? door : entrance
    if (this.zone === 'bedroom')
      return ['journal', 'radio', 'alarm'].includes(this.beat)
        ? radio
        : ['launch', 'launch2', 'terrace'].includes(this.beat)
          ? balcony
          : ['sleep', 'rest'].includes(this.beat)
            ? bed
            : back
    if (this.zone === 'lab') return this.beat === 'sample' ? bench : labExit
    switch (this.beat) {
      case 'home':
        return this.school.arrived ? east : lobby
      case 'college':
        return this.school.arrived ? campus : west
      case 'sample':
      case 'exit':
        return campus
      case 'thief':
        return this.thiefAt
      case 'bag':
        return lostBag
      case 'return':
        return neighbor
      case 'aid':
        return pickup
      case 'delivery':
        return clinic
      case 'respond':
        return deck
      default:
        return lobby
    }
  }
  face(g: Game, p = this.target) {
    g.yaw = g.facing = Math.atan2(p.x - g.p.x, g.p.z - p.z)
    g.pitch = 0.14
  }
  set(g: Game, b: Beat) {
    this.beat = b
    if (g.outing) g.story.save()
    this.face(g)
  }
  show(g: Game, source: string, title: string, body: string) {
    this.report = [source, title, body]
    g.story.modal = 'report'
  }
  place(g: Game, z: Zone, p: V) {
    g.teleport(p)
    this.lift = null
    this.zone = z
    g.inside = z !== 'street'
    g.grounded = g.inside || p.y === 0
    g.civilian = true
    g.hero = 0
    g.suits[0] = 6
    g.drones = []
    g.noticeTime = 0
    this.face(g)
  }
  begin(g: Game, data?: Save) {
    Object.assign(this, new Life())
    if (data && Object.hasOwn(goals, data.beat)) {
      this.beat = data.beat
      this.readCity(data)
      this.week =
        data.week ??
        (['alarm', 'launch2', 'respond'].includes(data.beat)
          ? 3
          : ['sleep', 'college', 'sample', 'exit', 'home'].includes(data.beat)
            ? 1
            : 2)
      if (!data.week && this.week === 3) {
        this.beat = 'class'
        this.school.arrived = false
      }
      this.school.arrived = !!data.arrived
      this.day = Math.max(1, data.day)
      this.hour = data.hour
      this.rep = data.rep
      this.calls = data.calls
    }
    const b = this.beat
    this.wakeAt = g.time
    if (!data || ((b === 'college' || this.study) && data.zone === 'bedroom')) {
      this.hour = 7.18
      this.place(g, 'bedroom', offset(room, -0.83, 0.28))
    } else if (b === 'duty') this.duty(g)
    else if (this.training) this.openRoof(g)
    else if (b === 'sample' || b === 'exit' || (this.study && data.zone === 'lab'))
      this.place(g, 'lab', offset(college, 0, b === 'sample' ? 1.68 : 0))
    else if (['sleep', 'rest', 'radio', 'alarm', 'launch', 'launch2', 'terrace'].includes(b))
      this.place(g, 'bedroom', offset(room, 0, 1.5))
    else if (data?.zone === 'flat') this.flat(g)
    else if (['thief', 'bag', 'return', 'aid', 'delivery', 'respond', 'home2'].includes(b)) {
      this.place(g, 'street', offset(b === 'delivery' ? pickup : b === 'home2' ? clinic : deck, 1, 10))
      g.civilian = false
      if (b === 'thief') this.spawnThief(g)
      if (b === 'return') g.story.carrying = true
    } else
      this.place(
        g,
        'street',
        this.school.arrived ? offset(campus, 0, 3) : offset(lobby, 0, this.leaving ? -2.9 : -12),
      )
    if (data && b !== 'college') g.story.modal = ''
  }
  reunion(g: Game) {
    this.flat(g)
    this.hour = 8.18
    g.p.copy(flat).add(new V(0.42, 0, -1.25))
    this.face(g, aunt)
  }
  flat(g: Game, fromRoom = false) {
    this.zone = 'flat'
    homePosition(g, true)
    g.grounded = true
    if (fromRoom) {
      g.p.copy(offset(entrance, 0, -0.65))
      this.face(g, door)
    } else {
      g.p.add(new V(0.65, 0, 0.46))
      this.face(g, entrance)
    }
  }
  stairs(g: Game, down = false) {
    this.steps = down ? stairCount : 0
    this.place(g, 'stairs', stairPosition(this.steps))
    g.facing = g.yaw = 0
  }
  spawnThief(g: Game) {
    const d = new Enemy('guard', offset(deck, -3, 6))
    this.thiefAt.copy(d.pos)
    d.hp = d.max = 112
    g.drones = [d]
    g.fight.wave = 1
    g.fight.center.copy(deck)
    g.fight.target = d
    g.fight.danger = true
  }
  recover(g: Game) {
    if (this.beat !== 'bag') return
    g.story.carrying = true
    this.set(g, 'return')
    g.message('Bag recovered    /    Find Rosa')
  }
  award(g: Game, n: number) {
    this.rep = Math.min(100, this.rep + n)
    this.calls++
    if (g.story.active) g.story.save()
  }
  patrol(g: Game) {
    if (g.health <= 0) {
      g.story.modal = 'down'
      return
    }
    if (this.beat === 'duty') return
    if (this.training) {
      if (g.p.y < 46 || g.p.distanceTo(terrace) > 33) {
        this.openRoof(g)
        g.message('Back on the practice roof')
        return
      }
      if (this.beat === 'jump') {
        if (g.p.y > 49) this.airborne = true
        if (this.airborne && g.grounded) {
          this.set(g, 'aim')
          g.pitch = -0.1
          g.message('Now try the web shooter', 2)
        }
      }
      return
    }
    if (this.beat === 'thief') {
      const d = g.drones[0]
      if (d?.hp) this.thiefAt.copy(d.pos)
      else {
        g.fight.wave = 0
        g.fight.target = null
        g.fight.danger = false
        this.set(g, 'bag')
        g.message('The bag fell by the crossing')
      }
    } else if (this.beat === 'bag' && !g.pull.cargo && g.distance < 1.65) this.recover(g)
    else if (this.beat === 'return' && g.distance < 3) {
      g.story.carrying = false
      this.award(g, 18)
      this.set(g, 'aid')
      this.show(
        g,
        'Rosa   /   Midtown',
        'My hearing aids!',
        'Thanks, Spider-Man! Courier traffic mein phans gaya. Clinic ko inhaler chahiye. Pharmacy se laa doge?',
      )
    } else if (this.beat === 'aid' && g.distance < 3.6) {
      this.set(g, 'delivery')
      g.effect('gate', g.p)
      g.message('Medicine collected    /    East to the clinic')
    } else if (this.beat === 'delivery' && g.distance < 3.6) {
      if (g.story.between) {
        this.award(g, 6)
        g.story.endShift(
          g,
          'A delivery for the clinic',
          'Rosa signed for the prescription just before closing. “June ko bolna unki plate bacha ke rakhi hai.”',
        )
        return
      }
      this.award(g, 24)
      this.hour = Math.max(this.hour, 19.45)
      this.set(g, 'home2')
      this.show(
        g,
        'Clinic   /   Dispatch',
        'Delivery confirmed',
        'Inhaler time pe aa gaya! June patient ke saath thi. Ab woh hamaara radio theek kar rahi hain. Private entrance se ghar jaao.',
      )
    } else if (this.beat === 'respond' && this.day >= 5 && this.week >= 5 && g.distance < 13) {
      if (g.story.challenge && !g.story.origin) g.story.replay = undefined
      g.story.enter(g, 1)
    }
  }
  news(g: Game, paper: boolean) {
    if (this.blackout && !g.story.afterBreakfast) {
      const [headline, copy] = this.article
      const recent = this.sandDay ? 'After the sandstorm, volunteers have reopened the avenue. ' : ''
      const story = paper
        ? 'Transit crews found one burnt-out generator under West 14th. Witnesses say Spider-Man brought it down while all eight arms were still swinging.'
        : 'Channel 8 has confirmed that Nautilus died when his power supply failed. All eight arms went limp. Workers have reopened the M14 stop.'
      this.show(
        g,
        paper ? 'The Midtown Record   /   City desk' : 'Channel 8   /   Evening news',
        paper ? 'Nautilus dead after Midtown blackout' : 'Nautilus confirmed dead',
        recent +
          story +
          (this.escort
            ? '   •   Five stranded passengers reached the clinic thanks to Spider-Man and ' +
              this.escort +
              '.'
            : '') +
          (this.feature ? '   •   ' + headline + ' — ' + copy : '') +
          '   •   Public trust ' +
          g.calls.trust(g) +
          '%',
      )
      return
    }
    if (this.feature && !g.story.afterBreakfast) {
      const [title, body] = this.article
      this.show(
        g,
        paper ? 'The Midtown Record   /   Peter Parker' : 'Channel 8   /   Press review',
        title,
        body + '   •   Public trust ' + g.calls.trust(g) + '%',
      )
      return
    }
    if (this.helper && this.week === 3 && g.outing) {
      this.show(
        g,
        paper ? 'The Midtown Record   /   Transit' : 'Channel 8   /   West 14th',
        'What keeps tripping the lights?',
        this.helper +
          ' reports a strange pulse just before each blackout. An emergency radio built by students survived all three outages. The phone company declined to comment.',
      )
      return
    }
    if (!g.outing && g.story.afterBreakfast) {
      this.show(
        g,
        paper ? 'The Midtown Record   /   Special edition' : 'Channel 8   /   Morning report',
        paper ? 'The bus that kept a city talking' : 'Back on the air',
        paper
          ? 'An M14 driver, two masked rescuers and a college radio club restored the backup network. The Morales family is donating the first receiver to Midtown College.'
          : 'The last of fourteen clinics reopened this morning. Students have made channel fourteen a permanent neighborhood service. Luis is back behind the wheel of the M14.',
      )
      return
    }
    const last = bulletins[g.calls.last]
    if (last && !g.outing) {
      this.show(
        g,
        paper ? 'The Midtown Record   /   City edition' : 'Channel 8   /   Live report',
        last.headline,
        last.report + '   •   Public trust ' + g.calls.trust(g) + '%',
      )
      return
    }
    const n = this.calls
    this.show(
      g,
      paper ? 'The Midtown Record   /   City edition' : 'Channel 8   /   Live report',
      n
        ? this.rep < 18
          ? 'Spider-Man answers a theft call'
          : n > 2
            ? 'Spider-Man answers another call'
            : paper
              ? 'A masked courier beats rush hour'
              : 'Who is our neighborhood hero?'
        : 'Campus opens new biology lab',
      (n
        ? (this.rep < 18
            ? 'A stolen item was returned to its owner after a call to dispatch. '
            : paper
              ? '“Chor ko roka, phir bhi clinic ke liye time nikaala.” says Rosa. '
              : 'The clinic credits Spider-Man with getting an inhaler to a patient just in time. ') +
          (n > 2 ? 'Dispatch records show more rescues across New York. ' : '') +
          'The mask stays on. His identity remains unknown.'
        : 'Students tour the new lab today. Transit crews are also investigating a vibration beneath Midtown.') +
        '   •   Public trust ' +
        g.calls.trust(g) +
        '%   /   ' +
        n +
        ' calls completed',
    )
  }
  interact(g: Game, run = false): string {
    if (this.lift || g.story.night.active) return ''
    if (g.story.active && !g.outing) return ''
    const near = (p: V, r = 1.7) => p.distanceTo(g.p) < r
    const act = (name: string, fn: () => void) => {
      if (run) fn()
      return name
    }
    const b = this.beat
    if (!g.inside) {
      if (
        near(roofExit, 2.4) &&
        (!g.outing || ['home', 'home2', 'rest', 'sleep', 'radio', 'alarm', 'launch', 'launch2'].includes(b))
      )
        return act('Enter balcony', () => {
          this.place(g, 'bedroom', balcony)
          g.facing = g.yaw = Math.PI
        })
      if (g.outing && b === 'handoff' && near(this.target, 3.1))
        return act('Tune with ' + this.partner, () => {
          this.face(g)
          g.v.set(0, 0, 0)
          g.story.modal = 'radio'
        })
      if (g.outing && this.training)
        return act(
          this.beat === 'jump'
            ? g.grounded
              ? 'Test jump'
              : 'In the air'
            : this.beat === 'aim'
              ? 'Web sensor'
              : 'Leap to Midtown',
          () => this.practice(g),
        )
      if (this.school.ride) return act('Skip ride', () => this.school.finish(g))
      if (!g.story.active && !g.fight.active && !g.calls.active && !this.school.daily) {
        if (newsBoxes.some((p) => near(p, 1.88))) return act('Read the Record', () => this.news(g, true))
        if (this.hour >= 6 && this.hour < 21) {
          for (const who of ['Luis', 'Rosa'] as const) {
            const spot = who === 'Luis' ? cornerStop : clinicVan
            if (near(spot, 2.25))
              return act('Talk to ' + who, () => {
                this.face(g, spot)
                this.show(
                  g,
                  who === 'Luis' ? 'M14   /   West 14th' : 'Neighborhood clinic',
                  who,
                  followup(g, who),
                )
              })
          }
        }
      }
      if (g.civilian && !g.fight.active && (!g.outing || this.leaving) && near(west, 2.75))
        return act('M14 to college', () => {
          this.school.daily = !g.outing
          this.school.begin(g, false)
        })
      if (g.civilian && !g.fight.active && (!g.outing || b === 'home') && near(east, 3.6))
        return act('M14 home', () => this.school.begin(g, true))
      if (g.civilian && (!g.outing || this.leaving) && near(campus, 3.7))
        return act('Enter college', () => {
          this.place(g, 'lab', offset(college, 0, 14.6))
          this.school.arrived = true
          if (g.outing && this.study) this.set(g, b)
          else if (g.outing) this.set(g, 'sample')
          else {
            this.school.daily = true
            this.face(g, this.school.destination(g))
          }
        })
      if (
        near(lobby, 3.6) &&
        (!g.outing || ['home', 'home2', 'rest', 'sleep', 'radio', 'alarm', 'launch', 'launch2'].includes(b))
      )
        return act(g.civilian ? 'Enter building' : 'Change in private', () => this.stairs(g))
      return ''
    }
    if (this.zone === 'stairs') {
      if (this.steps === 0)
        return act('Exit building', () => {
          this.place(g, 'street', offset(lobby, 0, -2))
          g.yaw = g.facing = 0
        })
      if (this.steps === stairCount)
        return act('Enter 14B', () => {
          this.flat(g)
          if (g.outing) g.story.save()
        })
    }
    if (this.zone === 'lab') {
      if (g.p.y >= college.y + upperY - 0.01) {
        if (Math.hypot(Math.abs(g.p.x) - 9, g.p.z + 1) < 2.1)
          return act(g.p.x < 0 ? 'Study with Neel' : 'Join photo club', () =>
            this.show(
              g,
              g.p.x < 0 ? 'Neel  /  Library' : 'Zoya  /  Photo club',
              g.p.x < 0 ? 'Exam prep' : 'Action photography',
              g.p.x < 0
                ? 'Peter, group study mein tum notes laana, main samose laaunga. Pichhli baar dono samose laaye the. Result yaad hai na?'
                : 'Peter, fast shutter se motion freeze hota hai. Kal masked hero ki photo chahiye. Tum dono kabhi ek saath kyun nahi dikhte?',
            ),
          )
        return ''
      }
      if (g.outing && b === 'sample' && near(bench, 1.85))
        return act('Examine spider', () => {
          this.biteAt = g.time
          this.hour = 16.6
          this.set(g, 'exit')
          this.show(
            g,
            'Biology 201   /   Peter Parker',
            'A bite on the wrist',
            '“Aah! Glove ke paar kaat liya! Rina, chaar blocks door ka signal sun raha hoon. Nurse ne ghar jaane ko kaha hai.”',
          )
        })
      if (near(professor, 2.65)) return act('Join physics class', () => this.school.teach(g))
      if (near(locker, 2.25))
        return act('Open locker 14', () => {
          const n = this.school.log.lessons,
            last = lectures[(this.school.topic + lectures.length - 1) % lectures.length]
          this.show(
            g,
            'Midtown College   /   West wing',
            'Peter’s locker',
            n
              ? last[0] +
                  '   •   ' +
                  last[5] +
                  '   —   ' +
                  last[4] +
                  '   Next class • ' +
                  lectures[this.school.topic][0]
              : 'Your notebook is empty. Walk across the hall to Physics 101 in the east wing. Professor Lin is teaching ' +
                  lectures[0][0].toLowerCase() +
                  ' today.',
          )
        })
      for (const [i, p] of labFriends.entries())
        if (near(p, 1.84)) return act(i ? 'Talk to Dev' : 'Talk to Rina', () => this.school.open(g, i))
      if ((!g.outing || b === 'exit' || g.story.between) && near(labExit, 1.65))
        return act('Leave college', () => {
          if (g.story.backToClass) {
            g.story.finishClass(g)
            return
          }
          g.road.beginWalkPhase(g.time)
          this.place(g, 'street', offset(campus, 0, 2.53))
          if (g.outing) this.set(g, 'home')
          else this.face(g, east)
        })
    }
    if (this.zone === 'flat') {
      const places: [V, string, () => void][] = [
        [
          this.june.p,
          'Talk to June',
          () =>
            this.show(
              g,
              'Aunt June',
              g.story.afterBreakfast ? 'Before you go' : 'Back already?',
              g.story.afterBreakfast
                ? '“College radio club se letter hai. Puraana receiver theek karaana hai. Maine bol diya tumhaare haath mein jaadu hai.”'
                : this.calls
                  ? '“Clinic mein meri night shift hai. Puraana transit radio tumhaare room mein rakha hai. Shehar channel chaudah bhool gaya. Hum nahi.”'
                  : '“Peter, aankhon ke neeche toh suitcase aa gaye! Soup rakha hai. TV ke paas tumhaara room hai.”',
            ),
        ],
        [
          door,
          g.story.between && !this.leaving
            ? 'Back to bedroom'
            : g.outing && this.leaving
              ? 'Lift to street'
              : 'Take the stairs',
          () => {
            if (g.story.between && !this.leaving) return this.place(g, 'bedroom', offset(room, 0, 1.71))
            if (!g.outing || !this.leaving) return this.stairs(g, true)
            this.place(g, 'street', offset(lobby, 0, -2.9))
            this.face(g, west)
            g.story.save()
          },
        ],
        [tv, 'Watch TV news', () => this.news(g, false)],
        [paper, 'Read newspaper', () => this.news(g, true)],
        [
          entrance,
          'Enter bedroom',
          () => {
            this.place(g, 'bedroom', offset(room, 0, 1.71))
            if (g.story.between) this.face(g)
            else if (!g.outing) this.face(g, bed)
            else this.set(g, b === 'home' ? 'sleep' : b === 'home2' ? 'rest' : b)
          },
        ],
      ]
      const closest = places.sort(([a], [b]) => a.distanceTo(g.p) - b.distanceTo(g.p))[0]
      if (near(closest[0], 1.85)) return act(closest[1], closest[2])
    }
    if (this.zone === 'bedroom') {
      if (g.story.between && g.story.shift === 'home') {
        if (near(bed, 1.92)) return act('Sleep until morning', () => g.story.sleepDay(g))
        if (near(radio, 1.85))
          return act(g.story.plan?.evening ? 'Read the Record' : 'Plan my day', () => {
            if (g.story.plan?.evening) this.news(g, true)
            else g.story.modal = 'planner'
          })
      }
      if (near(back, 1.23)) return act('Living room', () => this.flat(g, true))
      if (near(bed, 1.92) && (!g.outing || b === 'sleep' || b === 'rest'))
        return act('Sleep until morning', () => {
          this.day++
          this.hour = 7.25
          g.health = 100
          if (g.outing) {
            this.week++
            this.day = Math.max(this.day, this.week)
            this.school.arrived = false
            this.set(g, this.week === 2 ? 'terrace' : this.week === 3 ? 'class' : 'alarm')
          }
          this.show(
            g,
            'Morning   /   ' + this.clock,
            this.week === 4 && g.outing
              ? 'Day four • Morning dispatch'
              : b === 'sleep' && g.outing
                ? 'Something has changed'
                : b === 'rest' && g.outing
                  ? 'June   /   New voicemail'
                  : 'First light',
            this.week === 4 && g.outing
              ? 'A frantic cab driver is calling for help. Check the scanner.'
              : b === 'sleep' && g.outing
                ? this.clue === 'knocks'
                  ? '“Wahi teen knocks… station chhe blocks door hai! Aur mera haath chhat pe kaise chipka? Mask leke terrace pe chalta hoon.”'
                  : this.clue === 'map'
                    ? '“Neeche train ki awaaz? Map mein toh yeh line band hai. Ek second, main chhat pe kaise latka hoon?! Terrace pe test karta hoon.”'
                    : '“Haath chhat se chipak gaya! Aur chhe blocks door ka siren sun raha hoon. Mask laga ke roof pe test karta hoon.”'
                : b === 'rest' && g.outing
                  ? '“' + juneLines[1] + '”'
                  : 'The scanner crackles on the desk. A new shift is starting in Midtown.',
          )
        })
      if (near(radio, 1.85))
        return act('Tune scanner', () => {
          if (!g.outing) {
            g.story.tune(g)
            return
          }
          if (g.outing && (b === 'radio' || b === 'alarm')) this.set(g, b === 'radio' ? 'launch' : 'launch2')
          if (this.watch) {
            this.show(
              g,
              'Police radio   /   Midtown',
              this.week === 4 ? 'Runaway taxi' : 'Smoke over West 28th',
              this.week === 4
                ? 'Leave by the balcony. Catch the taxi and web its brakes three times.'
                : 'Suit up on the balcony. Web three residents off the fire escape before the stairs collapse.',
            )
            return
          }
          const emergency = ['alarm', 'launch2'].includes(b)
          this.show(
            g,
            'Police radio   /   Midtown',
            emergency
              ? 'Subway tremors'
              : b === 'radio' || b === 'launch'
                ? 'Bag snatch in progress'
                : 'Channel clear',
            emergency
              ? this.helper === 'Luis'
                ? '“M14 se Luis! Radio chal gaya, beta! Do minute tak green line clear hai. Crossing pe madad bhejo!” Leave by the balcony.'
                : this.helper === 'Rosa'
                  ? '“Sadak phat gayi! West 14th pe medics bhej diye. Mask waala ladka kidhar hai?” Suit up on the balcony.'
                  : 'The road is splitting under the radio mast. Get to the crossing via the balcony.'
              : b === 'radio' || b === 'launch'
                ? 'Rosa reports a stolen red bag at the crossing. Change in private at the balcony, then use a web to pin the thief.'
                : 'No outstanding calls. The next shift starts tomorrow.',
          )
        })
      if (g.outing && b === 'terrace' && near(balcony, 1.72))
        return act('Step onto terrace', () => this.openRoof(g))
      if (near(balcony, 1.72) && (!g.outing || b === 'launch' || b === 'launch2'))
        return act('Suit up & leap', () => {
          if (g.outing && this.watch) {
            this.duty(g)
            return
          }
          if (g.outing) {
            this.launch(g)
            return
          }
          if (!g.outing && g.story.queuedCall >= 0) {
            g.story.launchCall(g)
            return
          }
          this.place(g, 'street', roofExit)
          g.civilian = false
          this.face(g, deck)
          g.v.copy(g.forward()).multiplyScalar(12)
          g.v.y = 3
          g.pitch = 0.87
          g.message('Hold Swing to travel • tap Web to pin', 3)
        })
    }
    return ''
  }
  walk(g: Game, dir: V, forward: number, dt: number) {
    if (this.zone === 'stairs') {
      if (this.lift) {
        const ride = this.lift
        ride.elapsed += dt
        const f = clamp((ride.elapsed - 0.6) / 3, 0, 1)
        const y = f * f * (3 - 2 * f)
        this.steps = stairCount * (ride.down ? 1 - y : y)
        g.p.copy(stair).add(new V(-8, (48 * this.steps) / stairCount, 0))
        g.yaw = g.facing = 0
        g.v.set(0, 0, 0)
        if (ride.elapsed >= 4.25) {
          this.lift = null
          g.p.copy(stairPosition(this.steps))
          g.yaw = g.facing = ride.down ? 0 : Math.PI * 28
        }
        return
      }
      const last = this.steps
      this.steps = clamp(last + forward * 10 * dt, 0, stairCount)
      g.p.copy(stairPosition(this.steps))
      g.yaw = (this.steps * Math.PI) / 10
      if (last !== this.steps) g.facing = g.yaw + (forward < 0 ? Math.PI : 0)
      g.v.copy(g.forward()).multiplyScalar(((this.steps - last) * 0.28) / dt)
      return
    }
    if (this.zone === 'flat') {
      moveInside(g, dir, dt)
      return
    }
    const lab = this.zone === 'lab',
      origin = lab ? college : room
    g.v.lerp(dir.multiplyScalar(lab && g.p.z > 4 ? 3.85 : 2.6), 1 - Math.exp(-14 * dt))
    for (const axis of ['x', 'z'] as const) {
      const prev = g.p[axis],
        r = lab ? 20 : 3.05
      g.p[axis] = clamp(
        prev + g.v[axis] * dt,
        origin[axis] - (!lab && axis === 'z' ? 6.39 : r),
        origin[axis] + r,
      )
      const { x, z } = g.p.clone().sub(origin)
      if (lab) {
        const h = collegeLevel(x, z, g.p.y - college.y)
        if (h === null || labFriends.some((f) => g.p.distanceTo(f) < 0.56)) g.p[axis] = prev
        else g.p.y = college.y + h
      } else if (
        (Math.abs(z + 3.52) < 0.43 && Math.abs(x) > 0.93) ||
        (z < -4.1 && ((x < -1.63 && z > -5.64) || (x > 2.18 && z < -4.7))) ||
        (x < -1.48 && Math.abs(z) < 1.55) ||
        (x > 1.47 && Math.abs(z + 1.75) < 0.9) ||
        (x > 2.75 && z > -0.94) ||
        (x > 1.05 && z > 2.65)
      )
        g.p[axis] = prev
    }
    if (g.v.lengthSq() > 0.05) {
      const a = Math.atan2(g.v.x, -g.v.z) - g.facing
      g.facing += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-15 * dt))
    }
  }
}
