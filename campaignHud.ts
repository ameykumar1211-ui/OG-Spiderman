import { planner } from './calendar.ts'
import { receiverScreen } from './neighborhood.ts'
import { recordings, juneLines } from './frequency.ts'
import { lobby } from './home.ts'
import { bulletins } from './calls.ts'
import type { Game, Action } from './game.ts'
import type { Input } from './input.ts'
import { chapters, firstSiege } from './story.ts'
import { $ } from './hud.ts'
import './story.css'

const emblem =
  '<svg viewBox="0 0 48 48" fill="currentColor"><path d="M24 10l4 5 9-9 4-6-2 9-10 11 14-7 5-8-3 12-15 6 13 7-2 13-2-11-12-6 7 11-3 11-1-10-5-7-1 4-1-4-5 7-1 10-3-11 7-11-12 6-2 11-2-13 13-7-15-6L0 5l5 8 14 7L9 9 7 0l4 6 9 9z"/></svg>'
const arrow =
  '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 16h24M18 6l10 10-10 10"/></svg>'
const btn = (id: string, label: string, primary = false) =>
  '<button id="' +
  id +
  '" class="' +
  (primary ? 'primary' : 'plain') +
  '">' +
  label +
  (primary ? arrow : '') +
  '</button>'
const cap = (a: string) => '<div class="cap">' + a + '</div>'
export function campaignHUD(g: Game, input: Input, options: import('./hud.ts').Settings, replay: () => void) {
  const s = g.story,
    life = s.life
  // Only the first Continue from a shared mission link opens a replay.
  // Later returns to the title must still lead to the player's own save.
  const launch = new URLSearchParams(location.search)
  const campaign = ['home', 'continue'].includes(launch.get('story') ?? '')
  const view = campaign ? null : launch.get('view')
  const streetLife = view === 'block'
  const sunshine = view === 'sun'
  const nightView = view === 'midnight'
  let rainView = streetLife || sunshine || nightView || view === 'rain'
  let quickNight = !campaign && launch.get('mission') === 'night-shift'
  $('#hud').insertAdjacentHTML(
    'beforeend',
    '<div id="cityclock"></div><button id="calls" aria-label="City calls"></button><button id="layout">More</button><div id="webfocus"></div>',
  )
  $('#mission').append($('#cityclock'), $('#calls'))
  function cityCalls() {
    if (g.inside || s.active || g.civilian || g.fight.active || g.fight.wheel || s.modal) return
    s.modal = 'calls'
    render()
  }
  $('#calls').onclick = cityCalls
  $('#layout').onclick = () => {
    $('#layout').textContent = document.body.classList.toggle('expanded') ? 'Less' : 'More'
  }
  const curtain = document.createElement('div')
  curtain.id = 'story'
  document.body.append(curtain)
  $('#hud').insertAdjacentHTML(
    'beforeend',
    '<div id="foes"></div><div id="uplink"><div><b></b><span></span></div><i><u></u></i><small></small></div><button id="interact"></button><button id="rideLift" hidden></button>',
  )
  $('#actions').insertAdjacentHTML(
    'afterbegin',
    '<button aria-label="Campaign" title="Campaign (H)" id="home">' + emblem + '</button>',
  )
  let previous = '',
    beat = '',
    use = () => {},
    notice = ''
  function home() {
    if (s.active) s.modal = 'pause'
    else s.title(g)
  }
  $('#hud').insertAdjacentHTML(
    'beforeend',
    '<div id="street-tools"><button id="identity"></button><button id="yank"></button></div>',
  )
  $('#identity').onclick = () => g.act('identity')
  $('#yank').onclick = () => g.act('pull')
  $('#home').onclick = home
  const lift = $('#rideLift')
  function callLift() {
    if (life.canRide) {
      input.clear()
      life.rideLift(g)
    }
  }
  lift.onclick = callLift
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyL' && !e.repeat) callLift()
  })
  $('#interact').onclick = () => use()
  function choose(id: string) {
    input.clear()
    if (s.modal === 'title' && quickNight) {
      quickNight = false
      if (id === 'begin') id = 'nightTrial'
    }
    if (s.modal === 'title' && rainView && id === 'begin') {
      rainView = false
      id = 'rainView'
    }
    if (/^job[012]$/.test(id)) {
      g.calls.start(g, Number(id.at(-1)))
      render()
      return
    }
    if (/^camp[012]$/.test(id)) {
      life.school.answer(g, Number(id.slice(-1)))
      render()
      return
    }
    if (/^replay[0-3]$/.test(id)) {
      s.playRecording(g, Number(id.slice(-1)))
      render()
      return
    }
    if (s.modal === 'radio' && ['lower', 'raise', 'confirmRadio'].includes(id)) {
      life.receiver.adjust(g, id === 'lower' ? -1 : id === 'raise' ? 1 : 0)
      render()
      if (input.mode !== 'touch' && s.modal === 'radio')
        document.getElementById(life.receiver.meter(life.partner) === 100 ? 'confirmRadio' : id)?.focus()
      return
    }
    switch (id) {
      case 'college':
      case 'clinic':
      case 'theft':
      case 'volunteer':
        s.chooseDay(g, id)
        break
      case 'sleepDay':
        s.sleepDay(g)
        break
      case 'nightTrial':
        s.archive(g)
        s.playNight(g)
        break
      case 'night':
        if (s.modal === 'archive') s.playNight(g)
        else s.chooseDay(g, 'night')
        break
      case 'batteryBus':
      case 'batteryClinic':
        s.night.choose(g, id === 'batteryBus' ? 'Luis' : 'Rosa')
        break
      case 'signals':
        s.archive(g)
        break
      case 'breakfast':
        s.breakfast(g)
        break
      case 'knock':
        s.knock(g)
        break
      case 'daily':
        life.school.start(g)
        break
      case 'endCall':
        g.calls.stop()
        g.drones = []
        g.deploy()
        s.modal = ''
        break
      case 'modes':
        s.title(g)
        s.modal = 'modes'
        break
      case 'replayFilm':
        s.title(g)
        replay()
        break
      case 'quality':
        options.quality = options.quality === 4 ? 0 : options.quality === 3 ? 4 : 3
        options.level = 2
        options.scale = 1
        previous = ''
        break
      case 'patrol':
        s.playOrigin(g)
        break
      case 'siege':
        s.startNetwork(g)
        break
      case 'begin':
        s.enter(g)
        break
      case 'roam':
        s.roam(g, false, true)
        break
      case 'rainView':
        s.roam(g, true)
        if (streetLife) {
          g.teleport(g.p.clone().set(-421.18, 0, 441.25))
          g.yaw = g.facing = -0.31
          g.pitch = 0.075
          life.hour = 17.41
          g.road.signalOffset = 11.75 - g.time
          g.rain = false
          g.grounded = true
          break
        }
        if (sunshine) {
          g.teleport(g.p.clone().set(-432.24, 0, 442.3))
          g.yaw = g.facing = 0.005
          g.pitch = 0.054
          life.hour = 17.42
          g.rain = false
          g.grounded = true
          break
        }
        if (nightView) {
          g.teleport(g.p.clone().set(-229, 112, 301))
          g.yaw = g.facing = -0.12
          g.pitch = 0.051
          life.hour = 21
          g.rain = true
          break
        }
        g.teleport(g.p.clone().set(-432, 0, 429.7))
        g.yaw = -0.005
        g.pitch = 0.087
        g.facing = 0
        g.grounded = true
        life.hour = 18.23
        break
      case 'street':
        s.roam(g, true)
        break
      case 'knocks':
      case 'mapClue':
        s.keepClue(g, id === 'knocks' ? 'knocks' : 'map')
        break
      case 'next':
        s.advance(g)
        break
      case 'skip':
        s.advance(g, true)
        break
      case 'hear':
        s.heard = true
        break
      case 'send':
        s.transmit(g)
        break
      case 'resumeStory':
        if (s.modal === 'report') s.closeReport(g)
        else s.modal = ''
        break
      case 'rules':
        s.relayMode = !s.relayMode
        s.retry(g)
        break
      case 'retry':
        s.retry(g)
        break
      case 'back':
        s.title(g)
        break
      case 'travel':
        s.travel(g)
        break
      default:
        if (id.startsWith('wire')) s.connect(g, Number(id.slice(4)))
    }
    render()
  }
  curtain.onclick = (e) => {
    const b = (e.target as Element).closest('button')
    if (b) choose(b.id)
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.target instanceof HTMLAnchorElement && (e.key === 'Enter' || e.key === 'Tab')) return
      if (e.altKey || e.ctrlKey || e.metaKey || !$('#panel').hidden || g.fight.wheel) return
      if (s.modal) {
        e.preventDefault()
        e.stopImmediatePropagation()
        if (e.repeat) return
        input.mode = 'keys'
        const choices = [...curtain.querySelectorAll<HTMLElement>('button, a[download]')]
        const n = Math.max(0, choices.indexOf(document.activeElement as HTMLButtonElement))
        if (s.modal === 'radio' && ['ArrowLeft', 'ArrowRight'].includes(e.code)) {
          choose(e.code === 'ArrowLeft' ? 'lower' : 'raise')
          return
        }
        if (e.code === 'Escape') {
          if (s.modal === 'title') choose('modes')
          else if (s.modal === 'scene') choose('skip')
          else if (
            s.modal === 'radio' ||
            s.modal === 'planner' ||
            s.modal === 'campus' ||
            s.modal === 'pause' ||
            s.modal === 'calls' ||
            s.modal === 'report'
          )
            choose('resumeStory')
          else choose('back')
        } else if (['Enter', 'Space'].includes(e.code)) choices[n]?.click()
        else if (e.code.startsWith('Arrow') || e.code === 'Tab')
          choices[
            (n + choices.length + (e.shiftKey || ['ArrowLeft', 'ArrowUp'].includes(e.code) ? -1 : 1)) %
              choices.length
          ]?.focus()
        else if (s.modal === 'puzzle' && /^Digit[123]$/.test(e.code)) choose('wire' + (Number(e.key) - 1))
      } else if (e.code === 'KeyO' && !e.repeat) {
        cityCalls()
      } else if (e.code === 'KeyH' && !e.repeat) {
        home()
        render()
      } else if (e.code === 'KeyN' && !e.repeat) {
        use()
        render()
      }
    },
    true,
  )
  function intercept(a: Action) {
    if (s.modal) {
      if (a === 'menu' && (s.modal === 'campus' || s.modal === 'radio')) {
        choose('resumeStory')
        return true
      }
      if ((a === 'menu' || a === 'jump') && s.modal === 'report') choose('resumeStory')
      else if (a === 'menu' && (s.modal === 'pause' || s.modal === 'calls')) choose('resumeStory')
      else if (a === 'menu' && s.modal === 'scene') choose('skip')
      else if (a === 'menu') choose(s.modal === 'title' ? 'modes' : 'back')
      return true
    }
    if (g.fight.wheel) {
      if (s.active && a === 'map') {
        g.fight.wheel = false
        return true
      }
      return false
    }
    if (a === 'map' && !$('#interact').hidden && input.mode === 'pad') {
      use()
      return true
    }
    if (a === 'finish' && input.mode === 'pad' && !s.active && !g.civilian && !g.fight.active && !g.inside) {
      cityCalls()
      return true
    }
    if (!s.active) return false
    if (a === 'reset' || a === 'menu' || a === 'map' || a === 'trial') {
      home()
      render()
      return true
    }
    if (a === 'suit' && g.outing) {
      g.act('identity')
      return true
    }
    if (a === 'suit') {
      g.message('Story suit equipped')
      return true
    }
    return false
  }
  function render() {
    const stage = s.stage
    const key = [
      s.modal,
      s.modal === 'planner' ? life.day : '',
      s.index,
      s.line,
      s.modal === 'radio' ? life.receiver.channel : '',
      s.modal === 'campus' ? life.school.prompt : '',
      s.connected,
      s.error,
      s.heard,
      s.taps,
      s.alternate,
      s.frequency.total,
      s.saved,
      s.modal === 'report' ? life.report[1] : '',
    ].join('/')
    if (previous === key && s.modal === 'report' && life.report[1] === 'A bite on the wrist') {
      const t = g.time - life.biteAt
      const el = document.querySelector('#biteCaption')
      if (el)
        el.textContent =
          t < 1.6
            ? 'Rina, lid khul gaya!'
            : t < 2.7
              ? 'Glove pe hai!'
              : t < 3.63
                ? 'Arre, kaat liya!'
                : 'Chaar blocks door ka signal sun raha hoon! Mere kaan hain ya antenna? Ghar jaana hai.'
    }
    if (previous === key) return
    previous = key
    input.clear()
    $('#hud').hidden = !!s.modal
    curtain.hidden = !s.modal
    curtain.className = s.modal
    document.body.classList.toggle('story-active', s.active)
    const title = stage ? 'Chapter 0' + stage.part + ' &nbsp; / &nbsp; ' + stage.title : ''
    let html = ''
    switch (s.modal) {
      case 'archive': {
        const progress = s.frequency
        html =
          '<article>' +
          cap('Story missions &nbsp; / &nbsp; ' + progress.total + ' of 3 signals') +
          '<h2>Three knocks</h2>' +
          '<p>Restore the backup line to unlock another ending. Replaying a mission keeps your story checkpoint.</p><div class="tapes">' +
          recordings
            .map(
              (r, i) =>
                '<button id="replay' +
                i +
                '"><b>0' +
                (i + 1) +
                '</b><span>' +
                r.name +
                '<small>' +
                r.summary +
                '</small></span><em>' +
                (progress.collected[i] ? progress.collected[i].toFixed(1) + ' s' : 'Play &nbsp; →') +
                '</em></button>',
            )
            .join('') +
          '</div><nav>' +
          btn('night', 'Night shift', true) +
          (progress.unlocked ? btn('replay3', 'Play finale', true) : '') +
          btn('back', 'Main menu') +
          '</nav></article>'
        break
      }
      case 'dispatch':
        curtain.className = 'campus night'
        html =
          '<article>' +
          cap('M14 &nbsp; / &nbsp; Night shift') +
          '<h2>Luis</h2><p>Paanch passengers, clinic tak teen live wires, aur ek battery. Headlights se jaldi chalenge. Rosa ko radio diya toh woh ek wire hatwa sakti hai.</p>' +
          '<p>Walk with the group using the stick or W. Tap Web line or press N at each live wire.</p><nav>' +
          btn('batteryBus', 'Luis • headlights', true) +
          btn('batteryClinic', 'Rosa • radio') +
          btn('back', 'Main menu') +
          '</nav></article>'
        break
      case 'planner':
        html = planner(life.day, s.plan!.due, btn, !!life.escort)
        break
      case 'calls': {
        const entries = bulletins
          .map(
            (b, i) =>
              '<button id="job' +
              i +
              '"><small>0' +
              (i + 1) +
              ' &nbsp; / &nbsp; ' +
              b.place +
              ((g.calls.completed >> i) & 1 ? ' &nbsp; ✓' : '') +
              '</small><strong>' +
              b.title +
              '</strong><span>' +
              b.summary +
              '</span></button>',
          )
          .join('')
        html =
          '<article>' +
          cap('New York   /   Emergency channel   •   ' + life.clock) +
          '<h2>City calls</h2><div class="cases">' +
          entries +
          '</div><nav>' +
          btn('resumeStory', g.calls.active ? 'Resume' : 'Back', true) +
          (g.calls.active ? btn('endCall', 'End call') : '') +
          '</nav></article>'
        break
      }
      case 'title':
        html =
          '<div class="film-title"><div class="studio">' +
          emblem +
          '<span>Skyline Relay</span></div><h1>The last<br><em>Signal</em></h1>' +
          '<div class="story-route">' +
          (quickNight
            ? 'Night Shift  ·  Quick rescue'
            : rainView
              ? 'Free roam  ·  Midtown'
              : s.saved < 0
                ? 'Peter’s story  ·  Apartment 14B'
                : 'Day ' + life.day + '  ·  ' + chapters[s.saved].title) +
          '</div>' +
          btn('begin', 'Continue', true) +
          '</div><div class="mark"><i></i>Midtown, NYC <small id="release">V24</small></div>'
        break
      case 'modes':
        html =
          '<article>' +
          cap('Skyline Relay   /   New York') +
          '<h2>Game modes</h2><nav>' +
          btn('back', 'Main menu', true) +
          (s.saved > 0 || (s.saved === 0 && s.intro && s.intro.beat !== 'college')
            ? btn('patrol', s.replay && s.replay.beat !== 'college' ? 'Continue origin' : 'Start at home')
            : '') +
          btn('siege', s.quick > firstSiege || s.quickPhase ? 'Resume siege' : 'Boss run') +
          btn('roam', 'Free roam') +
          btn('street', 'Explore streets') +
          btn('daily', 'College day') +
          btn('nightTrial', 'Night shift') +
          btn('signals', 'Story missions') +
          btn(
            'quality',
            'Graphics  /  ' + (options.quality === 4 ? 'Ultra' : options.quality === 3 ? 'High' : 'Auto'),
          ) +
          btn('replayFilm', 'Replay opening') +
          (document.documentElement.hasAttribute('data-installer')
            ? '<a id="apk" href="/Skyline-Relay-24.apk" download="Skyline-Relay-24.apk">Download APK</a>'
            : '') +
          '</nav></article>'
        break
      case 'radio':
        curtain.className = 'radio campus'
        html = receiverScreen(life)
        break
      case 'campus': {
        const c = life.school
        html =
          '<article>' +
          cap('Midtown College   /   ' + life.clock) +
          '<h2>' +
          c.names[c.which] +
          '</h2><p>' +
          c.prompt +
          '</p><nav>' +
          c.choices.map((q, i) => btn('camp' + i, q, i === 0)).join('') +
          '</nav></article>'
        break
      }
      case 'report': {
        const [source, headline, body] = life.report
        const replayNight = s.rehearsal && source.includes('Night shift')
        if (headline === 'A bite on the wrist') {
          curtain.className = 'report scene bite'
          html =
            cap('Midtown College   /   Biology 201') +
            '<section><div><strong>Peter Parker</strong><p id="biteCaption">Rina, lid khul gaya!</p></div>' +
            btn('resumeStory', 'Continue', true) +
            '</section>'
          break
        }
        html =
          '<article class="' +
          (source.startsWith('The Midtown') ? 'newsprint' : 'dispatch') +
          '">' +
          cap(source) +
          '<h2>' +
          headline +
          '</h2><p>' +
          body +
          '</p><nav>' +
          (replayNight ? btn('nightTrial', 'Replay night shift', true) : '') +
          btn('resumeStory', s.rehearsal ? 'Story missions' : 'Continue', !replayNight) +
          '</nav></article>'
        break
      }
      case 'scene': {
        const [speaker, line] = s.dialogue[s.line].split('|')
        html =
          cap(title + ' &nbsp; · &nbsp; ' + (s.line + 1) + ' / ' + s.dialogue.length) +
          (s.choosingClue ? '<section class="station-choice">' : '<section>') +
          '<div><strong>' +
          (s.voice ? '<i class="speaking"></i>' : '') +
          speaker +
          '</strong><p>' +
          line +
          '</p></div>' +
          (s.choosingClue
            ? '<div class="clue-buttons">' +
              btn('knocks', 'Save knocks<small>Recognize a distress call</small>') +
              btn('mapClue', 'Share map<small>Guide a rescue crew</small>') +
              '</div>'
            : btn('next', s.line === s.dialogue.length - 1 ? 'Continue' : 'Next', true)) +
          '</section>' +
          btn('skip', 'Skip scene') +
          btn('modes', 'Game modes')
        break
      }
      case 'puzzle': {
        const code = stage.code!
        html =
          '<article>' +
          cap(title) +
          '<h2>' +
          stage.objective +
          '</h2><p>' +
          (s.error ? 'Signal lost. Start again from the left.' : 'Match the sequence from left to right.') +
          '</p><div class="pattern">' +
          code
            .map(
              (n, i) =>
                '<b class="' +
                (i < s.connected ? 'done' : i === s.connected ? 'lit' : '') +
                '">' +
                (n + 1) +
                '</b>',
            )
            .join('') +
          '</div><nav>' +
          [0, 1, 2].map((i) => btn('wire' + i, String(i + 1))).join('') +
          '</nav></article>'
        break
      }
      case 'choice':
        html =
          '<article>' +
          cap('Private line &nbsp; / &nbsp; ' + s.frequency.total + ' of 3 signals') +
          '<h2>' +
          (s.taps ? 'Three knocks' : s.heard ? 'Saved voicemail' : 'The last signal') +
          '</h2><p>' +
          (s.taps
            ? 'The clinic speaker clicks. Tap three times so June knows it’s you.'
            : s.heard
              ? '“' + juneLines[2] + '”'
              : 'The public relay will use the entire pulse. June’s monitor is on an isolated line.') +
          '</p><p class="channel">' +
          (s.frequency.unlocked
            ? 'Channel 14 is online. Listen to June to reach her room.'
            : 'Restore all three signals in Story missions to reach June too.') +
          '</p><nav>' +
          (!s.heard ? btn('hear', 'Listen to voicemail', true) : '') +
          (s.frequency.unlocked && s.heard ? btn('knock', 'Knock   ' + s.taps + ' / 3', true) : '') +
          btn('send', 'Send to New York', s.heard && !s.frequency.unlocked) +
          '</nav></article>'
        break
      case 'secured':
        html =
          '<article>' +
          cap('Network siege &nbsp; / &nbsp; Complete') +
          '<h2>All relays online</h2><p>The streets are safe again. Three monsters stopped, three neighbors helped. Emergency calls are getting through again.</p><nav>' +
          btn('street', 'Explore streets', true) +
          btn('back', 'Main menu') +
          '</nav></article>'
        break
      case 'credits':
        html =
          '<article>' +
          cap(
            s.alternate
              ? 'Three knocks &nbsp; / &nbsp; Channel 14'
              : 'The last signal &nbsp; / &nbsp; Public line',
          ) +
          '<h2>' +
          (s.alternate ? 'A light in the window' : 'New York is back online') +
          '</h2><p>' +
          (s.alternate
            ? 'June heard the signal. All three neighborhoods and the clinic are back on the air.'
            : 'Three people left a way back to June. Recover their signals in Story missions to see another ending.') +
          '</p><nav>' +
          (s.alternate ? btn('breakfast', 'Breakfast in 14B', true) : '') +
          btn('signals', 'Story missions', !s.alternate) +
          btn('roam', 'Free roam') +
          btn('back', 'Main menu') +
          '</nav></article>'
        break
      case 'pause':
      case 'down':
        html =
          '<article>' +
          cap(title) +
          '<h2>' +
          (s.modal === 'down'
            ? s.collapse
              ? 'Wall collapsed'
              : s.siege?.powerTime === 0
                ? 'Grid overloaded'
                : s.siege?.network === 0
                  ? 'Network offline'
                  : 'Signal lost'
            : s.challenge
              ? g.outing
                ? 'Origin paused'
                : 'Siege paused'
              : 'Story paused') +
          '</h2><p>' +
          (s.collapse
            ? 'Brace the three supports with webs, then pull the worker free.'
            : s.siege?.powered
              ? 'Stay within 32 m of the gold generator and tap Web each time it charges. Dodge the arms or use Strike to knock them back. Twelve webs destroy the power unit and stop Nautilus.'
              : s.frequency.active
                ? s.frequency.mission.summary
                : s.siege?.direct
                  ? 'Web the boss and hold Strike. Dodge red circles. Tap Web near a marked citizen to resume the fight.'
                  : s.siege
                    ? 'Pin the claw with a web and hit its core. Stand in the gold ring until it turns blue. For a rescue, get close or use a web within 19 m.'
                    : g.outing
                      ? life.goal
                      : stage.objective) +
          '</p><nav>' +
          (s.modal === 'pause' ? btn('resumeStory', 'Resume', true) : '') +
          btn('retry', 'Retry checkpoint', s.modal === 'down') +
          (s.siege ? btn('rules', s.relayMode ? 'Restart • Direct fight' : 'Restart • Relay rules') : '') +
          btn(
            'quality',
            'Graphics  /  ' + (options.quality === 4 ? 'Ultra' : options.quality === 3 ? 'High' : 'Auto'),
          ) +
          (stage.task === 'travel' && !s.rehearsal
            ? btn('travel', s.frequency.active ? 'Skip signal • Fast travel' : 'Fast travel')
            : '') +
          btn('modes', 'Game modes') +
          btn('back', 'Main menu') +
          '</nav></article>'
        break
    }
    curtain.dataset.quality = options.quality === 4 ? 'Ultra' : options.quality === 3 ? 'High' : 'Auto'
    curtain.innerHTML = html
    if (input.mode === 'pad') curtain.querySelector('button')?.focus()
  }
  function update() {
    render()
    if (s.modal) return
    const stage = s.stage
    const web = g.suits[g.hero] >= (g.hero ? 2 : 4)
    if (web) {
      const who = g.hero ? 'Miles' : g.civilian ? 'Peter Parker' : 'Peter'
      if ($('#hero').textContent !== who) {
        $('#hero').textContent = who
        $('#crest').innerHTML = emblem
      }
    }
    if (!s.active && !g.fight.active) $('#mission b').textContent = 'Skyline Relay'
    if (s.active) {
      $('#mission b').textContent = '0' + stage.part + '  /  ' + stage.title
      $('#objective').textContent =
        stage.objective + (stage.task === 'rescue' ? '  ' + s.rescued.size + ' / 3' : '')
    }
    document.body.classList.toggle('inside', g.inside)
    document.body.classList.toggle('plain-clothes', g.civilian)
    document.body.classList.toggle('changing', g.dressing > 0)
    const stairs = g.inside && life.zone === 'stairs'
    lift.hidden = !stairs || !life.canRide
    if (!lift.hidden)
      lift.textContent =
        (life.steps ? '↓  Lift to lobby' : '↑  Lift to 14B') + (input.mode === 'keys' ? '  [L]' : '')
    $('#cityclock').textContent = life.clock
    const calls = g.calls
    $('#calls').hidden = g.inside || s.active || g.civilian || g.fight.active || g.fight.wheel
    $('#calls').textContent =
      (calls.active ? 'Manage call' : 'City calls') +
      (input.mode === 'keys' ? '  [O]' : input.mode === 'pad' ? '  [R3]' : '')
    $('#cityclock').hidden = g.fight.active || !$('#calls').hidden
    $('#layout').hidden = g.inside || g.civilian || input.mode !== 'touch' || g.fight.wheel
    $('#webfocus').hidden = g.civilian || g.inside || g.fight.wheel
    $('#webfocus').classList.toggle('locked', calls.inReach(g) || !!g.flight.wallPoint || !!g.fight.target)
    if (g.inside || g.outing) {
      $('#mission b').textContent = g.inside
        ? {
            flat: 'Apartment 14B',
            bedroom: g.p.z < -3.5 ? 'Balcony   /   14B' : 'Peter’s room',
            lab: g.p.y > 459.5 ? '2F   /   Library & Photo Club' : 'Midtown College',
            stairs: (life.lift ? 'Lift   /   ' : 'Stairs   /   ') + Math.floor(life.steps / 20) + ' of 14',
            street: '',
          }[life.zone]
        : g.civilian
          ? 'Peter Parker'
          : 'Neighborhood patrol'
      $('#objective').textContent =
        g.outing || stairs
          ? life.goal
          : s.queuedCall >= 0
            ? 'Use the balcony for your call'
            : 'Walk up to interact'
      $('#marker').hidden = stairs || !g.outing || g.distance < 1.5
    } else if (g.civilian) {
      $('#mission b').textContent = 'Peter Parker'
      $('#objective').textContent = 'Explore the neighborhood'
      $('#marker').hidden = true
    }
    const suffix = (key: string, pad: string) =>
      input.mode === 'keys' ? '  [' + key + ']' : input.mode === 'pad' ? '  ' + pad : ''
    const change = $('#identity'),
      yank = $('#yank')
    change.hidden = !!(
      g.hero ||
      g.inside ||
      g.dressing ||
      s.active ||
      g.fight.active ||
      !g.grounded ||
      g.fight.wheel
    )
    change.textContent = (g.civilian ? 'Suit up' : 'Go casual') + suffix('P', '←')
    const getBag = g.outing && s.opening === 'bag'
    yank.hidden = !!(
      g.civilian ||
      g.inside ||
      g.dressing ||
      g.fight.wheel ||
      g.pull.cargo ||
      (g.outing ? !getBag : g.pull.closest(g) < 0)
    )
    yank.textContent = (getBag ? 'Pull bag' : 'Throw ' + g.pull.kind(g, g.pull.closest(g))) + suffix('R', '→')
    $('#street-tools').classList.toggle('important', g.outing)
    document.body.classList.toggle('in-patrol', g.outing)
    if (!s.active && !g.inside && !g.fight.active && g.p.distanceTo(lobby) < 4.5) change.hidden = true
    if (g.outing && s.opening === 'thief') $('#objective').textContent += suffix('Y', '←')
    const school = life.school
    if (school.daily && g.civilian && !s.active && (!g.inside || life.zone === 'lab')) {
      $('#mission b').textContent =
        'College day   /   ' + school.log.credits + ' credits • $' + school.log.pay
      $('#objective').textContent = school.goal(g)
      $('#marker').hidden = g.distance < 1.4
      change.hidden = true
    }
    if (school.ride) {
      $('#mission b').textContent = 'M14   /   ' + (school.inbound ? '314 West' : 'Midtown College')
      $('#objective').textContent =
        school.ride < 2
          ? 'Your bus is arriving'
          : school.section + ' • ' + Math.ceil(school.trip.duration - school.ride) + ' s'
      if (g.outing && life.week === 1 && life.clue && school.ride >= 5 && school.ride < 9)
        $('#objective').textContent = school.inbound
          ? life.clue === 'map'
            ? 'Peter · West gate pe Gilt ka truck?'
            : 'Peter · Wahi teen knocks… neeche se?'
          : life.clue === 'map'
            ? 'Luis · Map mil gaya, Pete!'
            : 'Luis · Neha ka signal yaad rakhna!'
      $('#marker').hidden = change.hidden = yank.hidden = true
    }
    document.body.classList.toggle('riding', !!school.ride)
    const wave = s.siege
    const uplink = $('#uplink')
    uplink.hidden = !wave
    document.body.classList.toggle('defending', !!wave)
    if (wave?.defeated) {
      uplink.hidden = true
      $('#mission b').textContent = 'Signal restored'
      $('#objective').textContent = 'Emergency calls online'
      $('#marker').hidden = true
    } else if (wave?.direct) {
      const enemy = g.drones[0],
        r = !!wave.stranded
      const distance = Math.ceil(g.distance),
        out = distance > (r ? 19 : 32)
      $('#targets').hidden = true
      $('#mission b').textContent = r
        ? 'Rescue first'
        : wave.monster + '  /  Phase ' + (wave.phase + 1) + ' of 3'
      $('#objective').textContent = r
        ? out
          ? 'Approach the gold diamond'
          : 'Tap Web to rescue the citizen'
        : out
          ? 'Swing closer for a web strike'
          : enemy.tell
            ? 'Dodge the incoming hit'
            : enemy.bind
              ? 'Pinned • hold Strike'
              : distance > 12
                ? 'Tap Web to pin • then hold Strike'
                : 'Hold Strike • dodge red zones'
      $('#uplink b').textContent = 'Rescued ' + wave.evacuated + ' / 3'
      $('#uplink span').textContent = r
        ? 'Web rescue'
        : enemy.bind
          ? 'Pinned ' + Math.ceil(enemy.bind) + 's'
          : g.fight.webLock
            ? 'Web ' + Math.ceil(g.fight.webLock) + 's'
            : 'Web ready'
      $('#uplink u').style.width = (wave.evacuated * 100) / 3 + '%'
      $('#uplink small').textContent = enemy.hp + ' / ' + enemy.max + ' HP'
      $('#marker').hidden = !r && distance < 16
      $('#marker span').textContent = (r ? 'Rescue  ' : 'Boss  ') + distance + ' m'
      if (r) yank.hidden = true
    } else if (wave) {
      const node = 'ABC'[wave.target]
      const pct = wave.broken ? wave.charge : wave.damage / wave.required
      $('#mission b').textContent = wave.monster + '   /   Phase ' + (wave.phase + 1) + ' of 3'
      $('#objective').textContent = wave.ready
        ? 'Hold out until the pulse'
        : wave.broken
          ? 'Stand in ring ' + node
          : 'Attack the moving core'
      $('#uplink b').textContent = 'Network ' + Math.ceil(wave.network) + '%'
      $('#uplink span').textContent = 'Relay ' + node + '  ·  ' + Math.ceil(wave.remaining) + 's'
      $('#uplink u').style.width = Math.ceil(wave.network) + '%'
      $('#uplink small').textContent = wave.ready
        ? 'Armed   /   Reflecting'
        : (wave.broken ? 'Link' : 'Core') + '  ' + Math.floor(100 * pct) + '%'
      $('#marker').hidden = !wave.broken || wave.ready
      $('#marker span').textContent = node + '   ' + Math.round(g.distance) + ' m'
      if (wave.stranded) {
        $('#mission b').textContent = 'Civilian trapped'
        $('#objective').textContent = 'Reach them or use web within 19 m'
        $('#uplink span').textContent = 'Help  ·  ' + Math.ceil(wave.remaining) + 's'
        $('#uplink small').textContent = 'Rescued  ' + wave.evacuated + ' / 3'
        $('#marker').hidden = false
        $('#marker span').textContent = 'Rescue  ' + Math.round(g.distance) + ' m'
      }
      if (g.p.distanceTo(stage.at) > 25 && !wave.stranded) {
        $('#marker').hidden = false
        $('#marker span').textContent = 'Return • ' + Math.round(g.distance) + ' m'
      }
      $('#targets').hidden = true
    } else $('#targets').hidden = false
    if (s.between && g.inside && life.zone === 'bedroom') {
      $('#mission b').textContent = 'Peter’s room   /   Day ' + life.day
      $('#objective').textContent = s.plan!.evening ? 'Check the news or sleep' : 'Plan your day at the desk'
    }
    if (s.returning || s.dispatch) $('#marker').hidden = false
    if (s.dispatch && !s.returning && g.distance > 28) $('#objective').textContent = 'Follow the theft report'
    if (s.returning) $('#objective').textContent = 'Return the ' + stage.item + ' to ' + stage.person
    const list = g.drones.filter((d) => d.name && d.hp)
    const next = list.map((d) => d.name + ':' + d.hp).join()
    if (next !== beat) {
      beat = next
      $('#foes').innerHTML = list
        .map(
          (d) =>
            '<div>' +
            d.name +
            (wave?.direct
              ? '   /   ' + wave.hpPct + '%'
              : wave
                ? '   /   ' + (wave.count % 6) + ' of 6'
                : '') +
            '<i><b style="width:' +
            (100 * d.hp) / d.max +
            '%"></b></i></div>',
        )
        .join('')
    }
    let label = ''
    use = () => {}
    label = life.interact(g)
    if (label) {
      use = () => {
        life.interact(g, true)
        input.clear()
        render()
      }
    } else if (stage?.task === 'travel') {
      label = 'Fast travel'
      use = () => s.travel(g)
    } else if (!s.active && !g.fight.active && g.p.y < 3 && g.contact) {
      label = g.contact.action
      use = () => g.interact()
    }
    if (wave?.stranded && g.distance < 19) {
      label = 'Rescue citizen'
      use = () => g.act('web')
    }
    if (calls.active) {
      $('#mission b').textContent = calls.title
      $('#objective').textContent = calls.objective
      $('#marker').hidden = !!calls.win || g.distance < 1.5
      change.hidden = yank.hidden = true
      const corner = calls.approach(g)
      label = calls.inReach(g) ? calls.prompt : corner ? 'Zip to ledge' : ''
      if (calls.id === 2 && !label && g.grounded && !calls.win && !g.flight.zip)
        $('#objective').textContent = 'Jump for a clear line   ' + calls.count + '/' + calls.total
      use = () => {
        const point = calls.approach(g)
        if (point) g.flight.zipTo(g, point)
        else if (calls.inReach(g)) g.act('web')
      }
    }
    document.body.classList.toggle('overload', !!wave?.generatorFight)
    if (wave?.defeated) yank.hidden = true
    if (wave?.powered && wave.unit) {
      const time = Math.ceil(wave.powerTime),
        hp = wave.unit.hp,
        wait = g.fight.webLock,
        near = g.distance <= 32
      const sec = Math.ceil(wait * 10) / 10
      $('#uplink b').textContent = 'Power unit ' + wave.hpPct + '%'
      $('#uplink span').textContent = Math.floor(time / 60) + ':' + String(time % 60).padStart(2, '0')
      $('#uplink u').style.width = wave.hpPct + '%'
      $('#uplink small').textContent =
        12 - hp / 100 + ' / 12 hits   •   ' + (wait ? 'Web ' + sec + 's' : 'Web ready')
      $('#mission b').textContent = 'Destroy the generator'
      $('#objective').textContent = !near
        ? 'Close to 32 m for a clear shot'
        : wave.unit.tell
          ? 'Dodge the claw!'
          : wait
            ? 'Dodge red zones • repel arms with Strike'
            : 'Tap Web to hit the gold unit'
      $('#marker').hidden = false
      $('#marker span').textContent = 'Power  ' + Math.ceil(g.distance) + ' m'
      if (near) {
        label = wait ? 'Charging ' + sec + 's' : 'Web power unit'
        use = () => g.act('web')
      }
    }
    if (s.collapse) {
      $('#mission b').textContent = 'Falling facade  /  ' + Math.ceil(s.collapseTime) + 's'
      $('#objective').textContent =
        s.beams < 3 ? 'Web the supports  ' + s.beams + '/3' : 'Pull the worker to safety'
      $('#marker').hidden = false
      $('#marker span').textContent = Math.ceil(g.distance) + ' m'
      yank.hidden = true
      label =
        g.distance > 29 ? '' : s.bracePause ? 'Tightening…' : s.beams === 3 ? 'Save worker' : 'Brace wall'
      use = () => g.act('web')
    }
    if (s.frequency.active) {
      const q = s.frequency
      change.hidden = yank.hidden = true
      $('#mission b').textContent = q.mission.name + '   /   ' + q.elapsed.toFixed(1) + 's'
      $('#marker').hidden = false
      $('#marker span').textContent = Math.ceil(g.distance) + ' m'
      $('#webfocus').classList.toggle('locked', q.close(g))
      label = q.prompt(g)
      $('#objective').textContent = g.flight.zip
        ? 'Connecting web…'
        : label.startsWith('Zip') && q.id === 2
          ? 'Zip to aerial ' + (q.count + 1) + ' of 3'
          : label
            ? q.goal
            : 'Follow the gold signal • move closer'
      use = () => {
        g.act('web')
        render()
      }
    }
    if (s.night.active) {
      const n = s.night,
        a = n.action(g)
      change.hidden = yank.hidden = true
      $('#mission b').textContent = 'Night shift  /  ' + n.secured + ' of 3'
      $('#objective').textContent = {
        rejoin: 'Go back to the passengers',
        lead: n.blocked ? 'Lead five passengers to the next wire' : 'Walk the group to the clinic',
        wait: n.partner === 'Rosa' && n.secured === 1 ? 'Wait for Rosa’s crew' : 'Wait for the passengers',
        arrive: 'Check in with Rosa at the clinic',
        isolate: 'Web the amber circuit box',
      }[a]
      $('#marker').hidden = a === 'wait'
      $('#marker span').textContent =
        (a === 'rejoin' ? 'Group' : n.blocked ? 'Wire' : 'Clinic') + '  ' + Math.ceil(g.distance) + ' m'
      label = a === 'isolate' ? 'Web line' : a === 'arrive' && g.distance < 5 ? 'Check in with Rosa' : ''
      use = () => n.use(g)
    }
    const item = $('#interact')
    item.hidden = !label || g.fight.wheel
    label += input.mode === 'pad' ? '   [View]' : input.mode === 'keys' ? '   [N]' : ''
    if (notice !== label) {
      item.textContent = label
      notice = label
    }
  }
  return { update, intercept }
}
