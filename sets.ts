import * as T from 'three'
import type { Game } from './game.ts'
import { plaza, lab, foes, survivors, pier, needle } from './story.ts'
import { generator } from './layout.ts'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

function batch(parent: T.Group) {
  const pieces = new Map<T.Material, T.BufferGeometry[]>()
  for (const child of [...parent.children])
    if (child instanceof T.Mesh) {
      const geo = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone()
      child.updateMatrix()
      geo.applyMatrix4(child.matrix)
      if (!pieces.has(child.material)) pieces.set(child.material, [])
      pieces.get(child.material)!.push(geo)
      parent.remove(child)
    }
  for (const [material, list] of pieces) parent.add(new T.Mesh(mergeGeometries(list), material))
}
const tile = new T.BoxGeometry()
function piece(
  group: T.Group,
  material: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  geo: T.BufferGeometry = tile,
) {
  const obj = new T.Mesh(geo, material)
  obj.position.set(x, y, z)
  obj.scale.set(w, h, d)
  group.add(obj)
  return obj
}
function lettering(text: string) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 128
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#2c3236'
  ctx.fillRect(0, 0, 1024, 128)
  ctx.font = 'bold 78px Georgia'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#f7d9a7'
  ctx.fillText(text, 512, 92)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({ map })
}
export function sets(scene: T.Scene) {
  const random = generator(400)
  const group = (v: T.Vector3) => {
    const b = new T.Group()
    b.position.copy(v)
    scene.add(b)
    return b
  }
  const civic = group(plaza),
    rubble = group(plaza),
    desk = group(lab)
  const mat = (color: number) => new T.MeshStandardMaterial({ color })
  const stone = mat(0xb7a999),
    slate = mat(0x3a4350),
    pale = mat(0xe0d7bb),
    black = mat(0x152030)
  const aqua = new T.MeshBasicMaterial({ color: 0x68fafa })
  const flame = new T.MeshBasicMaterial({ color: 0xff7727 })
  const coal = mat(0x454051)
  const round = new T.CylinderGeometry(1, 1, 1, 16)
  piece(civic, stone, 0, -0.05, 0, 56, 0.12, 56)
  for (let i = 0; i < 7; i++) piece(civic, stone, 0, i * 0.17, -17.4, 40, 0.19, 11 - i)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = s * (3.5 + i * 4.4)
      piece(civic, pale, x, 5.55, -15.7, 0.64, 8.7, 0.64, round)
      for (const y of [1.37, 9.44]) piece(civic, pale, x, y, -15.7, 1.9, 0.53, 1.9)
      piece(civic, slate, x, 6, -18.13, 1.97, 6.6, 0.3)
    }
    piece(civic, black, s * 1.33, 3.7, -18.32, 2.53, 5, 0.4)
    piece(civic, slate, s * 21.2, 5, -15, 0.12, 10, 0.12)
    piece(civic, mat(0x225690), s * 21.2 + 1.38, 8.6, -15, 2.84, 2, 0.1)
  }
  piece(civic, pale, 0, 10.82, -16, 39, 2.21, 5.2)
  piece(civic, stone, 0, 12.07, -16, 40, 0.57, 5.52)
  piece(civic, lettering('C I T Y   H A L L'), 0, 10.81, -13.36, 12.8, 1.67, 0.1)
  batch(civic)
  const chunks = new T.DodecahedronGeometry(1, 0)
  for (let i = 0; i < 113; i++) {
    const k = random() ** 2
    const x = (random() - 0.5) * 36,
      z = random() * 9 - 15
    piece(rubble, i % 3 ? coal : slate, x, k * 0.3, z, k * 1.63, k * 1.1, k * 1.2, chunks).rotation.set(
      random(),
      random(),
      random(),
    )
  }
  batch(rubble)
  const smoke = Array.from({ length: 38 }, (_, i) => {
    const obj = piece(rubble, i % 4 ? coal : flame, 0, 0, 0, 1, 1, 1, chunks)
    return { obj, k: random(), x: (i % 2 ? 9 : -11) + random() * 3, z: random() * 3 - 12 }
  })
  const rescue = survivors.map((p) => {
    const z = group(p)
    const signal = new T.MeshBasicMaterial({ color: 0xffdb67 })
    piece(z, signal, 0, 2.77, 0, 0.57, 0.57, 0.052).rotation.z = 0.785
    for (let j = 0; j < 2; j++) piece(z, black, 0, 2.77, 0.061, j ? 0.46 : 0.135, j ? 0.134 : 0.46, 0.055)
    const ring = new T.RingGeometry(1.18, 1.26, 40)
    piece(z, signal, 0, 0.068, 0, 1, 1, 1, ring).rotation.x = -Math.PI / 2
    return z
  })
  // Workshop with a mounted neural hand and independent joint servos.
  piece(desk, black, 0, 0.5, 0, 2.31, 0.95, 0.85)
  piece(desk, slate, 0, 1, 0, 2.57, 0.094, 0.99)
  piece(desk, aqua, 0, 0.884, 0.46, 2.24, 0.028, 0.036)
  piece(desk, lettering('V E N N    /    L A B'), 0, 0.664, 0.436, 1.61, 0.21, 0.04)
  piece(desk, black, 0, 1.15, 0, 0.32, 0.25, 0.32, round)
  piece(desk, aqua, 0, 1.29, 0, 0.17, 0.037, 0.17, round)
  piece(desk, pale, 0, 1.41, 0, 0.32, 0.29, 0.16)
  const joints = Array.from({ length: 5 }, (_, i) => {
    const base = new T.Group()
    base.position.set((i - 1.5) * 0.09, i === 4 ? 1.39 : 1.55, 0)
    base.rotation.z = i === 4 ? -1.17 : (1.5 - i) * 0.052
    desk.add(base)
    for (let j = 0; j < 3; j++) {
      piece(base, slate, 0, j * 0.1, 0, 0.068, 0.051, 0.075)
      piece(base, pale, 0, j * 0.1 + 0.056, 0.009, 0.073, 0.078, 0.089)
      piece(base, aqua, 0, j * 0.1 + 0.053, 0.056, 0.04, 0.012, 0.008)
    }
    batch(base)
    return base
  })
  batch(desk)
  const posts = [pier, needle].map((at, i) => {
    const place = group(at)
    for (const s of [-1, 1])
      for (const u of [-1, 1]) {
        piece(place, slate, s * 22, 3, u * 22, 0.63, 6, 0.63)
        piece(place, i ? aqua : flame, s * 22, 6, u * 22, 0.46, 2, 0.46)
        for (let k = 0; k < 4; k++) piece(place, black, s * 22, 4 - k * 0.61, u * 22, 1.4, 0.17, 1.4)
        for (const b of [0, 1])
          piece(place, b ? black : slate, s * 23, 0.21 + b * 0.21, u * 13, 1.16, 0.42, 18)
      }
    batch(place)
    return place
  })
  const attacks = Array.from({ length: 9 }, () => {
    const warn = group(new T.Vector3())
    const material = new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.23,
      depthWrite: false,
      side: T.DoubleSide,
    })
    const outline = new T.MeshBasicMaterial({ color: 0xff443b, side: T.DoubleSide })
    const pool = piece(warn, material, 0, 0.081, 0, 1, 1, 1, new T.CircleGeometry(1, 48))
    pool.rotation.x = -1.57
    const edge = piece(warn, outline, 0, 0.092, 0, 1, 1, 1, new T.RingGeometry(0.956, 1, 64))
    edge.rotation.x = -1.57
    const timer = piece(warn, outline, 0, 0.094, 0, 1, 1, 1, new T.RingGeometry(0.96, 1, 48))
    timer.rotation.x = -1.57
    const boulder = piece(warn, mat(0xb57835), 0, 0, 0, 0.37, 1.8, 0.37, chunks)
    return { warn, material, outline, timer, boulder }
  })
  return (g: Game) => {
    const s = g.story,
      t = g.time
    const nearby = (group: T.Group, r = 168) => (group.visible = group.position.distanceTo(g.p) < r)
    nearby(civic)
    posts.forEach((p) => nearby(p))
    desk.visible = s.stage?.at === lab && s.stage.task === 'circuit'
    joints.forEach((j, i) => {
      j.rotation.x = 0.59 + 0.57 * Math.sin(2.2 * t + i * 0.63 + s.connected)
    })
    rubble.visible = civic.visible && s.index >= 6 && s.index <= 9
    rescue.forEach((marker, i) => {
      marker.visible = s.stage?.task === 'rescue' && !s.rescued.has(i)
      marker.rotation.y = -g.yaw
    })
    if (rubble.visible)
      smoke.forEach(({ obj, k, x, z }, i) => {
        const f = (k + t * (i % 4 ? 0.207 : 0.81)) % 1
        obj.position.set(x + 3 * f, 1 + f * (i % 4 ? 12 : 1.9), z)
        obj.rotation.set(t + k, k, t)
        obj.scale.setScalar((i % 4 ? 2.5 : 1.3) * Math.sin(0.66 + f * 2.48))
      })
    attacks.forEach(({ warn, material, outline, timer, boulder }, i) => {
      const h = s.hazards[i]
      warn.visible = !!h
      if (!h) return
      const f = h.age / h.wait
      warn.position.copy(h.p)
      warn.scale.set(h.r, 1, h.r)
      material.color.setHex(foes[h.source][2])
      material.opacity = 0.14 + 0.28 * f
      outline.color.setHex(f > 0.72 ? 0xffffff : 0xff4739)
      timer.scale.setScalar(1 - f)
      boulder.visible = h.source === 'Sandman'
      boulder.position.y = 16 * (1 - f * f)
      boulder.rotation.y = t * 4
    })
  }
}
