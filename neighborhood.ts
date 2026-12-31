import { Vector3 } from 'three'
import type { Game } from './game.ts'

export type Neighbor = 'Luis' | 'Rosa' | ''
export type Feature = 'crew' | 'hero' | ''
export const newsBoxes = [
  new Vector3(-458.3, 0, 444.5),
  new Vector3(-1040, 0, 442.6),
  new Vector3(-441, 0, 447.4),
  new Vector3(-251, 0, 297.8),
]
export function followup(g: Game, who: Neighbor) {
  const life = g.story.life
  if (who && life.escort === who)
    return who === 'Luis'
      ? '“Us raat M14 mein sabne haath pakde the. Aaj bhi bus is mod pe aati hai toh sab aisa karte hain.”'
      : '“Last bus waali aunty yaad hain? Unki beti har Friday waiting room mein bachchon ko kahaaniyaan sunaati hai.”'
  if (who === 'Rosa') {
    if (!g.civilian)
      return life.helper === 'Rosa'
        ? '“Aakhri worker ke liye tum neeche aaye tab samajh gayi. Channel chaudah sunne ke liye thanks.”'
        : '“Ab red bag mein extra batteries rakhti hoon. Kisi ki awaaz band nahi honi chahiye.”'
    return life.helper === 'Rosa'
      ? '“Tumhaare aur Rina ke radio ne night shift bacha li. June har ward mein ek chahti hain.”'
      : '“June ko bolna inhaler waala ladka practice pe gaya. Goal phir wahi sambhaal raha hai.”'
  }
  if (!g.civilian)
    return life.feature === 'hero'
      ? '“Passengers poochhte hain tum ticket kyun nahi lete. Bolta hoon, bhai roof pe travel karta hai!”'
      : '“Windscreen se door rehna yaar! Bachchon ko maza aata hai, meri timing bigadti hai.”'
  return life.helper === 'Luis'
    ? '“Pete, tumhaara radio mast hai! Tunnel mein bhi ek word miss nahi hua.”'
    : '“Lunch phir ghar bhool gaye, Pete? Agli baar dabbe ka bhi ticket kaatoonga.”'
}
export const cornerStop = new Vector3(-486.9, 0, 443.6)
export const clinicVan = new Vector3(-443.2, 0, 450.7)

export function fieldStory(printed: Feature, who: Neighbor) {
  if (printed === 'hero')
    return [
      'The last strand held',
      'An M14 driver counted the seconds as Spider-Man caught a station worker above West 14th. “Mujhe laga use darr nahi lagta. Uska haath dekho, kaanp raha hai.”',
    ]
  return [
    'The voices under West 14th',
    who === 'Rosa'
      ? 'Rosa wore her new headset all night. After the phones went dead, she read apartment numbers into a student radio until the last missing tenant answered.'
      : 'When the lights went out, Luis left his bus running. People followed the headlights to safety. A radio built by two college students carried their names home.',
  ]
}

// Mayor's street radio project. A successful test changes which neighbor can
// reach the intersection during the attack. The player may leave and retry.
export class Receiver {
  channel = 6
  goal(who: Neighbor) {
    return who === 'Luis' ? 10 : 2
  }
  meter(who: Neighbor) {
    return Math.max(0, 100 - 14 * Math.abs(this.channel - this.goal(who)))
  }
  adjust(g: Game, amount: number) {
    if (g.story.modal !== 'radio') return
    const l = g.story.life
    if (amount) {
      this.channel = Math.max(0, Math.min(12, this.channel + Math.sign(amount)))
      return
    }
    if (this.channel !== this.goal(l.partner)) return
    l.connected = true
    l.hour = Math.min(22, l.hour + 1.25)
    l.set(g, 'home')
    l.show(
      g,
      l.partner + '   /   Channel 14',
      'Loud and clear',
      l.partner === 'Luis'
        ? '“Suna? Road hilte hi lights red hoti hain. Main signal se crossing clear kar sakta hoon.” Luis buys 30 extra seconds during the attack.'
        : '“Teen taps? Dad aise check karte the ki main sun rahi hoon. June ko bolna clinic phir online hai.” Rosa can send first aid once during the attack.',
    )
  }
}

export function receiverScreen(l: Game['story']['life']) {
  const r = l.receiver
  const meter = r.meter(l.partner),
    ok = meter === 100
  const path = (ch: number) =>
    Array.from({ length: 171 }, (_, i) => {
      const phase = ((10 + ch) * Math.PI * i) / 170
      return (i ? 'L' : 'M') + i * 2 + ',' + (31 + Math.sin(phase) * (14 + 6 * Math.cos(0.09 * i))).toFixed(1)
    }).join('')
  const narrative =
    l.partner === 'Luis'
      ? '“Union Square waale driver ka call hai. Uska signal dhoondhne mein help karo.”'
      : '“Clinic dikh raha hai, awaaz nahi aa rahi. Radio theek kar doge?”'
  return (
    '<article><div class="cap">Midtown College   /   Field test</div><h2>' +
    l.partner +
    '</h2><p>' +
    narrative +
    '</p><div class="receiver"><b>CH 14 · ' +
    String(r.channel).padStart(2, '0') +
    '</b><b>' +
    meter +
    '%</b><svg viewBox="0 0 340 62" aria-hidden="true"><path stroke="#f9c04c" d="' +
    path(r.goal(l.partner)) +
    '"/><path stroke="#50efda" d="' +
    path(r.channel) +
    '"/></svg></div><p aria-live="polite">' +
    (ok ? 'Signal locked. Place a test call.' : 'Tune until both waves match at 100%.') +
    '</p><nav><button id="lower" aria-label="Tune down">−</button><button id="confirmRadio" class="primary" ' +
    (ok ? '' : 'disabled') +
    '>Test call</button><button id="raise" aria-label="Tune up">+</button><button id="resumeStory">Back</button></nav></article>'
  )
}
