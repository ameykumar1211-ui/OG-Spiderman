import { buildTrip } from './transit.ts'
import { collegeDoor, lectures } from './campus.ts'
import { Vector3 as V } from 'three'
import type { Game } from './game.ts'
import { lobby } from './home.ts'
export const campus = new V(-1044, 0, 419.6)
export const west = new V(lobby.x, 0, 444),
  east = new V(campus.x, 0, 442.2)
export const labFriends = [new V(-2.52, 455, -0.42), new V(2.47, 455, -0.42)]
const trips = [buildTrip(west.x, east.x), buildTrip(east.x, west.x)]
const lessons = [
  [
    'Bridge model ko corner se push karein toh kis shape ke angles same rahenge?',
    'Triangle',
    'Square',
    'Teen fixed sides angles sambhaalti hain. Square mein diagonal brace laga ke dekho.',
  ],
  [
    'Ramp pe rover rokna hai. Smooth concrete pe kaunse tyres grip denge?',
    'Rubber',
    'Polished steel',
    'Rubber track ko pakadta hai. Ab brakes ki baat rover bhi maanega!',
  ],
  [
    'Racing cart palat na jaaye, battery kahaan rakhein?',
    'Under the seat',
    'Above the roof',
    'Centre of mass neeche ho toh cart stable rehta hai.',
  ],
  [
    'Dhoop gayi, solar rover ki speed bhi gayi! Pehle kya karein?',
    'Move into sunlight',
    'Add ballast',
    'Zyaada light se panels motor ko zyaada power dete hain.',
  ],
]
const shifts = [
  [
    'Editor ko moving train ki sharp photo chahiye. Shutter kitni der khula rakhein?',
    '1/1000 s',
    '1/4 s',
    'Short exposure se motion freeze hota hai. Photo front page pe hai!',
  ],
  [
    'Council ne nayi bus line ki study approve ki hai. Sahi headline kaunsi hai?',
    'City studies M14 extension',
    'New bus line opens today',
    'Vote check kiya. Route abhi sirf proposal hai.',
  ],
  [
    'Market band hone ki khabar aayi hai. Confirm nahi hui. Pehla step?',
    'Call the owner',
    'Publish now',
    'Achha hua poochh liya. Sirf ek din ki repair hai!',
  ],
  [
    'Portrait mein background bahut busy hai. Blur ke liye kaunsa aperture?',
    'f/2',
    'f/16',
    'Wider aperture se same distance pe depth of field kam hoti hai.',
  ],
]
export class School {
  daily = false
  arrived = false
  ride = 0
  inbound = false
  bus = new V()
  heading = new V()
  chase = new V()
  section = ''
  get trip() {
    return trips[+this.inbound]
  }
  get topic() {
    return this.log.lessons % lectures.length
  }
  facing = 1
  which = 0
  choices: string[] = []
  prompt = ''
  correct = -1
  names = ['Rina • Engineering lab', 'Dev • Campus newspaper', 'Prof. Lin • Applied physics']
  log = { attended: 0, worked: 0, credits: 0, pay: 0, day: 1, met: 0, lessons: 0 }
  constructor() {
    try {
      Object.assign(this.log, JSON.parse(localStorage.getItem('skyline.campus.1') || '{}'))
    } catch {}
  }
  save(day: number) {
    this.log.day = day
    try {
      localStorage.setItem('skyline.campus.1', JSON.stringify(this.log))
    } catch {}
  }
  start(g: Game) {
    g.story.roam(g, true)
    const l = g.story.life
    this.daily = true
    this.arrived = false
    l.day = Math.max(l.day, this.log.day)
    if (this.log.attended === l.day && this.log.worked === l.day) l.day++
    l.hour = 8.15
    l.place(g, 'street', lobby.clone().add(new V(0, 0, -2.9)))
    l.face(g, west)
  }
  destination(g: Game) {
    if (g.inside && g.story.life.zone === 'lab') {
      const day = g.story.life.day
      return this.log.attended !== day ? labFriends[0] : this.log.worked !== day ? labFriends[1] : collegeDoor
    }
    if (!this.arrived) return west
    return g.p.distanceTo(east) < 65 &&
      this.log.attended === g.story.life.day &&
      this.log.worked === g.story.life.day
      ? east
      : campus
  }
  goal(g: Game) {
    const day = g.story.life.day
    if (!g.inside)
      return this.arrived
        ? this.log.attended === day && this.log.worked === day
          ? 'Take the M14 home'
          : 'Enter Midtown College'
        : 'Catch the M14 to college'
    return this.log.attended !== day
      ? 'Meet Rina in Biology 201'
      : this.log.worked !== day
        ? 'Help Dev with the newspaper'
        : 'Class and shift done • exit through the atrium'
  }
  begin(g: Game, home: boolean) {
    this.inbound = home
    this.ride = 0.001
    g.road.planTrip(g)
    this.facing = home ? 1 : -1
    g.v.set(0, 0, 0)
    g.drones = []
    this.advance(g, 0)
  }
  advance(g: Game, dt: number) {
    this.ride += dt
    this.section = this.trip.sample(this.ride, this.bus, this.heading, this.chase)
    if (this.ride > 2.1) g.p.copy(this.bus)
    if (this.ride >= this.trip.duration) this.finish(g)
  }
  finish(g: Game) {
    if (!this.ride) return
    this.ride = 0
    const l = g.story.life
    this.arrived = !this.inbound
    l.hour = Math.min(23.7, l.hour + 0.32)
    l.place(g, 'street', this.inbound ? west.clone().setZ(447.4) : east.clone().setZ(422.65))
    if (this.inbound) {
      this.daily = false
      if (g.story.between) {
        g.story.endShift(
          g,
          'Home from college',
          'Dev kept a copy of today’s paper for June. You have ' +
            this.log.credits +
            ' credits and $' +
            this.log.pay +
            ' in student pay.',
        )
        return
      }
    }
    if (this.inbound && g.outing && l.partner && !l.connected && l.week === 3) {
      l.set(g, 'handoff')
      g.message(l.partner + ' is waiting for the radio', 3)
      return
    }
    l.face(g, this.inbound ? lobby : campus)
    if (g.outing) g.story.save()
    g.message(this.inbound ? '314 West • walk to the blue awning' : 'Midtown College • enter the atrium', 2)
  }
  open(g: Game, n: number) {
    this.which = n
    const day = g.story.life.day,
      done = (n ? this.log.worked : this.log.attended) === day
    const l = g.story.life
    if (!g.story.between && g.outing && l.study && n === (l.beat === 'class' ? 0 : 1)) {
      this.correct = -3
      this.prompt = n
        ? 'Do photos, ek front page. Rescue waali ya mohalle ki team waali? Pete, aaj editor tum ho!'
        : 'Tower band ho tab bhi hamaara backup radio chalta hai. Aaj ek hi receiver bana sakte hain. Kisko dein?'
      this.choices = n
        ? ['The neighborhood crew', 'Spider-Man’s rescue', 'Let me think']
        : ['Luis • extra time', 'Rosa • medical aid', 'Let me think']
      g.story.modal = 'campus'
      return
    }
    this.correct = -1
    this.prompt = n
      ? done
        ? 'Paper chhap gaya! Kal yahin milein? Coffee meri, bill tera.'
        : 'Peter, photo desk pe teri shift rakhi hai. Bus aane tak time hai?'
      : done
        ? 'Prototype chal gaya! Aaj lab mein sirf coffee jali. Thanks!'
        : 'Aa gaye, Pete! Aaj lab partner banoge? Pichhla partner toh spider dekh ke bhaag gaya.'
    this.choices = done
      ? ['Catch up', 'See you later']
      : [n ? 'Work a shift' : 'Join class', 'Catch up', 'Maybe later']
    g.story.modal = 'campus'
  }
  teach(g: Game) {
    const [title, question, right, wrong] = lectures[this.topic]
    this.which = 2
    this.prompt = title + ' • ' + question
    this.correct = (this.topic + 1) % 2
    this.choices = this.correct ? [wrong, right, 'Leave class'] : [right, wrong, 'Leave class']
    g.story.modal = 'campus'
  }
  answer(g: Game, k: number) {
    if (this.which === 2) {
      if (k === 2) {
        g.story.modal = ''
        return
      }
      const [title, , , , why, formula] = lectures[this.topic]
      if (k !== this.correct) {
        this.prompt = 'Hint • ' + formula + '. ' + lectures[this.topic][1]
        return
      }
      this.log.lessons++
      this.save(g.story.life.day)
      g.story.life.show(g, this.names[2], title, why + '   •   Lecture notes saved in locker 14.')
      return
    }
    const l = g.story.life,
      n = this.which,
      d = l.day,
      q = (n ? shifts : lessons)[(d - 1) % 4]
    if (k === this.choices.length - 1 && this.correct < 0) {
      g.story.modal = ''
      return
    }
    if (this.correct === -3) {
      if (n) {
        l.feature = k === 0 ? 'crew' : 'hero'
        if (this.log.worked !== d) this.log.pay += 35
        this.log.worked = d
      } else {
        l.partner = k === 0 ? 'Luis' : 'Rosa'
        if (this.log.attended !== d) this.log.credits++
        this.log.attended = d
      }
      l.hour = Math.min(22, l.hour + 2)
      this.save(d)
      l.set(g, 'exit')
      if (n) l.show(g, 'The Midtown Record   /   Peter Parker', l.article[0], l.article[1])
      else
        l.show(
          g,
          'Rina   /   Applied physics',
          'One good receiver',
          l.partner === 'Luis'
            ? '“Luis ko sabse pehle shehar ki khabar milti hai. Use pata hoga kaunsi gali khaali karwaani hai.” Ride the M14 home and tune the radio with Luis.'
            : '“Kal clinic ki phone line do baar gayi. Ab madad bulaane ka backup hoga.” Take the M14 home and tune the radio with Rosa.',
        )
      return
    }
    if (this.correct === -1 && this.choices[k] === 'Catch up') {
      const talks = n
        ? [
            'West 14th pe mask waala udd gaya. Photo mili ya phir lens cap lagi thi?',
            'Mummy ne tera pehla front page fridge pe lagaaya. Meri report card bhi chhup gayi. Thanks!',
            'Bus phir chhoot gayi. Class ke baad stop tak chalein?',
          ]
        : [
            'Lab ki smell bilkul Dadaji ke garage jaisi hai. Meri pehli cycle wahin bani thi.',
            'Rescue ki news dekhi? Mera bhai ab breakfast pe bhi mask pehenta hai. Doodh kaise piyega?',
            'Class ke baad gaayab ho jaate ho, Pete. Kabhi M14 pe mere liye seat bhi bacha lo.',
          ]
      this.prompt = talks[this.log.met++ % 3]
      this.choices = ['Ask about their day', 'Excuse yourself']
      this.correct = -2
      this.save(d)
      return
    }
    if (this.correct === -2) {
      l.show(
        g,
        this.names[n],
        n ? 'After the deadline' : 'After class',
        n
          ? '“Busy tha yaar, editor ne poora page mohalle ko de diya. Agli story night shift pe karni hai.”'
          : '“Practical exam aa raha hai. Class ke baad rover test karein? Is baar wheels bhi laana.”',
      )
      return
    }
    if (this.correct < 0) {
      this.correct = (d + n) % 2
      this.prompt = q[0]
      this.choices = this.correct ? [q[2], q[1]] : [q[1], q[2]]
      return
    }
    if (this.correct !== k) {
      l.show(
        g,
        this.names[n],
        'Try another approach',
        n
          ? '“Sources aur camera settings phir check karte hain.”'
          : '“Idea test karte hain. Ek aur design try karein?”',
      )
      return
    }
    if (n) {
      this.log.worked = d
      this.log.pay += 35
    } else {
      this.log.attended = d
      this.log.credits++
    }
    l.hour = Math.min(23.6, l.hour + (n ? 3 : 1.5))
    this.save(d)
    if (g.story.between) l.set(g, this.log.attended !== d ? 'class' : this.log.worked !== d ? 'work' : 'exit')
    else if (g.outing && l.study && n === (l.beat === 'class' ? 0 : 1)) l.set(g, 'exit')
    if (!g.outing) l.face(g, this.destination(g))
    l.show(
      g,
      this.names[n],
      n ? 'Shift complete   /   +$35' : 'Class complete   /   +1 credit',
      q[3] + '   •   ' + this.log.credits + ' credits   /   $' + this.log.pay + ' earned',
    )
    if (g.outing) g.story.save()
  }
}
