import { NightShift } from './night.ts'
import { flat } from './home.ts'
import { dayCall, type Shift, type Plan } from './calendar.ts'
import { Frequency, juneLines, safeEnding, recordings } from './frequency.ts'
import { Life, type StationClue, lostBag, neighbor, roofExit, room } from './life.ts'
export { lostBag, neighbor }
import { Siege, type Beast } from './siege.ts'
import { Vector3 as V } from 'three'
import { Enemy, deck } from './combat.ts'
import type { Game } from './game.ts'
import { spawn, clamp, avenues } from './layout.ts'

export const plaza = new V(-468, 0, 180)
export const lab = new V(-396, 86, 324)
export const market = new V(-252, 0, 297)
export const pier = new V(396, 48, 36)
export const needle = new V(-108, 158, -324)
export const survivors = [
  [-9, 5],
  [10, 2],
  [0, -8],
].map(([x, z]) => plaza.clone().add(new V(x, 0, z)))
export const foes = {
  Gilt: [350, 0xc88329, 0xffdf8e, 'Vault slam'],
  Prism: [340, 0x7338a3, 0xe794ff, 'Mirror mines'],
  Keel: [280, 0x166888, 0x46fbff, 'Riptide'],
  Kitewire: [225, 0xb8c6d0, 0xff6056, 'Wire shot'],
  Kiln: [255, 0xac3226, 0xffae26, 'Fire trail'],
  Rook: [290, 0x364776, 0x65a5ff, 'Siege line'],
  Sandman: [425, 0xc18850, 0xffde8f, 'Boulder fall'],
  Pitch: [18, 0x1e2447, 0xb878ff, 'Tar fissure'],
  Nautilus: [18, 0x14616b, 0x48fff7, 'Anchor sweep'],
  Meridian: [640, 0xe4d4bd, 0x4affdc, 'Gravity well'],
} as const
export type Boss = keyof typeof foes
type Task = 'errand' | 'theft' | 'fight' | 'travel' | 'rescue' | 'circuit' | 'choice' | 'end'
type Chapter = {
  part: number
  title: string
  at: V
  hero: number
  task: Task
  objective: string
  cast?: Boss[]
  siege?: Beast
  item?: string
  person?: string
  script: string[]
  from?: V
  code?: number[]
}
export const patrolStart = deck.clone().add(new V(1.6, 0, 13))
export const chapters: Chapter[] = [
  {
    part: 1,
    title: 'First light',
    at: deck,
    task: 'errand',
    hero: 0,
    objective: 'Reach Midtown College',
    script: [
      'Peter Parker|Saat baj gaye? Nayi lab ka pehla din, aur mera alarm bhi chhutti pe! Bus pakadni hai.',
      'Aunt June   /   Voicemail|' + juneLines[0],
      'Peter Parker|New York mein sirf Luis ki bus lunch bhi deliver karti hai. Aaj tip mein ek paratha pakka.',
      'Neha   /   M14 group|Pete, Jo ki didi Neha bol rahi hoon. Kal se band station ke neeche drilling ho rahi hai. Meri shift mein toh koi kaam nahi chal raha.',
      'Neha   /   Station safety|Agar radio gaya toh pipe pe teen baar knock karoongi. Group mein awaaz aur purana map daala hai. Ek backup rakh le?',
    ],
  },
  {
    part: 1,
    title: 'Eight fathoms',
    at: deck,
    hero: 0,
    task: 'fight',
    siege: 'Nautilus',
    cast: ['Nautilus'],
    objective: 'Defend the Midtown crossing',
    script: [
      'Luis   /   M14|Koi road phaad ke baahar aaya hai! Meri bus safe hai, agla block full hai. Koi sun raha hai?',
      'Miles|Aath haath, ek bada engine. Nautilus road tod ke aa gaya! Malbe ke neeche log hain!',
      'Peter|Grid fail hone mein 90 seconds! Gold generator pe web maarna hai aur haathon se bachna hai.',
    ],
  },
  {
    part: 1,
    title: 'Call home',
    at: deck,
    hero: 0,
    task: 'theft',
    objective: 'Web the phone thief',
    item: 'phone',
    person: 'Jo',
    script: [
      'Jo|Main behen ko call kar rahi thi. Red backpack waala mera phone le gaya!',
      'Peter|Aap yahin rukiye. Uski agli location pavement hai. Live location.',
    ],
  },
  {
    part: 1,
    title: 'Hostile takeover',
    at: deck,
    hero: 0,
    task: 'fight',
    objective: 'Disable Gilt’s vault armor',
    cast: ['Gilt'],
    script: [
      'Miles|Jo ke phone pe emergency call aayi. Midtown ki saari lines Aureate Tower ke owner Gilt tak jaati hain.',
      'Peter|Gilt, help maangne ka bhi bill bana diya? Busy tone ka alag se tax hai kya?',
      'Gilt|Lines mere paas hain. Nau baje City Hall unhein waapas khareed sakta hai.',
      'Peter|34th Street pe ek bachcha lift mein phansa hai. Woh nau baje tak wait nahi karega.',
    ],
  },
  {
    part: 2,
    title: 'The last M14',
    at: lab,
    from: deck,
    hero: 0,
    task: 'travel',
    objective: 'Take the receiver to Venn’s workshop',
    script: [
      'Dr. Venn|Gilt ke armour mein mera receiver hai. Workshop le aao, dekhna hai usne kya badla.',
      'Luis   /   M14|Koi sun raha hai? Bus mein solah log hain aur brake pedal seedha floor tak jaa raha hai!',
      'Peter|Arre, ye toh meri bus hai! Luis, curb se door rakho. Teen webs se speed kam karke doors kholta hoon.',
    ],
  },
  {
    part: 2,
    title: 'First touch',
    at: lab,
    hero: 0,
    task: 'circuit',
    objective: 'Synchronize the prosthetic hand',
    code: [1, 0, 2, 1],
    script: [
      'Dr. Venn|Ungliyaan dekho. Main sochti hoon aur ye haath hilta hai. Kal isse cup ki garmi bhi mehsoos hui.',
      'Peter|Mayor ne das hazaar receivers order kiye? Itne haath kaun use karega?',
      'Dr. Venn|Mujhe laga clinics ke liye hain. Signal trace karo. Contacts jis order mein chamkein, usi mein connect karo.',
    ],
  },
  {
    part: 2,
    title: 'A second after',
    at: plaza,
    from: lab,
    hero: 1,
    task: 'travel',
    objective: 'Get Miles to City Hall',
    script: [
      'Miles|Seedhiyon pe flash hua. City Hall ka poora front ud gaya!',
      'Peter|Miles, plaza se teen emergency signals aa rahe hain.',
      'Miles|Dad ki duty usi ceremony mein hai. Main aa raha hoon.',
    ],
  },
  {
    part: 2,
    title: 'Roll call',
    at: plaza,
    hero: 1,
    task: 'rescue',
    objective: 'Reach the trapped civilians',
    script: [
      'Dispatcher|Officer Morales ko andar lautte dekha tha. Courtyard mein phanse logon tak koi pahunch sakta hai?',
      'Miles|Courtyard main sambhaalta hoon. Dad ka channel khula rakhna.',
    ],
  },
  {
    part: 2,
    title: 'Broken glass',
    at: deck,
    hero: 1,
    task: 'fight',
    objective: 'Stop Prism on the avenue',
    cast: ['Prism'],
    script: [
      'Prism|Nishaana mayor ka private switchboard tha. Usne poori building usse jod rakhi thi.',
      'Miles|Tumne bheed dekhi thi. Tum jaante the log andar hain.',
      'Prism|Corner market waali se Undertow ka poochhna. Agar bach gaye toh.',
    ],
  },
  {
    part: 3,
    title: 'An open channel',
    at: market,
    from: plaza,
    hero: 1,
    task: 'travel',
    objective: 'Find Lin at Canal Coffee',
    script: [
      'Dispatcher|Miles, tumhare dad chhe logon ko bacha laaye. Aakhri insaan ke liye waapas gaye. Mujhe afsos hai, woh nahi rahe.',
      'Miles|Subah unka phone aaya tha. Maine bajne diya. Socha school ke baad call kar loonga.',
      'Peter|Main tumhare saath chalta hoon. Chaaho toh radio band rakhte hain.',
      'Miles|Ruko. Plaza ke upar woh orange boxes, Dad ke flight recorders hain. Main sunna chahta hoon unhone kya suna.',
      'Peter|Lin ko call karta hoon. Girne se pehle web se pakad lo. Coffee shop pe backup kholenge.',
    ],
  },
  {
    part: 3,
    title: 'Undertow',
    at: market,
    hero: 1,
    task: 'circuit',
    objective: 'Decode the mayor’s archive',
    code: [2, 0, 1, 2, 0],
    script: [
      'Lin|Puraane payphone se radio tak wire lagaayi. Mayor kisi Undertow ka test kar raha tha.',
      'Miles|Recorder mein ek file hai. Dad ka badge number hi key hai.',
      'Lin|Coffee ke paison ke saath yahaan chhod gaye the. Kehte the tum puzzles mein tez ho.',
    ],
  },
  {
    part: 3,
    title: 'Across the dark',
    at: avenues[1],
    from: market,
    hero: 0,
    task: 'travel',
    objective: 'Cross the river to Breakwater',
    script: [
      'Peter|Mayor ne Undertow ko har emergency radio se jod diya. Ek broadcast se shehar bhar mein log gir rahe hain.',
      'Dr. Venn|Interface se rokne gayi thi. Ab har awaaz haathon se aati hai. Pata hi nahi kaunse khayaal mere hain.',
      'Peter|Mara, ise utaaro. Milke theek kar lenge.',
      'Meridian|Breakwater ke saare darwaaze khul gaye. Towers girenge toh shayad ek pal ki khaamoshi milegi.',
      'Rina   /   College radio|Spider-Man, bridges ki lights gayi! Har antenna tak zip karo aur coupling pe web maaro. Lab se line jodti hoon.',
    ],
  },
  {
    part: 3,
    title: 'Breakwater  /  01',
    at: avenues[1],
    hero: 0,
    task: 'fight',
    objective: 'Protect the crossing',
    cast: ['Keel', 'Kitewire'],
    script: [
      'Keel|Ye relay gira diya toh hamaara record saaf.',
      'Kitewire|Aur masks le gaye toh bonus bhi milega.',
      'Peter|Miles, ek ek karke aa rahe hain. Main inhein antennas se door rakhoonga.',
    ],
  },
  {
    part: 3,
    title: 'Breakwater  /  02',
    at: avenues[1],
    hero: 1,
    task: 'fight',
    objective: 'Keep the fire off the relay',
    cast: ['Kiln', 'Rook'],
    script: [
      'Rook|Bas, bahut hue siren aur orders. Sab jala do.',
      'Miles|Main avenue pe hoon, Spider-Man. Rescue boats ko nikaalo.',
    ],
  },
  {
    part: 3,
    title: 'Shards',
    at: avenues[1],
    hero: 0,
    task: 'fight',
    objective: 'Silence Prism’s transmitter',
    cast: ['Prism'],
    script: [
      'Prism|Tumne wires kaat diye? Main toh ret ke har daane se signal bhej sakta hoon.',
      'Peter|Miles, island ka network disconnect karo. Transmitter main sambhaalta hoon.',
    ],
  },
  {
    part: 3,
    title: 'Tide of sand',
    at: avenues[1],
    hero: 0,
    task: 'fight',
    siege: 'Sandman',
    cast: ['Sandman'],
    objective: 'Defend Breakwater',
    script: [
      'Dispatcher|Breakwater ka rescue network jaa raha hai. Road se ret ka toofaan uth raha hai.',
      'Peter|Moving core pe hit kar sakta hoon. Iska attack isi pe kaise paltoon?',
      'Miles|Avenue se khaali bus kheench ke uspe phenko. Shell toot jaayega. Aur please, khaali bus hi lena!',
    ],
  },
  {
    part: 3,
    title: 'A bag of groceries',
    at: avenues[1],
    hero: 0,
    task: 'theft',
    objective: 'Stop the bag snatcher',
    item: 'groceries',
    person: 'Nina',
    script: [
      'Nina|Store ke baahar kisi ne bag chheen liya. Ghar ki keys bhi usmein hain!',
      'Peter|Crossing pe rukiye. Aapka samaan abhi home delivery ki speed se aata hai.',
    ],
  },
  {
    part: 3,
    title: 'Black tide',
    at: avenues[2],
    hero: 1,
    task: 'fight',
    siege: 'Pitch',
    cast: ['Pitch'],
    objective: 'Keep West Side online',
    script: [
      'Miles|Road clear hai. Antenna pe ye kya reng raha hai?',
      'Dispatcher|Taarcoal ka monster. Naam rakha hai Pitch. Live wire pakad ke poora shehar paar kar leta hai.',
      'Peter|Taarcoal ubhare toh side mein dodge karo. Uski kheench rokne ke liye core pe web maaro.',
    ],
  },
  {
    part: 3,
    title: 'The last delivery',
    at: avenues[2],
    hero: 1,
    task: 'theft',
    objective: 'Recover a stolen parcel',
    item: 'parcel',
    person: 'Sol',
    script: [
      'Sol|Meri delivery chori ho gayi! Puri class art supplies ka wait kar rahi hai.',
      'Miles|Red backpack phir se? Bhai ne toh uniform bana li. Ek minute do.',
    ],
  },
  {
    part: 4,
    title: 'Second skin',
    at: lab,
    hero: 0,
    task: 'circuit',
    objective: 'Assemble the insulating suit',
    code: [0, 2, 1, 0, 1, 2],
    script: [
      'Miles|Peter, signal aaya tab tumhari aunt clinic mein madad kar rahi thi.',
      'Peter|June? Subah hi baat hui thi. Meri lunch ki tension le rahi thi.',
      'Miles|Unka room isolate kar diya hai. Venn ka reset chahiye.',
      'Peter|Unke haath ko garmi mehsoos hui thi. Matlab signal waapas bhi jaa sakta hai.',
      'Miles|Pattern main banaata hoon. Unke paas sirf tum pahunch sakte ho.',
    ],
  },
  {
    part: 4,
    title: 'The Needle',
    at: avenues[3],
    from: lab,
    hero: 0,
    task: 'travel',
    objective: 'Reach the street below the Needle',
    script: [
      'Peter|Insulation chal gaya. Aaj pehli baar apni awaaz sun paa rahi hoon.',
      'Miles|Reset pulse ko tower ke upar junction tak trace kiya hai.',
    ],
  },
  {
    part: 4,
    title: 'Meridian',
    at: avenues[3],
    hero: 0,
    task: 'fight',
    objective: 'Free Venn from the interface',
    cast: ['Meridian'],
    script: [
      'Meridian|Main toh logon ko unke haath waapas dena chahti thi.',
      'Peter|Aapne hi sikhaya tha, naazuk cheez ko kitni narmi se pakadna hai.',
      'Meridian|Main chhod nahi paa rahi.',
      'Peter|Toh thoda bojh mujhe uthaane dijiye.',
    ],
  },
  {
    part: 4,
    title: 'One pulse',
    at: spawn,
    hero: 0,
    task: 'choice',
    objective: 'Connect the city relay',
    script: [
      'Dr. Venn|Phir se hawa sun paa rahi hoon. Ek hi reset pulse hai. June tak bhej sakte ho.',
      'Peter|Aur public network pe bheja toh?',
      'Dr. Venn|Poora shehar jaag jaayega. Par June ke room tak signal nahi jaayega.',
      'Miles|Transmitter tumhaara hai. Main yahin hoon, Pete.',
    ],
  },
  {
    part: 4,
    title: 'The last signal',
    at: spawn,
    hero: 0,
    task: 'end',
    objective: 'New York is back online',
    script: [
      'Dispatcher|Queens se jawaab aa raha hai. Brooklyn bhi. Wards mein log jaag rahe hain.',
      'Peter|Hospital ka phone tha. Woh chali gayin, Miles.',
      'Miles|Dad itne lambe voice messages chhodte the. Aakhir mein phone rakhna bhool jaate the.',
      'Peter|June bhi. Kabhi kabhi background mein kettle sunaai deti thi.',
      'Miles|Thodi der yahin baithein?',
      'Peter|Haan. Radio chalu rehne do.',
    ],
  },
]
export type Hazard = { p: V; r: number; age: number; wait: number; source: Boss }
export const firstSiege = chapters.findIndex((s) => s.siege)
export const lastRescue = chapters.map((s) => s.task).lastIndexOf('theft')
const quickRoute = chapters.flatMap((s, i) => (s.siege || s.task === 'theft' ? [i] : []))
const previousOrder = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 1, 2, 19, 20, 21, 22, 23]

const mainSave = 'skyline.story.5'
const homeSave = 'skyline.story.home.1'
type Modal =
  | 'dispatch'
  | 'planner'
  | 'archive'
  | 'radio'
  | 'campus'
  | 'calls'
  | 'report'
  | ''
  | 'title'
  | 'modes'
  | 'scene'
  | 'puzzle'
  | 'pause'
  | 'down'
  | 'choice'
  | 'credits'
  | 'secured'
export class Campaign {
  life = new Life()
  origin = false
  originChapter = 0
  originPhase = 0
  private resumeCity?: ReturnType<Life['snapshot']>
  playOrigin(g: Game) {
    this.resumeCity = this.life.snapshot()
    this.origin = this.challenge = true
    if (this.replay) {
      this.life.readCity(this.replay)
      Object.assign(this.life, {
        week: this.replay.week ?? 1,
        rep: this.replay.rep,
        day: this.replay.day,
        hour: this.replay.hour,
        calls: this.replay.calls,
      })
    }
    this.enter(g, this.originChapter, this.originPhase)
  }
  leaveOrigin() {
    if (!this.origin) return
    if (this.resumeCity) Object.assign(this.life, this.resumeCity)
    this.resumeCity = undefined
    this.origin = false
  }
  finishClass(g: Game) {
    if (!this.origin) {
      this.enter(g, 3)
      return
    }
    this.replay = undefined
    this.originChapter = this.originPhase = 0
    this.checkpoint = this.storyPhase
    this.title(g)
    this.save()
  }
  frequency = new Frequency()
  afterBreakfast = false
  breakfast(g: Game) {
    if (!this.alternate || this.modal !== 'credits') return
    const day = Math.max(3, this.life.day) + 14
    this.roam(g, true, true)
    this.life.day = day
    this.afterBreakfast = true
    this.life.reunion(g)
    g.message('Talk to June or check the morning paper', 3)
  }
  restoredTravel = -1
  night = new NightShift()
  playNight(g: Game) {
    if (this.modal !== 'archive') return
    this.earlier = { hour: this.life.hour, day: this.life.day, rain: g.rain }
    this.rehearsal = true
    this.index = 0
    this.frequency.id = -1
    this.night.start(g)
  }
  rehearsal = false
  alternate = false
  taps = 0
  knockTime = -20
  private earlier?: { hour: number; day: number; rain: boolean }
  // The first rescue follows the boss without renumbering older campaign saves.
  beams = 0
  collapseTime = 75
  bracePause = 0
  supports = [new V(-12, 9, -13), new V(-5, 7, -13), new V(2, 10, -13), new V(-6, 4, -12)].map((v) =>
    v.add(deck),
  )
  get collapse() {
    return this.index === 2 && this.checkpoint === 1 && !this.dispatch && (!this.challenge || this.origin)
  }
  brace(g: Game) {
    if (!this.collapse || this.bracePause > 0) return
    if (g.distance > 29) {
      g.message('Move within 29 m of the facade')
      return
    }
    const point = this.supports[this.beams]
    this.life.face(g, point)
    g.fight.webPose = 0.4
    g.cast = 0.38
    g.effect('web', g.p.clone().add(new V(0, 1.3, 0)), point)
    g.effect('hit', point)
    if (this.beams === 3) {
      this.life.award(g, 10)
      this.enter(g, 2)
      return
    }
    this.beams++
    this.bracePause = 0.88
    g.message(this.beams === 3 ? 'Structure stable • pull the worker free' : 'Support secured', 1)
  }
  get backToClass() {
    return this.index === 2 && this.checkpoint === 2 && !this.dispatch && (!this.challenge || this.origin)
  }
  private openingCall = false
  get stationSignal() {
    if (this.modal === 'scene')
      return this.choosingClue || (this.collapse && this.life.clue === 'knocks' && this.line === 1)
    return (
      !this.modal &&
      this.index === 0 &&
      this.life.week === 1 &&
      this.life.clue === 'knocks' &&
      this.life.school.inbound &&
      this.life.school.ride >= 5 &&
      this.life.school.ride < 9
    )
  }
  get choosingClue() {
    return (
      this.modal === 'scene' &&
      this.index === 0 &&
      this.openingCall &&
      !this.life.clue &&
      this.line === this.stage.script.length - 1
    )
  }
  keepClue(g: Game, clue: StationClue) {
    if (!this.choosingClue) return
    this.life.clue = clue
    this.save()
    // The extra line is Peter's reply. Skipping the scene still starts the original route.
    this.advance(g)
  }
  get dialogue() {
    const clue = this.life.clue
    if (this.index === 0) {
      if (this.openingCall && clue)
        return [
          ...this.stage.script,
          clue === 'knocks'
            ? 'Peter|Do chhote, ek lamba. Save kar liya, Neha. Agar Luis bhi aise horn bajaaye toh meri bus kabhi miss na ho.'
            : 'Peter|Map mil gaya. West gate se seedha pehle support tak! Luis ko bhi bhej diya. Ab meri bus rok ke rakhna!',
        ]
      if (!this.openingCall)
        return [
          'Peter   /   Day ' +
            this.life.day +
            '|' +
            (clue === 'knocks'
              ? 'Neha ke teen knocks phone pe safe hain. Ab apna kaam khatam karta hoon.'
              : clue === 'map'
                ? 'Station ka map Luis ke paas hai. Ab apna kaam khatam karta hoon.'
                : 'Chalo, jahaan chhoda tha wahin se shuru karte hain.'),
          'Next up|' + this.life.goal,
        ]
      return this.stage.script
    }
    if (this.index === 1 && this.siege && !this.siege.direct)
      return [
        this.stage.script[0],
        'Miles|Moving core pe hit karo. Har relay charge karo aur jawaabi fire se door raho.',
      ]
    if (this.index === 1 && this.siege?.direct && this.siege.assist)
      return [
        this.siege.assist === 'Luis'
          ? 'Luis   /   M14|Rina, tumhaara chhota radio kamaal hai! Bus route clear hai. Grid jaane mein do minute hain.'
          : 'Rosa   /   Clinic|Awaaz aa rahi hai, Spider-Man. Meri team ek baar heal kar sakti hai. Dhyaan se.',
        'Miles|Lab waali awaaz! Wahi pattern. Saare haathon ki power us gold generator se aa rahi hai.',
        'Peter|Aath haath aur ek hi plug? Gold power unit pe web maarta rahoonga jab tak toot na jaaye.',
      ]
    if (!this.challenge && this.siege?.direct && this.siege.monster !== 'Nautilus' && this.life.escort)
      return [
        this.life.escort === 'Luis'
          ? 'Luis   /   M14|Headlights pehchaani? Raasta clear kar diya. Tumhaara Focus full hai.'
          : 'Rosa   /   Clinic|Hum paanch radio pe hain. Tum gire toh first aid hum denge.',
        ...this.stage.script,
      ]
    if (this.between && this.shift === 'theft')
      return [this.stage.script[0], 'Peter|Aap yahin nazar ke saamne rahiye. Abhi leke aata hoon.']
    if (this.index === 3 && this.life.feature)
      return [
        this.life.feature === 'hero'
          ? 'Dev   /   Text|Pete, uski aankh mein reflection zoom kar! Truck ka naam dikh raha hai. Aureate.'
          : 'Dev   /   Text|Teri photo waalon ka call tha. West 14th khodne waale saare trucks Aureate ke the.',
        ...this.stage.script,
      ]
    if (this.collapse)
      return [
        'Channel 8   /   Breaking news|Nautilus ki maut ho gayi hai. Spider-Man ne power supply todi aur aathon haath gir gaye. Station se door rahein.',
        clue === 'map'
          ? 'Luis   /   M14|Pete ka map mil gaya! West gate se crew andar hai. Pehla support secure hai, Neha abhi bhi phansi hai!'
          : clue === 'knocks'
            ? 'Peter|Do chhote, ek lamba. Recording se match ho gaya! Neha neeche hai. Pandrah second bach gaye!'
            : 'Luis   /   M14|Puraane station ki deewaar gir rahi hai! Maintenance platform pe koi phansa hai!',
        clue === 'map'
          ? 'Peter|Bas do supports aur. Phir Neha ko web se upar kheenchta hoon.'
          : 'Peter|Teen supports toote hain. Web se steel pe baandh ke worker ko kheench loonga.',
      ]
    if (this.index === 2 && clue && !this.backToClass && (!this.challenge || this.origin) && !this.dispatch)
      return [
        'Jo|Aapne meri didi ko bacha liya! Par usne drilling ka video mere phone pe bheja tha. Red backpack waala phone leke bhaag gaya!',
        'Peter|Toh chori nahi, saboot mita raha hai. Jo, Neha ke saath rahiye. Main dekh loonga.',
      ]
    if (this.backToClass)
      return [
        ...(clue
          ? [
              clue === 'map'
                ? 'Neha   /   M14 group|Pete, tere map ki wajah se crew time pe aa gayi. Aur haan, drilling waali van ki photo Jo ke phone mein mil gayi.'
                : 'Neha   /   M14 group|Aaj ghar ke darwaaze pe teen knock kiye toh Jo ne seedha gale laga liya. Drilling waali van ki photo mil gayi, Pete.',
            ]
          : []),
        'Peter   /   The following morning|TV pe meri gali! Dev ko campus paper ke liye photo deni hai. Abhi M14 mil sakti hai.',
        'Dev   /   Text|Camera le aana. Padosiyon ko bachaane waale log front page pe hone chahiye.',
      ]
    if (this.stage?.task === 'choice' && clue && !this.rehearsal)
      return [
        ...this.stage.script,
        clue === 'knocks'
          ? 'Neha   /   Channel 14|Spider-Man, station se Neha. Uss din tumne mere teen knocks sune the. Aaj meri poori shift sun rahi hai. Signal bhejo.'
          : 'Neha   /   Channel 14|Spider-Man, station se Neha. Uss map pe ek puraana raasta tha. Usse meri crew clinic pahunch gayi. Ab hum bhi sun rahe hain.',
        'Peter|June har raat mere liye teen baar radiator bajaati thi. Aaj meri baari hai.',
      ]
    return this.stage?.task === 'end' && this.alternate ? safeEnding : this.stage.script
  }
  get voice() {
    if (this.modal === 'campus' && this.life.school.correct === -3) return this.life.school.which ? 7 : 4
    if (this.modal === 'radio') return this.life.partner === 'Luis' ? 5 : 6
    if (
      this.modal === 'scene' &&
      this.index === 0 &&
      this.line === 1 &&
      this.dialogue[1]?.includes(juneLines[0])
    )
      return 1
    if (this.modal === 'report' && this.life.report[2].includes(juneLines[1])) return 2
    if (this.modal === 'choice' && this.heard && this.taps === 0) return 3
    return 0
  }
  playRecording(g: Game, slot: number) {
    if (
      this.modal !== 'archive' ||
      slot < 0 ||
      slot > 3 ||
      !Number.isInteger(slot) ||
      (slot === 3 && !this.frequency.unlocked)
    )
      return
    this.earlier = { hour: this.life.hour, day: this.life.day, rain: g.rain }
    this.rehearsal = true
    this.enter(g, slot === 3 ? chapters.length - 2 : recordings[slot].chapter)
  }
  private leaveRecording(g: Game) {
    this.frequency.id = -1
    if (this.earlier) {
      this.life.hour = this.earlier.hour
      this.life.day = this.earlier.day
      g.rain = this.earlier.rain
      this.earlier = undefined
    }
    this.rehearsal = false
  }
  archive(g: Game) {
    this.title(g)
    this.modal = 'archive'
  }
  knock(g: Game) {
    if (this.modal !== 'choice' || !this.frequency.unlocked || !this.heard) return
    this.knockTime = g.time
    if (++this.taps === 3) {
      this.alternate = true
      this.frequency.won = true
      this.frequency.save()
      this.enter(g, this.index + 1)
    }
  }
  closeReport(g: Game) {
    if (this.rehearsal && !this.frequency.active) this.archive(g)
    else this.modal = ''
  }
  replay?: ReturnType<Life['snapshot']>
  intro?: ReturnType<Life['snapshot']>
  get opening(): string {
    return this.life.beat
  }
  recover(g: Game) {
    this.life.recover(g)
  }
  damage: Siege | null = null
  carrying = false
  owner = new V()
  relayMode = false
  siege: Siege | null = null
  checkpoint = 0
  challenge = false
  returning = false
  castIndex = 0
  quick = firstSiege
  quickPhase = 0
  storyPhase = 0
  index = -1
  saved = -1
  completed = false
  // Scanner calls reuse the street scenes and keep the campaign slot untouched.
  queuedCall = -1
  dispatch = false
  tune(g: Game) {
    const slots = chapters.flatMap((chapter, i) => (chapter.task === 'theft' ? [i] : []))
    const index = (this.queuedCall = slots[(slots.indexOf(this.queuedCall) + 1) % slots.length])
    const c = chapters[index]
    this.life.show(
      g,
      'Midtown   /   Police scanner',
      c.title,
      c.person +
        ' reported a stolen ' +
        c.item +
        '. Use the balcony to take this call, or tune the scanner again for another address.',
    )
  }
  launchCall(g: Game) {
    this.dispatch = true
    this.enter(g, this.queuedCall)
    this.queuedCall = -1
    this.modal = ''
    this.life.face(g, this.stage.at)
    g.v.copy(g.forward()).multiplyScalar(15)
    g.v.y = 5
    g.message(this.stage.objective, 2)
  }

  modal: Modal = ''
  line = 0
  connected = 0
  heard = false
  error = false
  rescued = new Set<number>()
  hazards: Hazard[] = []
  cooldown = 0
  cycle = 0
  phase = false
  pulseStart = 0
  plan?: Plan
  shift: Shift = 'home'
  get between() {
    return (
      !!this.plan && this.plan.next === this.index && !this.challenge && !this.rehearsal && !this.dispatch
    )
  }
  get stage() {
    if (this.between) {
      if (this.shift === 'theft') return chapters[[2, 16, 18][this.life.day % 3]]
      return chapters[0]
    }
    return chapters[this.index]
  }
  get active() {
    return this.index >= 0
  }
  get destination() {
    if (this.collapse) return this.supports[this.beams]
    if (this.backToClass) return this.life.target
    if (this.frequency.active) return this.frequency.point
    if (this.stage?.task === 'errand') return this.life.target
    if (this.siege)
      return this.siege.stranded ?? this.siege.generator ?? this.siege.unit?.pos ?? this.siege.pad
    if (this.returning) return this.owner
    return this.active
      ? this.stage.task === 'rescue'
        ? (survivors.find((_, i) => !this.rescued.has(i)) ?? plaza)
        : this.stage.at
      : undefined
  }
  // A second full campaign can start at home without replacing an existing save.
  private storageKey = mainSave
  load(fromHome = false) {
    this.storageKey = fromHome ? homeSave : mainSave
    const saveKey = this.storageKey
    try {
      const data = JSON.parse(localStorage.getItem(saveKey) ?? '{}')
      if (!fromHome && !localStorage.getItem(saveKey)) {
        const v4 = localStorage.getItem('skyline.story.4')
        const old = JSON.parse(v4 ?? localStorage.getItem('skyline.story.3') ?? '{}')
        data.saved = previousOrder[!v4 && old.saved >= 12 ? old.saved + 6 : old.saved]
        data.storyPhase = old.storyPhase
        data.completed = old.completed
        if (v4 && (old.quick !== 12 || old.quickPhase)) {
          data.quick = previousOrder[old.quick]
          data.quickPhase = old.quickPhase
        }
      }
      if (data.quick === 0 || quickRoute.includes(data.quick)) this.quick = data.quick
      if ([0, 1, 2].includes(data.storyPhase)) this.storyPhase = data.storyPhase
      if ([0, 1, 2].includes(data.quickPhase)) this.quickPhase = data.quickPhase
      if (Number.isInteger(data.saved) && chapters[data.saved]) this.saved = data.saved
      if (data.restoredTravel === this.saved && recordings.some((r) => r.chapter === this.saved))
        this.restoredTravel = this.saved
      const plan = data.plan
      if (
        plan &&
        plan.next === this.saved &&
        [15, 17].includes(plan.next) &&
        Number.isInteger(plan.day) &&
        Number.isInteger(plan.due) &&
        plan.day > 0 &&
        plan.due > plan.day &&
        plan.due - plan.day <= 10
      )
        this.plan = plan
      this.completed = data.completed === true
      this.replay = data.replay
      if (this.replay && [0, 1, 2].includes(data.originChapter)) {
        this.originChapter = data.originChapter
        this.originPhase = [0, 1, 2].includes(data.originPhase) ? data.originPhase : 0
      }
      this.intro = data.intro
      if (data.life) {
        this.life.readCity(data.life)
        if (!Object.hasOwn(data.life, 'blackout') && this.saved >= 2 && this.saved <= 14)
          this.life.blackout = Math.max(5, data.life.day - (this.saved >= 3 ? 1 : 0))
        if (!Object.hasOwn(data.life, 'sandDay') && this.saved === 16)
          this.life.sandDay = Math.max(10, data.life.day)
        const { rep, day, hour, calls } = data.life
        Object.assign(this.life, { rep, day, hour, calls, week: data.life.week ?? 1 })
      }
    } catch {}
  }
  save() {
    const saveKey = this.storageKey
    if (this.rehearsal) return
    if (this.dispatch) {
      try {
        const saved = JSON.parse(localStorage.getItem(saveKey) ?? '{}')
        saved.life = this.life.snapshot()
        localStorage.setItem(saveKey, JSON.stringify(saved))
      } catch {}
      return
    }
    try {
      if (this.origin) {
        this.originChapter = this.index
        this.originPhase = this.checkpoint
        this.replay = this.life.snapshot()
      } else if (this.challenge) {
        if (this.index !== 0) this.quickPhase = this.checkpoint
      } else this.storyPhase = this.checkpoint
      if (this.index === 0) {
        if (this.challenge) this.replay = this.life.snapshot()
        else this.intro = this.life.snapshot()
      }
      localStorage.setItem(
        saveKey,
        JSON.stringify({
          plan: this.plan,
          saved: this.saved,
          restoredTravel: this.restoredTravel,
          intro: this.intro,
          replay: this.replay,
          life: this.resumeCity ?? this.life.snapshot(),
          originChapter: this.originChapter,
          originPhase: this.originPhase,
          completed: this.completed,
          storyPhase: this.storyPhase,
          quick: this.quick,
          quickPhase: this.quickPhase,
        }),
      )
    } catch {}
  }
  title(g: Game) {
    this.night.active = false
    this.leaveOrigin()
    this.shift = 'home'
    this.afterBreakfast = false
    this.leaveRecording(g)
    this.life.school.daily = false
    this.life.school.ride = 0
    this.dispatch = false
    this.queuedCall = -1
    this.challenge = this.returning = false
    this.siege = this.damage = null
    this.index = -1
    this.modal = 'title'
    this.hazards = []
    g.restart()
    g.teleport(new V(-365, 136, 351))
    g.civilian = false
    g.facing = -0.29
    g.hero = 0
    g.suits = [6, 2]
    g.noticeTime = 0
    g.drones = []
    g.rain = false
  }
  roam(g: Game, street = false, web = false) {
    this.night.active = false
    this.leaveOrigin()
    this.leaveRecording(g)
    this.life.school.daily = false
    this.life.school.ride = 0
    this.dispatch = false
    this.queuedCall = -1
    this.challenge = this.returning = false
    this.siege = this.damage = null
    this.index = -1
    this.modal = ''
    this.hazards = []
    g.hero = 0
    g.civilian = false
    g.suits = web || street ? [this.completed ? 5 : 6, 2] : [0, 0]
    g.restart()
    g.noticeTime = 0
    g.rain = street
    if (street) {
      g.teleport(market.clone().add(new V(11, 0, -0.4)))
      g.facing = g.yaw = -1.88
      g.pitch = 0.06
    }
  }
  startNetwork(g: Game) {
    this.challenge = true
    this.enter(g, this.quick, this.quickPhase)
  }
  // A break between monsters is part of the current campaign save. Replay and
  // boss practice never consume its days. Unfinished jobs restart at breakfast.
  morning(g: Game) {
    const plan = this.plan!
    const l = this.life
    this.shift = 'home'
    this.damage = this.siege = null
    this.returning = false
    this.hazards = []
    this.checkpoint = 0
    this.frequency.id = -1
    g.calls.stop()
    l.school.ride = 0
    l.school.arrived = l.school.daily = false
    l.day = plan.day
    l.hour = plan.evening ? 19.3 : 7.4
    l.beat = plan.evening ? 'rest' : 'journal'
    l.place(g, 'bedroom', room.clone().add(new V(0.05, 0, 1.36)))
    g.rain = l.day % 4 === 0
    this.modal = plan.evening ? '' : 'planner'
    this.save()
  }
  chooseDay(g: Game, shift: Shift) {
    if (!this.between || this.plan!.evening || this.shift !== 'home') return
    const l = this.life
    this.modal = ''
    this.shift = shift
    if (shift === 'night') {
      this.night.start(g)
      return
    }
    if (shift === 'college') {
      l.beat = 'class'
      l.flat(g, true)
    } else if (shift === 'theft') {
      this.enter(g, this.index)
    } else if (shift === 'volunteer') {
      l.zone = 'street'
      g.inside = false
      l.beat = 'duty'
      g.calls.start(g, dayCall(l.day))
    } else if (shift === 'clinic') {
      l.beat = 'aid'
      l.place(g, 'street', roofExit)
      g.civilian = false
      g.v.copy(g.forward()).multiplyScalar(14)
      g.message('Collect the prescription • deliver it to Rosa', 3)
    }
  }
  endShift(g: Game, title: string, body: string) {
    if (!this.between) return
    this.plan!.evening = true
    this.morning(g)
    this.life.show(
      g,
      'West 14th   /   ' + this.life.clock,
      title,
      body + ' Check the news in the living room or sleep in your bed.',
    )
  }
  sleepDay(g: Game) {
    if (!this.between || this.shift !== 'home') return
    const p = this.plan!
    p.day++
    p.evening = false
    if (p.day < p.due) {
      this.morning(g)
      return
    }
    this.plan = undefined
    this.life.day = p.day
    this.life.hour = 8.35
    g.inside = false
    this.enter(g, p.next)
  }
  retry(g: Game) {
    if (this.night.active) {
      this.night.start(g)
      return
    }
    if (this.between) {
      this.morning(g)
      return
    }
    this.enter(g, this.index, this.checkpoint)
    this.advance(g, true)
  }
  private spawnBoss(g: Game) {
    const s = this.stage
    const name = s.cast![this.castIndex]
    const d = new Enemy(
      ['Prism', 'Kitewire', 'Kiln', 'Pitch'].includes(name) ? 'guard' : 'heavy',
      s.at.clone().add(new V(0, 0, -1)),
    )
    d.name = name
    d.max = this.siege ? 18 : foes[name][0]
    d.hp = d.max - (this.siege?.count ?? 0)
    if (this.siege?.direct) {
      this.siege.unit = d
      d.max = this.siege.healthPool
      d.hp = (d.max * (3 - this.siege.phase)) / 3
    }
    g.drones = [d]
    g.fight.target = d
    g.fight.danger = true
    if (this.siege?.direct && !this.challenge && this.siege.monster !== 'Nautilus') {
      if (this.life.escort === 'Luis' && !this.siege.phase) g.fight.earn(100)
      if (this.life.escort === 'Rosa') this.siege.assist = 'Rosa'
    }
  }
  enter(g: Game, index?: number, phase = 0) {
    if (index === undefined) {
      this.shift = 'home'
      this.challenge = false
      index = this.saved >= 0 ? this.saved : 0
      phase = this.storyPhase
    }
    if (
      !this.challenge &&
      !this.dispatch &&
      !this.rehearsal &&
      (index === 15 || index === 17) &&
      this.index === index - 1 &&
      !this.plan &&
      (index === 15 ? this.life.blackout : this.life.sandDay)
    ) {
      const due = index === 15 ? (this.life.blackout || 5) + 5 : (this.life.sandDay || this.life.day) + 10
      const day = this.life.day + 1
      if (day < due) this.plan = { next: index, day, due, evening: false }
    }
    this.index = index
    if (this.between && this.shift !== 'theft') {
      this.saved = index
      this.morning(g)
      return
    }
    if (!this.rehearsal && !this.challenge && !this.dispatch && this.restoredTravel !== index)
      this.restoredTravel = -1
    this.frequency.id = -1
    this.taps = 0
    this.knockTime = -20
    if (this.stage.task !== 'end') this.alternate = false
    this.carrying = false
    this.owner.copy(this.stage.at).add(new V(-8.8, 0, -4))
    if (this.challenge && !this.origin && index !== 0) this.quick = index
    else if (!this.rehearsal && !this.dispatch && !this.challenge) this.saved = index
    this.castIndex = 0
    this.returning = false
    if (!this.relayMode && index === firstSiege) phase = 0
    this.checkpoint = phase
    this.damage = null
    if (!this.dispatch && !this.between && this.stage.task === 'theft') {
      const previous = chapters[index - 1]
      if (previous.siege) {
        this.damage = new Siege(previous.siege, previous.at, 2)
        this.damage.collapsed = 6
        this.damage.blastAge = 6
        this.damage.evacuated = 3
      }
    }
    this.siege = this.stage.siege ? new Siege(this.stage.siege, this.stage.at, phase) : null
    if (this.siege) this.siege.direct = !this.relayMode
    const s = this.stage
    this.line = this.connected = this.cycle = 0
    this.phase = this.error = this.heard = false
    this.rescued.clear()
    this.hazards = []
    this.modal = 'scene'
    this.cooldown = 1.6
    if (s.task === 'end') this.pulseStart = g.time
    g.hero = s.hero
    g.civilian = false
    g.suits = [s.part === 4 && s.task !== 'circuit' ? 5 : 6, 2]
    const start = (s.task === 'errand' ? patrolStart : (s.from ?? s.at)).clone()
    if (s.task === 'fight' || s.task === 'rescue' || s.task === 'theft') start.z += 7
    if (s.task === 'circuit' && s.at !== market) start.z += 2.6
    if (this.dispatch) {
      start.copy(roofExit)
      g.hero = 0
      g.suits[0] = 6
    }
    g.teleport(start)
    g.drones = []
    g.noticeTime = 0
    g.lapStart = -1
    g.facing = 0
    if (s.at === market && !s.from) g.facing = g.yaw = Math.PI
    if (s.from) g.yaw = g.facing = Math.atan2(s.at.x - start.x, start.z - s.at.z)
    if (this.siege) g.pitch = 0.07
    if (s.task === 'errand') {
      if (!this.challenge) this.plan = undefined
      this.life.begin(g, this.challenge ? this.replay : this.intro)
      this.openingCall = this.life.firstMorning && !this.life.clue
    } else {
      this.life.zone = 'street'
      if (!this.dispatch && this.life.day < 3) this.life.day = 3
    }
    if (s.task === 'travel') {
      if (this.rehearsal || this.restoredTravel !== index) this.frequency.setup(g, index)
      else {
        this.modal = ''
        const slot = recordings.findIndex((r) => r.chapter === index)
        g.rain = slot === 2
        if (slot === 2) g.teleport(new V(218, 3, -72))
        this.life.face(g, s.at)
        g.message(s.objective, 2)
      }
    }
    if (s.task === 'choice' || s.task === 'end') {
      this.life.hour = s.task === 'end' ? 6.12 : 5.24
      g.rain = false
    }
    if (index === 1) {
      if (this.siege?.direct && (!this.challenge || this.origin)) {
        this.siege.assist = this.life.helper
        if (this.siege.assist === 'Luis') this.siege.powerTime = 120
      }
      this.life.day = Math.max(5, this.life.day)
      g.rain = true
    }
    if (this.collapse) {
      this.beams = this.life.clue === 'map' ? 1 : 0
      this.bracePause = 0
      this.collapseTime = this.life.clue === 'knocks' ? 90 : 75
      g.rain = true
      this.life.face(g, this.supports[this.beams])
      g.pitch = -0.19
      this.save()
      return
    }
    if (this.backToClass) {
      this.damage = null
      g.rain = false
      const l = this.life
      l.day = Math.max((l.blackout || l.day) + 1, l.day)
      l.hour = 8.12
      l.school.arrived = false
      l.beat = 'work'
      l.place(g, 'flat', flat.clone().add(new V(0.17, 0, 1.94)))
      this.save()
      return
    }
    if (index === 12) g.rain = false
    this.save()
    if (s.cast || s.task === 'theft') {
      g.fight.wave = 1
      g.fight.center.copy(s.at)
      if (s.cast) this.spawnBoss(g)
      else {
        const thief = new Enemy('guard', s.at.clone().add(new V(1, 0, -3)))
        thief.hp = thief.max = 136
        g.drones = [thief]
        g.fight.target = thief
        g.fight.danger = true
      }
    }
  }
  advance(g: Game, skip = false) {
    if (this.modal !== 'scene') return
    if (!skip && ++this.line < this.dialogue.length) {
      if (this.stage.task === 'end' && this.alternate && this.line === 6) this.life.reunion(g)
      return
    }
    const task = this.stage.task
    this.modal =
      task === 'circuit' ? 'puzzle' : task === 'choice' ? 'choice' : task === 'end' ? 'credits' : ''
    if (task === 'errand') g.facing = g.yaw
    if (task === 'end' && !this.rehearsal) {
      this.completed = true
      this.intro = undefined
      this.saved = -1
      this.save()
    }
    if (task === 'theft' && !this.backToClass && !this.collapse)
      g.message('Web the thief, then return the stolen item', 2.6)
    if (task === 'travel')
      g.message(
        this.frequency.active ? this.frequency.mission.summary : 'Follow the beacon or use fast travel',
        3,
      )
    if (this.siege && this.siege.monster !== 'Nautilus') {
      g.message(
        this.siege.monster === 'Pitch'
          ? 'Web the core to break the pull'
          : 'Throw a vehicle to shatter the sand shell',
        3,
      )
    } else if (this.siege?.powered) {
      g.noticeTime = 0
      g.yaw = g.facing = Math.atan2((this.siege.supply.x - g.p.x) * 0.53, g.p.z - this.siege.supply.z)
    } else if (task === 'fight')
      g.message(
        this.siege?.direct
          ? 'Web the gold generator • dodge the arms'
          : this.siege
            ? 'Web the claw, strike the core, reach the ring'
            : 'Dodge the glowing circles',
        2.5,
      )
  }
  connect(g: Game, key: number) {
    if (this.modal !== 'puzzle') return
    const seq = this.stage.code!
    this.error = seq[this.connected] !== key
    if (this.error) {
      this.connected = 0
      return
    }
    if (++this.connected === seq.length) this.enter(g, this.index + 1)
  }
  transmit(g: Game) {
    if (this.modal === 'choice') this.enter(g, this.index + 1)
  }
  travel(g: Game) {
    if (this.rehearsal) return
    if ((!this.modal || this.modal === 'pause') && this.stage?.task === 'travel')
      this.enter(g, this.index + 1)
  }
  private pattern(g: Game, live: Enemy[]) {
    const source = live[this.cycle++ % live.length]
    const name = source.name!
    const p = g.p.clone()
    p.y = this.stage.at.y
    const add = (x: number, z: number, r: number, delay = 0) =>
      this.hazards.push({ source: name, p: p.clone().add(new V(x, 0, z)), age: 0, r, wait: 1.24 + delay })
    if (name === 'Kitewire' || name === 'Prism' || name === 'Meridian') {
      for (let i = -1; i <= 1; i++)
        g.bolts.push({
          pos: source.pos.clone().add(new V(0, 1.2, 0)),
          velocity: g.p
            .clone()
            .sub(source.pos)
            .normalize()
            .applyAxisAngle(new V(0, 1, 0), i * 0.35)
            .multiplyScalar(12),
          life: 3,
        })
    }
    switch (name) {
      case 'Gilt':
        add(0, 0, this.phase ? 6 : 4)
        break
      case 'Prism':
        for (let i = -1; i <= 1; i++) add(i * 4, 0, 2.6)
        break
      case 'Rook':
        for (let i = -2; i <= 2; i++) add(i * 3, i * 3, 2.4, (i + 2) * 0.13)
        break
      case 'Kiln':
        for (let i = -2; i <= 2; i++) add(0, i * 4, 2.8, i * 0.16)
        break
      case 'Keel':
        add(0, 0, 6)
        g.v.addScaledVector(source.pos.clone().sub(g.p).normalize(), 16)
        break
      case 'Kitewire':
        add(0, 0, 2.8)
        break
      case 'Sandman':
        add(0, 0, 4.8)
        add(-5, 3, 3, 0.5)
        add(5, -3, 3, 0.5)
        break
      case 'Meridian':
        add(0, 0, 5)
        if (this.phase)
          for (let i = 0; i < 6; i++)
            add(7 * Math.cos((i * Math.PI) / 3), 7 * Math.sin((i * Math.PI) / 3), 3, 0.65)
        break
    }
    g.message(foes[name][3], 1)
    this.cooldown = this.phase ? 2.65 : 3.9
  }
  step(g: Game, dt: number) {
    const s = this.stage
    if (!s || this.modal) return
    if (this.night.active) {
      this.night.step(g, dt)
      return
    }
    if (this.damage) this.damage.blastAge += dt
    if (this.collapse) {
      this.collapseTime = Math.max(0, this.collapseTime - dt)
      this.bracePause = Math.max(0, this.bracePause - dt)
      if (!this.collapseTime) this.modal = 'down'
      return
    }
    if (s.task === 'errand') {
      this.life.patrol(g)
    } else if (this.frequency.active) this.frequency.step(g, dt)
    else if (s.task === 'travel' && g.distance < 25) this.travel(g)
    else if (s.task === 'rescue') {
      survivors.forEach((p, i) => {
        if (!this.rescued.has(i) && p.distanceTo(g.p) < 3.5) {
          this.rescued.add(i)
          g.effect('purify', p)
          g.message(
            [
              '“Woh mere bhai ke liye waapas gaya!”',
              '“Crossing ke paas ek lady phansi hain!”',
              '“Khidkiyon se bachke!”',
            ][i],
          )
        }
      })
      if (this.rescued.size === 3) this.enter(g, this.index + 1)
    } else if (s.task === 'theft') {
      if (this.backToClass) return
      const d = g.drones[0]
      if (!g.health) {
        this.modal = 'down'
        return
      }
      if (d?.hp) {
        const gap = g.p.distanceTo(d.pos)
        if (!d.bind && !d.stun && !d.tell && gap > 3.5) {
          d.pos.x += Math.cos(g.time * 0.87) * dt * 5.8
          d.pos.z = clamp(d.pos.z + Math.sin(g.time * 1.42) * dt * 3.9, s.at.z - 13, s.at.z + 14)
        }
        d.pos.x = clamp(d.pos.x, s.at.x - 16, s.at.x + 16)
      } else if (!this.returning) {
        this.returning = true
        g.fight.wave = 0
        g.fight.target = null
        if (!d?.pinned) g.drones = []
        g.message('Take the ' + s.item + ' back to ' + s.person, 3)
        g.yaw = Math.atan2(this.owner.x - g.p.x, g.p.z - this.owner.z)
      } else if (g.p.distanceTo(this.owner) < 3.25) {
        this.life.award(g, 6)
        g.effect('purify', g.p)
        if (this.between) {
          this.endShift(
            g,
            'Home safe',
            s.person + ' got the ' + s.item + ' back. The neighborhood watch has the thief in custody.',
          )
          return
        }
        if (this.dispatch) {
          this.dispatch = false
          this.index = -1
          this.returning = false
          g.fight.wave = 0
          g.fight.target = null
          g.fight.danger = false
          g.drones = []
          g.deploy()
          g.message('Call complete   /   Trust ' + this.life.rep + '%', 3)
          return
        }
        if (this.index === 2 && (!this.challenge || this.origin) && this.life.week >= 5) {
          this.enter(g, 2, 2)
          return
        }
        if (this.challenge && this.index === lastRescue) {
          this.modal = 'secured'
          this.quick = firstSiege
          this.checkpoint = 0
          this.save()
        } else this.enter(g, this.challenge ? quickRoute[quickRoute.indexOf(this.index) + 1] : this.index + 1)
      }
    } else if (s.task === 'fight') {
      if (this.siege?.defeated) {
        this.siege.fall += dt / (this.siege.generatorFight ? 3.65 : 2.45)
        if (this.siege.fall >= 1) {
          if (!this.challenge || this.origin) {
            if (this.index === 1) this.life.blackout = this.life.day
            if (this.index === 15) this.life.sandDay = this.life.day
          }
          this.life.award(g, 12)
          this.enter(g, this.index + 1, this.index === 1 && (!this.challenge || this.origin) ? 1 : 0)
        }
        return
      }
      if (!g.health) {
        this.modal = 'down'
        return
      }
      const live = g.drones.filter((d) => d.hp > 0)
      if (!live.length && this.castIndex + 1 < s.cast!.length) {
        this.castIndex++
        this.phase = false
        this.cooldown = 2
        this.hazards = []
        g.bolts = []
        g.health = Math.min(100, g.health + 40)
        this.spawnBoss(g)
        g.message(s.cast![this.castIndex] + ' incoming')
        return
      }
      if (!live.length) {
        this.enter(g, this.index + 1)
        return
      }
      if (this.siege) {
        if (this.siege.step(g, live[0], dt)) return
      } else if (!this.phase && g.drones.reduce((h, e) => h + e.hp - e.max * 0.5, 0) <= 0) {
        this.phase = true
        this.cooldown = 0.5
        g.message('Overload  /  Faster attacks', 1.1)
        for (const d of live) {
          d.stun = 0
          d.next = 0
          g.effect('nova', d.pos)
        }
        if (s.cast?.[0] === 'Meridian') live[0].pos.copy(s.at)
      }
      if (!this.siege && (this.cooldown -= dt) <= 0) this.pattern(g, live)
      for (const h of this.hazards) {
        h.age += dt
        const dist = h.p.distanceTo(g.p)
        if (h.source === 'Meridian' && dist > 1 && dist < 10 && !g.fight.dodge) g.p.lerp(h.p, dt * 0.42)
        if (h.age < h.wait) continue
        g.effect('blast', h.p)
        if (dist < h.r && g.p.y < h.p.y + 2.6) {
          if (g.fight.parry > 0) {
            g.effect('purify', g.p)
            g.fight.focus = Math.min(100, g.fight.focus + 20)
          } else g.fight.damage(g, this.siege ? 9 + this.siege.phase : this.phase ? 20 : 15)
        }
      }
      this.hazards = this.hazards.filter((h) => h.age < h.wait)
    }
  }
}
