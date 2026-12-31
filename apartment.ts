import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { makeAunt } from './hero.ts'
import { flat, aunt, lobby } from './home.ts'
import { generator, clamp } from './layout.ts'
import type { Surfaces } from './lighting.ts'
import type { Game } from './game.ts'

const V = T.Vector3
export function apartment(scene: T.Scene, maps: Surfaces) {
  const room = new T.Group(),
    hall = new T.Group()
  room.position.copy(flat)
  hall.position.copy(lobby)
  scene.add(room, hall)
  const resident = makeAunt(maps)
  resident.root.position.copy(aunt).sub(flat)
  room.add(resident.root)
  const rng = generator(256)
  const cache = new Map<number, T.MeshStandardMaterial>()
  function mat(c: number) {
    if (!cache.has(c)) cache.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.76 }))
    return cache.get(c)!
  }
  const brass = new T.MeshStandardMaterial({ color: 0xc58b46, metalness: 0.73, roughness: 0.29 })
  const velvet = new T.MeshStandardMaterial({ color: 0x286269, normalMap: maps.knit, roughness: 0.81 })
  const white = 0xead9b7,
    oak = 0x854329,
    walnut = 0x48281c,
    trim = 0x251d20,
    paint = 0x255060
  // Timber grain and low plaster relief remain visible in the dialogue close-ups.
  for (const c of [oak, walnut]) {
    const m = mat(c)
    m.map = maps.timber
    m.color.setHex(c === oak ? 0xf5c29c : 0xa97861)
    m.normalMap = maps.timberN
    m.normalScale.setScalar(0.21)
    m.roughnessMap = maps.timberR
  }
  mat(0xdebc8c).bumpMap = maps.brick
  mat(0xdebc8c).bumpScale = 0.004
  const plaster = mat(0xdebc8c),
    shine = new T.MeshBasicMaterial({ color: 0xffca78 })
  type Dye = number | T.Material
  function put(geo: T.BufferGeometry, c: Dye, x: number, y: number, z: number, parent = room) {
    const m = new T.Mesh(geo, typeof c === 'number' ? mat(c) : c)
    m.position.set(x, y, z)
    parent.add(m)
    return m
  }
  const box = (
    c: Dye,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
    parent = room,
  ) => put(r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), c, x, y, z, parent)
  const pole = (c: Dye, x: number, y: number, z: number, r: number, h: number, top = r) =>
    put(new T.CylinderGeometry(top, r, h, 20), c, x, y, z)
  function label(text: string, bg: string) {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 144
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 512, 144)
    ctx.fillStyle = '#ffdc9e'
    ctx.textAlign = 'center'
    ctx.font = 'bold 78px Georgia'
    ctx.fillText(text, 256, 100)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    return new T.MeshStandardMaterial({ map, roughness: 0.6 })
  }
  // Street canopy, entry columns and illuminated number plate.
  for (const side of [-1, 1]) {
    box(walnut, 0.61 * side, 1.33, 1.48, 1.21, 2.65, 0.22, 0, hall)
    box(0x132334, 0.61 * side, 1.74, 1.359, 0.99, 1.54, 0.05, 0, hall)
    box(brass, 0.18 * side, 1.07, 1.29, 0.036, 0.48, 0.07, 0, hall)
    box(white, 1.41 * side, 1.61, 1.4, 0.24, 3.22, 0.53, 0, hall)
    box(brass, 1.35 * side, 1.32, -0.12, 0.057, 2.64, 0.057, 0, hall)
  }
  box(paint, 0, 2.86, 0.6, 3.29, 0.28, 2.35, 0, hall)
  box(shine, 0, 2.706, 0.64, 2.97, 0.038, 1.59, 0, hall)
  box(label('314  WEST', '#173f44'), 0, 2.86, -0.587, 1.28, 0.28, 0.038, 0, hall)
  // Top floor, looking north over Midtown.
  const parquet = new T.MeshStandardMaterial({
    map: maps.timber,
    normalMap: maps.timberN,
    roughnessMap: maps.timberR,
    normalScale: new T.Vector2(0.64, 0.64),
    roughness: 0.72,
  })
  box(parquet, 0, -0.07, 0, 10.1, 0.18, 7.61)
  const brick = maps.brick.clone()
  brick.colorSpace = T.SRGBColorSpace
  brick.repeat.set(2.36, 1.05)
  brick.needsUpdate = true
  box(
    new T.MeshStandardMaterial({ map: brick, bumpMap: brick, bumpScale: 0.024 }),
    -5,
    1.64,
    0,
    0.14,
    3.37,
    7.7,
  )
  box(plaster, 0, 1.65, 3.84, 10, 3.36, 0.16)
  box(plaster, 5, 1.65, 0, 0.15, 3.36, 7.82)
  box(plaster, -3.76, 1.65, -3.8, 2.61, 3.36, 0.15)
  box(plaster, 3.62, 1.65, -3.8, 2.8, 3.36, 0.15)
  box(plaster, 0, 0.26, -3.8, 7, 0.51, 0.15)
  box(plaster, 0, 3.21, -3.8, 7, 0.27, 0.15)
  box(white, 0, 3.4, 0, 10.1, 0.17, 7.82).castShadow = false
  for (const y of [0.13, 3.17]) {
    for (const s of [-1, 1]) {
      box(white, s * 4.89, y, 0, 0.11, 0.18, 7.61)
      box(white, 0, y, s * 3.69, 9.81, 0.18, 0.106)
    }
  }
  box(walnut, 0, 0.5, -3.64, 5.15, 0.095, 0.42)
  for (let i = 0; i <= 6; i++) box(trim, -2.48 + i * 0.788, 1.8, -3.75, i % 2 ? 0.036 : 0.094, 2.7, 0.114)
  for (const y of [0.56, 1.69, 2.81, 3.08]) box(trim, -0.1, y, -3.754, 4.8, 0.061, 0.12)
  for (let i = 0; i < 6; i++) box(oak, -0.12, 3.06 - i * 0.048, -3.58, 4.84, 0.013, 0.127).rotation.x = -0.12
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const curtain = box(
        0xc58754,
        -0.125 + side * (2.01 + i * 0.058),
        1.74,
        -3.49 + Math.sin(i * 1.7) * 0.042,
        0.082,
        3.01,
        0.068,
        0.032,
      )
      curtain.rotation.z = side * (0.036 + i * 0.003)
    }
  }
  box(walnut, -3.56, 1.27, -3.68, 1.53, 2.57, 0.145)
  box(paint, -3.56, 1.21, -3.57, 1.35, 2.44, 0.088)
  for (let i = 0; i < 4; i++) {
    const x = -3.56 + (i % 2 ? 1 : -1) * 0.302,
      y = i < 2 ? 0.59 : 1.74
    box(0x34616a, x, y, -3.515, 0.54, 0.96, 0.039, 0.024)
    box(paint, x, y, -3.484, 0.47, 0.882, 0.032, 0.015)
  }
  box(label('14 B', '#152728'), -3.56, 1.66, -3.44, 0.51, 0.15, 0.019)
  pole(brass, -3.06, 1.09, -3.42, 0.054, 0.135).rotation.x = 1.57
  box(0x8e4231, -3.55, 0.028, -3.033, 1.46, 0.017, 0.741)
  // Woven rug, sofa and cushions.
  box(0x8a3530, -2.101, 0.038, 1.03, 4.76, 0.026, 3.63)
  for (let i = 0; i < 5; i++) {
    const r = 2.34 - i * 0.07,
      s = 1.74 - i * 0.07
    for (const k of [-1, 1]) {
      const c = i % 2 ? 0xce914b : 0x253039
      box(c, -2.101, 0.055, 1.03 + s * k, 2 * r, 0.002, 0.03)
      box(c, -2.101 + r * k, 0.055, 1.03, 0.03, 0.002, 2 * s)
    }
  }
  for (let i = 0; i < 17; i++)
    for (const k of [-1, 1])
      box(0xeab278, -4 + i * 0.239, 0.056, 1.03 + 1.29 * k, 0.102, 0.002, 0.102).rotation.y = 0.785
  box(walnut, -4.3, 0.19, 1.18, 1.11, 0.252, 3.18, 0.057)
  box(velvet, -4.72, 0.71, 1.18, 0.32, 1.08, 3.24, 0.094)
  for (const k of [-1, 0, 1]) {
    box(velvet, -4.12, 0.406, 1.18 + k * 0.945, 0.931, 0.264, 0.923, 0.075)
    box(velvet, -4.48, 0.823, 1.18 + k * 0.943, 0.31, 0.818, 0.94, 0.095).rotation.z = 0.19
    if (k) {
      box(velvet, -4.24, 0.488, 1.18 + k * 1.49, 1.26, 0.66, 0.243, 0.089)
      box(k === 1 ? 0xb65237 : 0xb89045, -4.14, 0.782, 1.18 + k, 0.237, 0.55, 0.56, 0.116).rotation.set(
        0.11 * k,
        0.16,
        0.31,
      )
    }
  }
  function table(x: number, z: number, y: number, w: number, d: number) {
    box(oak, x, y, z, w, 0.099, d, 0.032)
    for (const i of [-1, 1])
      for (const j of [-1, 1]) pole(walnut, x + i * w * 0.43, y * 0.49, z + j * d * 0.429, 0.036, y, 0.057)
  }
  table(-2.47, 1.14, 0.45, 1, 1.85)
  table(2.47, -0.65, 0.91, 1.84, 0.84)
  const mug = (x: number, y: number, z: number, c: number) => {
    pole(c, x, y + 0.082, z, 0.061, 0.167, 0.079)
    pole(0x311610, x, y + 0.168, z, 0.068, 0.005)
    put(new T.TorusGeometry(0.048, 0.012, 6, 14), c, x + 0.075, y + 0.095, z)
  }
  for (let i = 0; i < 4; i++)
    box(
      [0xe4bf8d, 0x435b6c, 0xa85039, 0xc0ab83][i],
      -2.47,
      0.513 + i * 0.039,
      1.49,
      0.42,
      0.037,
      0.32,
    ).rotation.y = 0.22 * i
  mug(-2.42, 0.51, 0.741, white)
  mug(1.91, 0.97, -0.71, 0xaf3434)
  mug(2.81, 0.97, -0.81, white)
  for (let i = 0; i < 2; i++) {
    pole(white, 2.36 + i * 0.58, 0.982, -0.513, 0.171, 0.03)
    box(0xab5526, 2.35 + i * 0.58, 1.024, -0.51, 0.21, 0.043, 0.16, 0.02).rotation.y = 0.45
  }
  const lunch = new T.Group()
  room.add(lunch)
  lunch.position.set(3.19, 0.97, -0.893)
  lunch.rotation.y = -0.25
  box(0x1759a2, 0, 0.115, 0, 0.32, 0.228, 0.161, 0.028, lunch)
  box(0x10244b, 0, 0.192, 0, 0.325, 0.019, 0.169, 0.01, lunch)
  box(0x226ec5, 0, 0.102, 0.086, 0.25, 0.096, 0.022, 0.012, lunch)
  box(label('PARKER', '#142c41'), 0, 0.117, 0.098, 0.144, 0.043, 0.004, 0, lunch)
  put(new T.TorusGeometry(0.064, 0.011, 8, 24, Math.PI), 0x17356a, 0, 0.222, 0, lunch)
  // Kitchen, overhead cabinets, books and plant pots.
  for (let i = 0; i < 5; i++) {
    const z = -3.24 + i * 0.693
    for (const y of [0.5, 2.27]) {
      box(walnut, 4.6, y, z, 0.77, 0.97, 0.69)
      box(paint, 4.195, y, z, 0.044, 0.917, 0.632, 0.018)
      box(brass, 4.152, y + (y < 1 ? 0.34 : -0.334), z, 0.065, 0.03, 0.24)
    }
  }
  box(white, 4.53, 1.023, -1.865, 0.888, 0.106, 3.55, 0.018)
  box(shine, 4.46, 1.766, -1.855, 0.427, 0.033, 3.45)
  box(0xd8bd98, 3.29, 0.53, -3.32, 1.87, 1.06, 0.711)
  box(oak, 3.29, 1.091, -3.32, 1.92, 0.087, 0.766)
  for (const z of [-1.37, -0.62]) for (const x of [4.32, 4.72]) pole(trim, x, 1.091, z, 0.177, 0.04)
  pole(0x55606a, 4.35, 1.254, -1.37, 0.17, 0.313)
  pole(trim, 4.35, 1.424, -1.37, 0.189, 0.042, 0.054)
  box(walnut, 4.65, 1.34, 2.27, 0.63, 2.66, 2.65)
  for (let j = 0; j < 6; j++) {
    box(oak, 4.41, 0.11 + j * 0.448, 2.27, 0.79, 0.06, 2.68)
    for (let i = 0; i < 23; i++) {
      const h = rng() * 0.17 + 0.206
      const x = 4.24 + rng() * 0.037,
        z = 1.098 + i * 0.104
      box(
        [paint, 0xad3a24, white, oak, 0x454159, 0xc3924c][Math.floor(rng() * 6)],
        x,
        0.153 + j * 0.448 + h * 0.5,
        z,
        0.375,
        h,
        0.098,
      )
      box(brass, x - 0.192, 0.228 + j * 0.448, z, 0.016, 0.008, 0.079)
    }
  }
  for (const [x, y, z, s] of [
    [-4.46, 0.06, -2.6, 1.3],
    [1.38, 0.56, -3.59, 0.53],
    [-1.55, 0.56, -3.64, 0.59],
    [3.35, 1.136, -3.28, 0.67],
  ]) {
    pole(0xb26645, x, y + 0.18 * s, z, 0.123 * s, 0.36 * s, 0.192 * s)
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4
      const leaf = put(
        new T.SphereGeometry(1, 10, 6),
        i % 2 ? 0x3a6540 : 0x658146,
        x + Math.sin(a) * 0.168 * s,
        y + (0.61 + rng() * 0.25) * s,
        z + Math.cos(a) * 0.168 * s,
      )
      leaf.scale.set(0.067 * s, 0.346 * s, 0.028 * s)
      leaf.rotation.set(0, a, -0.21 - rng() * 0.64, 'YXZ')
    }
  }
  // Framed Manhattan print and a desk with a laptop.
  box(walnut, -4.839, 2.211, 1.17, 0.082, 1.26, 2.176)
  box(white, -4.788, 2.211, 1.17, 0.052, 1.163, 2.079)
  box(0xd97b46, -4.757, 2.211, 1.17, 0.033, 0.928, 1.822)
  for (let i = 0; i < 23; i++) {
    const h = 0.14 + 0.45 * rng()
    box(i % 2 ? 0x203847 : 0x3a4650, -4.728, 1.757 + h / 2, 0.317 + 0.077 * i, 0.035, h, 0.078)
  }
  table(-0.53, 3.34, 0.85, 3.29, 0.71)
  box(trim, 0.16, 0.926, 3.26, 0.56, 0.042, 0.343)
  box(trim, 0.16, 1.11, 3.424, 0.56, 0.36, 0.029).rotation.x = 0.27
  box(0x4e779a, 0.16, 1.12, 3.402, 0.525, 0.32, 0.015).rotation.x = 0.27
  for (const [x, z, y] of [
    [-4.18, -0.87, 1.77],
    [2.45, -0.65, 2.27],
  ]) {
    const hanging = x > 0
    pole(brass, x, hanging ? (3.29 + y) / 2 : y * 0.5, z, 0.018, hanging ? 3.29 - y : y)
    if (!hanging) pole(brass, x, 0.092, z, 0.242, 0.069)
    pole(shine, x, y, z, 0.345, 0.388, 0.229)
    pole(brass, x, y + 0.21, z, 0.154, 0.068)
    const bulb = new T.PointLight(0xffa354, hanging ? 5.5 : 6, 4.5, 2)
    bulb.position.set(x, y - 0.234, z)
    room.add(bulb)
  }
  box(walnut, 2.6, 1.29, 3.59, 1.61, 2.58, 0.15)
  box(paint, 2.6, 1.25, 3.5, 1.42, 2.49, 0.08)
  box(label('PETER', '#15343a'), 2.6, 1.65, 3.436, 0.68, 0.21, 0.024)
  box(brass, 2.03, 1.02, 3.38, 0.12, 0.06, 0.14)
  box(trim, -0.52, 1.97, 3.665, 2.42, 1.32, 0.095)
  const tv = document.createElement('canvas')
  tv.width = 1024
  tv.height = 512
  const page = document.createElement('canvas')
  page.width = 512
  page.height = 480
  const screen = new T.CanvasTexture(tv),
    edition = new T.CanvasTexture(page)
  for (const tex of [screen, edition]) {
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
  }
  box(new T.MeshBasicMaterial({ map: screen, toneMapped: false }), -0.52, 2.008, 3.6, 2.31, 1.03, 0.03)
  let printed = ''
  function updateNews(g: Game) {
    const life = g.story.life
    const lead = life.blackout
      ? 'NAUTILUS CONFIRMED DEAD'
      : life.calls
        ? 'SPIDER-MAN HELPS CLINIC'
        : 'MIDTOWN OPENS NEW LAB'
    const sub = life.sandDay
      ? 'Harbor cleanup continues'
      : life.blackout
        ? 'All eight arms fell when the generator failed'
        : 'M14 service restored'
    if (printed === lead + sub) return
    printed = lead + sub
    const c = tv.getContext('2d')!
    const sky = c.createLinearGradient(0, 0, 0, 400)
    sky.addColorStop(0, '#082646')
    sky.addColorStop(1, '#d8846c')
    c.fillStyle = sky
    c.fillRect(0, 0, 1024, 512)
    for (let i = 0; i < 26; i++) {
      const y = 164 + Math.sin(i * 83) * 92
      c.fillStyle = '#132334'
      c.fillRect(i * 41, y, 39, 270)
      c.fillStyle = '#ecb988'
      for (let j = 0; j < 15; j++) if ((i + j) % 3) c.fillRect(i * 41 + 7, y + 7 + j * 16, 20, 5)
    }
    c.fillStyle = '#cf1731'
    c.fillRect(38, 38, 243, 67)
    c.fillStyle = '#0b1b36'
    c.fillRect(0, 321, 1024, 113)
    c.fillStyle = '#e7f4ff'
    c.fillRect(0, 434, 1024, 78)
    c.font = 'bold 43px sans-serif'
    c.fillText('8   LIVE', 63, 86)
    c.font = '900 74px sans-serif'
    c.fillText(lead, 29, 405, 958)
    c.fillStyle = '#0b1b36'
    c.font = 'bold 39px sans-serif'
    c.fillText(sub, 32, 488, 959)
    const p = page.getContext('2d')!
    p.fillStyle = '#f2e6cf'
    p.fillRect(0, 0, 512, 480)
    p.fillStyle = '#1e2431'
    p.textAlign = 'center'
    p.font = 'bold 52px Georgia'
    p.fillText('The Midtown Record', 256, 61, 492)
    p.fillRect(14, 78, 484, 5)
    p.font = 'bold 41px Georgia'
    p.fillText(lead, 256, 132, 486)
    p.drawImage(tv, 82, 100, 830, 210, 17, 158, 478, 128)
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 16; j++) p.fillRect(17 + 163 * i, 303 + j * 10, 146 - (j % 4 === 3 ? 28 : 0), 4)
    screen.needsUpdate = edition.needsUpdate = true
  }
  box(0xc52f2f, -0.52, 1.53, 3.6, 2.31, 0.112, 0.03)
  box(white, -2.47, 0.544, 1.62, 0.68, 0.019, 0.59)
  box(new T.MeshStandardMaterial({ map: edition, roughness: 0.88 }), -2.47, 0.56, 1.62, 0.659, 0.016, 0.58)
  // Glazed subway tiles, spice rack and a kitchen clock tied to the story clock.
  for (let row = 0; row < 5; row++)
    for (let k = 0; k < 13; k++) {
      box(
        [0x93aea8, 0xbbc9bb, 0xb8c3b7][(row * 3 + k * 7 + k * row) % 3],
        4.91,
        1.145 + row * 0.14,
        -3.49 + k * 0.265 + (row % 2) * 0.132,
        0.036,
        0.135,
        0.259,
        0.009,
      )
    }
  box(walnut, 3.38, 1.62, -3.57, 1.29, 0.044, 0.21)
  for (let i = 0; i < 7; i++) {
    const x = 2.87 + i * 0.168,
      h = 0.145 + (i % 3) * 0.042
    pole([0xa44727, 0xbd872d, 0x455a36][i % 3], x, 1.64 + h / 2, -3.57, 0.062, h)
    pole(white, x, 1.66 + h / 2, -3.57, 0.063, 0.056)
    pole(brass, x, 1.65 + h, -3.57, 0.064, 0.028)
  }
  pole(brass, 3.31, 2.39, -3.665, 0.357, 0.1).rotation.x = Math.PI / 2
  pole(white, 3.31, 2.39, -3.61, 0.318, 0.025).rotation.x = Math.PI / 2
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    box(trim, 3.31 + 0.27 * Math.sin(a), 2.39 + 0.27 * Math.cos(a), -3.587, 0.017, 0.049, 0.012).rotation.z =
      -a
  }
  const hands = [0.171, 0.252].map((h, i) => {
    const hand = new T.Group()
    hand.position.set(3.31, 2.39, -3.57 + 0.014 * i)
    box(i ? trim : 0x99342b, 0, h / 2 - 0.031, 0, 0.026 - i * 0.01, h + 0.062, 0.012, 0, hand)
    room.add(hand)
    return hand
  })
  const vapor = new T.Group()
  room.add(vapor)
  vapor.position.set(4.35, 1.442, -1.37)
  for (let i = 0; i < 5; i++) {
    const sprite = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false }))
    vapor.add(sprite)
  }
  const mist = document.createElement('canvas')
  mist.width = mist.height = 64
  const ctx2 = mist.getContext('2d')!,
    halo = ctx2.createRadialGradient(32, 32, 1, 32, 32, 31)
  halo.addColorStop(0, '#fff')
  halo.addColorStop(1, 'rgba(255,255,255,0)')
  ctx2.fillStyle = halo
  ctx2.fillRect(0, 0, 64, 64)
  const puff = new T.CanvasTexture(mist)
  for (const sprite of vapor.children as T.Sprite[]) sprite.material.map = puff
  // Teaspoons and cloth napkins at breakfast.
  for (const x of [2.093, 2.653]) {
    box(white, x, 0.967, -0.531, 0.118, 0.012, 0.268)
    box(paint, x, 0.975, -0.427, 0.116, 0.005, 0.015)
    box(brass, x, 0.982, -0.526, 0.012, 0.006, 0.166)
    put(new T.SphereGeometry(0.029, 12, 8), brass, x, 0.986, -0.615).scale.set(0.7, 0.21, 1.17)
  }
  for (const y of [0.11, 0.558, 1.006, 1.454, 1.902, 2.35])
    for (const z of [1.16, 1.74, 2.37, 3.06]) {
      box(brass, 4.009, y, z, 0.018, 0.023, 0.131)
    }
  pole(paint, 2.627, 1.234, -3.273, 0.094, 0.196, 0.124)
  pole(brass, 2.627, 1.31, -3.273, 0.126, 0.018)
  pole(0x472f23, 2.627, 1.332, -3.273, 0.116, 0.013)
  for (let i = 0; i < 10; i++) {
    const t = i * 2.4
    box(
      [0x5a8759, 0x385832, 0x758857][i % 3],
      2.627 + 0.081 * Math.cos(t),
      1.395 + 0.06 * Math.sin(t),
      -3.273 + 0.1 * Math.sin(t),
      0.036,
      0.205,
      0.079,
      0.016,
    ).rotation.z = -0.77 * Math.cos(t)
  }
  const dustGeo = new T.BufferGeometry()
  const flecks = []
  for (let i = 0; i < 125; i++) flecks.push(-1.89 + 3.7 * rng(), rng() * 2.88 + 0.22, -3.27 + 2.04 * rng())
  dustGeo.setAttribute('position', new T.Float32BufferAttribute(flecks, 3))
  const dust = new T.Points(
    dustGeo,
    new T.PointsMaterial({ map: puff, color: 0xffdfa2, transparent: true, depthWrite: false, size: 0.025 }),
  )
  room.add(dust)
  // Batch static parts by material. Moving residents and light sources stay independent.
  for (const root of [room, hall]) {
    const groups = new Map<T.Material, T.BufferGeometry[]>()
    for (const o of root.children.slice()) {
      if (!(o instanceof T.Mesh)) continue
      o.updateMatrix()
      if (o.castShadow === false && o.position.y > 3.35) {
        o.receiveShadow = true
        continue
      }
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry
      geo.applyMatrix4(o.matrix)
      const b = groups.get(o.material) ?? []
      b.push(geo)
      groups.set(o.material, b)
      root.remove(o)
    }
    for (const [m, geos] of groups) {
      const batch = new T.Mesh(mergeGeometries(geos), m)
      batch.castShadow = batch.receiveShadow = true
      root.add(batch)
    }
  }
  return (g: Game, camera: T.PerspectiveCamera) => {
    hall.visible = g.p.distanceTo(lobby) < 115 && !g.inside
    room.visible = g.inside && g.story.life.zone === 'flat'
    if (!room.visible) return
    updateNews(g)
    dust.position.set(
      0.193 * Math.sin(g.time * 0.25),
      0.118 * Math.sin(g.time * 0.48),
      0.086 * Math.cos(g.time * 0.82),
    )
    dust.material.opacity = g.story.life.daylight * 0.56
    lunch.visible = g.story.afterBreakfast || (g.story.stage?.task === 'end' && g.story.alternate)
    const p = g.p
    const dialog = g.story.modal === 'scene'
    hands[0].rotation.z = (-g.story.life.hour * Math.PI) / 6
    hands[1].rotation.z = -g.story.life.hour * Math.PI * 2
    vapor.children.forEach((obj, i) => {
      const u = (g.time * 0.63 + i / 5) % 1
      obj.position.set(-u * 0.13 + Math.sin(g.time * 2 + i) * 0.032, u * 0.42, Math.cos(i + u) * 0.071)
      obj.scale.setScalar(0.088 + u * 0.229)
      ;(obj as T.Sprite).material.opacity = 0.37 * Math.sin(Math.PI * u)
    })
    const june = g.story.life.june,
      chatting = g.story.modal === 'report' && g.story.life.talkingToJune
    resident.root.position.copy(june.p).sub(flat)
    resident.root.rotation.y = dialog || chatting ? Math.atan2(june.p.x - p.x, june.p.z - p.z) : june.yaw
    const reunion = dialog && g.story.alternate && g.story.line >= 6
    if (dialog) resident.update(g.time, reunion ? g.story.line % 2 === 0 : g.story.line !== 1)
    else resident.household(g.time, june.cycle, chatting ? 0 : june.pace, june.working, june.index, chatting)
    const portrait = camera.aspect < 1
    camera.fov = portrait ? 70 : 58
    if (chatting) {
      const a = resident.root.rotation.y + 0.16 + 0.033 * Math.sin(g.time * 0.71)
      camera.position.copy(june.p).add(new V(-Math.sin(a) * 1.29, 1.543, -Math.cos(a) * 1.29))
      camera.position.x = clamp(camera.position.x, flat.x - 4.55, flat.x + 4.05)
      camera.position.z = clamp(camera.position.z, flat.z - 3.18, flat.z + 3.28)
      camera.lookAt(june.p.clone().add(new V(0, portrait ? 1.24 : 1.429, 0)))
      camera.fov = portrait ? 64 : 38
      if (!portrait) camera.rotateY(Math.atan(0.16 * camera.aspect))
      return
    }
    if (dialog && g.story.backToClass && !g.story.line) {
      camera.position.copy(flat).add(new V(-0.52, 2.17, portrait ? -0.65 : 0.86))
      camera.lookAt(flat.clone().add(new V(-0.52, 1.78, 3.58)))
      camera.fov = portrait ? 69 : 42
      return
    }
    if (dialog) {
      const n = g.story.line
      if (reunion && n % 2 === 1) {
        camera.position.copy(p).add(new V(1.57, 1.69, 0.68))
        camera.lookAt(p.clone().add(new V(0, 1.45, 0.02)))
        camera.fov = portrait ? 55 : 38
      } else if (reunion && n === 6) {
        camera.position.copy(flat).add(new V(1.2, 1.55, 2.05))
        camera.lookAt(flat.clone().add(new V(1.39, 1.25, -1.6)))
        camera.fov = portrait ? 81 : 41
      } else if (n === 1) {
        camera.position.copy(p).add(new V(1.14, 1.64, -2.16))
        camera.lookAt(p.clone().add(new V(0, 1.29, 0)))
        camera.fov = portrait ? 52 : 38
      } else {
        camera.position.copy(flat).add(n === 0 ? new V(-1.02, 1.78, 2.67) : new V(0.98, 1.59, 0.75))
        camera.lookAt(flat.clone().add(n === 0 ? new V(1.58, 1.19, -1.39) : new V(2.25, 1.18, -1.6)))
        camera.fov = portrait ? 66 : n === 0 ? 49 : 37
      }
      return
    }
    const yaw = g.yaw,
      pitch = clamp(g.pitch, -0.27, 0.69)
    const eye = p.clone().add(new V(0, 1.45, 0))
    const arm = new V(
      -Math.sin(yaw) * 2.61 + 0.42 * Math.cos(yaw),
      Math.sin(pitch) * 2.61,
      Math.cos(yaw) * 2.61 + 0.42 * Math.sin(yaw),
    )
    let ratio = 1
    for (const [c, a, b, limit] of [
      [eye.x, flat.x, arm.x, 4.64],
      [eye.z, flat.z, arm.z, 3.39],
      [eye.y, flat.y + 1.66, arm.y, 1.43],
    ]) {
      if (b !== 0) ratio = Math.min(ratio, (a + Math.sign(b) * limit - c) / b)
    }
    camera.position.copy(eye).addScaledVector(arm, Math.max(0.024, ratio))
    camera.rotation.set(-pitch, -yaw, 0, 'YXZ')
  }
}
