/// <reference types="vite/client" />
import { SolarPath, SUN_WALK } from './daylight.ts'
import { FrameBudget, pixelRatio } from './resolution.ts'
import { wallOffset } from './kinematics.ts'
import { rooftop } from './ledge.ts'
import { opening, catchAt, launch, cut } from './opening.ts'
import { voiceMessages } from './messages.ts'
import { loadSurfaces, lighting } from './lighting.ts'
import './style.css'
import { particles } from './particles.ts'
import { room } from './life.ts'
import { cinema } from './cinema.ts'
import { campaignHUD } from './campaignHud.ts'
import * as T from 'three'
import { skyline } from './materials.ts'
import { createCity } from './city.ts'
import { clamp, ground } from './layout.ts'
import { heroes, makeHero } from './hero.ts'
import { Game, type Action } from './game.ts'
import { Input } from './input.ts'
import { setupHud, type Settings, $ } from './hud.ts'
import { makeEffects } from './effects.ts'
import { effectsAudio } from './sound.ts'

async function run() {
  const touch = navigator.maxTouchPoints > 0
  const game = new Game()
  const intro = opening(game)
  game.story.load(new URLSearchParams(location.search).get('story') === 'home')
  game.story.title(game)
  if (import.meta.env.DEV) Object.assign(window, { game })
  const renderer = new T.WebGLRenderer({
    antialias: false,
    canvas: $('#screen'),
    powerPreference: 'high-performance',
  })
  const scene = new T.Scene()
  scene.fog = new T.FogExp2(0xc4a6a5, 0.00173)
  const camera = new T.PerspectiveCamera(56, innerWidth / innerHeight, 0.065, 4000)
  const [maps, sky] = await Promise.all([loadSurfaces(scene, renderer), skyline(renderer, touch)])
  const solar = new SolarPath()
  const city = createCity(game, scene, sky, maps)
  const hero = makeHero(maps)
  const film = cinema(scene, maps)
  const dust = particles(scene)
  scene.add(hero.root)
  const titleLine = new T.Group()
  for (let i = 0; i < 3; i++) {
    const tube = new T.Mesh(
      new T.CylinderGeometry(0.0025, 0.0016, 1, 6),
      new T.MeshStandardMaterial({ color: 0xe8f7ff, emissive: 0x91a9c5, emissiveIntensity: 0.26 }),
    )
    titleLine.add(tube)
  }
  const { roof, shade } = rooftop(maps)
  scene.add(titleLine, roof)
  const sun = new T.DirectionalLight(0xffce90, 3.35),
    rim = new T.DirectionalLight(0xffddb6, 2.25)
  sun.position.set(5, 3, -7)
  rim.position.set(-4, 3, -2)
  const skyLight = new T.HemisphereLight(0xfff2ff, 0xb2afd9, 1.04)
  const keyLight = new T.DirectionalLight(0xffecd8, 1.1)
  scene.add(keyLight, keyLight.target)
  scene.add(skyLight, sun, rim)
  const effects = makeEffects(scene),
    sound = effectsAudio(),
    voices = voiceMessages()
  const draw = lighting(scene, renderer, camera, sun, city.uniforms, touch)
  const pcTexture =
    !touch &&
    renderer.capabilities.maxTextureSize >= 8192 &&
    renderer.extensions.has('WEBGL_compressed_texture_s3tc')
  const options: Settings = {
    pcTexture,
    quality: location.search.includes('quality=ultra')
      ? 4
      : touch || location.search.includes('quality=auto')
        ? 0
        : 4,
    level: 2,
    scale: 1,
    sound: true,
  }
  const hud = setupHud(game, options, action)
  const input = new Input(action, () => !!hud.tab || !!game.story.modal, game)
  const storyHud = campaignHUD(game, input, options, intro.replay)
  function action(a: Action) {
    if (!hud.tab && storyHud.intercept(a)) return
    if (game.fight.wheel) {
      if (a === 'menu') {
        game.fight.wheel = false
        return
      }
      if (a === 'power' || a === 'special' || a === 'map') game.fight.wheel = false
    }
    if (a === 'map' || a === 'menu') {
      hud.show(hud.tab && (a === 'menu' || a === hud.tab) ? '' : a)
      input.clear()
      return
    }
    if (hud.tab) return
    if (a === 'suit' && game.civilian) {
      game.act('identity')
      return
    }
    if (a === 'suit') {
      const h = game.hero
      game.suits[h] = (game.suits[h] + 1) % heroes[h].suits.length
      game.message(heroes[h].suits[game.suits[h]].name)
      return
    }
    game.act(a)
    if (options.sound) {
      if ((a === 'web' || a === 'pull') && game.fight.webPose > 0.3) sound('web')
      else if (a.startsWith('slot')) sound('power')
      else if (
        ['jump', 'power', 'special', 'switch', 'zip', 'dive', 'trick', 'parry', 'dodge', 'finish'].includes(a)
      )
        sound(a)
    }
  }

  let width = 0,
    height = 0,
    ratio = 0
  function resize() {
    const ultra = options.quality === 4
    const next = pixelRatio(
      innerWidth,
      innerHeight,
      devicePixelRatio,
      touch,
      options.level,
      ultra,
      options.scale,
    )
    if (innerWidth === width && innerHeight === height && ratio === next) return
    width = innerWidth
    height = innerHeight
    ratio = next
    renderer.setPixelRatio(ratio)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }
  const budget = new FrameBudget()
  let last = performance.now(),
    skin = '',
    dolly = 0,
    wallBlend = 0,
    follow = 0,
    camDistance = 1,
    lag = 0
  const desired = new T.Vector3()
  let lastKnock = ''
  // Keep the campaign in memory if the device reclaims the 3D context.
  let recovering = false
  const recovery = document.createElement('div')
  recovery.id = 'gpu-recovery'
  recovery.setAttribute('role', 'alert')
  recovery.innerHTML =
    '<strong>Restoring graphics…</strong><span>If the city stays frozen, reload your last checkpoint.</span><button>Reload game</button>'
  recovery.querySelector('button')!.onclick = () => location.reload()
  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    if (document.getElementById('boot')) return
    recovering = true
    input.clear()
    document.body.append(recovery)
  })
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    recovering = false
    last = performance.now()
    recovery.remove()
  })
  function render(now: number) {
    if (recovering) {
      requestAnimationFrame(render)
      return
    }
    const elapsed = (now - last) / 1000,
      dt = clamp(elapsed, 0, 0.1)
    last = now
    intro.before(now)
    const move = input.poll(dt)
    if (hud.tab) {
      requestAnimationFrame(render)
      return
    }
    if (!document.hidden) budget.adapt(elapsed, options)
    resize()
    hero.setWeave(options.pcTexture && options.quality >= 3)
    if (!game.story.modal && (input.dx || input.dy)) {
      game.meeting.end()
      follow = 1.7
      game.guide = 0
      game.flight.assist = false
      game.yaw += input.dx
      game.pitch = clamp(game.pitch + input.dy, -0.78, 1.15)
    }
    input.dx = input.dy = 0
    follow -= dt
    const p = game.p
    if (!game.civilian && move.swing && game.guide <= 0 && follow < 0 && Math.abs(move.x) < 0.2) {
      const dir = Math.atan2(game.target.x - p.x, p.z - game.target.z) - game.yaw
      const diff = Math.atan2(Math.sin(dir), Math.cos(dir))
      if (Math.abs(diff) < 0.65) game.yaw += diff * (1 - Math.exp(-dt * 1.38))
    }
    lag += dt
    const fightSound = game.fight.combo
    const oldTarget = game.targetIndex,
      oldHealth = game.health,
      oldHook = game.anchor
    while (lag >= 1 / 90) {
      if (game.story.modal) {
        if (!['pause', 'down'].includes(game.story.modal)) game.time += 1 / 90
      } else game.step(1 / 90, move)
      lag -= 1 / 90
    }
    if (move.swing || Math.abs(move.x) + Math.abs(move.z) > 0.12) game.meeting.end()
    if (options.sound) {
      if (game.outing && game.story.damage && game.story.damage.blastAge < dt) sound('crash')
      if (
        game.story.siege &&
        game.story.siege.blastAge < dt &&
        game.story.siege.collapsed &&
        !game.story.modal
      )
        sound('crash')
      if (fightSound !== game.fight.combo && game.fight.combo) sound('impact')
      else if (oldTarget !== game.targetIndex) sound('gate')
      else if (game.health < oldHealth) sound('hit')
      else if (!oldHook && game.anchor) sound('swing')
    }
    const nextSkin = game.hero + '-' + game.suits[game.hero] + '-' + game.civilian
    if (skin !== nextSkin) {
      skin = nextSkin
      hero.change(game.hero, game.suits[game.hero], game.civilian)
    }
    const speed = Math.hypot(game.v.x, game.v.z)
    hero.root.position.copy(p)
    hero.root.rotation.set(0, -game.facing, 0, 'YXZ')
    if (
      game.story.life.zone === 'lab' &&
      game.story.life.report[1] === 'A bite on the wrist' &&
      game.story.modal === 'report' &&
      game.story.life.week === 1
    ) {
      const t = game.time - game.story.life.biteAt
      hero.root.rotation.y = -0.23 + T.MathUtils.smoothstep(t, 3.65, 4.2) * 0.5
      hero.root.rotation.x = -0.06 + 0.18 * T.MathUtils.smoothstep(t, 3.78, 4.35)
    }
    if (game.story.life.firstMorning && game.story.modal === 'scene') {
      const u = T.MathUtils.smoothstep(game.time - game.story.life.wakeAt, 0.48, 2.36)
      hero.root.rotation.set((Math.PI / 2) * (1 - u), Math.PI + u * 1.75, 0, 'YXZ')
      hero.root.position.copy(room).add(new T.Vector3(-2.44 + 1.46 * u, 0.97 * (1 - u), 0.79 - 0.48 * u))
    }
    if (game.story.modal === 'report' && game.story.life.morning) {
      hero.root.rotation.set(Math.PI / 2, Math.PI, 0, 'YXZ')
      hero.root.position.copy(room).add(new T.Vector3(-2.44, 0.97, 0.79))
    }
    hero.pose(
      game.time,
      speed,
      !game.grounded,
      !!game.anchor,
      game.cast * 2,
      game.cloak,
      game.tethers,
      game.hero,
    )
    // Keep the pelvis in front of the facade during the climbing stride.
    if (game.onWall && !game.civilian) {
      const normal = game.flight.wall
      hero.root.position.addScaledVector(normal, wallOffset(game))
      hero.root.rotation.y = Math.atan2(normal.x, normal.z)
    }
    hero.actionPose(game)
    wallBlend = T.MathUtils.damp(wallBlend, game.onWall && !game.inside ? 1 : 0, 11, dt)
    if (game.story.modal === 'title' || game.story.modal === 'modes') {
      hero.root.rotation.y += 3.06 * T.MathUtils.smoothstep(game.filmTime, catchAt, cut - 0.15)
      hero.facePoint(game.filmFace)
    }
    roof.visible = game.story.modal === 'title' && game.filmTime < launch + 2.2
    shade.visible = game.filmTime <= launch
    titleLine.visible =
      (game.story.modal === 'title' || game.story.modal === 'modes') && game.filmTime > catchAt - 0.38
    if (titleLine.visible) {
      const wrist = hero.grip()
      titleLine.children.forEach((tube, i) => {
        const delta = new T.Vector3(-10 + i * 0.13, 18, -4 + i * 0.28)
        if (game.filmTime < cut) {
          const phase = game.filmTime - catchAt
          const mask = T.MathUtils.smoothstep(game.filmTime, cut - 1.02, cut)
          const pivot = new T.Vector3(-365 + i * 0.14, 165.97, 327.65 + i * 0.27)
          delta.lerp(pivot.sub(wrist), 1 - mask)
          delta.multiplyScalar(T.MathUtils.smoothstep(phase, -0.38, 0))
        }
        tube.position.copy(wrist).addScaledVector(delta, 0.5)
        tube.scale.y = delta.length()
        tube.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize())
      })
    }
    dolly = T.MathUtils.damp(dolly, clamp(speed / 33 + (game.grounded ? 0 : 0.35), 0, 1), 5, dt)
    const fight = game.fight,
      focus = fight.warning ?? fight.target
    const wave = game.story.siege
    const track =
      game.grounded &&
      (wave?.direct ? game.distance < 20 : p.distanceTo(fight.center) < 24) &&
      !game.flight.stuck
    const link = wave?.stranded || wave?.generator || (!wave?.direct && wave?.broken && !wave.ready)
    if (track && link && follow < 0 && !fight.wheel && game.distance > 4.2) {
      const heading = Math.atan2(game.target.x - p.x, p.z - game.target.z) - game.yaw
      game.yaw += Math.atan2(Math.sin(heading), Math.cos(heading)) * (1 - Math.exp(-dt * 5))
    } else if (track && focus && fight.active && follow < 0 && !fight.wheel && !link) {
      const a =
        Math.atan2(focus.pos.x - p.x, p.z - focus.pos.z) -
        game.yaw -
        0.66 * clamp(1.6 - focus.pos.distanceTo(p) * 0.23, 0, 1)
      game.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-dt * 4.5))
      game.pitch = T.MathUtils.damp(game.pitch, wave ? 0.07 : 0.22, 4, dt)
    }
    const catching = game.story.frequency.id === 1 && !game.story.modal
    if (catching && follow < 0 && !fight.wheel && !game.flight.zip && game.distance < 40) {
      const goal = game.story.frequency.point
      const delta = Math.atan2(goal.x - p.x, p.z - goal.z) - game.yaw
      const tilt = Math.atan2(goal.y - p.y - 1.65, Math.hypot(goal.x - p.x, goal.z - p.z))
      game.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 4))
      game.pitch = T.MathUtils.damp(game.pitch, clamp(-tilt * 0.65, -0.36, 0.16), 6, dt)
    }
    const normal = game.flight.wall
    const oblique = Math.atan2(-normal.x, normal.z) + 0.34
    const diff = oblique - game.yaw
    const yaw = game.yaw + wallBlend * Math.atan2(Math.sin(diff), Math.cos(diff))
    const pitch = T.MathUtils.lerp(game.pitch, clamp(game.pitch * 0.43 - 0.21, -0.51, 0.15), wallBlend)
    const wide = clamp(width / height, 0.32, 1)
    const length =
      (fight.active
        ? (fight.attack === 'finish' ? 3.72 : wave?.direct ? 3.98 : wave ? 4.73 : 4.98) + dolly
        : T.MathUtils.lerp(3.67 + 3.58 * dolly, 3.85, wallBlend)) *
      (1 + (1 - wide) * 0.78)
    const offset = (fight.active ? 0.8 : 0.82 - 0.59 * dolly) * wide * (1 - wallBlend)
    desired.set(
      -Math.sin(yaw) * length * Math.cos(pitch) + offset * Math.cos(yaw),
      length * Math.sin(pitch) - 0.38 * dolly,
      Math.cos(yaw) * length * Math.cos(pitch) + offset * Math.sin(yaw),
    )
    let clear = game.inside ? 1 : game.road.cameraLimit(p, desired)
    for (let i = 1; i <= 24; i++) {
      const f = i / 24
      if (ground(p.x + desired.x * f, p.z + desired.z * f, 0.1) + 0.14 > p.y + 1.8 + desired.y * f) {
        clear = Math.min(clear, (i - 1) / 24)
        break
      }
    }
    camDistance = Math.min(clear, T.MathUtils.damp(camDistance, 1, 8, dt))
    camera.position.copy(p)
    camera.position.y += 1.8 - 0.62 * wallBlend
    camera.position.addScaledVector(desired, camDistance)
    if (fight.active) camera.position.y += wave ? 0.39 : 0.76
    if (wave && wave.blastAge < 0.67) {
      const shake = 0.086 * (1 - wave.blastAge / 0.67)
      camera.position.x += Math.sin(now * 0.059) * shake
      camera.position.y += Math.cos(now * 0.046) * shake
    }
    if (fight.impact) camera.position.y += 0.036 * Math.sin(now * 0.14)
    camera.rotation.set(-pitch, -yaw, game.flight.gliding ? -0.048 * game.flight.bank : 0, 'YXZ')
    camera.fov = 56 + dolly * (10 - 8 * wallBlend) + game.flight.wind * 6 - (fight.slow ? 4 : 0)
    if (catching) {
      camera.fov += 11
      camera.position.y = Math.max(0.65, camera.position.y)
    }
    game.speech = voices(game, options.sound)
    film(game, camera, dt)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    if (!game.inside && !game.civilian && !game.story.modal)
      game.flight.aimWall(camera.position, camera.getWorldDirection(new T.Vector3()), game.p)
    hero.root.visible = game.inside
      ? camera.position.distanceTo(p.clone().add(new T.Vector3(0, 1.44, 0))) > 0.48
      : !!game.story.modal || camDistance > 0.18
    if (
      (game.story.modal === 'report' && game.story.life.talkingToJune) ||
      game.story.life.school.ride > 2.1 ||
      ['campus', 'radio', 'dispatch'].includes(game.story.modal)
    )
      hero.root.visible = false
    const daylight = game.story.modal === 'title' ? 1 : game.story.life.daylight
    scene.fog!.color.setRGB(0.024 + 0.53 * daylight, 0.048 + 0.33 * daylight, 0.102 + 0.27 * daylight)
    city.uniforms.daylight.value = daylight
    const u = city.uniforms
    solar.update(game.story.modal === 'title' ? SUN_WALK : game.story.life.hour, u.wet.value)
    u.sun.value.copy(solar.direction)
    u.solarTint.value.copy(solar.tint)
    u.solarPower.value = solar.direct
    u.lowSun.value = solar.warmth
    u.keyLight.value.copy(solar.key)
    city.update(game.time, camera.position, options.level, game.rain)
    if (game.meeting.compose(game, camera)) hero.root.visible = false
    const amb = game.inside ? 1 : 0.35 + 0.65 * daylight
    sun.color.setRGB(0.35, 0.43, 0.9)
    const tone = solar.tint
    sun.color.r += (tone.x - sun.color.r) * daylight
    sun.color.g += (tone.y - sun.color.g) * daylight
    sun.color.b += (tone.z - sun.color.b) * daylight
    if (game.inside) sun.color.setRGB(1, 0.77, 0.54)
    sun.intensity = T.MathUtils.damp(
      sun.intensity,
      game.inside ? 3.2 : 0.22 + solar.direct * (3.58 + 1.32 * solar.warmth),
      4,
      dt,
    )
    const golden = solar.warmth * solar.direct
    const portrait =
      (game.story.modal === 'report' && game.story.life.talkingToJune) ||
      game.story.modal === 'campus' ||
      game.story.modal === 'scene'
    // Warm edge light and cool skylight retain detail on the shaded side
    // of the actor. Keep light direction stable through rapid camera pans.
    rim.color.setRGB(0.42 + 0.58 * golden, 0.61 + 0.15 * golden, 1 - 0.49 * golden)
    rim.intensity = game.inside
      ? portrait
        ? 1.84
        : 1.23
      : (1.03 + 0.45 * golden + (1 - daylight) * 1.04) * amb
    skyLight.color.setHex(game.inside ? 0xf8f1ec : 0xc7dcff)
    skyLight.groundColor.setHex(game.inside ? 0xbeaaa0 : golden > 0.5 ? 0xcf9460 : 0x918c9b)
    skyLight.intensity = game.inside ? 0.76 : 0.94 * amb
    scene.environmentIntensity = game.inside ? 0.44 : 0.59 * amb
    keyLight.target.position.copy(p)
    keyLight.position
      .copy(p)
      .add(
        new T.Vector3(
          4 * Math.cos(game.yaw) - 3 * Math.sin(game.yaw),
          4,
          4 * Math.sin(game.yaw) + 3 * Math.cos(game.yaw),
        ),
      )
    keyLight.intensity = game.inside
      ? portrait
        ? 0.94
        : 0.61
      : (game.story.modal === 'title' ? 1.55 : 1.02) * amb
    if (game.story.modal === 'title') {
      const close = 1 - T.MathUtils.smoothstep(game.filmTime, launch, launch + 1.4)
      // Cooler sky fill on the shadow side of the mask and a warm kicker.
      keyLight.position.copy(p).add(new T.Vector3(-3, 3, 3.5))
      keyLight.intensity = 3.3 + close * 1.7
      rim.intensity = 1.3
      skyLight.intensity = 0.58
      scene.environmentIntensity = 0.49
    }
    if (game.meeting.framing) {
      keyLight.position.copy(camera.position)
      keyLight.position.y += 1.25
      keyLight.intensity = 1.06 * amb + 0.26
    }
    effects(game, camera, hero.hand)
    hud.update(camera, input.mode)
    storyHud.update()
    const chapter = game.story
    const soundCue = chapter.stationSignal
      ? 'pipe'
      : chapter.modal === 'choice' && chapter.taps
        ? 'tap' + chapter.taps
        : chapter.modal === 'scene' && chapter.stage?.task === 'end' && chapter.alternate
          ? chapter.line === 0
            ? 'tap3'
            : chapter.line === 2
              ? 'reply'
              : ''
          : ''
    if (options.sound && soundCue && soundCue !== lastKnock)
      sound(soundCue === 'pipe' ? 'pipe' : soundCue === 'reply' ? 'answer' : 'knock')
    lastKnock = soundCue
    dust(game, renderer.domElement.height, options.level)
    draw(game, options.level, options.quality === 4)
    $('#boot')?.remove()
    intro.projected()
    requestAnimationFrame(render)
  }
  requestAnimationFrame(render)
}
run().catch((e) => {
  console.error(e)
  const loading = document.querySelector('#boot')
  if (loading) loading.textContent = 'Unable to load the city. Enable WebGL 2 and reload.'
})
if (
  import.meta.env.PROD &&
  !document.documentElement.hasAttribute('data-standalone') &&
  location.protocol !== 'file:' &&
  location.hostname !== 'local.skyline.invalid' &&
  'serviceWorker' in navigator
)
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(console.warn)
