import { attendant, resident } from './citizens.ts'
import { assignPortrait, crowdFaces } from './faces.ts'
import { makeAunt } from './hero.ts'
import { rainCover } from './streetscape.ts'
import type { CityLight } from './carLight.ts'
import { spaceWalkers, type Walker, portraitRank, walkingPhase, sunlightAtFace } from './sidewalkLife.ts'
import { strideSample, cadence, pedestrianTrack } from './stride.ts'
import { laneVehicle } from './traffic.ts'
import type { Surfaces } from './lighting.ts'
import { pickup, clinic } from './life.ts'
import { ledges } from './calls.ts'
import { traffic } from './vehicles.ts'
import * as T from 'three'
import { generator, inRiver, onBridge, roofs, avenues } from './layout.ts'
import type { Game } from './game.ts'
import { survivors, neighbor } from './story.ts'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const stores = [
  ['CANAL COFFEE', '#17483e', 'ESPRESSO    •    OPEN DAILY', 'Energy restored', 1],
  ['WEST END BOOKS', '#763337', 'BOOKS   /   PRINTS   /   GIFTS', 'Focus restored', 2],
  ['SUNRISE DELI', '#9d371c', 'DELICATESSEN    •    FRESH BREAD', 'Health restored', 0],
  ['CORNER MARKET', '#244c89', 'FRUIT    •    GROCERIES    •    FLOWERS', 'Health restored', 0],
  ['SIDE  A', '#332842', 'RECORDS    •    LIVE SESSIONS', 'Focus restored', 2],
  ['DAYBREAK', '#9a5512', 'BAGELS     •     BAKED HERE', 'Energy restored', 1],
] as const
const chatter = [
  '“Needle ke top ka view kaisa hoga? Mere phone ka zoom toh wahin haar maan gaya.”',
  '“Roz yahin se jaate ho? Bus se har subah tum dikhte ho!”',
  '“Best bagels yahin hain. Til waale chahiye toh alarm lagaana padega.”',
  '“Ek wave kar do! Mera chhota bhai sixth floor pe hai!”',
  '“Avenue ke upar hawa mein glide karte dekha tha. Ticket bhi nahi laga!”',
  '“Night shift khatam. Ab main aur mera takiya, meeting fix hai.”',
  '“Light badal rahi hai. Taxi se bachke!”',
  '“Aaj lamba raasta le raha hoon. Sunset dekha hai?”',
  '“Mohalle ka dhyaan rakhne ke liye shukriya!”',
]
const paint = [0xffb900, 0x8f3026, 0x15212c, 0xbfc9ca, 0xf6a50b, 0xecefe6, 0x355266, 0x49474f]
const rnd = generator(123)
function shopMap(id: number) {
  const [name, color, tag] = stores[id]
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 448
  const c = canvas.getContext('2d')!
  const rect = (col: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = col
    c.fillRect(x, y, w, h)
  }
  rect(color, 0, 0, 1024, 448)
  c.textAlign = 'center'
  c.fillStyle = '#ffedbe'
  c.font = 'bold 63px Georgia'
  c.fillText(name, 512, 68)
  c.font = 'bold 17px sans-serif'
  c.fillText(tag, 512, 101)
  for (let i = 0; i < 5; i++) {
    const x = 19 + i * 201
    rect('#100e12', x, 127, 184, 301)
    const shade = c.createLinearGradient(0, 132, 0, 430)
    shade.addColorStop(0, '#1d1922')
    shade.addColorStop(0.4, '#a96b3b')
    shade.addColorStop(0.78, '#41271c')
    shade.addColorStop(1, '#130e15')
    c.fillStyle = shade
    c.fillRect(x + 5, 132, 174, 290)
    for (let j = 0; j < 4; j++) {
      const y = 245 + 46 * j
      for (let k = 0; k < 13; k++) {
        const h = 7 + rnd() * 29
        rect(
          ['#8e3020', '#eda544', '#365253', '#793934', '#ffe6aa', '#684631'][Math.floor(rnd() * 6)],
          x + 9 + k * 13,
          y - h,
          5 + rnd() * 6,
          h,
        )
      }
      rect('#26191d', x + 5, y, 174, 10)
      rect('#e3a869', x + 5, y, 174, 2)
    }
    if (i !== 2 && id === 4) {
      rect('#251e30', x + 11, 200, 159, 198)
      for (let k = 0; k < 4; k++) {
        const u = x + 49 + (k % 2) * 82,
          v = 248 + Math.floor(k / 2) * 81
        rect(k % 2 ? '#ca9c5d' : '#b8474e', u - 37, v - 37, 74, 74)
        for (const size of [32, 11]) {
          c.fillStyle = size === 32 ? '#15121b' : '#ebaa68'
          c.beginPath()
          c.arc(u, v, size, 0, Math.PI * 2)
          c.fill()
        }
      }
    }
    if (i !== 2 && [0, 2, 5].includes(id)) {
      rect('#472e24', x + 6, 199, 171, 91)
      c.fillStyle = '#f9dca4'
      c.font = 'bold 18px Georgia'
      c.fillText(id === 0 ? 'COFFEE' : id === 2 ? 'SANDWICHES' : 'OVEN FRESH', x + 92, 226)
      c.fillText('✦   ✦   ✦', x + 92, 250)
      for (let k = 0; k < 8; k++) {
        const m = x + 17 + 38 * (k % 4),
          n = 318 + Math.floor(k / 4) * 46
        rect('#ffdfa7', m, n, 24, 28)
        rect(color, m - 2, n - 3, 28, 6)
      }
    }
    const grad = c.createLinearGradient(x, 185, x + 114, 290)
    grad.addColorStop(0, '#90cbf03a')
    grad.addColorStop(0.5, '#ffd4850a')
    grad.addColorStop(0.52, '#a4e6ff31')
    grad.addColorStop(1, '#30232640')
    c.fillStyle = grad
    c.fillRect(x + 5, 132, 174, 290)
    rect('#20161c', x, 186, 184, 6)
    rect('#ffedaf', x + 29, 163, 130, 4)
    if (i === 2) {
      rect(color, x, 329, 184, 119)
      rect('#dfc79b', x + 13, 267, 6, 49)
      rect('#241215', x + 34, 220, 116, 49)
      c.font = 'bold 30px sans-serif'
      c.fillStyle = '#ff9856'
      c.fillText('OPEN', x + 92, 255)
    }
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
const shops: { x: number; z: number; angle: number; id: number }[] = []
for (const b of roofs) {
  if (b.x === -1044 && b.z === 396) continue
  if (b.w < 14 || b.d < 12) continue
  const dx = b.x - Math.floor(b.x / 72) * 72 - 36,
    dz = b.z - Math.floor(b.z / 72) * 72 - 36
  for (let j = 0; j < 4; j++) {
    const a = (j * Math.PI) / 2,
      u = Math.sin(a),
      v = Math.cos(a)
    if (
      (!avenues.some((a) => Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z)) < 56) &&
        u * dx + v * dz + (j % 2 ? b.w : b.d) * 0.5 < 18) ||
      (b.z === 158 && b.x === -468)
    )
      continue
    const start = b.x === -252 && b.z === 324 && j === 2
    const count = (j % 2 ? b.d : b.w) > 34 ? 3 : 1
    for (let k = 0; k < count; k++) {
      const n = k - (count - 1) / 2,
        offset = n * 11.3
      if (!start && rnd() < 0.18) continue
      if (b.x === -474 && b.z === 475 && j === 2 && n === -1) continue
      shops.push({
        x: b.x + u * (b.w / 2 + 0.07) + offset * v,
        z: b.z + v * (b.d / 2 + 0.07) - offset * u,
        angle: a,
        id: start ? (n === 0 ? 0 : n < 0 ? 1 : 2) : Math.floor(rnd() * stores.length),
      })
    }
  }
}

export function streets(scene: T.Scene, g: Game, maps: Surfaces, light: CityLight) {
  const fleet = traffic(scene, light)
  const meshes: T.InstancedMesh[] = []
  function batch(geo: T.BufferGeometry, m: T.Material, size: number) {
    const pool = new T.InstancedMesh(geo, m, size)
    pool.frustumCulled = false
    pool.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(pool)
    meshes.push(pool)
    return pool
  }
  const covers = batch(
    rainCover(),
    new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.39 }),
    210,
  )
  covers.castShadow = true
  const shopFronts = stores.map((_, i) =>
    batch(new T.PlaneGeometry(), new T.MeshBasicMaterial({ map: shopMap(i) }), 90),
  )
  const produce = batch(
    new T.SphereGeometry(0.5, 9, 6),
    new T.MeshStandardMaterial({ roughness: 0.56 }),
    1450,
  )
  const boxes = batch(new T.BoxGeometry(), new T.MeshLambertMaterial(), 13500)
  const cars = batch(new RoundedBoxGeometry(1, 1, 1, 1, 0.14), new T.MeshLambertMaterial(), 3700)
  const lit = batch(new T.BoxGeometry(), new T.MeshBasicMaterial(), 4500)
  const variants = crowdFaces(maps.head).map((geo, index) => {
    const skin = maps.skinMat.clone()
    assignPortrait(skin, maps.atlas, 1, true).select(index)
    const pool = batch(geo, skin, 15)
    pool.castShadow = true
    return pool
  })
  const jacket = batch(
    new T.LatheGeometry(
      [
        [0.015, 0.803],
        [0.202, 0.819],
        [0.193, 1.08],
        [0.216, 1.279],
        [0.227, 1.377],
        [0.192, 1.419],
        [0.081, 1.475],
        [0.016, 1.477],
      ].map(([x, y]) => new T.Vector2(x, y)),
      18,
    ),
    new T.MeshStandardMaterial({ roughness: 0.86, normalMap: maps.knit }),
    360,
  )
  const limb = batch(
    new T.LatheGeometry(
      [
        [0.01, -1],
        [0.68, -0.93],
        [0.84, -0.68],
        [1, 0.32],
        [0.96, 0.764],
        [0.61, 0.964],
        [0.01, 1],
      ].map(([x, y]) => new T.Vector2(x, y)),
      10,
    ),
    new T.MeshStandardMaterial({ roughness: 0.86 }),
    1840,
  )
  const walk = batch(new T.SphereGeometry(1, 12, 9), new T.MeshStandardMaterial({ roughness: 0.71 }), 4500)
  limb.castShadow = jacket.castShadow = true
  walk.castShadow = cars.castShadow = true
  const soft = document.createElement('canvas')
  soft.width = soft.height = 96
  const cc = soft.getContext('2d')!
  const blend = cc.createRadialGradient(48, 48, 2, 48, 48, 48)
  blend.addColorStop(0, 'rgba(255,255,255,1)')
  blend.addColorStop(0.37, 'rgba(255,255,255,.75)')
  blend.addColorStop(0.81, 'rgba(255,255,255,.215)')
  blend.addColorStop(1, 'rgba(255,255,255,0)')
  cc.fillStyle = blend
  cc.fillRect(0, 0, 96, 96)
  const shade = new T.CanvasTexture(soft)
  const flat = batch(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({
      color: 0x080913,
      map: shade,
      transparent: true,
      opacity: 0.73,
      depthWrite: false,
    }),
    1250,
  )
  const mat = new T.Object3D(),
    c = new T.Color()
  function put(
    pool: T.InstancedMesh,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: number,
    angle = 0,
    rot = 0,
  ) {
    if (pool.count >= pool.instanceMatrix.count) return
    mat.position.set(x, y, z)
    mat.scale.set(w, h, d)
    mat.rotation.set(rot, angle, 0, 'YXZ')
    mat.updateMatrix()
    pool.setMatrixAt(pool.count, mat.matrix)
    if (
      pool === covers ||
      pool === produce ||
      pool === boxes ||
      pool === cars ||
      pool === lit ||
      pool === walk ||
      variants.some((v) => v === pool) ||
      pool === jacket
    )
      pool.setColorAt(pool.count, c.setHex(col))
    pool.count++
  }
  const eye = new T.Vector3()
  let closest = 0
  // Assign a stable wardrobe by id. Use the compact instanced silhouettes
  // beyond the conversation radius and never grow the actor pool past eight.
  const actors = new Map<number, ReturnType<typeof makeAunt>>()
  let characterBudget = 0
  type Candidate = Parameters<typeof renderPerson>
  const queue: ({ args: Candidate; rank: number } & Walker)[] = []
  function person(...args: Candidate) {
    const [x, z, id] = args
    const dx = x - g.p.x,
      dz = z - g.p.z,
      r = dx * dx + dz * dz
    if (r >= 256 || g.p.y >= 4) {
      renderPerson(...args)
      return
    }
    const facing = (x - eye.x) * Math.sin(g.yaw) - (z - eye.z) * Math.cos(g.yaw)
    const story = !!args[6] || (g.story.night.active && id >= 115 && id < 120)
    queue.push({
      args,
      x,
      z,
      id,
      fixed: !args[8] || story,
      rank: portraitRank(r, facing, g.speaker === id, story),
    })
  }
  function renderPerson(
    x: number,
    z: number,
    id: number,
    a: number,
    t: number,
    still = false,
    rescue = false,
    height = 0,
    track?: ReturnType<typeof pedestrianTrack>,
  ) {
    const dx = g.p.x - x,
      dz = g.p.z - z,
      r = dx * dx + dz * dz
    if (!g.story.active && g.contact?.service === undefined && r < closest && g.p.y < 2.5) {
      const time = g.story.life.hour
      const voice = g.civilian
        ? [
            '“College ja rahe ho? Nayi lab finally khul gayi!”',
            '“Corner deli mein fresh rolls hain. Khushboo ne mera diet cancel kar diya.”',
            '“314 West ki lift chal padi! Ab stairs sirf fitness waalon ke liye.”',
          ]
        : g.calls.rating > 0 || g.story.life.rep >= 18
          ? [
              '“Channel 8 pe dekha tumhein. Hamaara khayaal rakha, thanks!”',
              '“Meri behen clinic mein hai. Aaj uska din bana diya tumne.”',
              '“Garmi mein mask ka kya karte ho? Andar chhota AC hai kya?”',
            ]
          : time >= 20 || time < 6
            ? [
                '“Phir night shift. Bus tak saath chalne ke liye thanks.”',
                '“Aaj raat kaafi shaant hai. Aise hi rahe.”',
              ]
            : chatter
      const l = g.story.life
      const remark =
        l.feature && id % 3 === 0
          ? l.feature === 'crew'
            ? '“Front page pe meri padosan! Usne har floor pe do baar call kiya tha.”'
            : '“Worker ko pakadne waali photo dekhi? Main yahin khada tha.”'
          : g.rain && id % 2 === 0
            ? '“Curb se bachke. Ye puddle toh mere boot ka swimming pool bana hua hai!”'
            : voice[id % voice.length]
      g.contact = { action: 'Talk', message: remark, speaker: id, spot: [x, z] }
      closest = r
    }
    const y = (inRiver(x) ? 3.07 : 0) + height
    // Preserve the walker through close camera passes. Side-step instead of culling.
    const look = resident(id),
      { coat: shirt, skin: face, pants, hair, style } = look
    const near = r < 32 ** 2
    const talking = g.speaker === id && g.noticeTime > 0
    const reacting = talking || (r < 5 && g.p.y < 3) || rescue
    if (!track && !still && !rescue && g.p.y < 2.8 && r < 0.84) {
      const shift = (0.92 - Math.sqrt(r)) * (id % 2 === 0 ? 1 : -1)
      x += Math.cos(a) * shift
      z -= Math.sin(a) * shift
    }
    const glance = Math.atan2(dx, dz) - a
    const turn =
      still || rescue
        ? 0
        : Math.min(0.55, Math.max(-0.55, Math.atan2(Math.sin(glance), Math.cos(glance)))) *
          (1 - T.MathUtils.smoothstep(r, 2, talking ? 49 : 16))
    if (reacting && (still || rescue)) {
      const delta = Math.atan2(Math.sin(glance), Math.cos(glance))
      a +=
        delta *
        (talking
          ? Math.max(g.meeting.weight, 1 - T.MathUtils.smoothstep(r, 1.4, 5))
          : 1 - T.MathUtils.smoothstep(r, 1.4, 5))
    }
    const u = Math.sin(a),
      v = Math.cos(a),
      size = look.height,
      pace = still || rescue ? 0 : (track?.speed ?? 1.26) / size,
      cycle =
        (track ? walkingPhase(track.x, track.z, a, 1.46 * size * look.stride) : t * cadence(pace)) *
          Math.PI *
          2 +
        id,
      stride = strideSample(cycle, pace).swing
    const nod = (still ? 0.015 : 0.035) * Math.cos(t * 1.67 + id)
    const checking = !!track && near && !(g.rain && id % 3 !== 0) && still && !reacting && id % 3 === 0
    const tilt = nod + (checking ? 0.29 : 0)
    const part = (i: number, j: number, k: number, w: number, h: number, d: number, col: number, rx = 0) => {
      const head = j > 1.52
      const yaw = head ? a + turn : a
      const cs = head ? Math.cos(yaw) : v,
        sn = head ? Math.sin(yaw) : u
      if (head) {
        const dy = j - 1.49 - lift
        j += dy * (Math.cos(tilt) - 1) - k * Math.sin(tilt)
        k = dy * Math.sin(tilt) + k * Math.cos(tilt)
      }
      put(
        walk,
        x + size * (i * cs + k * sn),
        y + j * size,
        z + size * (-i * sn + k * cs),
        w * size,
        h * size,
        d * size,
        col,
        yaw,
        head ? rx + tilt : rx,
      )
    }
    put(flat, x, y + 0.029, z, 0.46, 0.39, 1, 0, a, -Math.PI / 2)
    const lift = (1 - stride * stride) * 0.026 + (still || reacting ? 0.003 * Math.sin(t * 1.65 + id) : 0)
    const umbrella = !!track && g.rain && id % 3 !== 0 && near
    let slot = id % Math.max(1, characterBudget)
    // A modulus collision used to demote one of two neighbours to a
    // simplified head even when there were unused actors right beside it.
    if (r < 256)
      for (let i = 0; i < characterBudget && actors.get(slot)?.root.visible; i++)
        slot = (slot + 1) % characterBudget
    if (
      (track || rescue || r < 36) &&
      slot < characterBudget &&
      r < (characterBudget > 5 ? 16 : 12) ** 2 &&
      g.p.y < 4 &&
      !actors.get(slot)?.root.visible
    ) {
      let model = actors.get(slot)
      if (!model) {
        model = makeAunt(maps, 7, id)
        actors.set(slot, model)
        scene.add(model.root)
      }
      const body = model.root
      body.visible = true
      body.position.set(x, y, z)
      body.scale.set(size * look.width, size * 0.971, size * look.depth * 0.96)
      body.rotation.y = a + Math.PI
      g.meeting.see(id, x, y + 1.64 * size, z)
      const attention = talking ? 1 : (1 - T.MathUtils.smoothstep(r, 1, 23)) * (0.55 + 0.45 * look.gaze)
      const elevation = Math.atan2(g.p.y + 1.55 - y - 1.61 * size, Math.max(0.85, Math.sqrt(r)))
      const glare = sunlightAtFace(x, y + 1.6 * size, z, a + turn, light.sun.value, light.solarPower.value)
      const wave = still && reacting && !g.civilian && !talking && look.gaze > 0.61
      model.walk(id, cycle, pace, turn, t, umbrella, wave, { talking, attention, elevation, glare })
      if (umbrella)
        put(
          covers,
          x + size * (0.14 * v + 0.199 * u),
          y + size * lift,
          z + size * (0.199 * v - 0.14 * u),
          size,
          size,
          size,
          [0x822735, 0x1c2b3f, 0xbc8239, 0x1e4c53, 0x454558][id % 5],
          a,
        )
      return
    }
    put(
      jacket,
      x,
      y + lift * size,
      z,
      size * look.width,
      size,
      size * 0.69 * look.depth,
      shirt,
      a + 0.078 * stride,
    )
    if (umbrella)
      put(
        covers,
        x + size * (0.14 * v + 0.199 * u),
        y + size * lift,
        z + size * (0.199 * v - 0.14 * u),
        size,
        size,
        size,
        [0x822735, 0x1c2b3f, 0xbc8239, 0x1e4c53, 0x454558][id % 5],
        a,
      )
    const faces = variants[look.shape]
    if (r < 24 ** 2 && faces.count < 15) {
      put(
        faces,
        x,
        y + (1.49 + lift) * size,
        z,
        size * look.faceWidth,
        size * look.faceLength,
        size,
        look.tint,
        a + turn,
        tilt,
      )
    } else part(0, 1.594 + lift, 0, 0.088, 0.125, 0.102, face)
    const cap = style === 8 || style === 9
    const top = cap ? look.hat : hair
    const crown = style === 4 ? 0.107 : style === 0 ? 0.038 : style === 9 ? 0.094 : 0.069
    const wide = style === 4 ? 0.122 : style === 3 || cap ? 0.104 : 0.094
    part(0, 1.49 + lift + look.faceLength * 0.199, -0.011, wide, crown, wide * 1.17, top)
    part(0, 1.626 + lift, -0.052, 0.091, 0.101, 0.074, hair)
    if (style === 8) part(0, 1.66 + lift, 0.098, 0.094, 0.012, 0.082, look.hat)
    if (style === 5 || style === 11) part(0, 1.685 + lift, -0.116, 0.066, 0.071, 0.065, hair)
    if (look.long && style !== 5)
      part(0, 1.538 + lift, -0.083, 0.109, style === 7 ? 0.227 : 0.156, 0.063, hair)
    if (look.beard) part(0, 1.518 + lift, 0.068, 0.066, 0.042, 0.036, hair)
    part(0, 1.47 + lift, 0, 0.065, 0.082, 0.066, face)
    if (near) {
      if (r < 18 ** 2) {
        if (look.outfit === 5) part(0, 0.873 + lift, -0.016, 0.214, 0.268, 0.151, shirt)
        if (look.outfit === 2) part(0, 1.456 + lift, 0.013, 0.136, 0.061, 0.116, 0x7e5847)
        if (look.outfit === 4) part(0, 1.378 + lift, 0.11, 0.078, 0.068, 0.023, 0xe3ddd5)
        if (look.outfit === 0 || look.outfit === 3) part(0, 1.443 + lift, -0.079, 0.161, 0.101, 0.102, shirt)
        const seam = id % 2 ? 0x292832 : 0x3a4051
        // Swept hair, taper at the temples, ear-level accessories and a layered jacket.
        for (const s of [-1, 1]) {
          part(s * 0.081, 1.633 + lift, 0.023, 0.016, 0.048, 0.048, hair)
          if (!cap && style !== 0) part(s * 0.045, 1.697 + lift, 0.069, 0.056, 0.033, 0.048, hair, -0.28 * s)
          part(s * 0.068, 1.412 + lift, 0.098, 0.039, 0.06, 0.016, seam, 0.4)
          part(s * 0.104, 1.163 + lift, 0.127, 0.061, 0.012, 0.013, seam)
          if (look.glasses) part(s * 0.035, 1.59 + lift, 0.111, 0.035, 0.021, 0.006, 0x2a3343)
          if (id % 3 === 0) part(s * 0.146, 1.269 + lift, 0.093, 0.023, 0.156, 0.029, 0x362c2b, -0.08)
        }
        part(0, 1.147 + lift, 0.151, 0.005, 0.262, 0.006, 0x80858b)
        part(0, 0.94 + lift, 0.126, 0.024, 0.016, 0.009, 0x918777)
        if (style === 11) part(0.044, 1.555 + lift, -0.09, 0.069, 0.167, 0.056, hair, 0.17)
      }
      part(0, 0.86, 0, 0.183, 0.13, 0.133, pants)
      if (id % 3 === 0) part(0, 1.178, -0.16, 0.16, 0.238, 0.119, 0x382b32)
    }
    for (const s of [-1, 1]) {
      const k = stride * s
      const stepPhase = strideSample(cycle + (s < 0 ? Math.PI : 0), pace)
      if (!near) {
        part(s * 0.097, 0.45, k * 0.096, 0.095, 0.452, 0.103, pants, -k * 0.39)
        continue
      }
      if (r < 14 ** 2) {
        part(
          s * 0.094,
          0.046 + stepPhase.lift * 0.85,
          stepPhase.reach * 0.96 + 0.044,
          0.079,
          0.021,
          0.148,
          id % 2 ? 0x938471 : 0x13171f,
        )
        if (look.outfit === 5) part(s * 0.203, 1.103 + lift, 0.009, 0.038, 0.309, 0.077, shirt)
      }
      const wave =
        s > 0 &&
        !umbrella &&
        (still || rescue) &&
        reacting &&
        (rescue || (!g.civilian && (id % 2 === 0 || g.story.life.rep > 16)))
      const segment = (
        ax: number,
        ay: number,
        az: number,
        bx: number,
        by: number,
        bz: number,
        radius: number,
        col: number,
      ) => {
        const start = new T.Vector3(
          x + size * (ax * v + az * u),
          y + size * ay,
          z + size * (-ax * u + az * v),
        )
        const end = new T.Vector3(x + size * (bx * v + bz * u), y + size * by, z + size * (-bx * u + bz * v))
        mat.position.lerpVectors(start, end, 0.5)
        const axis = end.sub(start)
        mat.scale.set(radius * size, axis.length() * 0.635, radius * size)
        mat.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP, axis.normalize().negate())
        mat.updateMatrix()
        if (limb.count >= limb.instanceMatrix.count) return
        limb.setMatrixAt(limb.count, mat.matrix)
        limb.setColorAt(limb.count++, c.setHex(col))
      }
      const ankle = stepPhase.reach * 0.96
      const step = stepPhase.lift * 0.85
      const knee = ankle * 0.48 + 0.039 + step * 1.12
      segment(s * 0.09, 0.865 + lift, 0, s * 0.102, 0.479 + step * 0.48, knee, 0.097, pants)
      segment(s * 0.102, 0.479 + step * 0.48, knee, s * 0.102, 0.105 + step, ankle, 0.079, pants)
      part(s * 0.102, 0.08 + step, ankle + 0.037, 0.078, 0.069, 0.143, 0x171825)
      part(s * 0.218, 1.353 + lift, 0, 0.079, 0.087, 0.094, shirt)
      const hold = s > 0 && (umbrella || checking)
      const elbow = hold ? 0.27 : wave ? 0.455 * s : 0.266 * s,
        ey = hold ? 1.07 + lift : wave ? 1.47 : 1.052 + lift + 0.022 * Math.abs(k),
        ez = hold ? 0.117 : wave ? 0.071 : -0.06 - k * 0.142
      const wrist = hold ? 0.14 : wave ? 0.405 + 0.093 * Math.sin(t * 5) : 0.251 * s,
        wy = hold ? 1.32 + lift : wave ? 1.784 : 0.814 + lift,
        wz = hold ? (umbrella ? 0.199 : 0.256) : wave ? 0.2 : 0.084 - k * 0.195
      if (hold && !umbrella) {
        const px = x + size * (0.14 * v + 0.26 * u),
          pz = z + size * (-0.14 * u + 0.26 * v)
        put(boxes, px, y + size * (1.365 + lift), pz, 0.084, 0.151, 0.018, 0x1a2133, a, -0.38)
        put(
          lit,
          px - 0.019 * u,
          y + size * (1.406 + lift),
          pz - 0.019 * v,
          0.062,
          0.055,
          0.02,
          0x83ddea,
          a,
          -0.38,
        )
      }
      segment(0.219 * s, 1.345 + lift, 0, elbow, ey, ez, 0.081, shirt)
      segment(elbow, ey, ez, wrist, wy, wz, 0.063, shirt)
      part(wrist, wy + (wave ? 0.05 : -0.054), wz, 0.052, 0.092, 0.041, face)
      if (r < 13 ** 2) {
        part(elbow, ey, ez, 0.066, 0.072, 0.066, shirt)
        part(s * 0.102, 0.479 + step * 0.48, knee, 0.081, 0.08, 0.086, pants)
        part(
          s * 0.102,
          0.036 + step,
          ankle + 0.036,
          0.08,
          0.027,
          0.147,
          id % 2 ? 0x433c38 : 0xa19b93,
          -stepPhase.roll,
        )
      }
      if (id % 3 === 2 && s < 0)
        put(boxes, x - 0.34 * v, 0.7 * size, z + 0.34 * u, 0.156, 0.32, 0.29, 0xb79461, a)
    }
  }

  const lamp = new T.Color()
  const glass = 0x1b2935
  // Traffic platoons cross one block per green phase and wait at the next stop line.
  return (t: number, view: T.Vector3, q: number) => {
    for (const model of actors.values()) model.root.visible = false
    characterBudget = [2, 5, 8][q] ?? 8
    for (const m of meshes) m.count = 0
    eye.copy(view)
    if (g.grounded && !g.inside) {
      put(flat, g.p.x, g.p.y + 0.024, g.p.z, 0.58, 0.475, 1, 0, -g.facing, -Math.PI / 2)
      const u = Math.cos(g.facing),
        v = Math.sin(g.facing)
      for (const s of [-1, 1])
        put(
          flat,
          g.p.x + 0.17 * s * u + 0.12 * s * v,
          g.p.y + 0.026,
          g.p.z + 0.17 * s * v - 0.12 * s * u,
          0.154,
          0.298,
          1,
          0,
          -g.facing,
          -Math.PI / 2,
        )
    }
    fleet.begin(g)
    const battle = g.fight.active || g.story.returning
    const block = g.fight.center
    const patrol = g.story.modal === 'title' || g.story.stage?.task === 'errand'
    walk.castShadow = cars.castShadow = view.y < 12

    g.contact = null
    closest = 8
    const ix = Math.round(view.x / 72),
      iz = Math.round(view.z / 72)
    const small = view.y < 46
    const trafficTime = t + g.road.signalOffset
    if (small && Math.abs(view.x + 1044) < 98 && Math.abs(view.z - 432) < 100) {
      // Mid-block crossing between the campus doors and the eastbound bay.
      for (let k = -7; k <= 7; k++) {
        put(boxes, -1044, 0.014, 432 + k * 0.989, 3.76, 0.018, 0.475, k % 3 ? 0xd1c9b2 : 0xbdb698)
      }
      const open = trafficTime % 16 < 8
      for (const s of [-1, 1]) {
        const x = -1044 + 2.39 * s,
          z = 432 + 8.43 * s
        put(boxes, x, 1.29, z, 0.114, 2.59, 0.114, 0x504d46)
        put(boxes, x, 2.23, z, 0.629, 0.764, 0.224, 0xe8a125)
        put(boxes, x, 2.23, z, 0.542, 0.673, 0.248, 0x141921)
        if (open) {
          put(lit, x, 2.371, z, 0.091, 0.092, 0.263, 0x90ffce)
          put(lit, x, 2.241, z, 0.077, 0.178, 0.263, 0x90ffce)
          for (let k = 0; k < 3; k++)
            for (const sign of [-1, 1]) {
              put(lit, x + sign * (0.048 + k * 0.036), 2.145 - k * 0.054, z, 0.061, 0.062, 0.263, 0x90ffce)
              put(lit, x + sign * (0.053 + k * 0.042), 2.296 - k * 0.037, z, 0.061, 0.048, 0.263, 0x90ffce)
            }
        } else {
          put(lit, x, 2.174, z, 0.217, 0.212, 0.263, 0xff3924)
          for (let k = -2; k < 2; k++)
            put(lit, x + (k + 0.5) * 0.054, 2.323, z, 0.037, 0.195 - 0.024 * Math.abs(k), 0.263, 0xff3924)
        }
      }
    }
    const r = [2, 3, 4][q]
    for (let i = ix - r; i <= ix + r; i++)
      for (let j = iz - r; j <= iz + r; j++) {
        if (Math.abs(i) > 17 || Math.abs(j) > 17) continue
        const x0 = i * 72,
          z0 = j * 72
        const dist = (x0 - view.x) ** 2 + (z0 - view.z) ** 2
        for (let axis = 0; axis < 2; axis++) {
          if ((axis === 0 && i >= 0 && i <= 4) || (axis === 1 && i >= 0 && i < 4 && !onBridge(z0))) continue
          const time = g.road.laneClock(g.time, axis, axis ? j : i) % 16
          const signal = g.road.signal(g.time, axis, axis ? j : i)
          for (const s of [-1, 1]) {
            const angle = (axis ? Math.PI / 2 : 0) + (s < 0 ? Math.PI : 0)
            if (small && dist < 135 ** 2 && !inRiver(x0) && !avenues.some((p) => p.x === x0 && p.z === z0)) {
              const px = x0 + (axis ? 8 : 8.1) * s,
                pz = z0 + (axis ? -8.1 : 8) * s
              put(boxes, px, 2.1, pz, 0.14, 4.3, 0.14, 0x343338)
              put(boxes, px, 3.64, pz, 0.59, 1.44, 0.46, 0x292527, angle)
              put(
                lit,
                px,
                3.2 + 0.44 * signal,
                pz,
                0.36,
                0.292,
                0.48,
                [0x47ffaa, 0xffba36, 0xff3027][signal],
                angle,
              )
            }
            for (let l = 0; l < 2; l++) {
              const car = laneVehicle(g, i, j, axis, s, l)
              if (!car) continue
              const { x, z, bus, seed } = car
              const y = inRiver(x) ? 3.1 : 0
              const type = bus ? 0xdddac9 : paint[seed % paint.length]
              const length = bus ? 9.5 : 4.41
              const piece = (
                pool: T.InstancedMesh,
                side: number,
                up: number,
                fwd: number,
                w: number,
                h: number,
                d: number,
                color: number,
              ) =>
                put(
                  pool,
                  x + s * (axis ? fwd : side),
                  y + up,
                  z + s * (axis ? -side : fwd),
                  w,
                  h,
                  d,
                  color,
                  angle,
                )
              if (small) put(flat, x, y + 0.028, z, 1.26, length * 0.6, 1, 0, angle, -Math.PI / 2)
              const near = (x - view.x) ** 2 + (z - view.z) ** 2 + view.y ** 2
              if (
                bus &&
                near < [33, 57, 83][q] ** 2 &&
                fleet.coach(x, y, z, angle, seed, Math.abs(car.speed), time > 3.5 || signal === 2)
              )
                continue
              if (
                !bus &&
                near < [30, 48, 65][q] ** 2 &&
                fleet.car(x, y, z, angle, type, 0, seed, Math.abs(car.speed), time > 3.5 || signal === 2)
              )
                continue
              piece(cars, 0, bus ? 1.38 : 0.64, 0, bus ? 2.49 : 1.86, bus ? 2.35 : 0.86, length, type)
              piece(
                cars,
                0,
                bus ? 1.98 : 1.16,
                -0.08,
                bus ? 2.53 : 1.66,
                bus ? 0.99 : 0.62,
                bus ? 9.55 : 2.73,
                glass,
              )
              piece(boxes, 0, bus ? 2.54 : 1.47, -0.09, bus ? 2.32 : 1.5, 0.12, bus ? 9.37 : 2.1, type)
              if (bus) {
                piece(boxes, 0, 0.88, 0, 2.52, 0.4, 9.51, 0x13599e)
                for (let k = -4; k <= 4; k++) piece(boxes, 0, 1.97, k, 2.56, 1, 0.083, type)
              } else if (type === 0xffb900 || type === 0xf6a50b)
                piece(boxes, 0, 1.61, 0, 0.64, 0.22, 0.4, 0xfbd983)
              for (const b of [-1, 1]) {
                piece(lit, 0.642 * b, 0.755, length * 0.5, 0.46, 0.197, 0.071, 0xffedc3)
                piece(lit, 0.65 * b, 0.713, -length * 0.5, 0.44, 0.195, 0.078, 0xff2015)
                if (dist < 84 ** 2)
                  for (const k of [-1, 1])
                    piece(
                      cars,
                      (bus ? 1.22 : 0.91) * b,
                      0.344,
                      k * length * 0.317,
                      0.19,
                      0.66,
                      0.72,
                      0x101120,
                    )
              }
            }
            if (dist > 125 ** 2 || (!small && view.y > 131)) continue
            const night = g.story.life.daylight < 0.25
            const density = night ? (q === 0 ? 2 : 4) : q === 0 ? 5 : 8
            for (let l = 0; l < density; l++) {
              const track = pedestrianTrack(trafficTime, i, j, axis, s, l)
              const { x, z, id } = track
              if (battle && Math.max(Math.abs(x - block.x), Math.abs(z - block.z)) < 23) continue
              if (patrol && Math.max(Math.abs(x - avenues[0].x), Math.abs(z - avenues[0].z)) < 14) continue
              if (!inRiver(x) && !(g.story.night.active && x > -495 && x < -432 && Math.abs(z - 442) < 3))
                person(x, z, id, angle, t, track.speed < 0.06, false, 0, track)
            }
          }
        }
      }
    if (small)
      for (const { x, z, angle, id } of shops) {
        const radius = (view.x - x) ** 2 + (view.z - z) ** 2
        if (radius > (q ? 109 : 79) ** 2) continue
        const u = Math.sin(angle),
          v = Math.cos(angle)
        const detail = (
          pool: T.InstancedMesh,
          i: number,
          j: number,
          k: number,
          w: number,
          h: number,
          d: number,
          col: number,
          rot = 0,
        ) => put(pool, x + i * v + k * u, j, z - i * u + k * v, w, h, d, col, angle, rot)
        detail(shopFronts[id], 0, 2.12, 0.07, 10.78, 4.24, 1, 0)
        const accent = lamp.set(stores[id][1]).getHex()
        for (let k = 0; k < 13; k++) {
          const col = k % 2 ? accent : 0xe9d8af
          detail(boxes, (k - 6) * 0.83, 2.85, 0.71, 0.83, 0.135, 1.5, col, 0.296)
          detail(boxes, (k - 6) * 0.83, 2.54, 1.37, 0.83, 0.27, 0.135, col)
        }
        for (const s of [-1, 1]) {
          detail(boxes, 5.43 * s, 2.1, 0.09, 0.16, 4.23, 0.33, 0x272126)
          detail(lit, 3.7 * s, 2.52, 0.24, 1.72, 0.046, 0.15, 0xffd488)
        }
        detail(boxes, 0, 4.25, 0.19, 11, 0.13, 0.57, 0x453433)
        if (radius < 50 ** 2) {
          person(x + u * 1.64 + 3.04 * v, z + v * 1.64 - 3.04 * u, attendant(x, z, id), angle, t, true)
          detail(boxes, -3.78, 0.35, 1.43, 1.75, 0.7, 0.74, accent)
          if (q && radius < 38 ** 2) {
            // Projecting frames, kick plates, glass door handles and a tiled sill.
            for (let j = -2; j <= 2; j++) {
              const at = j * 2.116
              for (const s of [-1, 1])
                detail(boxes, at + s * 0.963, 1.655, 0.151, 0.077, 2.89, 0.124, 0x312825)
              detail(boxes, at, 2.461, 0.18, 1.94, 0.055, 0.113, 0x302324)
              if (j) detail(boxes, at, 0.24, 0.219, 2.06, 0.14, 0.319, 0xb89c79)
            }
            detail(boxes, -0.722, 1.55, 0.163, 0.049, 0.473, 0.098, 0xe3c48e)
            detail(boxes, 0, 0.176, 0.139, 1.91, 0.236, 0.071, 0x65574e)
            for (let k = 0; k < 4; k++)
              detail(boxes, -3.78, 0.134 + 0.189 * k, 1.816, 1.778, 0.125, 0.049, 0x966445)
            if (id === 2 || id === 3 || id === 5) {
              for (let n = 0; n < 9; n++)
                for (let m = 0; m < 4; m++) {
                  const bread = id === 5
                  detail(
                    produce,
                    -4.495 + n * 0.177,
                    0.794 + 0.038 * Math.sin(n * m * 5),
                    1.169 + m * 0.172,
                    0.172,
                    bread ? 0.107 : 0.183,
                    0.171,
                    bread ? 0xc88035 : n < 3 ? 0x97b341 : n < 6 ? 0xe6961c : 0xc24429,
                  )
                }
            } else if (id === 1 || id === 4) {
              for (let n = 0; n < 21; n++) {
                const h = 0.209 + 0.197 * Math.abs(Math.sin(n * 2))
                detail(
                  boxes,
                  -4.54 + n * 0.074,
                  0.71 + h * 0.5,
                  1.42,
                  0.068,
                  h,
                  0.29,
                  [0x3a4942, 0xb4502b, 0xd5aa7b, 0x402730][n % 4],
                )
                detail(boxes, -4.54 + n * 0.074, 0.797, 1.571, 0.056, 0.019, 0.012, 0xe8d29c)
              }
            } else {
              for (let n = 0; n < 7; n++) {
                detail(boxes, -4.49 + 0.228 * n, 0.845, 1.45, 0.174, 0.291, 0.143, 0xd5a06c)
                detail(boxes, -4.49 + 0.228 * n, 0.857, 1.53, 0.107, 0.098, 0.009, accent)
              }
            }
          } else
            for (let n = 0; n < 6; n++)
              detail(boxes, -4.46 + n * 0.272, 0.84, 1.43, 0.26, 0.31, 0.71, n % 2 ? 0xef9e23 : 0x639035)
          if (Math.hypot(g.p.x - x - u * 2, g.p.z - z - v * 2) < 4.7 && !g.story.active) {
            const [name, , , message, service] = stores[id]
            g.contact = {
              action: name + '  /  ' + ['Heal', 'Recharge', 'Focus'][service],
              message: name + '   ·   ' + message,
              service,
            }
          }
        }
      }
    fleet.end()
    if (g.story.night.active && g.story.modal !== 'dispatch') {
      const n = g.story.night
      for (let i = 0; i < 5; i++) {
        const id = 115 + i,
          x = n.lead.x - Math.floor((i + 1) / 2) * 1.45,
          z = n.lead.z + (i === 0 ? 0 : i % 2 ? 0.64 : -0.64)
        person(x, z, id, Math.PI / 2, t, n.speed < 0.05, false, 0, {
          x,
          z,
          id,
          distance: n.progress,
          speed: n.speed,
        })
      }
    }
    if (g.outing && g.story.opening === 'aid') person(pickup.x, pickup.z, 35, 0, t, true, true)
    if (g.outing && g.story.opening === 'delivery') person(clinic.x, clinic.z, 31, 0, t, true, true)
    if (g.calls.id === 1)
      ledges.forEach((p, i) => {
        const escape = g.calls.evacuations[i]
        const u = escape ? Math.min(1, escape.age / 1.72) : 0
        const at = escape ? escape.from.clone().lerp(escape.to, u * u * (3 - 2 * u)) : p
        person(
          at.x,
          at.z,
          42 + i,
          0,
          t,
          true,
          !escape,
          Math.max(0, at.y - 1.05 * (1 - u) + Math.sin(Math.PI * u) * 3),
        )
      })
    const escape = g.story.siege?.escape
    if (escape) {
      const { start, landing, exit, age } = escape
      const pull = Math.min(age / 0.54, 1)
      const point = start.clone().lerp(landing, pull)
      const dir = exit.clone().sub(landing).normalize()
      point.addScaledVector(dir, Math.max(age - 0.54, 0) * 5.25)
      const height = Math.sin(pull * Math.PI) * Math.min(1.8, start.distanceTo(landing) * 0.26)
      person(
        point.x,
        point.z,
        64 + g.story.index + (g.story.siege?.phase ?? 0),
        Math.atan2(dir.x, dir.z),
        t * 1.64,
        false,
        false,
        height,
      )
    }
    const emergency = g.story.siege?.stranded
    if (emergency)
      person(emergency.x, emergency.z, 64 + g.story.index + (g.story.siege?.phase ?? 0), 0, t, true, true)
    if (g.story.collapse) {
      const worker = g.story.supports[3]
      person(worker.x, worker.z, 52, 0, t, true, true, 3.85)
    } else if (g.story.stage?.task === 'theft' && !g.story.backToClass)
      person(g.story.owner.x, g.story.owner.z, 34 + g.story.index, 0, t, true, true)
    if (g.story.stage?.task === 'rescue')
      survivors.forEach((p, i) => {
        if (!g.story.rescued.has(i)) person(p.x, p.z, 47 + 4 * i, 0, t, false, true)
      })
    g.meeting.beginFrame(g)
    if (g.meeting.id !== null) {
      for (const item of queue) {
        if (item.id !== g.meeting.id) continue
        const held = g.meeting.position(item, t)
        if (held) item.args[5] = true
        else if (g.meeting.id === item.id && item.args[8]) {
          const track = item.args[8]
          item.args[5] = false
          track.speed = g.meeting.speed
          track.x = item.x
          track.z = item.z
        }
      }
    }
    if (g.p.y < 2.8) spaceWalkers(queue, g.p.x, g.p.z)
    queue.sort((a, b) => a.rank - b.rank)
    for (const pedestrian of queue) {
      pedestrian.args[0] = pedestrian.x
      pedestrian.args[1] = pedestrian.z
      renderPerson(...pedestrian.args)
    }
    queue.length = 0
    for (const m of meshes) {
      if (!m.count) continue
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
  }
}
