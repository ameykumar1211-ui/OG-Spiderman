import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Each field uses a different part of a scrambled seed. Sequential commuter
// numbers must not imply the same hair, clothes, complexion or proportions.
const faces = [
  [0xc98a65, 0xeac3a8],
  [0xe5b29b, 0xffe1d3],
  [0x7f4e38, 0xa57b60],
  [0xedb49c, 0xffded5],
  [0xbd825d, 0xd7a782],
  [0x74452f, 0x94634a],
  [0xe8b29a, 0xffdbcc],
  [0xe0ab8e, 0xf4c9ac],
  [0xc28b68, 0xeac1a6],
  [0xe7b9a0, 0xffdfcc],
  [0x985f40, 0xac795c],
  [0xd5a17a, 0xefc6a2],
  [0x76472f, 0x96674f],
  [0xb88062, 0xd8aa93],
  [0xc58b6b, 0xdfb29c],
  [0xe6b39c, 0xffdacb],
]
const jackets = [
  0xa54730, 0x155c80, 0x315849, 0x5a3349, 0xc78e34, 0xc3b89b, 0x45454e, 0x243552, 0x696c55, 0x995745,
  0x367772, 0x494663, 0x692532, 0x916443, 0x3a4860, 0x373337, 0x768b93, 0x8a9485, 0xadb8be, 0x806d86,
  0x1d383a, 0x33425c,
]
const dyes = [
  0x171315, 0x2c1e18, 0x372120, 0x17161a, 0x271813, 0x5a3625, 0x231d19, 0x4e2e1c, 0x985530, 0xcb9b61,
  0x301e1a, 0x291816, 0x191618, 0x463124,
]
const bottoms = [
  0x20283b, 0x654f47, 0x172233, 0x353946, 0x30382e, 0x325477, 0x202024, 0x998470, 0x43464e, 0x2b4362,
]
const tops = [0xf1e1c7, 0xc0cdd7, 0x283544, 0x872c2d, 0xe3c18b, 0x667479, 0x342e32, 0xe3e3d9]
const caps = [0x213147, 0x8f2533, 0x26423a, 0xa66427, 0x302934, 0x4e6777]
const cast: Record<number, number> = {
  73: 9,
  74: 0,
  75: 4,
  76: 14,
  77: 10,
  79: 15,
  131: 15,
  132: 1,
  133: 7,
  134: 5,
  135: 3,
  136: 14,
  137: 4,
  138: 10,
  139: 0,
  140: 2,
  141: 13,
  142: 8,
}
const tree = [0, 4, 8, 5, 3, 7, 12, 11, 13, 2, 9, 14, 10, 1, 15]
const cache = new Map<number, ReturnType<typeof design>>()
export function resident(id: number) {
  let look = cache.get(id)
  if (!look) {
    look = design(id)
    if (cache.size >= 4096) cache.clear()
    cache.set(id, look)
  }
  return look
}
function design(id: number) {
  let n = id | 0
  const unit = () => {
    let v = (n = (n + 0x9e3779b9) | 0)
    v = Math.imul(v ^ (v >>> 16), 0x21f0aaad)
    v = Math.imul(v ^ (v >>> 15), 0x735a2d97)
    return ((v ^ (v >>> 15)) >>> 0) / 4294967296
  }
  const pick = (a: number[]) => a[Math.floor(unit() * a.length)]
  // The speaking cast keeps its identity through scene and costume changes.
  // A queue advances by consecutive IDs. Keep the skin identities a
  // permutation across a whole queue, including across old bucket seams.
  const shape = Object.hasOwn(cast, id) ? cast[id] : tree[(((id % 15) + 15) * 7) % 15]
  const age = [9, 11, 12, 15].includes(shape) ? 0.8 + unit() * 0.2 : unit() * 0.76
  const [skin, tint] = faces[shape]
  const style =
    shape < 4 || (shape >= 8 && shape < 12)
      ? pick([2, 4, 5, 6, 7, 8, 9, 11])
      : pick([0, 1, 2, 3, 4, 5, 8, 9, 10])
  const long = style === 5 || style === 6 || style === 7 || style === 11
  const beard = shape === 12 || shape === 13
  // Preserve named characters. Street clothes get a second dye chosen
  // independently of the traits sequence, including on the instanced LOD.
  const dye = (base: number) => {
    if (id < 2000) return base
    const bits = Math.imul(id, 0x9e3779b1) >>> 0
    return new T.Color(base)
      .lerp(new T.Color(jackets[(bits >>> 8) % jackets.length]), 0.08 + (0.36 * (bits & 255)) / 255)
      .getHex()
  }
  return {
    age,
    skin,
    tint,
    style,
    long,
    beard,
    hair: age > 0.87 ? pick([0x67615d, 0xa19b94, 0x827567, 0xbfb8a9]) : pick(dyes),
    coat: dye(pick(jackets)),
    shirt: pick(tops),
    pants: pick(bottoms),
    hat: pick(caps),
    outfit: Math.floor(unit() * 6),
    shape,
    glasses: unit() < 0.22,
    glassesColor: pick([0x271d1c, 0x483328, 0xbaa680, 0x16212a]),
    height: 0.892 + 0.174 * unit(),
    width: 0.814 + 0.294 * unit(),
    depth: 0.89 + 0.201 * unit(),
    stride: 0.92 + 0.17 * unit(),
    brow: 0.76 + 0.53 * unit(),
    faceWidth: 0.928 + 0.141 * unit(),
    faceLength: 0.95 + 0.117 * unit(),
    gaze: unit(),
    lean: unit() - 0.5,
    watch: unit() < 0.54,
    studs: unit() < 0.42,
    fit: 0.965 + 0.065 * unit(),
    smile: 0.3 + 0.7 * unit(),
  }
}
const haircuts = new Map<number, T.BufferGeometry>()
const { sin, cos, PI } = Math
const V = T.Vector3

// One immutable buffer per cut. The scalp follows the temples and drops
// to the nape behind the ears. A pooled actor swaps buffers on reassignment.
export function haircut(style: number) {
  const cached = haircuts.get(style)
  if (cached) return cached
  const parts: T.BufferGeometry[] = []
  const cap = style === 8 || style === 9
  const long = style === 6 || style === 7 || style === 11
  const volume = style === 4 ? 0.027 : style === 3 ? 0.015 : long ? 0.011 : style === 0 ? 0.007 : 0.005
  function follicle(a: number, f: number, extra = 0) {
    const front = (cos(a) + 1) / 2
    const line =
      0.018 +
      0.14 * front +
      0.003 * cos(3 * a) +
      0.004 * sin(5 * a + 0.4) +
      (style === 0
        ? 0.032 * front + 0.007 * sin(3 * a) * front + 0.002 * sin(41 * a)
        : style === 10
          ? 0.031 * sin(a) * front
          : 0)
    const phi = Math.acos(Math.max(-1, Math.min(1, (line - 0.114) / 0.139))) * (1 - f)
    const r =
      volume +
      extra +
      (style === 0 ? 0.0015 * cos(36 * a + f * 29) : 0) +
      0.002 * sin(a * 17 + f * 3) * sin(PI * f)
    return new V(
      (0.09 + r) * sin(phi) * sin(a),
      0.114 + (0.134 + r) * cos(phi),
      0.003 - (0.123 + r) * sin(phi) * cos(a),
    )
  }
  function tube(p: T.Vector3[], r: number) {
    const curve = new T.CatmullRomCurve3(p)
    const g = new T.TubeGeometry(curve, 9, r, 6)
    const pos = g.attributes.position
    const point = new V()
    for (let i = 0; i < pos.count; i++) {
      const u = Math.floor(i / 7) / 9,
        k = curve.getPointAt(u)
      point
        .fromBufferAttribute(pos, i)
        .sub(k)
        .multiplyScalar(0.09 + 0.9 * Math.pow(Math.max(0, sin(PI * u)), 0.52))
        .add(k)
      pos.setXYZ(i, point.x, point.y, point.z)
    }
    g.computeVertexNormals()
    parts.push(g)
  }
  function lock(x: number, y: number, z: number, w: number, h: number, d: number) {
    parts.push(new T.SphereGeometry(1, 10, 7).scale(w, h, d).translate(x, y, z))
  }
  const shell = new T.PlaneGeometry(1, 1, 56, 15),
    pos = shell.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const u = (i % 57) / 56,
      v = Math.floor(i / 57) / 15
    const p = follicle(2 * PI * u, v)
    pos.setXYZ(i, p.x, p.y, p.z)
  }
  shell.computeVertexNormals()
  parts.push(shell)
  if (style === 3 || style === 4) {
    // Irregular interlocking tufts rather than a grid of round locks.
    const coils = style === 4 ? 134 : 104
    for (let i = 0; i < coils; i++) {
      const a = i * 2.399963
      const f = 0.014 + 0.86 * (i / coils) ** 1.19
      const size = (style === 4 ? 0.013 : 0.01) * (0.86 + 0.21 * cos(a * 13))
      const root = follicle(a, f, 0.001 * sin(18 * a))
      const top = follicle(a + 0.062, f + 0.085, 0.009 + 0.002 * cos(19 * a))
      const tip = follicle(a + 0.16, f + 0.12, 0.002)
      const kink = new V(0.004 * cos(4 * a), 0.003 * sin(17 * a), -0.005 * sin(7 * a))
      tube(
        [root, root.clone().lerp(top, 0.43).add(kink), top, top.clone().lerp(tip, 0.52).sub(kink), tip],
        size,
      )
    }
  } else if (!cap && style !== 0 && style !== 1) {
    for (let i = 0; i < 76; i++) {
      const a = (2 * PI * i) / 76
      const swept = (style === 10 ? -0.59 : 0.31) * cos(a)
      const p = follicle(a, 0.004)
      if (style === 2 || style === 10) {
        const lift = style === 2 ? 0.02 : 0.012
        tube(
          [
            p,
            follicle(a + 0.08, 0.26, 0.019),
            follicle(a + swept, 0.58, lift),
            follicle(a + swept * 1.3, 0.9, 0.009),
          ],
          0.009 + 0.003 * cos(19 * a),
        )
      } else {
        tube([p, follicle(a, 0.23, 0.006), follicle(a + 0.09, 0.51, 0.006), follicle(a + 0.26, 1)], 0.005)
      }
      if (long && cos(a) < 0.64) {
        const len = style === 6 ? 0.001 : style === 7 ? -0.116 : 0.052
        const edge = new V(0.101 * sin(a), 0.112, -0.123 * cos(a))
        const tip = new V(
          0.098 * sin(a) + 0.008 * sin(a * 15),
          len + 0.012 * sin(a * 9),
          -0.118 * cos(a) + 0.023,
        )
        tube(
          [
            follicle(a, 0.74),
            follicle(a, 0.37, 0.008),
            edge,
            tip.clone().lerp(edge, 0.35).multiplyScalar(1.06),
            tip,
          ],
          0.012,
        )
      }
    }
  }
  if (style === 5 || style === 11) {
    lock(0, 0.185, 0.119, 0.068, 0.066, 0.06)
    if (style === 11)
      tube(
        [
          new V(0, 0.21, 0.117),
          new V(0, 0.15, 0.161),
          new V(-0.022, 0.04, 0.178),
          new V(0.024, -0.098, 0.166),
        ],
        0.046,
      )
  }
  if (cap) {
    const crown = new T.SphereGeometry(1, 44, 18, 0, 2 * PI, 0, PI * 0.57)
    const p = crown.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const a = Math.atan2(x, z)
      const panel = 1 - 0.024 * Math.cos(6 * a) ** 16
      p.setXYZ(i, x * 0.102 * panel, 0.162 + y * 0.107 - 0.009 * z, z * 0.129 * panel + 0.005)
    }
    crown.computeVertexNormals()
    parts.push(crown)
  }
  if (style === 8) {
    // A curved cap brim with a stitched welt and crown button.
    const visor = new T.SphereGeometry(1, 32, 8).scale(0.096, 0.004, 0.07)
    const p = visor.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - 1.95 * p.getX(i) ** 2 + 0.1 * p.getZ(i))
    visor.translate(0, 0.157, -0.116)
    visor.computeVertexNormals()
    parts.push(visor)
    lock(0, 0.27, 0.005, 0.007, 0.004, 0.007)
    const welt = []
    for (let i = 0; i < 17; i++) {
      const a = (i * PI) / 16
      welt.push(new V(0.092 * cos(a), 0.161 - 0.016 * cos(a) ** 2 - 0.007 * sin(a), -0.116 - 0.066 * sin(a)))
    }
    tube(welt, 0.0016)
  }
  if (style === 9) {
    const brim = new T.TorusGeometry(0.094, 0.014, 10, 72)
      .rotateX(PI / 2)
      .scale(1, 1.47, 1.22)
      .translate(0, 0.159, 0)
    parts.push(brim)
  }
  const geo = mergeGeometries(parts)
  // Reuse small glints across dyed strands, including silver and dark hair.
  const colors = []
  for (let i = 0; i < geo.attributes.position.count; i++) {
    const x = geo.attributes.position.getX(i),
      z = geo.attributes.position.getZ(i),
      y = geo.attributes.position.getY(i)
    const a = Math.atan2(x, z)
    const lowLight = 0.83 + 0.17 * Math.min(1, Math.max(0, (y - 0.045) * 8))
    const light =
      lowLight *
      (cap
        ? 0.85 + 0.12 * Math.sin(74 * a)
        : 0.71 + 0.19 * sin(57 * a + y * 33) + 0.16 * sin(126 * y + 189 * x))
    colors.push(light, light, light)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  haircuts.set(style, geo)
  return geo
}

// The shop itself owns the identity. A second branch of the same store has
// different staff and returning to a branch always restores its attendant.
export function attendant(x: number, z: number, store: number) {
  return (
    1000000 +
    (Math.abs(
      (Math.imul(Math.round(x * 10), 719) ^ Math.imul(Math.round(z * 10), 131) ^ Math.imul(store, 7717)) >>>
        0,
    ) %
      100000)
  )
}
