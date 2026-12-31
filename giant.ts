import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js'
import type { Surfaces } from './lighting.ts'
import * as T from 'three'
import { generator } from './layout.ts'
import type { Game } from './game.ts'

// Blend the brow, jaw, nose and cheeks into one eroded surface before the
// first frame. Keep only the triangles, so the field can be collected.
function sculptFace() {
  const n = 68,
    radius = 8.5,
    dx = (2 * radius) / n
  const model = new MarchingCubes(n, new T.MeshBasicMaterial(), false, false, 62000)
  model.isolation = 0
  const field = model.field
  field.fill(-10)
  function add(x: number, y: number, z: number, w: number, h: number, d: number, a = 0) {
    const c = Math.cos(a),
      s = Math.sin(a),
      scale = Math.min(w, h, d)
    const soft = Math.min(1.18, 0.23 + scale * 0.28)
    const bounds = (center: number, extent: number, side: number) =>
      Math.max(
        0,
        Math.min(n, Math.round(n * 0.5 + (center + side * (extent * (1 + soft / scale) + 0.4)) / dx)),
      )
    const ex = Math.hypot(c * w, s * h),
      ey = Math.hypot(s * w, c * h)
    const x1 = bounds(x, ex, -1),
      x2 = bounds(x, ex, 1),
      y1 = bounds(y, ey, -1),
      y2 = bounds(y, ey, 1),
      z2 = bounds(z, d, 1)
    for (let k = bounds(z, d, -1); k < z2; k++) {
      const uz = (k * dx - radius - z) / d
      for (let j = y1; j < y2; j++) {
        const v = j * dx - radius - y
        for (let i = x1; i < x2; i++) {
          const u = i * dx - radius - x,
            index = (k * n + j) * n + i
          const ux = (u * c + v * s) / w,
            uy = (v * c - u * s) / h
          const value = (1 - Math.sqrt(ux * ux + uy * uy + uz * uz)) * scale
          const prev = field[index]
          field[index] = Math.max(prev, value) + Math.max(0, soft - Math.abs(prev - value)) ** 2 / (4 * soft)
        }
      }
    }
  }
  function build() {
    for (let i = 0; i < field.length; i++) {
      if (Math.abs(field[i]) > 1.5) continue
      const x = (i % n) * dx,
        y = (Math.floor(i / n) % n) * dx,
        z = Math.floor(i / (n * n)) * dx
      field[i] +=
        0.065 * Math.sin(3.4 * x + 1.5 * z) * Math.sin(3.1 * y + 0.7 * z) +
        0.028 * Math.sin(8.1 * y + 2.6 * x) * Math.cos(6 * z + 4.2 * x)
    }
    model.update()
    const g = new T.BufferGeometry()
    for (const key of ['position', 'normal']) {
      const data = model.geometry.attributes[key].array as Float32Array
      g.setAttribute(key, new T.BufferAttribute(data.slice(0, model.count * 3), 3))
    }
    const uv = new Float32Array(model.count * 2),
      pos = g.attributes.position
    for (let i = 0; i < model.count; i++) {
      uv[i * 2] = 0.5 + 0.54 * pos.getX(i) + 0.15 * pos.getZ(i)
      uv[i * 2 + 1] = 0.5 + 0.54 * pos.getY(i)
    }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2))
    g.scale(radius, radius, radius)
    model.geometry.dispose()
    return g
  }
  return { add, build }
}

// Sand is built in the round. A grain texture, rough displaced surfaces and
// wind-borne fragments stay attached to the articulated head and shoulders.
export function makeGiant(scene: T.Scene, maps: Surfaces) {
  const rnd = generator(432)
  const body = new T.Group(),
    head = new T.Group(),
    hand = new T.Group()
  scene.add(body)
  body.add(head, hand)
  const pixels = new Uint8Array(256 * 256 * 4)
  for (let i = 0; i < pixels.length; i += 4) {
    const n = 92 + rnd() * 158
    pixels.set([n, n, n, 255], i)
  }
  const grain = new T.DataTexture(pixels, 256, 256)
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.repeat.set(5, 3)
  grain.generateMipmaps = true
  grain.minFilter = T.LinearMipmapLinearFilter
  grain.needsUpdate = true
  const stone = (color: number) =>
    new T.MeshStandardMaterial({
      color: new T.Color(color).multiplyScalar(2.65),
      map: maps.stone,
      normalMap: maps.stoneNormals,
      normalScale: new T.Vector2(0.64, 0.64),
      roughnessMap: maps.stoneArm,
      bumpMap: grain,
      bumpScale: 0.07,
      roughness: 0.94,
    })
  const sand = stone(0xcb894c),
    shadow = stone(0x91502a),
    deep = stone(0x391e15),
    mantle = stone(0x474e49),
    edging = stone(0xe1ad71),
    light = new T.MeshBasicMaterial({ color: 0xffebac })
  const geo = new T.IcosahedronGeometry(1, 15)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const k =
      1 +
      0.016 * Math.sin(x * 25 + z * 13) * Math.sin(y * 28) +
      0.035 * Math.sin(13 * y + 3) * Math.sin(11 * x + z * 6)
    pos.setXYZ(i, x * k, y * k, z * k)
  }
  // Keep smooth normals across the major masses. Fine relief comes from the stone map.
  geo.attributes.position.needsUpdate = true
  function mass(
    g: T.Group,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    a = 0,
  ) {
    const b = new T.Mesh(geo, m)
    b.position.set(x, y, z)
    b.scale.set(w, h, d)
    b.rotation.z = a
    g.add(b)
    return b
  }
  const sculpt = sculptFace()
  // Head faces local +Z
  sculpt.add(0, 1.05, -0.4, 5.6, 6.55, 5.22)
  sculpt.add(0, -1.8, 1, 4.83, 4.52, 3.86)
  sculpt.add(0, -4.96, 2.53, 3.73, 2.08, 3.34)
  sculpt.add(0, -3.97, 4.81, 2.73, 0.63, 1.44)
  mass(head, deep, 0, -3.39, 5, 2.83, 0.81, 1.19)
  mass(head, edging, 0, -3.32, 5.14, 2.56, 0.43, 1.15)
  sculpt.add(0, -2.22, 4.15, 3.06, 1.31, 1.99)
  for (const s of [-1, 1]) {
    sculpt.add(5.32 * s, -0.43, -0.66, 0.98, 1.75, 1.27, -s * 0.26)
    sculpt.add(s * 3.41, -2, 2.36, 1.64, 3.46, 1.99, -s * 0.29)
    mass(head, shadow, s * 2.36, 0.16, 4, 1.94, 1.12, 0.78, s * 0.13)
    mass(head, deep, s * 2.17, 0.1, 4.45, 1.36, 0.52, 0.54, s * 0.19)
    mass(head, light, s * 2.06, 0.077, 4.84, 0.86, 0.26, 0.32, s * 0.17)
    sculpt.add(s * 2.56, -0.97, 3.92, 2.02, 0.86, 1.26, s * 0.2)
    sculpt.add(s * 2.19, 1.37, 4.07, 2.62, 1.04, 1.27, s * 0.33)
    sculpt.add(s * 0.89, -1.57, 5.34, 0.83, 0.62, 0.93)
    mass(head, deep, s * 0.76, -1.79, 5.82, 0.46, 0.23, 0.54)
    sculpt.add(s * 2.17, -2.4, 4.47, 0.94, 1.99, 1.1, s * 0.79)
    sculpt.add(s * 1.63, -2.95, 5.31, 1.66, 0.31, 0.9, -s * 0.24)
  }
  sculpt.add(0, 0.32, 4.55, 0.88, 2.12, 1.08)
  sculpt.add(0, -1.13, 5.33, 1.06, 0.98, 1.54)
  head.add(new T.Mesh(sculpt.build(), sand))
  mass(body, mantle, 0, -17, -5, 18, 17, 11)
  mass(body, shadow, 0, -4, -4, 7, 8, 6)
  for (const s of [-1, 1]) {
    mass(body, mantle, s * 8, -7, -4, 12, 5, 7, -s * 0.32)
    mass(body, mantle, s * 8, -11, 0, 10, 7, 7, -s * 0.1)
    mass(body, sand, s * 17, -8, -3, 7.8, 7, 8)
    mass(body, mantle, s * 16, -10, -2, 8.6, 6.8, 8.3)
    mass(body, edging, s * 16, -11, -1.33, 8.76, 1.34, 8.06)
    mass(body, sand, s * 22, -16, 1, 6, 11, 6, s * 0.61)
  }
  mass(body, sand, -23, -18, 11, 6.8, 6.7, 11).rotation.x = 0.45
  mass(hand, sand, 0, 0, 0, 7, 6, 5)
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 3.1
    mass(hand, sand, x, 1.35, 2.67, 2.13, 4.15, 2.63, -0.08 * x)
    mass(hand, sand, x, -1.58, 3.17, 2.04, 2.66, 2.92)
  }
  mass(hand, sand, 4.73, -2.27, 3.2, 2.53, 4.57, 2.3, 1)
  const debris = new T.InstancedMesh(
    new T.DodecahedronGeometry(1),
    new T.MeshStandardMaterial({ color: 0xab7447 }),
    640,
  )
  body.add(debris)
  const bits = Array.from({ length: 640 }, () => [
    rnd() * 7,
    rnd() * 19 + 14,
    rnd() * 36,
    rnd() ** 4 * 0.46 + 0.042,
  ])
  const o = new T.Object3D()
  debris.frustumCulled = false
  return (g: Game) => {
    const siege = g.story.siege,
      fall = siege?.fall ?? 0,
      recoil = siege?.recoil ?? 0
    body.visible = siege?.monster === 'Sandman'
    if (!body.visible) return
    const t = g.time
    body.position
      .copy(g.fight.center)
      .add(new T.Vector3(0, 9 - 27 * fall * fall - 18 * (1 - (siege?.rise ?? 1)), -39 - 5 * fall))
    body.rotation.y = -0.03
    body.scale.setScalar(1.04)
    if (siege?.direct && siege.unit && g.story.modal !== 'scene') {
      const p = siege.unit.pos,
        a = Math.atan2(g.p.x - p.x, g.p.z - p.z)
      body.position.copy(p).add(new T.Vector3(-4.5 * Math.sin(a), 3 - 12 * fall, -4.5 * Math.cos(a)))
      body.rotation.y = a
      body.scale.setScalar(0.36)
    }
    head.position.set(0, 0.48 * Math.sin(t * 1.31), 0)
    head.rotation.set(
      0.13 - recoil * 0.31 + fall * 0.67 + 0.035 * Math.cos(1.5 * t),
      -0.08 + 0.1 * Math.sin(t * 0.77),
      -0.08,
    )
    const slam = g.story.hazards.find((h) => h.source === 'Sandman')
    hand.position.set(
      -21,
      -12 + Math.sin(t * 1.8) + (slam ? 12 * Math.sin((slam.age / slam.wait) * Math.PI) : 0),
      18,
    )
    if (siege && siege.collapsed > 0 && siege.blastAge < 1.46) {
      const point = siege.lastStrike
        .clone()
        .sub(body.position)
        .multiplyScalar(1 / body.scale.x)
      point.y += 2.1
      hand.position.lerp(point, Math.max(0, 1 - (siege.blastAge / 1.46) ** 1.8))
    }
    hand.rotation.set(0.24, 0.16, 0.41 + 0.12 * Math.sin(t))
    bits.forEach(([a, r, h, k], i) => {
      const b = a + t * 0.14
      o.position.set(Math.sin(b) * r, ((h + 4 * t) % 36) - 29, Math.cos(b) * r)
      o.scale.setScalar(k)
      o.rotation.set(t + a, b, h)
      o.updateMatrix()
      debris.setMatrixAt(i, o.matrix)
    })
    debris.instanceMatrix.needsUpdate = true
  }
}
