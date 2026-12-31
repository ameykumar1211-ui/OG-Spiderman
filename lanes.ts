import { BLOCK, roofs, type Block } from './layout.ts'
import type { Vector3 } from 'three'

export interface Lane {
  x: number
  z: number
  width: number
  length: number
  alongZ: boolean
  seed: number
}
const key = (x: number, z: number) => Math.floor(x / BLOCK) * 1000 + Math.floor(z / BLOCK)
const blocks = new Map<number, Block[]>()
for (const b of roofs) {
  const k = key(b.x, b.z),
    lot = blocks.get(k) ?? []
  lot.push(b)
  blocks.set(k, lot)
}
export const lanes = new Map<number, Lane[]>()
for (const [k, lot] of blocks) {
  const group: Lane[] = []
  for (const a of lot)
    for (const b of lot) {
      // Local +z is the length of the passage and +x points at its right wall.
      const alongZ = a.z === b.z
      if (alongZ ? a.x >= b.x : a.x !== b.x || a.z <= b.z) continue
      const left = alongZ ? a.x + a.w / 2 : -a.z + a.d / 2,
        right = alongZ ? b.x - b.w / 2 : -b.z - b.d / 2
      const width = right - left,
        length = alongZ ? Math.min(a.d, b.d) : Math.min(a.w, b.w)
      if (width < 3 || width > 9 || length < 16) continue
      const mid = (left + right) / 2
      group.push({
        x: alongZ ? mid : a.x,
        z: alongZ ? a.z : -mid,
        width,
        length,
        alongZ,
        seed: Math.floor((alongZ ? a.seed : b.seed) * 1e7) + (alongZ ? 0 : 23),
      })
    }
  if (group.length) lanes.set(k, group)
}
export const bins = (l: Lane) =>
  l.width >= 4.2
    ? [
        { s: l.seed % 2 ? 1 : -1, t: l.length * 0.21 },
        { s: l.seed % 2 ? -1 : 1, t: -l.length * 0.24 },
      ]
    : []
export function clearBins(p: Vector3) {
  if (p.y > 1.24) return
  const nearby = lanes.get(key(p.x, p.z))
  if (!nearby) return
  for (const l of nearby) {
    const x = l.alongZ ? p.x - l.x : l.z - p.z,
      z = l.alongZ ? p.z - l.z : p.x - l.x
    if (Math.abs(x) > l.width / 2 || Math.abs(z) > l.length / 2) continue
    for (const { s, t } of bins(l)) {
      const across = l.width / 2 - x * s,
        along = z - t
      const rx = 1.25 - across,
        rz = 1.28 - Math.abs(along)
      if (rx <= 0 || rz <= 0) continue
      if (rx < rz) {
        if (l.alongZ) p.x -= rx * s
        else p.z += rx * s
      } else if (l.alongZ) p.z += Math.sign(along || 1) * rz
      else p.x += Math.sign(along || 1) * rz
    }
  }
}
