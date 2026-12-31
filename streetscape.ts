import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { inRiver } from './layout.ts'
import type { Game } from './game.ts'

import { newsBoxes } from './neighborhood.ts'
const steel = 0x3b424a,
  black = 0x1b2329,
  brass = 0xe6ad44
function item() {
  const parts: T.BufferGeometry[] = []
  function add(g: T.BufferGeometry, col: number, x: number, y: number, z: number, angle = 0) {
    const shape = g.index ? g.toNonIndexed() : g
    shape.rotateZ(angle).translate(x, y, z)
    const n = shape.attributes.position.count
    const a = new Float32Array(n * 3)
    const color = new T.Color(col)
    for (let i = 0; i < n; i++) color.toArray(a, i * 3)
    shape.setAttribute('color', new T.BufferAttribute(a, 3))
    parts.push(shape)
  }
  const box = (col: number, x: number, y: number, z: number, w: number, h: number, d: number, a = 0) =>
    add(new T.BoxGeometry(w, h, d), col, x, y, z, a)
  const tube = (col: number, x: number, y: number, z: number, r: number, h: number, a = 0) =>
    add(new T.CylinderGeometry(r, r, h, 10), col, x, y, z, a)
  return { add, box, tube, build: () => mergeGeometries(parts) }
}
export function rainCover() {
  const skin = item()
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5
    const sheet = new T.SphereGeometry(0.72, 4, 6, a, Math.PI / 5, 0, 1.29).scale(1, 0.46, 1)
    const v = sheet.attributes.position
    for (let k = 0; k < v.count; k++) {
      const f = sheet.attributes.uv.getX(k)
      v.setY(k, v.getY(k) + 0.037 * Math.sin(f * Math.PI) * Math.pow(1 - sheet.attributes.uv.getY(k), 2))
    }
    sheet.computeVertexNormals()
    skin.add(sheet, i % 2 ? 0xffffff : 0xd5d6dc, 0, 1.75, 0)
  }
  skin.tube(0xb8b7b6, 0, 1.64, 0, 0.012, 1.01)
  skin.tube(0x4a5058, 0, 1.2, 0, 0.022, 0.23)
  return skin.build()
}
export function streetscape(scene: T.Scene, g: Game) {
  const iron = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.34 })
  const lights = new T.MeshBasicMaterial({ color: 0xffdda2, vertexColors: true })
  const post = item(),
    bulb = item(),
    bike = item(),
    hydrant = item(),
    rack = item()
  post.tube(black, 0, 0.4, 0, 0.17, 0.8)
  post.tube(steel, 0, 3.19, 0, 0.074, 5.77)
  post.tube(steel, 0.78, 6.07, 0, 0.059, 1.7, Math.PI / 2)
  post.tube(black, 0.44, 5.69, 0, 0.042, 1.15, 0.73)
  post.box(steel, 1.64, 6.05, 0, 1.08, 0.151, 0.42)
  post.box(0x285c46, 0, 3.36, 0, 0.043, 0.53, 0.39)
  post.box(0xdbebde, -0.025, 3.36, 0, 0.02, 0.38, 0.27)
  for (const y of [0.18, 0.76, 4.51, 5.32]) post.tube(black, 0, y, 0, 0.116, 0.086)
  bulb.box(0xffffff, 1.66, 5.949, 0, 0.91, 0.088, 0.37)
  hydrant.tube(0x8e2021, 0, 0.415, 0, 0.157, 0.78)
  hydrant.tube(steel, 0, 0.069, 0, 0.237, 0.119)
  for (const h of [0.19, 0.66, 0.79]) hydrant.tube(0x6b2022, 0, h, 0, 0.186, 0.054)
  hydrant.tube(0xbf3526, 0, 0.498, 0, 0.082, 0.49, Math.PI / 2)
  hydrant.tube(0x672121, 0, 0.498, 0, 0.067, 0.555, Math.PI / 2)
  hydrant.add(new T.SphereGeometry(0.159, 12, 7), 0xac3031, 0, 0.8, 0)
  hydrant.tube(brass, 0, 0.962, 0, 0.053, 0.081)
  rack.box(0x0d4261, 0, 0.55, 0, 0.63, 1.1, 0.48)
  rack.box(0x164c7b, 0, 0.936, 0, 0.71, 0.749, 0.56)
  rack.box(brass, 0, 1.309, 0, 0.71, 0.075, 0.58)
  for (const s of [-1, 1]) {
    rack.box(0xeadfc7, 0, 0.923, s * 0.286, 0.555, 0.531, 0.022)
    rack.box(black, 0, 1.108, s * 0.301, 0.489, 0.047, 0.014)
    rack.box(0x8a7056, 0.076, 0.903, s * 0.302, 0.32, 0.22, 0.014)
    for (let k = 0; k < 5; k++) rack.box(0x4a5667, -0.18, 1.02 - k * 0.052, s * 0.302, 0.112, 0.022, 0.014)
  }
  for (const x of [-0.528, 0.528]) {
    bike.add(new T.TorusGeometry(0.334, 0.031, 5, 22), black, x, 0.36, 0)
    bike.add(new T.TorusGeometry(0.299, 0.012, 4, 22), 0xaab5b7, x, 0.36, 0)
    for (let j = 0; j < 6; j++) bike.box(0x777b87, x, 0.36, 0, 0.598, 0.006, 0.007, (j * Math.PI) / 6)
  }
  const rod = (x: number, y: number, u: number, v: number, col = 0x00949a) =>
    bike.tube(col, (x + u) / 2, (y + v) / 2, 0, 0.023, Math.hypot(x - u, y - v), Math.atan2(x - u, v - y))
  rod(-0.528, 0.36, -0.22, 0.85)
  rod(-0.528, 0.36, -0.01, 0.306)
  rod(-0.23, 0.94, -0.01, 0.306)
  rod(-0.195, 0.812, 0.32, 0.802)
  rod(-0.01, 0.306, 0.342, 0.73)
  rod(0.528, 0.36, 0.236, 1.017, steel)
  bike.box(black, -0.241, 0.928, 0, 0.25, 0.071, 0.127)
  bike.box(black, 0.23, 1.02, 0, 0.056, 0.044, 0.48)
  bike.tube(steel, -0.01, 0.306, 0.01, 0.105, 0.087)
  const pools = [post, bulb, hydrant, bike, rack].map((part, i) => {
    const m = new T.InstancedMesh(part.build(), i === 1 ? lights : iron, i === 4 ? 8 : 520)
    m.count = 0
    m.frustumCulled = false
    m.castShadow = i !== 1
    m.receiveShadow = i !== 1
    scene.add(m)
    return m
  })
  const obj = new T.Object3D()
  function place(i: number, x: number, z: number, a = 0) {
    const m = pools[i]
    if (m.count >= m.instanceMatrix.count) return
    obj.position.set(x, 0, z)
    obj.rotation.y = a
    obj.updateMatrix()
    m.setMatrixAt(m.count++, obj.matrix)
  }
  let key = ''
  return (view: T.Vector3, q: number) => {
    const dark = 1 - g.story.life.daylight
    lights.color.setRGB(0.8 + dark * 4, 0.72 + dark * 2.4, 0.56 + dark * 1.2)
    const cx = Math.round(view.x / 36),
      cz = Math.round(view.z / 36)
    const near = view.y < 96
    const token = [cx, cz, q, near].join(',')
    if (token === key) return
    key = token
    for (const m of pools) m.count = 0
    if (!near) return
    const dist = [80, 119, 172][q]
    for (let i = cx - 6; i <= cx + 6; i++)
      for (let j = cz - 6; j <= cz + 6; j++) {
        if (i % 2 || j % 2 || (i >= 0 && i <= 8)) continue
        for (const s of [-1, 1])
          for (const h of [-1, 1])
            for (let a = 0; a < 2; a++) {
              const x = i * 36 + (a ? 18 * h : 8.11 * s),
                z = j * 36 + (a ? 8.11 * s : 18 * h)
              const d = Math.hypot(cx * 36 - x, cz * 36 - z)
              if (d > dist || inRiver(x)) continue
              const angle = a ? (s * Math.PI) / 2 : s === 1 ? Math.PI : 0
              place(0, x, z, angle)
              place(1, x, z, angle)
              if (d < dist * 0.64 && h === 1) place(2, x + (a ? 6 : 0), z + (a ? 0 : 6), angle)
              if (q > 0 && d < 75 && h === -1 && s === 1)
                place(3, x - (a ? 1.14 : 0), z - (a ? 0 : 1.14), a ? 0 : Math.PI / 2)
            }
      }
    for (const point of newsBoxes) if (point.distanceTo(view) < 105) place(4, point.x, point.z)
    for (const m of pools) m.instanceMatrix.needsUpdate = true
  }
}
