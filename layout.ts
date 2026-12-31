import { Vector3 } from 'three'

export const BLOCK = 72,
  RIVER = 288,
  BOUND = 1296
export const bridges = [-936, -72, 792]
export const spawn = new Vector3(-229, 112, 301)
export const inRiver = (x: number) => x > 0 && x < RIVER
export const onBridge = (z: number) => bridges.some((b) => Math.abs(z - b) < 9)
export const bank = (x: number, z: number) =>
  inRiver(x)
    ? 'East River'
    : x > 0
      ? z < 0
        ? 'Queens'
        : 'Brooklyn'
      : z < -490
        ? 'Uptown'
        : z > 620
          ? 'Lower Manhattan'
          : 'Midtown'
export const clamp = (a: number, l: number, h: number) => Math.max(l, Math.min(a, h))
export function generator(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export interface Block {
  x: number
  z: number
  w: number
  d: number
  h: number
  style: number
  seed: number
}
export type Box = {
  x: number
  y: number
  z: number
  w: number
  h: number
  d: number
  kind: number
  tone: number
}
export const roofs: Block[] = []
export const buildings: Box[] = []
export const props: Box[] = []
export const parks: Block[] = []
const cells = new Map<number, Block[]>()
export function box(
  arr: Box[],
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  kind = 0,
  tone = 0,
) {
  arr.push({ x, y: y + h / 2, z, w, h, d, kind, tone })
}
const rnd = generator(411)
const key = (i: number, j: number) => i * 1000 + j
function tower(x: number, z: number, w: number, d: number, h: number, style: number) {
  const seed = rnd()
  h = Math.round(h)
  const b = { x, z, w, d, h, style, seed }
  const k = key(Math.floor(x / BLOCK), Math.floor(z / BLOCK))
  if (!cells.has(k)) cells.set(k, [])
  cells.get(k)!.push(b)
  roofs.push(b)
  box(buildings, x, 0, z, w, h, d, style, seed)
  // Cornices, mechanical penthouses, rooftop plant and ventilation.
  box(props, x, h - 0.55, z, w + 0.32, 0.53, d + 0.32, 7, seed)
  if (w < 13 || d < 13) return
  const px = x + (rnd() - 0.5) * w * 0.45,
    pz = z + (rnd() - 0.5) * d * 0.45
  const ht = rnd() * 3 + 1.8
  box(props, px, h, pz, w * 0.34, ht, d * 0.29, 8, seed)
  box(props, px, h + ht, pz, w * 0.34 + 0.24, 0.28, d * 0.29 + 0.24, 7, seed)
  for (let l = 0; l < Math.min(4, w / 9); l++)
    box(props, x - w * 0.37 + 3 * l, h, z + d * 0.32, 2.35, 1.45, 3.5, 9, seed)
  if (h > 60 && rnd() > 0.32) {
    const r = 5 + 18 * rnd()
    box(props, px, h + ht, pz, 0.3, r, 0.3, 8, seed)
    box(props, px, h + ht + r, pz, 0.44, 0.58, 0.44, 10, seed)
  }
}
function landmark(x: number, z: number, height: number, type: number) {
  const levels = type === 1 ? [0.26, 0.35, 0.72, 0.79, 0.87, 0.91, 1] : [0.75, 0.86, 0.89, 1]
  levels.forEach((frac, i) => {
    const w = (type === 1 ? [51, 43, 32, 26, 17, 9, 1.6] : [46, 32, 13, 2])[i]
    tower(x, z, w, w, height * frac, type === 1 ? 5 : 2)
    if (i === levels.length - 1) return
    for (let s of [-1, 1])
      for (let k of [-1, 1]) {
        box(
          props,
          x + (w / 2 - 0.6) * s,
          (levels[i - 1] || 0) * height,
          z + (w / 2 - 0.6) * k,
          2,
          (frac - (levels[i - 1] || 0)) * height + 1,
          2,
          11,
          0,
        )
      }
    box(props, x, frac * height - 1.4, z, w + 0.3, 1.3, w + 0.3, 12, 0)
  })
}
for (let i = -18; i < 18; i++)
  for (let j = -18; j < 18; j++) {
    const x = (i + 0.5) * BLOCK,
      z = (j + 0.5) * BLOCK
    if (inRiver(x)) continue
    if (i === -4 && j === 4) {
      const start = props.length
      tower(x, z, 48, 48, 112, 2)
      props.length = start + 1 // Clear the trial deck without changing the seeded skyline.
      continue
    }
    if (i === -7 && j === -5) {
      landmark(x, z, 286, 1)
      continue
    }
    if (i === -11 && j === -15) {
      landmark(x, z, 370, 2)
      continue
    }
    if (i === -2 && j === -10) {
      landmark(x, z, 196, 1)
      continue
    }
    if (i === -8 && j === 6) {
      landmark(x, z, 224, 2)
      continue
    }
    if ((i >= -11 && i <= -9 && j >= -10 && j <= -3) || (rnd() < 0.043 && j !== 3)) {
      parks.push({ x, z, w: 54, d: 54, h: 0, style: 0, seed: 0 })
      continue
    }
    const close = i >= -5 && i <= -1 && j >= -3 && j <= 4
    const dist = Math.hypot(i + 6, j + 2)
    let maxH = x < 0 ? 57 + 115 * Math.exp(-dist * 0.12) : i < 9 ? 83 : 48
    if (close) maxH = 95
    if (i === -1 || i === 4) maxH *= 0.58
    const single = rnd() < (x < 0 ? 0.35 : 0.13)
    const split = single ? 1 : rnd() < 0.55 ? 2 : 4
    for (let n = 0; n < split; n++) {
      const cx = split === 1 ? x : x + (n % 2 === 0 ? -13 : 13)
      const cz = split <= 2 ? z : z + (n > 1 ? -13 : 13)
      const w = (split > 1 ? 23 : 46) - rnd() * 4,
        d = (split > 2 ? 23 : 46) - rnd() * 5
      let h = 11 + Math.pow(rnd(), 1.8) * maxH * (split === 1 ? 1.22 : split === 2 ? 0.89 : 0.68)
      if (close) h = Math.min(h, j >= 2 ? 64 : 85)
      if (i === -5 && j === 2) h = 131 - n * 9
      if (i === -2 && j === 0) h = 67 - n * 9
      if (i === -3 && j === 3) h = 44 + n * 8
      if (i === -3 && j === -1) h = 64 - n * 4
      if (i === -1 && j >= -2 && j <= 3) h *= 0.53
      const style = h > 79 ? [1, 2, 3, 5, 6][Math.floor(rnd() * 5)] : Math.floor(rnd() * 7)
      if (single && h > 60 && rnd() > 0.47) {
        tower(cx, cz, w, d, h * 0.35, style)
        tower(cx, cz, w * 0.8, d * 0.8, h, style)
      } else tower(cx, cz, w, d, h, style)
    }
  }
// Widen the four crossroads for playable street scenes. Use the same
// footprints for rendering, aiming, wall contact and cable visibility.
export const avenues = [
  new Vector3(-432, 0, 432),
  new Vector3(504, 0, 144),
  new Vector3(-576, 0, -288),
  new Vector3(-216, 0, -432),
]
for (const [i, at] of avenues.entries())
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const x = at.x + sx * 36,
        z = at.z + sz * 36
      for (const list of [parks, buildings, props, roofs]) {
        for (let k = list.length - 1; k >= 0; k--)
          if (Math.abs(list[k].x - x) < 36 && Math.abs(list[k].z - z) < 36) list.splice(k, 1)
      }
      cells.delete(key(Math.floor(x / BLOCK), Math.floor(z / BLOCK)))
      const h = 32 + ((i * 7 + sx * 14 + sz * 5 + 25) % 37)
      tower(at.x + sx * 42, at.z + sz * 43, 36, 34, h, (i + (sx < 0 ? 3 : 0) + (sz < 0 ? 1 : 2)) % 7)
    }
// Replace specific lots after generation to preserve the seeded traversal course.
for (const [x, z, h] of [
  [-396, 324, 86],
  [-468, 180, 0],
  [396, 36, 48],
  [-108, -324, 158],
  [-1044, 396, 17],
]) {
  for (const list of [parks, buildings, props, roofs]) {
    for (let i = list.length - 1; i >= 0; i--)
      if (Math.abs(list[i].x - x) < 36 && Math.abs(list[i].z - z) < 36) list.splice(i, 1)
  }
  cells.delete(key(Math.floor(x / BLOCK), Math.floor(z / BLOCK)))
  const start = props.length
  if (x === -1044) {
    tower(x, z, 46, 44, h, 0)
    props.length = start + 1
    tower(x, z - 5, 9, 9, 26, 5)
    props.length = start + 2
  } else if (h) {
    tower(x, z, 50, 50, h, 2)
    props.length = start + 1
  } else {
    tower(x, z - 22, 50, 7, 14, 5)
    props.length = start
  }
}
// Roof furniture uses a second deterministic pass so no additional random
// samples affect the established mission layout. Keep the perimeter flat.
export const roofGrades = new Map<Block, Vector3>()
for (const b of roofs) {
  if (b.w < 31 || b.d < 28 || b.seed > 0.45 || b.h < 22 || b.h > 121 || b.x === -252 || b.x === -474) continue
  const x = b.x + b.w * 0.33,
    z = b.z + b.d * 0.31
  if (
    props.some(
      (p) => p.kind === 8 && Math.abs(p.x - x) < p.w / 2 + 3 && Math.abs(p.z - z) < p.d / 2 + 3 && p.y > b.h,
    )
  )
    continue
  if (ground(x, z) !== b.h) continue
  roofGrades.set(b, new Vector3(x, b.h, z))
}
export function coverRise(x: number, z: number) {
  return 0.21 * clamp(3 - Math.max(Math.abs(x), Math.abs(z)), 0, 2)
}
export function ground(x: number, z: number, radius = 0) {
  let h = inRiver(x) ? (onBridge(z) ? 3 : -3) : 0
  const items = cells.get(key(Math.floor(x / BLOCK), Math.floor(z / BLOCK)))
  if (items)
    for (const b of items)
      if (Math.abs(x - b.x) < b.w * 0.5 + radius && Math.abs(z - b.z) < b.d * 0.5 + radius) {
        const ramp = roofGrades.get(b)
        const rise = ramp ? coverRise(x - ramp.x, z - ramp.z) : 0
        h = Math.max(h, b.h + rise)
      }
  return h
}
export const route = [
  new Vector3(-144, 93, -14),
  new Vector3(158, 83, -72),
  new Vector3(504, 74, -288),
  new Vector3(576, 69, 398),
  new Vector3(144, 84, 792),
  new Vector3(-216, 100, 648),
]
export const travel = [
  { name: 'Midtown', p: spawn },
  { name: 'Queens', p: new Vector3(520, 54, -198) },
  { name: 'Brooklyn', p: new Vector3(592, 78, 448) },
  { name: 'Uptown', p: new Vector3(-383, 109, -670) },
]

// Broad phase shared by the cable ray, launch targeting and body collision.
export function nearbyBlocks(x: number, z: number, reach: number) {
  const list: Block[] = []
  for (let i = Math.floor((x - reach) / BLOCK); i <= Math.floor((x + reach) / BLOCK); i++)
    for (let j = Math.floor((z - reach) / BLOCK); j <= Math.floor((z + reach) / BLOCK); j++) {
      const cell = cells.get(key(i, j))
      if (cell) list.push(...cell)
    }
  return list
}
