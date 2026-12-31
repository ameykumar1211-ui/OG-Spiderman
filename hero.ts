import { tailoring, strandFinish } from './fabrics.ts'
import type { Reaction } from './sidewalkLife.ts'
import { plantLimbs, spineIK } from './kinematics.ts'
import { haircut, resident } from './citizens.ts'
import { hold, launch } from './opening.ts'
import { referenceSuit } from './classic.ts'
import { assignPortrait, features, portrait, gaze } from './faces.ts'
import { strideSample } from './stride.ts'
import type { Surfaces } from './lighting.ts'
import type { Game } from './game.ts'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { pcWeave } from './weave.ts'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const heroes = [
  {
    name: 'Kestrel',
    power: 'Talon rush',
    special: 'Tethers',
    suits: [
      { name: 'Slipstream', accent: 0x2cfbe5, shell: 0x223341, suit: 0x101724, trim: 0x74919d },
      { name: 'Solar guard', accent: 0xffc14a, shell: 0x49342c, suit: 0x191825, trim: 0xf4ad49 },
      { name: 'Nightfall', accent: 0xb085ff, shell: 0x211934, suit: 0x100e1b, trim: 0x544b75 },
      { name: 'Polar ice', accent: 0x35c9ff, shell: 0xd9dfe4, suit: 0x273b56, trim: 0x7e97aa },
      { name: 'Spider-Man', accent: 0xff374b, shell: 0xb80f1f, suit: 0x103d81, trim: 0xffffff },
      { name: 'Insulator', accent: 0xffcb5e, shell: 0xf2edde, suit: 0x17202b, trim: 0xe59634 },
      { name: 'Classic', accent: 0xff304d, shell: 0xb90f1c, suit: 0x0d3662, trim: 0xf12727 },
    ],
  },
  {
    name: 'Flux',
    power: 'Arc burst',
    special: 'Cloak',
    suits: [
      { name: 'Afterglow', accent: 0xff7545, shell: 0x522337, suit: 0x1e132a, trim: 0xc56160 },
      { name: 'Ion storm', accent: 0xffdf52, shell: 0x243566, suit: 0x131834, trim: 0x6088c4 },
      { name: 'Miles Morales', accent: 0xff283e, shell: 0x0f1320, suit: 0x121321, trim: 0xe01023 },
    ],
  },
]
type Ring = [number, number, number, number?, number?]
const V = T.Vector3
function group(p: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  p.add(g)
  g.position.set(x, y, z)
  return g
}
function mesh(g: T.Object3D, geo: T.BufferGeometry, mat: T.Material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat)
  g.add(m)
  m.position.set(x, y, z)
  return m
}
function ell(g: T.Object3D, m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
  const obj = mesh(g, new T.SphereGeometry(1, 18, 12), m, x, y, z)
  obj.scale.set(w, h, d)
  return obj
}
// Loft an elliptical cross-section along the bone. Last two columns offset its center.
function loft(g: T.Object3D, m: T.Material, rows: Ring[], n = 28) {
  const geo = new T.BufferGeometry(),
    v: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const reverse = rows[1][0] < rows[0][0]
  const r = reverse ? rows.slice().reverse() : rows
  r.forEach(([y, w, d, z = 0, x = 0], i) => {
    for (let j = 0; j <= n; j++) {
      const a = (j / n) * Math.PI * 2
      v.push(x + Math.sin(a) * w, y, z + Math.cos(a) * d)
      uv.push(j / n, y * 1.4)
      if (j < n && i) {
        const k = i * (n + 1) + j
        indices.push(k - n - 1, k - n, k, k, k - n, k + 1)
      }
    }
  })
  geo.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return mesh(g, geo, m)
}
function line(g: T.Object3D, m: T.Material, coords: number[][], radius: number) {
  const path = new T.CatmullRomCurve3(coords.map((p) => new V(...p)))
  return mesh(g, new T.TubeGeometry(path, Math.max(6, coords.length * 2), radius, 6, false), m)
}
function patch(g: T.Object3D, m: T.Material, coords: number[][]) {
  const geo = new T.BufferGeometry(),
    vs = [],
    uv = []
  for (let i = 1; i < coords.length - 1; i++) {
    for (const p of [coords[0], coords[i], coords[i + 1]]) {
      vs.push(...p)
      uv.push(p[0], p[1])
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(vs, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  return mesh(g, geo, m)
}
function clothMap() {
  const data = new Uint8Array(256 ** 2 * 4)
  for (let i = 0; i < 256 * 256; i++) {
    const x = i % 256,
      y = i >> 8
    const c = 136 + Math.sin(((x + y) * Math.PI) / 4) * 32 + Math.cos(((x - y) * Math.PI) / 2) * 32
    data.set([c, c, c, 255], i * 4)
  }
  const tex = new T.DataTexture(data, 256, 256)
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(6, 7)
  tex.needsUpdate = true
  return tex
}
// Bake the rigid details of each limb together to limit draw calls.
function bake(g: T.Group) {
  const parts = new Map<T.Material, T.BufferGeometry[]>()
  for (const child of g.children.slice()) {
    if (!(child instanceof T.Mesh)) continue
    child.updateMatrix()
    const geo = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry
    geo.applyMatrix4(child.matrix)
    if (!parts.has(child.material)) parts.set(child.material, [])
    parts.get(child.material)!.push(geo)
    g.remove(child)
  }
  for (const [m, geos] of parts) mesh(g, mergeGeometries(geos), m)
}
// Everyday clothes use the same articulated joints as the masked hero.
type Limbs = { s: number; arm: T.Group; forearm: T.Group; thigh: T.Group; shin: T.Group; foot: T.Group }[]
function tailor(root: T.Group, torso: boolean, materials: T.Material[], athletic = false) {
  const bell = (x: number) => Math.exp(-x * x)
  for (const m of root.children) {
    if (!(m instanceof T.Mesh) || !materials.includes(m.material)) continue
    const geo = m.geometry,
      pos = geo.attributes.position,
      normal = geo.attributes.normal
    const colors = new Float32Array(pos.count * 3)
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i)
      const angle = Math.atan2(x, z)
      const crease = Math.cos(y * 100 + 2.7 * Math.sin(angle * 2.7) + 0.84 * Math.sin(y * 63 - angle * 4))
      const pressure = torso ? bell((y - 0.066) / 0.139) : bell((y + 0.23) / 0.118)
      const wrinkle = pressure * crease
      const depth = athletic ? 0.0013 : 0.004
      const occlusion = torso
        ? 0.28 * bell((Math.abs(x) - 0.204) / 0.05) * bell((y - 0.343) / 0.109) +
          (athletic ? 0 : 0.39) * bell(x / 0.11) * bell((y - 0.529) / 0.051) +
          0.17 * bell(x / 0.036) * bell((y - 0.31) / 0.266)
        : 0.2 * bell((y + 0.3) / 0.064)
      const intensity = Math.max(
        0.25,
        0.84 - occlusion + (athletic ? 0.054 : 0.127) * wrinkle + 0.16 * normal.getY(i),
      )
      colors.set([intensity * 0.995, intensity, Math.min(1, intensity * 1.035)], 3 * i)
      const r = depth * wrinkle
      pos.setXYZ(i, x + r * Math.sin(angle), y, z + r * Math.cos(angle))
    }
    m.material.vertexColors = true
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
  }
}
function clothes(
  maps: Surfaces,
  head: T.Group,
  torso: T.Group,
  pelvis: T.Group,
  limbs: Limbs,
  older = false,
  style = 0,
) {
  const all: T.Group[] = []
  const add = (b: T.Group) => {
    const p = group(b)
    all.push(p)
    return p
  }
  const face = add(head),
    body = add(torso),
    hips = add(pelvis)
  const fabric = (color: number) =>
    new T.MeshStandardMaterial({
      color,
      roughness: 0.79,
      roughnessMap: maps.fabricArm,
      normalMap: maps.knit,
      normalScale: new T.Vector2(0.21, 0.21),
      side: T.DoubleSide,
    })
  const matte = (color: number) => new T.MeshStandardMaterial({ color, roughness: 0.67, side: T.DoubleSide })
  const hide = matte(older ? 0xdda181 : 0xda9469),
    lip = matte(0x9e524c),
    blush = matte(0xc47b61)
  const hair = matte(older ? 0x99918b : 0x321b18),
    locks = matte(older ? 0xc1bbb4 : 0x492925)
  const boots = matte(0x50332c),
    sole = matte(0xdccab1)
  const coat = fabric(older ? 0x277772 : 0x263c57),
    cuff = fabric(older ? 0x2d5d57 : 0x192838),
    jeans = fabric(older ? 0x444351 : 0x263247),
    tee = fabric(older ? 0xf5dec5 : 0x822b26)
  const brass = new T.MeshStandardMaterial({ color: 0xbd9261, metalness: 0.47, roughness: 0.37 })
  if (style === 7) tailoring(coat)
  const neck = loft(body, hide, [
    [0.412, 0.079, 0.079],
    [0.519, 0.087, 0.07, 0.006],
    [0.541, 0.071, 0.065, 0.009],
    [0.552, 0.063, 0.063, 0.009],
    [0.578, 0.053, 0.057, 0.012],
    [0.607, 0.054, 0.059, 0.012],
    [0.633, 0.063, 0.061, 0.007],
  ])
  // The jaw shades the throat even when the main shadow map is disabled.
  const pos = neck.geometry.attributes.position
  const shade = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i),
      z = pos.getZ(i)
    const x = pos.getX(i)
    const underJaw = T.MathUtils.smoothstep(y, 0.547, 0.616) * (1 - T.MathUtils.smoothstep(z, -0.048, 0.067))
    const tendon = Math.exp(-(((Math.abs(x) - 0.036 - (y - 0.57) * 0.35) / 0.009) ** 2))
    const tone = 0.83 - 0.56 * underJaw - 0.09 * tendon
    shade.set([tone, tone * 0.93, tone * 0.9], 3 * i)
  }
  neck.geometry.setAttribute('color', new T.BufferAttribute(shade, 3))
  const neckSkin = hide.clone()
  neckSkin.vertexColors = true
  neck.material = neckSkin
  // Woven strip, zipper pull and the two lower pocket seams travel with the jacket.
  for (const s of [-1, 1]) {
    line(
      body,
      cuff,
      [
        [0.011 * s, 0.225, -0.151],
        [s * 0.038, 0.342, -0.155],
        [s * 0.092, 0.483, -0.119],
      ],
      0.0042,
    )
    line(
      body,
      cuff,
      [
        [s * 0.087, -0.081, -0.148],
        [s * 0.136, 0.015, -0.107],
        [s * 0.157, 0.055, -0.084],
      ],
      0.0033,
    )
    for (let k = 0; k < 3; k++) {
      mesh(body, new T.BoxGeometry(0.004, 0.016, 0.008), brass, 0.008 * s, 0.221 + k * 0.01, -0.159)
    }
  }
  mesh(body, new T.BoxGeometry(0.019, 0.008, 0.009), brass, 0, 0.22, -0.16)
  // Give each speaker a different cheekbone, jaw, nose and hair part.
  const jawWidth = [0.95, 0.94, 1.06, 1.105, 1.01, 0.99, 1.085, 0.963][style] ?? 1
  const noseBridge = [0, -0.004, 0.003, 0.003, -0.003, -0.002, 0.004, 0.002][style] ?? 0
  const skull = maps.head.clone(),
    verts = skull.getAttribute('position')
  for (let i = 0; i < verts.count; i++) {
    const y = verts.getY(i),
      z = verts.getZ(i),
      x = verts.getX(i)
    const jaw = Math.max(0, 1 - Math.abs(y - 0.035) * 16)
    const cheeks = Math.exp(-((y - 0.087) ** 2 + (Math.abs(x) - 0.047) ** 2) * 1400)
    verts.setXYZ(
      i,
      x * (1 - jaw * (older ? 0.126 : 0.072)) * (1 + (jawWidth - 1) * jaw),
      y * (older ? 0.94 : 1),
      z +
        noseBridge * Math.exp(-((x / 0.019) ** 2 + ((y - 0.089) / 0.039) ** 2)) * Math.max(0, z * 8) +
        cheeks * 0.007 -
        (older ? 0.009 : 0.004) * Math.max(0, z - 0.057) * 14,
    )
  }
  skull.computeVertexNormals()
  const complexion = maps.skinMat.clone()
  // Retain pores and keep skin colour in half-shadow. A broad, warm
  // contribution at grazing angles counteracts the hard plastic rim.
  complexion.roughness = 0.74
  complexion.normalScale.setScalar(0.38)
  complexion.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float curve = 1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      vec3 wrapLight=diffuseColor.rgb * vec3(.164,.109,.09) * (.57+curve);
      outgoingLight+=wrapLight;
      #include <opaque_fragment>
    `,
    )
  }
  complexion.color.setHex(older ? 0xfff3ed : 0xffefe9)
  // Shade the recessed temples, upper eyelid, philtrum and underside of
  // the chin in local coordinates. This term follows the animated face.
  const tone = new Float32Array(verts.count * 3)
  for (let i = 0; i < verts.count; i++) {
    const x = Math.abs(verts.getX(i)),
      y = verts.getY(i),
      z = verts.getZ(i)
    const mask = T.MathUtils.smoothstep(z, 0.026, 0.084)
    function spot(u: number, v: number, w: number, h: number) {
      return mask * Math.exp(-(((x - u) / w) ** 2 + ((y - v) / h) ** 2))
    }
    const flush = spot(0.052, 0.078, 0.031, 0.021)
    const socket = spot(0.033, 0.117, 0.021, 0.014)
    const mouth = spot(0, 0.045, 0.021, 0.007)
    const shade =
      1 -
      0.11 * socket -
      0.12 * spot(0.013, 0.065, 0.014, 0.007) -
      0.19 * T.MathUtils.smoothstep(y, 0.144, 0.182)
    const ambient = shade * (0.84 + 0.16 * T.MathUtils.smoothstep(y, -0.008, 0.038))
    tone.set(
      [
        ambient * (1 + 0.09 * flush),
        ambient * (1 - 0.08 * flush - 0.23 * mouth),
        ambient * (1 - 0.086 * flush - 0.14 * mouth),
      ],
      3 * i,
    )
  }
  skull.setAttribute('color', new T.BufferAttribute(tone, 3))
  complexion.vertexColors = true
  mesh(face, skull, complexion).rotation.y = Math.PI
  const tailoredHair = [1, 2, 5, 7].includes(style)
  if (!tailoredHair) {
    // Fitted hair cap and swept locks following the hairline.
    ell(face, hair, 0, 0.147, 0.047, 0.094, 0.118, 0.096)
    ell(face, hair, 0, 0.201, -0.004, 0.093, 0.063, 0.106)
    if (older && ![4, 6].includes(style)) ell(face, hair, 0, 0.185, 0.13, 0.069, 0.064, 0.068)
    // A swept fringe follows the temples. Taper each lock down to a point.
    for (let i = 0; i < 44; i++) {
      const u = i / 43,
        x = (u - 0.5) * 0.172,
        high = Math.sin(Math.PI * u),
        y = 0.147 + 0.028 * high + 0.005 * Math.sin(i * 37) + 0.009 * Math.sin(u * 8 + style),
        z = -0.048 - 0.05 * high
      const spine = new T.CatmullRomCurve3([
        new V(x - 0.003, y, z),
        new V(x + 0.007, y + 0.038, z - 0.006),
        new V(x + 0.017, y + 0.073, z + 0.024),
        new V(x * 0.84 + 0.008, y + 0.087, z + 0.099),
      ])
      const geo = new T.TubeGeometry(spine, 10, 1, 8)
      const v = geo.attributes.position
      const pos = new V()
      for (let k = 0; k < v.count; k++) {
        const u = Math.floor(k / 9) / 10
        const origin = spine.getPointAt(u)
        pos
          .fromBufferAttribute(v, k)
          .sub(origin)
          .multiplyScalar(0.0009 + 0.0095 * Math.sin(Math.PI * u) ** 0.74)
          .add(origin)
        v.setXYZ(k, pos.x, pos.y, pos.z)
      }
      geo.computeVertexNormals()
      mesh(face, geo, i % 8 ? hair : locks)
    }
    for (const s of [-1, 1]) {
      ell(face, hair, s * 0.079, 0.158, 0.015, 0.018, 0.052, 0.078)
      if (older && ![1, 4, 5].includes(style)) {
        const lens = new T.TorusGeometry(0.028, 0.0016, 6, 24)
        mesh(face, lens, brass, s * 0.036, 0.106, -0.118).scale.set(1.15, 0.85, 1)
        ell(face, brass, 0, 0.109, -0.124, 0.012, 0.002, 0.003)
      }
    }
    // Break up the silhouette with fine strands that sweep across the forehead.
    for (let n = 0; n < 112; n++) {
      const i = n / 111,
        x = (i - 0.5) * 0.159,
        y = 0.161 + 0.023 * Math.sin(Math.PI * i) + 0.007 * Math.sin(n * 41)
      const z = -0.061 - 0.041 * Math.sin(i * Math.PI) - 0.006 * Math.sin(i * 17 + style)
      line(
        face,
        n % 6 ? hair : locks,
        [
          [x - 0.018 + 0.011 * Math.cos(i * 11), y - 0.012 * Math.sin(i * 8 + style), z],
          [x - 0.006, y + 0.044, z - 0.014],
          [x + 0.009, y + 0.067, z + 0.009],
          [x * 0.76 + 0.013, y + 0.079, z + 0.067],
        ],
        0.00092 + 0.00042 * (n % 3),
      )
    }
    // Back and side locks catch the edge light during the over-shoulder view.
    for (let i = 0; i < 68; i++) {
      const a = (i * 3.76) / 67 - 1.88
      const point = (u: number, w: number, y: number, d: number) => [
        Math.sin(a + u) * w,
        y + 0.004 * Math.sin(i * 6.74),
        0.031 + Math.cos(a + u) * d,
      ]
      line(
        face,
        i % 5 ? hair : locks,
        [
          point(0.22, 0.056, 0.234, 0.071),
          point(0.14, 0.086, 0.195, 0.092),
          point(0.03, 0.093, 0.142, 0.112),
          point(0, 0.077, 0.083 + 0.025 * Math.abs(Math.sin(a)), 0.083),
        ],
        0.0016 + (i % 3) * 0.00038,
      )
    }
    // A side part with longer locks for Rina, and shorter waves for a
    // second group of walkers. Follow the head, clear the shirt collar.
    if (style === 1 || style === 5 || style === 4) {
      for (const side of [-1, 1])
        for (let i = 0; i < 22; i++) {
          const f = i / 21,
            front = 0.038 - f * 0.106,
            x = side * (0.077 + 0.012 * Math.sin(f * Math.PI))
          const end = (style === 1 ? -0.079 : style === 4 ? -0.019 : 0.044) + 0.021 * Math.sin(27 * f)
          line(
            face,
            i % 5 ? hair : locks,
            [
              [side * 0.049, 0.238, front + 0.031],
              [x, 0.164, front],
              [x * 1.05, 0.089, front + 0.004],
              [x * 1.01, 0.045, front + 0.01],
              [x * 0.92, end, front + 0.023 + side * 0.015],
            ],
            0.0065 + 0.0015 * Math.sin(i),
          )
        }
      if (style === 1)
        for (const side of [-1, 1]) {
          ell(face, brass, 0.084 * side, 0.066, -0.01, 0.006, 0.007, 0.006)
          ell(face, brass, 0.084 * side, 0.047, -0.01, 0.003, 0.016, 0.003)
        }
    }
  }
  face.scale.set(style === 6 ? 1.035 : 0.972, style === 6 ? 0.922 : 0.954, 0.968)
  hair.normalMap = locks.normalMap = maps.knit
  hair.normalScale.set(0.22, 0.11)
  locks.normalScale.set(0.23, 0.13)
  hair.roughness = 0.72
  // A fine fringe breaks up the helmet-like edge of the larger locks.
  if (!tailoredHair && (!older || style === 1))
    for (let j = 0; j < 57; j++) {
      const u = j / 56,
        x = 0.142 * (u - 0.5)
      const curve = Math.sin(u * 3.14)
      const end = 0.149 + 0.021 * curve + 0.014 * Math.sin(u * 7 + style) + 0.002 * Math.sin(j * 3)
      line(
        face,
        j % 5 ? hair : locks,
        [
          [x + 0.019, 0.219, -0.071],
          [x, 0.199, -0.096],
          [x - 0.015, end + 0.007, -0.072 - 0.038 * curve],
          [x - 0.01, end, -0.07 - 0.035 * curve],
        ],
        0.0008 + 0.0003 * Math.sin(j),
      )
    }

  loft(body, coat, [
    [-0.152, 0.211, 0.159],
    [-0.135, 0.216, 0.163],
    [-0.047, 0.202, 0.145],
    [0.026, 0.196, 0.137],
    [0.05, 0.188, 0.131],
    [0.087, 0.181, 0.134],
    [0.23, 0.199, 0.143],
    [0.31, 0.216, 0.15],
    [0.4, 0.233, 0.134],
    [0.462, 0.229, 0.113],
    [0.509, 0.164, 0.1],
    [0.54, 0.08, 0.076],
  ])
  loft(body, cuff, [
    [-0.159, 0.212, 0.159],
    [-0.141, 0.219, 0.165],
    [-0.104, 0.213, 0.158],
  ])
  if (style === 7) {
    // Work in horizontal strips. Each edge follows the curved jacket,
    // so the undershirt stays inside the seam from the side as well.
    const chest = [
      [0.24, 0.012, -0.153],
      [0.32, 0.043, -0.162],
      [0.408, 0.072, -0.15],
      [0.467, 0.082, -0.131],
      [0.508, 0.079, -0.113],
      [0.538, 0.065, -0.086],
    ]
    for (const sign of [-1, 1]) {
      const edge = chest.map(([y, w, z]) => [sign * w, y, z + 0.009])
      for (let i = 1; i < chest.length; i++) {
        const [y0, , z0] = chest[i - 1],
          [y1, , z1] = chest[i]
        const strip = [[0, y0, z0], edge[i - 1], edge[i], [0, y1, z1]]
        const panel = patch(body, tee, sign > 0 ? strip.reverse() : strip)
        const { normal, position } = panel.geometry.attributes
        for (let k = 0; k < position.count; k++) {
          normal.setXYZ(
            k,
            position.getX(k) * 2.7,
            0.14 + 0.45 * T.MathUtils.smoothstep(position.getY(k), 0.312, 0.533),
            -1,
          )
        }
        panel.geometry.normalizeNormals()
      }
      line(body, cuff, edge, 0.0075)
      line(
        body,
        coat,
        edge.map(([x, y, z]) => [x + 0.01 * sign, y, z + 0.003]),
        0.007,
      )
      patch(body, cuff, [
        [sign * 0.071, 0.531, -0.093],
        [sign * 0.132, 0.487, -0.095],
        [sign * 0.1, 0.452, -0.128],
        [sign * 0.041, 0.313, -0.156],
      ])
      line(
        body,
        cuff,
        [
          [sign * 0.131, 0.306, -0.125],
          [sign * 0.1, 0.302, -0.144],
          [sign * 0.079, 0.299, -0.149],
        ],
        0.003,
      )
      ell(body, brass, sign * 0.119, 0.293, -0.127, 0.0045, 0.0045, 0.0025)
    }
    line(
      body,
      tee,
      [
        [-0.076, 0.526, -0.082],
        [0, 0.498, -0.12],
        [0.076, 0.526, -0.082],
      ],
      0.006,
    )
  } else
    patch(body, tee, [
      [-0.092, 0.514, -0.116],
      [0.092, 0.514, -0.116],
      [0.019, 0.302, -0.179],
      [0, 0.242, -0.178],
      [-0.028, 0.302, -0.179],
    ])
  line(
    body,
    brass,
    [
      [0, -0.145, -0.167],
      [0, -0.046, -0.15],
      [0, 0.05, -0.141],
      [0, 0.23, -0.15],
    ],
    0.0034,
  )
  if (!older) {
    // Canvas book bag, leather tabs, seams and straps follow the chest bone.
    const bag = group(body)
    bag.name = 'satchel'
    const canvas = fabric(0x52483a),
      edge = matte(0x251e1d),
      leather = matte(0x89432e)
    const pad = (
      m: T.Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      r = 0.009,
    ) => mesh(bag, new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z)
    pad(canvas, 0, 0.18, 0.193, 0.375, 0.46, 0.176, 0.059)
    pad(leather, 0, -0.011, 0.209, 0.364, 0.096, 0.173, 0.035)
    pad(canvas, 0, 0.128, 0.298, 0.311, 0.203, 0.061, 0.032)
    pad(edge, 0, 0.193, 0.335, 0.256, 0.011, 0.009)
    pad(brass, -0.087, 0.17, 0.341, 0.013, 0.046, 0.012)
    pad(leather, 0, 0.307, 0.287, 0.088, 0.06, 0.015)
    for (const s of [-1, 1]) {
      const ribbon = [
        [0.142 * s, 0.333, 0.168],
        [0.161 * s, 0.514, 0.081],
        [0.15 * s, 0.528, -0.073],
        [0.163 * s, 0.393, -0.119],
        [0.183 * s, 0.194, -0.092],
        [0.196 * s, 0.069, -0.017],
        [0.168 * s, 0.042, 0.196],
      ]
      line(bag, edge, ribbon, 0.023)
      line(
        bag,
        canvas,
        ribbon.map(([x, y, z]) => [x, y + 0.003, z - 0.007]),
        0.0198,
      )
      pad(brass, s * 0.174, 0.314, -0.133, 0.058, 0.056, 0.021)
      pad(edge, s * 0.174, 0.314, -0.147, 0.043, 0.034, 0.009)
      if (style !== 7)
        line(
          body,
          cuff,
          [
            [0.109 * s, 0.5, -0.127],
            [0.084 * s, 0.381, -0.164],
            [0.027 * s, 0.256, -0.17],
          ],
          0.011,
        )
    }
    bake(bag)
    if (style !== 7) {
      line(
        body,
        tee,
        [
          [-0.107, 0.519, -0.105],
          [0, 0.483, -0.133],
          [0.105, 0.519, -0.107],
        ],
        0.016,
      )
      const hood = ell(body, tee, 0, 0.438, 0.086, 0.158, 0.093, 0.083)
      for (const side of [-1, 1]) {
        line(
          body,
          cuff,
          [
            [0.025 * side, 0.522, 0.073],
            [0.12 * side, 0.491, 0.115],
            [0.145 * side, 0.449, 0.131],
            [0.016 * side, 0.34, 0.162],
          ],
          0.006,
        )
        line(
          body,
          coat,
          [
            [0.04 * side, 0.11, 0.142],
            [0.115 * side, 0.081, 0.118],
            [0.15 * side, 0.044, 0.104],
          ],
          0.0046,
        )
        line(
          body,
          sole,
          [
            [0.073 * side, 0.495, -0.141],
            [0.064 * side, 0.421, -0.155],
            [0.054 * side, 0.348, -0.166],
          ],
          0.0024,
        )
        ell(body, brass, 0.054 * side, 0.345, -0.167, 0.003, 0.01, 0.003)
      }
      hood.rotation.x = 0.32
      for (let k = 0; k < 3; k++)
        line(
          body,
          tee,
          [
            [-0.141, 0.474 - k * 0.011, 0.113],
            [0, 0.322 - k * 0.013, 0.162],
            [0.141, 0.474 - k * 0.011, 0.113],
          ],
          0.008,
        )
    }
  }
  ell(hips, jeans, 0, -0.046, 0, 0.177, 0.126, 0.118)
  for (const { s, arm, forearm, thigh, shin, foot } of limbs) {
    if (style !== 7)
      line(
        body,
        cuff,
        [
          [s * 0.07, 0.553, 0.043],
          [s * 0.115, 0.533, -0.074],
          [s * 0.1, 0.434, -0.138],
          [s * 0.021, 0.251, -0.154],
        ],
        0.023,
      )
    line(
      body,
      cuff,
      [
        [s * 0.165, 0.085, -0.082],
        [s * 0.1, -0.053, -0.117],
      ],
      0.011,
    )
    if (!older && style !== 7)
      line(
        body,
        sole,
        [
          [s * 0.079, 0.497, -0.122],
          [s * 0.061, 0.393, -0.158],
          [s * 0.07, 0.327, -0.162],
        ],
        0.003,
      )
    const a = add(arm),
      f = add(forearm),
      u = add(thigh),
      b = add(shin),
      sh = add(foot)
    a.scale.set(0.817, 1, 0.812)
    f.scale.set(0.823, 1, 0.824)
    loft(a, coat, [
      [0.062, 0.002, 0.005],
      [0.054, 0.051, 0.059],
      [0.032, 0.084, 0.093],
      [-0.017, 0.099, 0.102],
      [-0.068, 0.093, 0.096],
      [-0.126, 0.081, 0.089],
      [-0.142, 0.086, 0.093],
      [-0.153, 0.083, 0.089],
      [-0.205, 0.075, 0.084],
      [-0.237, 0.082, 0.085],
      [-0.288, 0.069, 0.074],
      [-0.332, 0.063, 0.072],
    ])
    ell(f, coat, 0, 0, 0, 0.073, 0.076, 0.076)
    loft(f, coat, [
      [0, 0.069, 0.074],
      [-0.095, 0.076, 0.083],
      [-0.162, 0.061, 0.074],
      [-0.199, 0.068, 0.074],
      [-0.234, 0.062, 0.065],
      [-0.259, 0.048, 0.049],
    ])
    loft(f, cuff, [
      [-0.24, 0.053, 0.055],
      [-0.29, 0.044, 0.044],
    ])
    if (style === 7) {
      // Ribbed knit hem, elbow darts and the double stitching around the toe.
      for (let i = 0; i < 3; i++) {
        const r = 0.052 - i * 0.0025
        const y = -0.254 - i * 0.012
        loft(
          f,
          coat,
          [
            [y, r, r],
            [y - 0.004, r, r],
          ],
          14,
        )
      }
      line(
        a,
        cuff,
        [
          [s * 0.047, 0.045, 0.044],
          [s * 0.079, 0.026, 0],
          [s * 0.082, -0.017, -0.048],
          [s * 0.068, -0.061, -0.066],
        ],
        0.0025,
      )
      line(
        sh,
        sole,
        [
          [-0.06, -0.017, -0.141],
          [-0.044, 0.016, -0.16],
          [0, 0.025, -0.18],
          [0.044, 0.016, -0.16],
          [0.06, -0.017, -0.141],
        ],
        0.0028,
      )
    }
    ell(f, hide, 0, -0.322, 0, 0.04, 0.068, 0.051)
    for (let i = 0; i < 4; i++) ell(f, hide, -s * 0.004, -0.375, -0.032 + 0.021 * i, 0.013, 0.036, 0.012)
    ell(f, hide, -s * 0.022, -0.331, -0.042, 0.02, 0.042, 0.021).rotation.x = 0.38
    loft(u, jeans, [
      [0.014, 0.094, 0.094],
      [-0.126, 0.101, 0.106],
      [-0.231, 0.097, 0.101],
      [-0.283, 0.091, 0.091],
      [-0.29, 0.094, 0.095],
      [-0.303, 0.093, 0.087],
      [-0.368, 0.081, 0.084],
      [-0.38, 0.086, 0.089],
      [-0.404, 0.078, 0.085],
      [-0.46, 0.075, 0.072],
    ])
    ell(b, jeans, 0, 0, 0, 0.08, 0.094, 0.085)
    loft(b, jeans, [
      [0.002, 0.078, 0.077],
      [-0.11, 0.083, 0.087, 0.014],
      [-0.28, 0.065, 0.07],
      [-0.322, 0.073, 0.076],
      [-0.35, 0.069, 0.068],
      [-0.37, 0.074, 0.075],
      [-0.423, 0.068, 0.067],
    ])
    ell(sh, older ? boots : cuff, 0, -0.013, -0.057, 0.073, 0.074, 0.154)
    ell(sh, sole, 0, -0.057, -0.057, 0.076, 0.029, 0.156)
    for (let n = 0; n < 4; n++)
      line(
        sh,
        sole,
        [
          [-0.048, 0.027, -0.064 - n * 0.019],
          [0, 0.06 - n * 0.005, -0.064 - n * 0.019],
          [0.048, 0.027, -0.064 - n * 0.019],
        ],
        0.0038,
      )
  }
  all.forEach(bake)
  for (const part of all) tailor(part, part === body, [coat, jeans, cuff, tee])
  return all
}
export function makeAunt(maps: Surfaces, student = 0, persona = student + 73) {
  const root = new T.Group(),
    pelvis = group(root, 0, 0.938),
    torso = group(pelvis, 0, 0.08),
    head = group(torso, 0, 0.57)
  const limbs = [-1, 1].map((s) => {
    const arm = group(torso, s * 0.203, 0.434),
      forearm = group(arm, 0, -0.31),
      thigh = group(pelvis, s * 0.1),
      shin = group(thigh, 0, -0.45),
      foot = group(shin, 0, -0.418)
    arm.rotation.z = s * 0.119
    thigh.rotation.z = s * 0.08
    return { s, arm, forearm, thigh, shin, foot }
  })
  const outfits = clothes(
    maps,
    head,
    torso,
    pelvis,
    limbs,
    student !== 2 && student !== 3 && student !== 7,
    student,
  )
  if (student === 7) head.position.y = 0.59
  if (student === 6) {
    // Cropped temples and a receding hairline distinguish the lecturer.
    const visited = new Set<T.BufferGeometry>()
    outfits[0].traverse((obj) => {
      if (
        !(obj instanceof T.Mesh) ||
        ![0x99918b, 0xc1bbb4].includes(obj.material.color.getHex()) ||
        visited.has(obj.geometry)
      )
        return
      visited.add(obj.geometry)
      const pos = obj.geometry.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i),
          z = pos.getZ(i),
          x = pos.getX(i)
        const crop = T.MathUtils.smoothstep(y, 0.142, 0.247)
        pos.setXYZ(i, x * (1 - 0.13 * crop), y - 0.024 * crop, z + crop * (0.027 + 0.334 * Math.abs(x)))
      }
    })
    const palette: Record<number, number> = {
      0x277772: 0x394353,
      0x2d5d57: 0x202b35,
      0x99918b: 0x493a31,
      0xc1bbb4: 0x87786a,
      0xf5dec5: 0xcad6df,
      0x444351: 0x2c2a29,
    }
    const seen = new Set<T.Material>()
    for (const piece of outfits)
      piece.traverse((obj) => {
        if (!(obj instanceof T.Mesh) || !obj.material.color || seen.has(obj.material)) return
        seen.add(obj.material)
        const c = obj.material.color
        if (palette[c.getHex()]) c.setHex(palette[c.getHex()])
        if (obj.material.map === maps.skinMat.map) c.setHex(0xe6c0a3)
      })
    const tie = new T.MeshStandardMaterial({ color: 0x802d26, side: T.DoubleSide })
    const collar = new T.MeshStandardMaterial({ color: 0xb4bfca, side: T.DoubleSide })
    for (const s of [-1, 1])
      patch(torso, collar, [
        [s * 0.07, 0.539, -0.081],
        [s * 0.004, 0.51, -0.128],
        [s * 0.047, 0.45, -0.149],
        [s * 0.083, 0.498, -0.109],
      ])
    ell(torso, tie, 0, 0.491, -0.128, 0.019, 0.023, 0.012)
    patch(torso, tie, [
      [-0.017, 0.49, -0.125],
      [0.017, 0.49, -0.125],
      [0.023, 0.352, -0.171],
      [0, 0.302, -0.185],
      [-0.022, 0.352, -0.171],
    ])
  }
  if (student === 3 || student === 4) {
    for (const o of outfits)
      o.traverse((piece) => {
        if (!(piece instanceof T.Mesh) || !piece.material?.color) return
        const c = piece.material.color
        if (piece.material.map === maps.skinMat.map && piece.material.map) c.setHex(0xb27a60)
        const dye: Record<number, number> = {
          0x99918b: 0x281a17,
          0xc1bbb4: 0x563424,
          0x277772: 0x47736b,
          0x263c57: 0x343e53,
          0x2d5d57: 0x442c29,
          0x321b18: 0x131117,
          0x492925: 0x302222,
          0x822b26: 0xc38119,
          0x192838: 0x324731,
        }
        if (c.getHex() in dye) c.setHex(dye[c.getHex()])
      })
  }
  if (student === 3 || student === 4) {
    const driver = student === 3
    // Give each volunteer a distinct build and bring the coat hem clear of the hips.
    const upper = outfits[1]
    upper.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return
      const pos = obj.geometry.attributes.position
      for (let j = 0; j < pos.count; j++) {
        const y = pos.getY(j)
        const hem = 1 - T.MathUtils.smoothstep(y, -0.09, 0.11)
        pos.setXYZ(j, pos.getX(j) * (1 + 0.11 * hem), y, pos.getZ(j) * (1 + 0.17 * hem))
      }
      pos.needsUpdate = true
    })
    if (!driver) {
      const curls = new T.MeshStandardMaterial({ color: 0x563425, roughness: 0.82 })
      const thread = new T.MeshStandardMaterial({ color: 0x875841, roughness: 0.78 })
      const bob = group(head)
      for (const side of [-1, 1])
        for (let j = 0; j < 18; j++) {
          const angle = j * 2.4
          const x = side * (0.079 + 0.008 * Math.cos(angle))
          const y = 0.048 + j * 0.008
          const z = 0.035 + 0.072 * Math.sin(angle)
          ell(bob, j % 5 ? curls : thread, x, y, z, 0.026, 0.047, 0.038)
        }
      for (let j = -5; j < 6; j++)
        ell(bob, curls, j * 0.017, 0.226 - 0.0019 * j * j, 0.018, 0.026, 0.036, 0.093)
      bake(bob)
      head.scale.set(1.105, 1, 1)
    }
    const navy = new T.MeshStandardMaterial({ color: 0x173151, roughness: 0.71 })
    const stripe = new T.MeshStandardMaterial({ color: driver ? 0xdea742 : 0x2e967d, metalness: 0.16 })
    const card = new T.MeshStandardMaterial({ color: 0xf4f1dc })
    const plastic = new T.MeshStandardMaterial({ color: 0x1b212c })
    const display = new T.MeshBasicMaterial({ color: 0x7cfbca })
    const tint: Record<number, number> = driver
      ? { 0x263c57: 0x284b66, 0xc38119: 0x94bbcf, 0x131117: 0x352e2b, 0x302222: 0x685853, 0x324731: 0x162944 }
      : { 0x277772: 0x903c34, 0x80422f: 0x743337, 0x281a17: 0x47302d, 0x563424: 0x905b48 }
    for (const group of outfits)
      group.traverse((obj) => {
        if (obj.name === 'satchel') obj.visible = false
        if (!(obj instanceof T.Mesh) || !obj.material.color) return
        const c = obj.material.color
        if (obj.material.map === maps.skinMat.map && obj.material.map) c.setHex(driver ? 0xd9af91 : 0xf8c6a9)
        else if (c.getHex() in tint) c.setHex(tint[c.getHex()])
      })
    if (driver) {
      ell(head, navy, 0, 0.217, 0.016, 0.118, 0.084, 0.131)
      ell(head, navy, 0, 0.175, -0.103, 0.111, 0.011, 0.092)
      ell(head, stripe, 0, 0.214, -0.116, 0.026, 0.026, 0.004)
    }
    mesh(torso, new T.BoxGeometry(0.074, 0.094, 0.013), card, 0.11, 0.339, -0.152)
    mesh(torso, new T.BoxGeometry(0.075, 0.021, 0.016), stripe, 0.11, 0.369, -0.152)
    mesh(torso, new T.BoxGeometry(0.035, 0.038, 0.016), navy, 0.109, 0.324, -0.152)
    const radio = group(limbs[1].forearm, 0, -0.307, -0.052)
    radio.rotation.x = -1.95
    mesh(radio, new RoundedBoxGeometry(0.079, 0.16, 0.048, 1, 0.009), plastic)
    mesh(radio, new T.BoxGeometry(0.054, 0.038, 0.006), display, 0, 0.04, -0.025)
    mesh(radio, new T.CylinderGeometry(0.006, 0.008, 0.134, 9), plastic, 0.026, 0.14, 0)
    bake(radio)
  }
  // Preserve the street palette when an instanced pedestrian gets close
  // enough to step into a full skeleton. Materials are local to each actor.
  const scarf = group(torso)
  const satchel = outfits[1].getObjectByName('satchel')
  if (student === 5 || student === 7) {
    const wool = new T.MeshStandardMaterial({ color: 0xb42120, normalMap: maps.knit, roughness: 0.91 })
    ell(scarf, wool, 0, 0.512, 0.008, 0.143, 0.06, 0.13)
    ell(scarf, wool, 0.082, 0.359, -0.15, 0.038, 0.182, 0.022).rotation.z = 0.14
    ell(scarf, wool, 0.04, 0.38, -0.148, 0.032, 0.146, 0.021).rotation.z = -0.19
    bake(scarf)
    scarf.visible = false
  }
  // These props follow the hand and head bones even while the crowd pool
  // changes actors. Off-screen walkers keep the original instanced silhouette.
  const coffee = group(limbs[1].forearm, 0, -0.331, -0.046)
  const mobile = group(limbs[1].forearm, -0.016, -0.351, -0.012)
  const phones = group(head)
  if (student === 5 || student === 7) {
    const plastic = new T.MeshStandardMaterial({ color: 0x161c25, roughness: 0.28, metalness: 0.26 })
    const paper = new T.MeshStandardMaterial({ color: 0xebe1cc })
    const sleeve = new T.MeshStandardMaterial({ color: 0x983a23, roughness: 0.84 })
    const chrome = new T.MeshStandardMaterial({ color: 0xb9babe, roughness: 0.3, metalness: 0.8 })
    mesh(coffee, new T.CylinderGeometry(0.046, 0.034, 0.132, 16), paper)
    mesh(coffee, new T.CylinderGeometry(0.044, 0.039, 0.078, 16), sleeve)
    mesh(coffee, new T.CylinderGeometry(0.047, 0.051, 0.016, 16), plastic, 0, 0.072)
    mesh(coffee, new T.CylinderGeometry(0.039, 0.045, 0.012, 16), plastic, 0, 0.083)
    mesh(mobile, new RoundedBoxGeometry(0.077, 0.153, 0.012, 2, 0.005), plastic)
    mesh(
      mobile,
      new T.BoxGeometry(0.065, 0.134, 0.003),
      new T.MeshBasicMaterial({ color: 0x7aa9bc }),
      0,
      0,
      0.006,
    )
    for (const k of [-1, 1]) {
      ell(phones, plastic, k * 0.107, 0.082, 0.008, 0.029, 0.058, 0.052)
      ell(phones, chrome, k * 0.13, 0.082, 0.008, 0.009, 0.039, 0.035)
      ell(phones, plastic, k * 0.14, 0.082, 0.008, 0.004, 0.026, 0.024)
      ell(mobile, chrome, 0.021 * k, 0.056, -0.006, 0.008, 0.008, 0.003)
    }
    const band = mesh(phones, new T.TorusGeometry(0.128, 0.009, 6, 28, Math.PI), plastic, 0, 0.105, 0.01)
    band.scale.set(1, 1.307, 1.5)
    bake(mobile)
    bake(coffee)
    bake(phones)
  }
  coffee.visible = phones.visible = mobile.visible = false
  const palette = new Map<number, T.Color[]>()
  const custom = [1, 2, 5, 7].includes(student)
  if (custom) {
    for (const outfit of outfits)
      outfit.traverse((o) => {
        if (!(o instanceof T.Mesh) || !o.material?.color) return
        const c = o.material.color
        const slot = o.material.map && o.material.map === maps.skinMat.map ? -1 : c.getHex()
        if (!palette.has(slot)) palette.set(slot, [])
        palette.get(slot)!.push(c)
      })
  }
  const paint = (slot: number, hex: number, k = 1) => {
    for (const c of palette.get(slot) ?? []) c.setHex(hex).multiplyScalar(k)
  }

  const face = outfits[0].children.find(
    (c) => c instanceof T.Mesh && c.material.map === maps.skinMat.map,
  ) as T.Mesh
  // One local morph per speaker. A small jaw hinge and cheek shift keep
  // the scan texture registered to the face as the dialogue plays.
  if (face) {
    const geo = face.geometry,
      pos = geo.getAttribute('position'),
      gesture = pos.clone()
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i)
      const front = T.MathUtils.smoothstep(-z, 0.01, 0.082)
      const cheeks = Math.exp(-(((Math.abs(x) - 0.037) ** 2 + (y - 0.066) ** 2) * 1600))
      const jaw = front * (1 - T.MathUtils.smoothstep(y, 0.039, 0.057))
      const profile =
        student === 1
          ? 1 - 0.095 * Math.exp(-(((y - 0.108) / 0.065) ** 2))
          : student === 2
            ? 1 + 0.065 * front
            : 1
      pos.setX(i, x * profile)
      gesture.setXYZ(i, x * profile, y - 0.006 * jaw + 0.0022 * front * cheeks, z + 0.002 * jaw)
    }
    geo.morphAttributes.position = [gesture, ...features(pos, -1)]
    face.updateMorphTargets()
  }
  const frame = group(head)
  const painting = assignPortrait(
    face.material as T.MeshStandardMaterial,
    maps.atlas,
    [2, 3, 7].includes(student) ? 1 : 0.94,
  )
  const rim = new T.MeshStandardMaterial({ color: 0x352524, metalness: 0.43, roughness: 0.32 })

  for (const side of [-1, 1]) {
    const lens = mesh(frame, new T.TorusGeometry(0.026, 0.0019, 5, 30), rim, 0.033 * side, 0.109, -0.107)
    lens.rotation.y = -side * 0.24
    lens.scale.y = 0.79
    line(
      frame,
      rim,
      [
        [0.058 * side, 0.113, -0.101],
        [0.081 * side, 0.119, -0.07],
        [0.087 * side, 0.106, 0.008],
      ],
      0.00165,
    )
  }
  line(
    frame,
    rim,
    [
      [-0.009, 0.113, -0.112],
      [0, 0.117, -0.115],
      [0.009, 0.113, -0.112],
    ],
    0.00165,
  )
  bake(frame)
  // Wardrobe and hair travel with the pedestrian ID, even when the
  // underlying animation rig is reassigned at the edge of a block.
  const fibers = new T.MeshStandardMaterial({
    color: 0x34221a,
    roughness: 0.81,
    side: T.DoubleSide,
    vertexColors: true,
  })
  const cutStyle = strandFinish(fibers)
  const crop = custom ? mesh(head, haircut(1), fibers) : null
  const wool = new T.MeshStandardMaterial({ roughness: 0.85, normalMap: maps.knit, side: T.DoubleSide })
  const edging = new T.MeshStandardMaterial({ roughness: 0.73, side: T.DoubleSide })
  const collar = group(torso),
    hood = group(torso),
    tie = group(torso),
    coatTail = group(torso)
  const wrist = group(limbs[0].forearm, 0, -0.276, 0)
  const studs = group(head)
  if (custom) {
    const metal = new T.MeshStandardMaterial({ color: 0xe2c6a1, metalness: 0.61, roughness: 0.29 })
    const strap = new T.MeshStandardMaterial({ color: 0x271f20, roughness: 0.5 })
    loft(
      wrist,
      strap,
      [
        [-0.013, 0.038, 0.04],
        [-0.011, 0.042, 0.044],
        [0.01, 0.043, 0.045],
        [0.013, 0.039, 0.041],
      ],
      20,
    )
    const disk = (r: number, x: number, m: T.Material) =>
      (mesh(wrist, new T.CylinderGeometry(r, r, 0.005, 20), m, x, 0, -0.012).rotation.z = Math.PI / 2)
    disk(0.023, -0.041, metal)
    disk(0.019, -0.044, strap)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      mesh(
        wrist,
        new T.BoxGeometry(0.001, 0.003, 0.0014),
        metal,
        -0.047,
        0.016 * Math.cos(a),
        -0.012 + 0.016 * Math.sin(a),
      ).rotation.x = a
    }
    line(
      wrist,
      metal,
      [
        [-0.047, 0.01, -0.02],
        [-0.047, 0, -0.012],
        [-0.047, 0.004, -0.003],
      ],
      0.001,
    )
    for (const k of [-1, 1]) ell(studs, metal, k * 0.086, 0.065, -0.003, 0.006, 0.006, 0.006)
    bake(studs)
    bake(wrist)
  }
  const zipper = group(torso)
  const jersey = group(torso)
  const fleece = new T.MeshStandardMaterial({ roughness: 0.91, normalMap: maps.knit, side: T.DoubleSide })
  if (custom) {
    const tape = new T.MeshStandardMaterial({ color: 0x181922, roughness: 0.81 })
    const slider = new T.MeshStandardMaterial({ color: 0xb3a698, metalness: 0.72, roughness: 0.29 })
    // A dark woven placket with inset hardware follows the front of the hoodie.
    const teeth = [
      [0, -0.154, -0.173],
      [0, -0.109, -0.181],
      [0, 0.062, -0.168],
      [0, 0.2, -0.175],
      [0, 0.283, -0.198],
      [0, 0.36, -0.203],
      [0, 0.42, -0.191],
      [0, 0.465, -0.177],
    ]
    line(zipper, tape, teeth, 0.007)
    line(
      zipper,
      slider,
      teeth.map(([x, y, z]) => [x, y, z - 0.006]),
      0.0022,
    )
    mesh(zipper, new RoundedBoxGeometry(0.016, 0.022, 0.008, 1, 0.003), slider, 0, 0.424, -0.196)
    mesh(
      zipper,
      new RoundedBoxGeometry(0.009, 0.036, 0.006, 1, 0.002),
      slider,
      0.003,
      0.399,
      -0.204,
    ).rotation.z = 0.175
    bake(zipper)
    tailoring(fleece)
    tailoring(wool)
    wool.normalScale.setScalar(0.19)
    fleece.normalScale.setScalar(0.23)
    loft(
      jersey,
      fleece,
      [
        [-0.169, 0.213, 0.167],
        [-0.122, 0.229, 0.177],
        [-0.097, 0.215, 0.169],
        [-0.046, 0.22, 0.168],
        [0.061, 0.204, 0.162],
        [0.203, 0.214, 0.169],
        [0.288, 0.231, 0.177, -0.014],
        [0.35, 0.235, 0.183, -0.014],
        [0.435, 0.24, 0.165, -0.012],
        [0.474, 0.218, 0.151, -0.01],
        [0.514, 0.182, 0.133, -0.007],
        [0.55, 0.093, 0.09],
        [0.557, 0.06, 0.067],
      ],
      40,
    )
    for (const k of [-1, 1])
      line(
        jersey,
        edging,
        [
          [k * 0.125, 0.123, -0.13],
          [k * 0.078, 0.054, -0.158],
          [k * 0.075, -0.014, -0.157],
        ],
        0.005,
      )
    loft(jersey, edging, [
      [-0.102, 0.218, 0.173],
      [-0.107, 0.221, 0.175],
      [-0.111, 0.218, 0.174],
    ])
    for (const k of [-1, 1]) {
      line(
        jersey,
        fleece,
        [
          [k * 0.118, 0.516, -0.117],
          [k * 0.156, 0.451, -0.14],
          [k * 0.183, 0.366, -0.143],
          [k * 0.221, 0.325, -0.068],
        ],
        0.0045,
      )
      line(
        jersey,
        edging,
        [
          [k * 0.126, 0.118, -0.14],
          [k * 0.074, 0.054, -0.159],
          [k * 0.075, -0.009, -0.16],
        ],
        0.0021,
      )
    }
    bake(jersey)
    tailor(jersey, true, [fleece])
    loft(collar, wool, [
      [0.471, 0.111, 0.121],
      [0.503, 0.124, 0.114],
      [0.558, 0.09, 0.092],
      [0.567, 0.072, 0.078],
    ])
    ell(hood, wool, 0, 0.407, 0.126, 0.169, 0.164, 0.09)
    // Fold the collar back around the neck, including the inside facing.
    loft(
      hood,
      wool,
      [
        [0.473, 0.137, 0.155, -0.004],
        [0.505, 0.142, 0.146, -0.004],
        [0.525, 0.126, 0.137, -0.003],
        [0.541, 0.1, 0.107],
        [0.57, 0.094, 0.089],
        [0.58, 0.082, 0.081],
        [0.579, 0.071, 0.076],
        [0.557, 0.062, 0.064],
        [0.538, 0.059, 0.063],
      ],
      36,
    )
    const fastening = new T.MeshStandardMaterial({ color: 0x8c867c, metalness: 0.63, roughness: 0.29 })

    for (const a of [-1, 1]) {
      line(
        hood,
        wool,
        [
          [a * 0.015, 0.483, -0.144],
          [a * 0.079, 0.508, -0.118],
          [a * 0.117, 0.533, -0.024],
          [a * 0.121, 0.507, 0.056],
          [a * 0.106, 0.464, 0.113],
          [a * 0.071, 0.411, 0.156],
        ],
        0.032,
      )
      line(
        hood,
        edging,
        [
          [a * 0.048, 0.484, -0.174],
          [a * 0.042, 0.431, -0.19],
          [a * 0.043, 0.385, -0.201],
          [a * 0.032, 0.326, -0.207],
          [a * 0.041, 0.268 + a * 0.019, -0.191],
        ],
        0.00265,
      )
      mesh(hood, new T.TorusGeometry(0.0054, 0.0016, 5, 16), fastening, a * 0.048, 0.484, -0.174)
      ell(hood, fastening, a * 0.041, 0.264 + a * 0.019, -0.191, 0.0035, 0.009, 0.0035)
      line(
        hood,
        wool,
        [
          [a * 0.007, 0.505, -0.163],
          [a * 0.056, 0.536, -0.112],
          [a * 0.083, 0.551, -0.079],
          [a * 0.088, 0.56, 0.004],
        ],
        0.006,
      )
      patch(tie, edging, [
        [a * 0.01, 0.46, -0.143],
        [a * 0.065, 0.534, -0.096],
        [a * 0.082, 0.43, -0.15],
      ])
    }
    patch(tie, wool, [
      [-0.018, 0.477, -0.15],
      [0.018, 0.477, -0.15],
      [0.026, 0.339, -0.186],
      [0, 0.27, -0.194],
      [-0.024, 0.337, -0.184],
    ])
    loft(coatTail, wool, [
      [-0.325, 0.249, 0.184],
      [-0.224, 0.239, 0.177],
      [-0.125, 0.226, 0.165],
      [-0.082, 0.201, 0.143],
    ])
    for (const o of [collar, hood, tie, coatTail]) bake(o)
  }
  let current = -1
  function distinguish(id: number) {
    if (id === current) return
    current = id
    const w = portrait(id),
      look = resident(id)
    if (face?.morphTargetInfluences) w.forEach((v, k) => (face.morphTargetInfluences![k + 1] = v * 0.86))
    frame.visible = student === 1 || student === 6 || (custom && look.glasses)
    frame.scale.y = ([1, 5, 6].includes(student) ? 0.917 : 0.969) + 0.04 * look.gaze
    rim.color.setHex(look.glassesColor)
    painting.select(look.shape, id)
    if (!custom) return

    const cut = student === 1 && id === 74 ? 7 : look.style
    cutStyle.value = cut
    crop!.geometry = haircut(cut)
    fibers.roughness = cut === 9 ? 0.93 : 0.68
    fibers.color.setHex(cut === 8 || cut === 9 ? look.hat : look.hair)
    crop!.scale.set(1, student === 1 || student === 5 ? 0.93 : 0.99, 0.98)
    const widthCorrection = student === 7 ? Math.sqrt(look.height / look.width) : 1
    head.scale.set(look.faceWidth * widthCorrection, look.faceLength * 0.957, 1 + w[2] * 0.05)
    wrist.visible = look.watch
    studs.visible = look.studs && !look.long
    outfits[1].scale.x = look.fit
    jersey.scale.x = look.fit
    const formal = look.outfit === 4
    hood.visible = look.outfit === 0 || look.outfit === 3
    zipper.visible = hood.visible && id % 2 === 1
    tie.visible = formal
    jersey.visible = hood.visible || look.outfit === 2
    fleece.color.setHex(look.coat)
    coatTail.visible = look.outfit === 5
    collar.visible = look.outfit === 2 || look.outfit === 5
    wool.color.setHex(formal ? look.hat : look.coat).multiplyScalar(collar.visible ? 0.76 : 1)
    if (hood.visible && id % 3 === 1) wool.color.lerp(new T.Color(look.hat), 0.53)
    edging.color.setHex(look.outfit === 2 ? look.shirt : zipper.visible ? 0x292a32 : 0xe9dfd5)
    if (satchel) {
      paint(0x52483a, look.hat, 0.68)
      paint(0x89432e, look.pants, 0.64)
    }
    if (satchel) satchel.visible = look.outfit === 3 || look.outfit === 1
    paint(-1, look.tint)
    for (const key of [0xdda181, 0xda9469]) paint(key, look.skin, 0.71)
    for (const key of [0x277772, 0x263c57]) paint(key, look.coat)
    for (const key of [0x2d5d57, 0x192838]) paint(key, look.coat, 0.5)
    for (const key of [0x444351, 0x263247]) paint(key, look.pants)
    for (const key of [0xf5dec5, 0x822b26]) paint(key, formal ? 0xe7e2db : look.shirt)
    for (const key of [0x99918b, 0x321b18]) paint(key, look.hair, look.brow)
    for (const key of [0xc1bbb4, 0x492925]) paint(key, look.hair, 1.48)
  }
  distinguish(persona)
  root.scale.set(
    student === 3 ? 0.981 : student === 2 || student === 6 ? 0.932 : 0.809,
    student === 2 || student === 3 || student === 6 ? 1 : 0.927,
    0.92,
  )
  if (custom) {
    const look = resident(persona)
    root.scale.set(look.width * 0.944, look.height * 0.971, look.depth * 0.96)
  }
  root.traverse((o) => {
    o.castShadow = true
    o.receiveShadow = true
  })
  return {
    root,
    walk(
      id: number,
      cycle: number,
      pace: number,
      turn: number,
      time: number,
      umbrella: boolean,
      wave: boolean,
      reaction?: Reaction,
    ) {
      if (student !== 0) distinguish(id)
      const look = resident(id)
      const t = time + id * 1.72
      const talking = reaction?.talking ?? false
      const attention = reaction?.attention ?? 0
      this.update(t, talking)
      painting.eyes.x *= 1 - 0.34 * (reaction?.glare ?? 0)
      painting.expression.x = look.smile * (talking ? 0.98 : attention * 0.68)
      const gesture = talking
        ? (0.5 + 0.5 * Math.sin(4.2 * t)) * T.MathUtils.smoothstep(Math.sin(t * 1.53), -0.81, 0.24)
        : 0
      const idle = 1 - T.MathUtils.smoothstep(pace, 0, 1.2)
      const { swing } = strideSample(cycle, pace)
      const sway = 0.018 * Math.sin(cycle) * (1 - idle)
      const batch = look.outfit === 1 || look.outfit === 3
      if (satchel) satchel.visible = batch
      const local = student === 5 || student === 7
      scarf.visible = !hood.visible && !tie.visible && (id === 115 || (local && id % 13 === 2))
      coffee.visible = local && !wave && id % 5 === 1
      mobile.visible = local && !wave && id % 5 === 3
      phones.visible = local && id % 4 === 0 && look.style !== 9
      const glance = mobile.visible && !talking ? T.MathUtils.smoothstep(Math.sin(0.967 * t), -0.71, 0.22) : 0
      pelvis.position.x = sway
      pelvis.position.y = 0.926 - 0.058 * swing * swing + 0.003 * Math.sin(t * 1.31)
      pelvis.rotation.y = -0.072 * swing
      pelvis.rotation.z = -sway * 0.8 + idle * 0.018 * Math.sin(t * 0.9)
      torso.rotation.z = -pelvis.rotation.z
      torso.rotation.y = 0.162 * swing + 0.032 * Math.sin(t * 0.88)
      torso.rotation.x = 0.041 * pace + 0.014 * Math.cos(t * 2) + look.lean * 0.105 + 0.072 * look.age ** 6
      head.rotation.y += turn - 0.09 * swing + 0.115 * Math.sin(t * (0.46 + look.gaze))
      head.rotation.x -= torso.rotation.x + 0.386 * glance
      head.rotation.y -= 0.249 * glance
      if (phones.visible) head.rotation.z += 0.053 * Math.sin(t * 6.7)
      // At a red light, settle weight onto one foot and look up the avenue.
      const shift = idle * Math.sin(t * (0.61 + 0.23 * look.gaze))
      pelvis.position.x += 0.035 * shift
      pelvis.rotation.z -= 0.034 * shift
      torso.rotation.z += 0.019 * shift
      const scan =
        (1 - attention) * idle * (1 - glance) * T.MathUtils.smoothstep(Math.sin(t * 0.82), 0.29, 0.91)
      if (local && !wave) {
        head.rotation.y += scan * (look.gaze > 0.5 ? 0.34 : -0.34)
        painting.eyes.y += turn * 3.2
      }
      const check =
        wrist.visible && !umbrella && !wave && !mobile.visible && !talking
          ? idle * (1 - attention) * T.MathUtils.smoothstep(Math.sin(0.51 * t), 0.74, 0.94)
          : 0
      head.rotation.x += attention * T.MathUtils.clamp(reaction?.elevation ?? 0, -0.28, 0.66) - check * 0.45
      head.rotation.y += check * 0.21
      torso.rotation.y += 0.21 * turn * attention
      head.rotation.x -= 0.059 * (reaction?.glare ?? 0)
      if (talking) {
        // Hold eye contact during a line, with brief gaze breaks and a
        // small nod as the speaker stresses a syllable.
        const pause = T.MathUtils.smoothstep(Math.sin(t * 1.64), 0.86, 0.998)
        head.rotation.x = 0.053 * Math.sin(t * 4.38) + 0.04 * Math.sin(t * 2.61)
        head.rotation.y = 0.073 * Math.sin(t * 1.18) + pause * 0.18 - torso.rotation.y * 0.68
        head.rotation.z = 0.043 * Math.cos(t * 1.7)
        painting.eyes.y += pause * 2.24
      }
      const sip =
        coffee.visible && !wave && !talking
          ? idle * T.MathUtils.smoothstep(Math.sin(t * 0.92), 0.77, 0.976)
          : 0
      head.rotation.x += 0.084 * sip
      for (const { s, arm, forearm, thigh, shin, foot } of limbs) {
        const step = strideSample(cycle + (s < 0 ? Math.PI : 0), pace)
        const z = step.reach + s * 0.056 * idle
        const height = pelvis.position.y - 0.077 - step.lift
        const knee = Math.acos(
          T.MathUtils.clamp((height ** 2 + z ** 2 - 0.45 ** 2 - 0.418 ** 2) / (0.9 * 0.418), -1, 1),
        )
        thigh.rotation.x =
          Math.atan2(z, height) + Math.atan2(0.418 * Math.sin(knee), 0.45 + 0.418 * Math.cos(knee))
        thigh.rotation.z = s * (0.06 * idle - 0.026)
        shin.rotation.x = -knee
        foot.rotation.x = knee - thigh.rotation.x - step.roll
        foot.rotation.z = -thigh.rotation.z
        foot.rotation.y = -s * 0.052
        arm.rotation.x = -0.069 - 0.322 * step.swing + 0.045 * idle * Math.sin(t * 1.22)
        arm.rotation.z = s * (0.125 + 0.011 * Math.sin(t + s))
        forearm.rotation.x = 0.22 + 0.079 * pace + 0.024 * Math.sin(t * 1.6)
        forearm.rotation.z = 0
        if (s < 0 && umbrella) {
          arm.rotation.x = 0.22
          forearm.rotation.x = 2.02
          forearm.rotation.z = 0.32
        } else if (s < 0 && (check > 0 || gesture > 0)) {
          arm.rotation.x += check * 0.58 + gesture * 0.31
          arm.rotation.z -= 0.1 * check + 0.24 * gesture
          forearm.rotation.x += check * 1.45 + 0.98 * gesture
          forearm.rotation.z += check * 1.04 + 0.23 * gesture
        } else if (s > 0 && (coffee.visible || mobile.visible)) {
          const hold = coffee.visible ? 0.19 + 0.77 * sip : glance
          arm.rotation.x = 0.062 + 0.317 * hold + 0.373 * sip - 0.042 * step.swing
          arm.rotation.z = 0.148
          forearm.rotation.x = 1.47 + 0.428 * hold + 0.236 * sip + 0.064 * Math.sin(t * 2.84)
          forearm.rotation.z = -0.237 - 0.23 * hold
          const prop = coffee.visible ? coffee : mobile
          prop.rotation.set(
            -forearm.rotation.x - arm.rotation.x - (mobile.visible ? 0.485 : 0),
            mobile.visible ? -0.316 : 0,
            -forearm.rotation.z - arm.rotation.z,
            'ZXY',
          )
        } else if (s > 0 && wave) {
          arm.rotation.z = 0.92
          arm.rotation.x = 0.56
          forearm.rotation.x = 2.1
          forearm.rotation.z = 0.27 * Math.sin(t * 6)
        }
      }
    },
    household(t: number, cycle: number, pace: number, working: number, task: number, speaking: boolean) {
      this.walk(0, cycle, pace, 0, t, false, false)
      if (speaking) {
        this.update(t, true)
        return
      }
      const reach = working * (task === 6 ? 0.16 : 1)
      const stir = Math.sin(t * 3)
      head.rotation.x -= 0.36 * reach
      torso.rotation.x -= 0.14 * reach
      torso.rotation.y += 0.064 * stir * reach
      for (const { s, arm, forearm } of limbs) {
        const use = s < 0 ? reach : 0.42 * reach
        arm.rotation.x += use * (1.03 + 0.16 * stir)
        arm.rotation.z += s * use * (0.085 + 0.153 * Math.cos(t * 3))
        forearm.rotation.x += use * ((task === 1 ? 1.07 : 0.66) - 0.23 * stir)
        forearm.rotation.z -= s * 0.23 * use
      }
    },
    study(t: number) {
      this.update(t, false)
      if (satchel) satchel.visible = false
      pelvis.position.y = 0.583 / root.scale.y
      const notes = 0.5 + 0.5 * Math.cos(t * 0.81 + student)
      torso.rotation.x = -0.052 - 0.157 * notes
      head.rotation.x = 0.105 - 0.42 * notes
      head.rotation.y = 0.086 * Math.cos(t * 0.76)
      for (const { s, arm, forearm, thigh, shin, foot } of limbs) {
        thigh.rotation.set(1.43, 0, s * 0.07)
        shin.rotation.x = -1.55
        foot.rotation.x = 0.12
        arm.rotation.set(0.46 + 0.27 * notes, 0, 0.09 * s)
        forearm.rotation.set(1.087 - 0.12 * notes, 0.23 * s, -0.24 * s + notes * 0.08 * Math.sin(t * 4.9))
      }
    },
    update(t: number, speaking: boolean, speech = -1) {
      const eyes = gaze(t, current)
      painting.eyes.x = eyes.open
      painting.expression.x = 0
      if (face?.morphTargetInfluences)
        face.morphTargetInfluences[0] = speaking
          ? speech >= 0
            ? speech
            : Math.max(0, 0.45 + 0.39 * Math.sin(18.6 * t) + 0.16 * Math.sin(7.2 * t))
          : 0
      painting.expression.y = face?.morphTargetInfluences?.[0] ?? 0
      const glance = T.MathUtils.smoothstep(
        Math.sin(t * 1.32 + student) * 0.62 + Math.sin(t * 0.63) * 0.38,
        0.41,
        0.86,
      )
      head.rotation.y =
        (speaking ? 0.028 : 0.1) * Math.sin(t * 0.77) + glance * (student % 2 ? -0.073 : 0.078)
      head.rotation.z = 0.026 * Math.cos(t * 0.83 + student) + 0.024 * glance
      painting.eyes.y = eyes.drift * 0.81 + glance * 2.18
      head.rotation.x = (student > 2 ? 0.01 : 0.055) + 0.048 * Math.sin(t * (speaking ? 4.8 : 1.7))
      pelvis.rotation.z = 0.032 * Math.sin(t * 0.96 + student)
      torso.rotation.z = -0.87 * pelvis.rotation.z
      torso.rotation.y = 0.083 * Math.sin(t + student)
      torso.rotation.x = -0.049 + 0.015 * Math.cos(t * 2)
      for (const { s, arm, forearm } of limbs) {
        arm.rotation.x = 0.22 + s * 0.13 + 0.085 * Math.sin(t * 1.77 + s)
        if (student === 6) {
          const illustrate = 0.5 + 0.5 * Math.sin(1.87 * t)
          arm.rotation.z = s * (s < 0 ? 0.14 : 0.28 + 0.49 * illustrate)
          arm.rotation.x = s > 0 ? 0.41 + 0.34 * illustrate : -0.085
          forearm.rotation.x = s > 0 ? 1.27 - 0.51 * illustrate : 0.39
          forearm.rotation.z = s * 0.19
          continue
        }
        if (student > 2 && s > 0) {
          arm.rotation.z = 0.105
          arm.rotation.x = 0.21
          forearm.rotation.x = 1.84 + 0.099 * Math.sin(2.33 * t)
          forearm.rotation.z = -0.37
          continue
        }
        forearm.rotation.x = s > 0 && speaking ? 1.62 + 0.35 * Math.sin(t * 3.7) : 0.74
      }
    },
  }
}

export function makeHero(maps: Surfaces) {
  const root = new T.Group()
  const pelvis = group(root, 0, 0.95)
  const torso = group(pelvis, 0, 0.08)
  const head = group(torso, 0, 0.57)
  const weave = clothMap()
  const mat = (color: number, metalness = 0.3, roughness = 0.48) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide })
  const suit = mat(0x101724, 0.19, 0.66),
    shell = mat(0x283b4c, 0.48, 0.32),
    trim = mat(0x7192a4, 0.62, 0.35)
  suit.bumpMap = weave
  suit.bumpScale = 0.0011
  suit.roughnessMap = weave
  const dark = mat(0x090f19, 0.24, 0.41),
    visor = mat(0x081d22, 0.65, 0.19),
    fabric = mat(0x129693, 0.2, 0.7)
  const neon = new T.MeshBasicMaterial({ color: 0x2cfbe5, side: T.DoubleSide })
  const mats = [suit, shell, trim, dark, visor, fabric, neon]
  // Helmet, inset visor and audio receivers
  loft(head, shell, [
    [-0.035, 0.06, 0.08, -0.026],
    [0, 0.095, 0.123, -0.027],
    [0.08, 0.123, 0.148, -0.009],
    [0.15, 0.129, 0.146, 0.006],
    [0.205, 0.113, 0.129, 0.014],
    [0.245, 0.084, 0.096, 0.015],
    [0.265, 0.04, 0.05, 0.014],
    [0.269, 0, 0],
  ])
  loft(head, dark, [
    [0.002, 0.083, 0.128, -0.026],
    [0.063, 0.12, 0.152, -0.015],
    [0.078, 0.124, 0.153, -0.012],
  ])
  ell(head, visor, 0, 0.114, -0.057, 0.131, 0.078, 0.125)
  for (const s of [-1, 1]) {
    line(
      head,
      neon,
      [
        [0.134 * s, 0.144, -0.015],
        [0.121 * s, 0.139, -0.114],
        [0.073 * s, 0.113, -0.162],
        [0.009 * s, 0.102, -0.18],
      ],
      0.008,
    )
    line(
      head,
      dark,
      [
        [0.079 * s, 0.009, 0.047],
        [0.095 * s, 0.108, 0.107],
        [0.082 * s, 0.201, 0.107],
        [0.07 * s, 0.245, 0.036],
        [0.062 * s, 0.231, -0.067],
      ],
      0.004,
    )
    ell(head, dark, 0.121 * s, 0.086, 0.014, 0.021, 0.054, 0.046)
    ell(head, trim, 0.135 * s, 0.086, 0.014, 0.01, 0.039, 0.032)
    ell(head, shell, 0.142 * s, 0.086, 0.014, 0.008, 0.031, 0.028)
    line(
      head,
      neon,
      [
        [0.141 * s, 0.082, 0.031],
        [0.14 * s, 0.11, 0.029],
        [0.131 * s, 0.139, 0.024],
      ],
      0.005,
    )
    line(
      head,
      trim,
      [
        [0.107 * s, 0.038, 0.069],
        [0.072 * s, 0.077, 0.119],
        [0.018 * s, 0.08, 0.151],
      ],
      0.004,
    )
  }
  loft(torso, dark, [
    [0.395, 0.172, 0.115],
    [0.515, 0.093, 0.085],
    [0.65, 0.094, 0.094],
  ])
  loft(torso, suit, [
    [0, 0.14, 0.1],
    [0.11, 0.153, 0.11],
    [0.19, 0.17, 0.12],
    [0.33, 0.221, 0.134],
    [0.41, 0.235, 0.149],
    [0.47, 0.205, 0.131],
    [0.525, 0.136, 0.109],
    [0.54, 0.09, 0.08],
  ])
  const wings = group(torso)
  // Plates across the rib cage and a swept-wing emblem
  for (let s of [-1, 1]) {
    ell(torso, shell, s * 0.103, 0.386, -0.087, 0.129, 0.11, 0.079).rotation.z = -s * 0.15
    ell(torso, shell, s * 0.107, 0.39, 0.084, 0.125, 0.123, 0.057).rotation.z = -s * 0.34
    for (let i = 0; i < 4; i++) {
      const w = 0.145 + 0.013 * i,
        h = 0.068 + 0.054 * i
      line(
        torso,
        shell,
        [
          [s * 0.022, h, 0.104 + i * 0.009],
          [s * w * 0.75, h + 0.048, 0.083 + i * 0.008],
          [s * w, h + 0.065, 0.025],
          [s * w, h + 0.08, -0.046],
        ],
        0.016,
      )
      line(
        torso,
        dark,
        [
          [s * 0.02, h - 0.012, 0.108 + i * 0.009],
          [s * w * 0.73, h + 0.03, 0.09 + i * 0.008],
          [s * w, h + 0.048, 0.02],
        ],
        0.006,
      )
    }
    line(
      torso,
      trim,
      [
        [s * 0.021, 0.269, 0.139],
        [s * 0.101, 0.342, 0.141],
        [s * 0.223, 0.397, 0.081],
        [s * 0.226, 0.472, 0.029],
      ],
      0.011,
    )
    const wing = (coords: number[][]) =>
      patch(
        wings,
        neon,
        coords.map(([x, y, z]) => [x * s, y, z]),
      )
    wing([
      [0.006, 0.344, 0.161],
      [0.21, 0.463, 0.125],
      [0.227, 0.469, 0.103],
      [0.163, 0.389, 0.148],
      [0.006, 0.291, 0.158],
    ])
    wing([
      [0.019, 0.28, 0.153],
      [0.17, 0.37, 0.148],
      [0.121, 0.306, 0.148],
      [0.025, 0.24, 0.147],
    ])
    wing([
      [0.011, 0.234, 0.147],
      [0.076, 0.273, 0.146],
      [0.012, 0.171, 0.128],
    ])
    line(
      torso,
      neon,
      [
        [s * 0.23, 0.474, 0.079],
        [s * 0.18, 0.498, 0.094],
        [s * 0.08, 0.445, 0.142],
      ],
      0.005,
    )
    line(
      torso,
      neon,
      [
        [s * 0.01, 0.338, -0.175],
        [s * 0.098, 0.4, -0.171],
        [s * 0.21, 0.452, -0.105],
      ],
      0.012,
    )
  }
  for (let i = 0; i < 7; i++) {
    const y = 0.055 + i * 0.05
    ell(torso, dark, 0, y, 0.107 + i * 0.0055, 0.026, 0.027, 0.016)
    if (i > 1) ell(torso, neon, 0, y, 0.124 + i * 0.0055, 0.007, 0.016, 0.003)
  }
  loft(torso, fabric, [
    [0.47, 0.128, 0.123],
    [0.509, 0.159, 0.146],
    [0.56, 0.144, 0.138],
    [0.61, 0.123, 0.12],
    [0.619, 0.094, 0.1],
  ])
  for (let i = 0; i < 3; i++)
    line(
      torso,
      i === 2 ? neon : fabric,
      [
        [-0.135, 0.57 + i * 0.009, -0.04],
        [-0.134, 0.548 + i * 0.021, 0.069],
        [-0.08, 0.507 + i * 0.027, 0.135],
        [0.037, 0.519 + i * 0.028, 0.14],
        [0.135, 0.559 + i * 0.02, 0.046],
      ],
      i === 2 ? 0.005 : 0.014,
    )
  loft(pelvis, suit, [
    [-0.11, 0.104, 0.087],
    [-0.067, 0.169, 0.129],
    [0.024, 0.197, 0.132],
    [0.133, 0.158, 0.108],
  ])
  loft(pelvis, dark, [
    [0.058, 0.188, 0.135],
    [0.142, 0.171, 0.13],
  ])
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 7
    ell(
      pelvis,
      i % 2 ? shell : trim,
      0.184 * Math.sin(a),
      0.1,
      0.131 * Math.cos(a),
      0.041,
      0.032,
      0.02,
    ).rotation.y = a
  }
  const limbs = [-1, 1].map((s) => {
    const arm = group(torso, s * 0.217, 0.417)
    const forearm = group(arm, 0, -0.31)
    const thigh = group(pelvis, s * 0.107, 0)
    const shin = group(thigh, 0, -0.45)
    const foot = group(shin, 0, -0.418)
    loft(arm, suit, [
      [0.052, 0.05, 0.051],
      [0.004, 0.09, 0.095],
      [-0.079, 0.084, 0.085],
      [-0.17, 0.075, 0.083],
      [-0.227, 0.064, 0.07],
      [-0.308, 0.056, 0.056],
      [-0.335, 0.034, 0.046],
    ])
    loft(arm, shell, [
      [0.071, 0, 0],
      [0.057, 0.066, 0.072],
      [0.008, 0.1, 0.106],
      [-0.045, 0.103, 0.108],
      [-0.097, 0.087, 0.097],
    ])
    loft(arm, neon, [
      [-0.081, 0.095, 0.102],
      [-0.094, 0.091, 0.1],
    ])
    loft(arm, dark, [
      [-0.132, 0.081, 0.088],
      [-0.165, 0.078, 0.086],
    ])
    ell(arm, shell, 0.029 * s, -0.181, 0.038, 0.05, 0.071, 0.05)
    line(
      arm,
      trim,
      [
        [s * 0.07, 0.039, 0.029],
        [s * 0.09, -0.022, 0.052],
        [s * 0.073, -0.065, 0.068],
      ],
      0.005,
    )
    ell(forearm, dark, 0, -0.009, 0.004, 0.061, 0.065, 0.066)
    loft(forearm, shell, [
      [0.008, 0.049, 0.053],
      [-0.053, 0.074, 0.072],
      [-0.103, 0.07, 0.071],
      [-0.224, 0.047, 0.051],
      [-0.25, 0.046, 0.047],
    ])
    line(
      forearm,
      neon,
      [
        [s * 0.045, -0.045, 0.052],
        [s * 0.052, -0.112, 0.049],
        [s * 0.034, -0.2, 0.039],
      ],
      0.007,
    )
    loft(forearm, dark, [
      [-0.193, 0.056, 0.062],
      [-0.247, 0.051, 0.054],
      [-0.264, 0.046, 0.049],
    ])
    loft(forearm, trim, [
      [-0.21, 0.055, 0.062],
      [-0.222, 0.055, 0.062],
    ])
    ell(forearm, suit, 0, -0.303, 0, 0.047, 0.075, 0.062)
    for (let i = 0; i < 4; i++) {
      ell(forearm, dark, -s * 0.008, -0.353 + i * 0.002, 0.039 - i * 0.026, 0.033, 0.043, 0.015)
      ell(forearm, shell, s * 0.029, -0.323, 0.039 - i * 0.026, 0.012, 0.018, 0.014)
    }
    ell(forearm, dark, -s * 0.028, -0.303, -0.054, 0.024, 0.046, 0.022).rotation.z = s * 0.3
    loft(thigh, suit, [
      [0.064, 0.071, 0.071],
      [0.0, 0.094, 0.119, 0.007],
      [-0.081, 0.104, 0.133, 0.006],
      [-0.15, 0.108, 0.124],
      [-0.238, 0.099, 0.113, -0.007],
      [-0.375, 0.072, 0.08],
      [-0.448, 0.065, 0.072],
    ])
    ell(thigh, shell, 0.071 * s, -0.173, -0.02, 0.047, 0.16, 0.082)
    line(
      thigh,
      trim,
      [
        [s * 0.089, -0.072, 0.071],
        [s * 0.099, -0.205, 0.057],
        [s * 0.067, -0.316, 0.047],
      ],
      0.006,
    )
    line(
      thigh,
      neon,
      [
        [s * 0.082, -0.057, 0.086],
        [s * 0.093, -0.137, 0.073],
        [s * 0.092, -0.175, 0.065],
      ],
      0.006,
    )
    loft(thigh, dark, [
      [-0.291, 0.094, 0.109],
      [-0.337, 0.087, 0.096],
    ])
    ell(shin, dark, 0, 0, 0, 0.073, 0.079, 0.074)
    ell(shin, shell, 0, 0.002, -0.046, 0.078, 0.101, 0.059)
    loft(shin, suit, [
      [0.009, 0.064, 0.064],
      [-0.082, 0.077, 0.081, 0.014],
      [-0.154, 0.079, 0.084, 0.019],
      [-0.28, 0.056, 0.061, 0.009],
      [-0.44, 0.05, 0.057],
    ])
    loft(shin, shell, [
      [-0.068, 0.078, 0.081, 0.012],
      [-0.11, 0.082, 0.089, 0.013],
      [-0.19, 0.076, 0.081, 0.014],
      [-0.382, 0.056, 0.061],
    ])
    line(
      shin,
      trim,
      [
        [s * 0.066, -0.076, 0.053],
        [s * 0.061, -0.172, 0.067],
        [s * 0.03, -0.353, 0.052],
      ],
      0.007,
    )
    line(
      shin,
      neon,
      [
        [s * 0.035, -0.092, 0.098],
        [s * 0.01, -0.142, 0.105],
        [0, -0.24, 0.091],
      ],
      0.005,
    )
    loft(foot, dark, [
      [0.077, 0.058, 0.065],
      [0, 0.063, 0.09, -0.018],
      [-0.032, 0.069, 0.139, -0.056],
      [-0.076, 0.07, 0.144, -0.06],
      [-0.092, 0.068, 0.135, -0.061],
    ])
    loft(foot, shell, [
      [-0.043, 0.071, 0.147, -0.06],
      [-0.07, 0.072, 0.148, -0.061],
    ])
    for (const g of [arm, forearm, thigh, shin, foot]) bake(g)
    return { s, arm, forearm, thigh, shin, foot }
  })
  for (const g of [pelvis, torso, head]) bake(g)
  // A second set of tailored panels shares the original skeleton and animation clips.
  const armor: T.Mesh[] = [],
    knit: T.Group[] = []
  function layer(bone: T.Group) {
    armor.push(...bone.children.filter((obj): obj is T.Mesh => obj instanceof T.Mesh))
    const panel = group(bone)
    knit.push(panel)
    return panel
  }
  const mask = layer(head),
    chest = layer(torso),
    waist = layer(pelvis)
  const red = mat(0xc5121a, 0.09, 0.51),
    badge = mat(0xf3faff, 0.28, 0.32),
    ink = mat(0x320c19, 0.18, 0.55),
    lens = mat(0xfaffff, 0.18, 0.24)
  // Grazing fabric sheen and contact shading under the shoulder blades.
  for (const fabric of [red, suit])
    fabric.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      outgoingLight+=edge*(diffuseColor.rgb*.26+vec3(.024,.029,.04));
      #include <opaque_fragment>
    `,
      )
    }
  lens.emissive.setHex(0x8192a9)
  // Pearl compound lenses darken at the rim. Their catchlight tracks the view.
  lens.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      float glint=pow(max(0.,dot(normalize(vec3(-.28,.45,.84)),normal)),41.);
      outgoingLight*=mix(vec3(.18,.29,.43),vec3(1.),smoothstep(.1,.96,facing));
      outgoingLight+=vec3(.8,.92,1.)*glint;
      #include <opaque_fragment>
    `,
    )
  }
  red.bumpMap = weave
  red.bumpScale = 0.00053
  for (const surface of [suit, red]) {
    surface.normalMap = maps.knit
    surface.normalScale.setScalar(0.52)
    surface.roughnessMap = maps.fabricArm
    surface.roughness = 0.81
    surface.metalness = 0.035
  }
  badge.metalness = 0.54
  mats.push(red, badge, ink, lens)
  const dome: Ring[] = [
    [-0.037, 0.05, 0.062, -0.042],
    [-0.019, 0.076, 0.085, -0.033],
    [0.018, 0.088, 0.104, -0.022],
    [0.049, 0.093, 0.114, -0.026],
    [0.084, 0.105, 0.124, -0.012],
    [0.14, 0.11, 0.126, -0.006],
    [0.182, 0.101, 0.114],
    [0.213, 0.08, 0.093],
    [0.234, 0.048, 0.053],
    [0.242, 0, 0],
  ]
  loft(mask, red, dome, 56)
  mask.scale.set(0.87, 0.912, 0.929)
  // Interpolate the curved cross sections for the seams and raised emblem.
  function surface(rows: Ring[], y: number) {
    const i = Math.max(
      1,
      rows.findIndex((r) => r[0] >= y),
    )
    const [b, w, d, z = 0] = rows[i - 1],
      [e, r, s, v = 0] = rows[i],
      f = (y - b) / (e - b)
    return [w + f * (r - w), d + f * (s - d), z + f * (v - z)]
  }
  function point(a: number, y: number) {
    const [w, d, z] = surface(dome, y)
    return [(w + 0.0006) * Math.sin(a), y, z + (d + 0.0006) * Math.cos(a)]
  }
  for (let j = 0; j < 14; j++) {
    const a = (Math.PI * j) / 7
    line(
      mask,
      ink,
      dome.map(([y]) => point(a, y)),
      0.0013,
    )
    for (let i = 0; i < 6; i++) {
      const y = -0.01 + i * 0.044
      line(mask, ink, [point(a, y), point(a + Math.PI / 14, y - 0.008), point(a + Math.PI / 7, y)], 0.00115)
    }
  }
  for (const s of [-1, 1]) {
    for (const [m, k, offset] of [
      [dark, 1, 0],
      [lens, 0.75, 0.006],
    ] as const) {
      // Sweep the two lens rims over the curved surface of the mask.
      const eye = (x: number, y: number) => {
        const yy = 0.092 + (y - 0.092) * k
        const [w, d, z] = surface(dome, yy)
        const xx = 0.061 + (x - 0.061) * k
        return [s * xx, yy, z - d * Math.sqrt(Math.max(0, 1 - (xx / w) ** 2)) - 0.007 - offset]
      }
      const bounds = [
        [0.009, 0.079, 0.084],
        [0.024, 0.052, 0.093],
        [0.043, 0.039, 0.103],
        [0.061, 0.038, 0.116],
        [0.078, 0.052, 0.133],
        [0.091, 0.082, 0.15],
        [0.099, 0.156, 0.161],
      ]
      for (let j = 1; j < bounds.length; j++) {
        const [x, l, h] = bounds[j - 1],
          [xx, ll, hh] = bounds[j]
        patch(mask, m, [eye(x, l), eye(xx, ll), eye(xx, hh), eye(x, h)])
      }
    }
  }
  const rib: Ring[] = [
    [-0.092, 0.145, 0.108],
    [-0.028, 0.147, 0.102],
    [0.05, 0.132, 0.096],
    [0.086, 0.139, 0.102],
    [0.12, 0.146, 0.108],
    [0.15, 0.149, 0.105],
    [0.184, 0.16, 0.112],
    [0.219, 0.17, 0.119],
    [0.248, 0.185, 0.124],
    [0.269, 0.196, 0.126],
    [0.293, 0.203, 0.132],
    [0.323, 0.211, 0.143],
    [0.345, 0.215, 0.144],
    [0.378, 0.218, 0.141],
    [0.412, 0.211, 0.121],
    [0.467, 0.202, 0.096],
    [0.503, 0.146, 0.09],
    [0.525, 0.069, 0.067],
  ]
  const anatomical = loft(chest, suit, rib, 68)
  // Apply the same fitted surface to the torso, seams, badge and web strands.
  function physique(x: number, y: number, z: number) {
    const gauss = (v: number) => Math.exp(-v * v)
    const l = Math.abs(x)
    const upper = gauss((y - 0.371) / 0.159)
    const chestRise = gauss((l - 0.095) / 0.067) * gauss((y - 0.365) / 0.062)
    const back = gauss((l - 0.105) / 0.059) * gauss((y - 0.366) / 0.111)
    const lat = gauss((l - 0.149) / 0.052) * gauss((y - 0.287) / 0.107)
    const ab =
      gauss((l - 0.042) / 0.044) * gauss((y - 0.184) / 0.115) * (0.7 + 0.3 * Math.cos((y - 0.181) * 83))
    const ribs = gauss((l - 0.105) / 0.035) * gauss((y - 0.242) / 0.069) * Math.cos(y * 102 + l * 53)
    const blade = gauss((y - 0.28 - l * 0.83) / 0.025) * gauss((l - 0.115) / 0.069)
    const relief =
      z < 0
        ? 0.038 * chestRise + 0.018 * ab + 0.003 * ribs
        : 0.027 * back + 0.022 * lat + 0.008 * blade - 0.014 * upper * gauss(x / 0.026)
    return [
      x * (1 + 0.116 * upper + 0.061 * lat - 0.064 * gauss((y - 0.106) / 0.086)),
      y,
      z * (1 + 0.055 * upper) + Math.sign(z) * relief * Math.min(1, Math.abs(z) * 12),
    ]
  }
  const back = anatomical.geometry.attributes.position
  for (let i = 0; i < back.count; i++) {
    const [x, y, z] = physique(back.getX(i), back.getY(i), back.getZ(i))
    back.setXYZ(i, x, y, z)
  }
  anatomical.geometry.computeVertexNormals()
  for (const side of [-1, 1]) {
    line(
      chest,
      suit,
      [
        [0.131 * side, 0.069, 0.045],
        [0.144 * side, 0.192, 0.062],
        [0.171 * side, 0.284, 0.062],
        [0.193 * side, 0.401, 0.056],
      ],
      0.0055,
    )
    line(
      chest,
      red,
      [
        [0.047 * side, 0.521, 0.064],
        [0.121 * side, 0.494, 0.074],
        [0.176 * side, 0.469, 0.063],
        [0.219 * side, 0.438, 0.051],
      ],
      0.014,
    )
  }

  loft(chest, red, [
    [0.409, 0.239, 0.14],
    [0.453, 0.232, 0.127],
    [0.49, 0.192, 0.11],
    [0.529, 0.081, 0.08],
    [0.612, 0.071, 0.067],
  ])
  loft(chest, red, [
    [-0.026, 0.151, 0.109],
    [0.025, 0.141, 0.104],
    [0.047, 0.136, 0.101],
  ])
  // A tapered pelvic girdle follows the waist seam and meets the thigh roots.
  loft(
    waist,
    suit,
    [
      [-0.12, 0.052, 0.066, 0.004],
      [-0.094, 0.128, 0.102, 0.013],
      [-0.057, 0.159, 0.121, 0.017],
      [-0.012, 0.172, 0.128, 0.012],
      [0.036, 0.162, 0.112, 0.006],
      [0.067, 0.149, 0.101],
      [0.086, 0.134, 0.093],
    ],
    46,
  )
  const legacy = group(torso)
  for (const side of [-1, 1]) {
    const body = (x: number, y: number, extra = 0.006) => {
      const [w, d] = surface(rib, y)
      return physique(x, y, side * (d * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)) + extra))
    }
    // Double-stitched side panels turn in under the shoulder blades.
    for (const sign of [-1, 1]) {
      for (const [offset, thread] of [
        [0, ink],
        [0.038, red],
      ] as const) {
        line(
          chest,
          thread,
          rib.slice(1, -1).map(([y, w]) => {
            const f = 0.738 + offset + (side === 1 ? 0.089 * Math.cos(12 * y + 0.12) : 0)
            return body(sign * f * w, y, 0.0036)
          }),
          offset ? 0.0021 : 0.00265,
        )
      }
      if (side === 1)
        for (let n = 0; n < 3; n++) {
          const y = 0.125 + n * 0.022
          line(
            chest,
            ink,
            Array.from({ length: 7 }, (_, i) => {
              const h = y + 0.0038 * i
              return body(sign * (0.56 + i * 0.034) * surface(rib, h)[0], h, 0.0035)
            }),
            0.00138,
          )
        }
    }
    if (side === -1)
      for (let i = 0; i < rib.length - 2; i++) {
        const y = rib[i][0],
          h = rib[i + 1][0],
          x = rib[i][1] * 0.74,
          z = rib[i + 1][1] * 0.74
        for (let j = -5; j < 5; j++)
          patch(chest, red, [
            body((x * j) / 5, y, 0.002),
            body((x * (j + 1)) / 5, y, 0.002),
            body((z * (j + 1)) / 5, h, 0.002),
            body((z * j) / 5, h, 0.002),
          ])
      }
    if (side === -1)
      for (let k = 1; k < 8; k++) {
        const y = k * 0.05 + 0.03
        line(
          chest,
          ink,
          Array.from({ length: 15 }, (_, j) => {
            const f = (j - 7) / 7
            return body(f * surface(rib, y)[0] * 0.72, y + 0.013 * Math.abs(f), 0.004)
          }),
          0.0016,
        )
      }
    for (const s of [-1, 1]) {
      const leg = (pts: number[][]) => {
        for (let j = 1; j < pts.length; j++) {
          const [x, y, r] = pts[j - 1],
            [a, b, t] = pts[j]
          // Subdivide the insignia on the curved scapula instead of cutting through the suit.
          const edge = (u: number, k: number) =>
            body(s * (x + (a - x) * u + k * (r + (t - r) * u)), y + (b - y) * u, 0.012)
          for (let n = 0; n < 5; n++)
            patch(legacy, badge, [
              edge(n / 5, -1),
              edge(n / 5, 1),
              edge((n + 1) / 5, 1),
              edge((n + 1) / 5, -1),
            ])
        }
      }
      leg([
        [0.018, 0.35, 0.013],
        [0.066, 0.391, 0.012],
        [0.118, 0.45, 0.009],
        [0.158, 0.47, 0.001],
      ])
      leg([
        [0.019, 0.324, 0.013],
        [0.109, 0.384, 0.015],
        [0.162, 0.393, 0.011],
        [0.2, 0.427, 0.001],
      ])
      leg([
        [0.015, 0.31, 0.016],
        [0.089, 0.278, 0.013],
        [0.151, 0.23, 0.012],
        [0.124, 0.142, 0.008],
        [0.102, 0.072, 0.0005],
      ])
      leg([
        [0.018, 0.295, 0.014],
        [0.075, 0.237, 0.014],
        [0.089, 0.176, 0.011],
        [0.071, 0.092, 0.007],
        [0.052, 0.048, 0.0008],
      ])
    }
    ell(legacy, badge, 0, 0.32, side * 0.145, 0.036, 0.053, 0.011)
    ell(legacy, badge, 0, 0.368, side * 0.141, 0.021, 0.025, 0.013)
    patch(legacy, badge, [body(-0.032, 0.305, 0.016), body(0.032, 0.305, 0.016), body(0, 0.205, 0.013)])
  }
  bake(legacy)
  const everyday = clothes(maps, head, torso, pelvis, limbs)
  const peterFace = everyday[0].children.find(
    (o) => o instanceof T.Mesh && o.material?.map === maps.skinMat.map,
  ) as T.Mesh
  if (peterFace) {
    const geo = peterFace.geometry,
      pos = geo.attributes.position
    const speech = pos.clone()
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i)
      const f = T.MathUtils.smoothstep(-z, 0.026, 0.071)
      const chin = 1 - T.MathUtils.smoothstep(y, 0.031, 0.06)
      const mouth = Math.exp(-(((y - 0.042) / 0.011) ** 2 + (x / 0.02) ** 2))
      speech.setXYZ(
        i,
        x * (1 - 0.04 * mouth * f),
        y - 0.007 * chin * f,
        z + 0.002 * f * chin - 0.001 * mouth * f,
      )
    }
    geo.morphAttributes.position = [speech, ...features(pos, -1)]
    peterFace.updateMorphTargets()
    peterFace.morphTargetInfluences?.splice(0, 6, 0, 0.39, 0.18, -0.32, -0.27, 0.22)
  }
  const bag = everyday[1].getObjectByName('satchel')!
  const civilianFace = assignPortrait(peterFace.material as T.MeshStandardMaterial, maps.atlas, 1)
  civilianFace.select(6)
  for (const l of limbs) {
    const { s } = l,
      a = layer(l.arm),
      f = layer(l.forearm),
      u = layer(l.thigh),
      b = layer(l.shin),
      shoe = layer(l.foot)
    a.scale.set(0.906, 1, 0.895)
    f.scale.set(0.954, 1, 0.966)
    u.scale.set(0.961, 1, 0.954)
    b.scale.set(0.933, 1, 0.922)
    // Continuous, asymmetric profiles let the fabric follow the underlying muscle
    // rather than overlapping separate surfaces at the triceps and deltoid.
    const shoulder: Ring[] = [
      [0.088, 0.007, 0.009, 0, -0.038 * s],
      [0.082, 0.042, 0.043, 0.002, -0.031 * s],
      [0.065, 0.074, 0.077, 0.004, -0.023 * s],
      [0.038, 0.095, 0.095, 0.005, -0.015 * s],
      [0.006, 0.101, 0.104, 0.003, -0.009 * s],
      [-0.029, 0.098, 0.104, 0.003, -0.004 * s],
      [-0.065, 0.09, 0.099, 0.002, 0],
      [-0.085, 0.085, 0.095, 0.001, 0.003 * s],
    ]
    const upper: Ring[] = [
      shoulder[7],
      [-0.106, 0.081, 0.095, 0, 0.005 * s],
      [-0.139, 0.078, 0.099, -0.003, 0.008 * s],
      [-0.167, 0.077, 0.099, -0.007, 0.009 * s],
      [-0.195, 0.071, 0.096, -0.003, 0.009 * s],
      [-0.236, 0.063, 0.079, 0.002, 0.007 * s],
      [-0.258, 0.055, 0.069, 0.006, 0.004 * s],
      [-0.28, 0.051, 0.061, 0.008],
      [-0.304, 0.053, 0.057, 0.008],
      [-0.327, 0.046, 0.047, 0.007],
      [-0.348, 0.013, 0.019, 0.007],
    ]
    const sleeve: Ring[] = [
      [0.025, 0.043, 0.044, 0.004],
      [0.005, 0.054, 0.059, 0.002],
      [-0.024, 0.06, 0.065],
      [-0.065, 0.067, 0.072, -0.002],
      [-0.09, 0.065, 0.07, -0.003],
      [-0.13, 0.059, 0.062, -0.003],
      [-0.175, 0.049, 0.054, -0.002],
      [-0.225, 0.041, 0.045],
      [-0.264, 0.036, 0.039],
      [-0.29, 0.035, 0.037],
    ]
    // Fit raised web strands to the exact radii at each seam.
    function panel(bone: T.Group, rows: Ring[], count: number) {
      loft(bone, red, rows, 36)
      const at = ([y, w, d, z = 0, x = 0]: Ring, t: number) => [
        x + (w + 0.0009) * Math.sin(t),
        y,
        z + (d + 0.0009) * Math.cos(t),
      ]
      for (let j = 0; j < count; j++)
        line(
          bone,
          ink,
          rows.map((r) => at(r, (j * 2 * Math.PI) / count)),
          0.00127,
        )
      for (let i = 2; i < rows.length; i += 2)
        line(
          bone,
          ink,
          Array.from({ length: 37 }, (_, j) => {
            const p = at(rows[i], (j * Math.PI) / 18)
            p[1] += 0.003 * Math.cos((j * Math.PI * count) / 18)
            return p
          }),
          0.00128,
        )
    }
    panel(a, shoulder, 9)
    panel(f, sleeve, 6)
    const muscle = loft(a, suit, upper, 36)
    const skin = muscle.geometry.attributes.position
    for (let i = 0; i < skin.count; i++) {
      const y = skin.getY(i),
        x = skin.getX(i) * s,
        z = skin.getZ(i)
      const taper = Math.exp(-(((y + 0.169) / 0.063) ** 2))
      const channel = Math.exp(-(((x - 0.038) / 0.026) ** 2))
      skin.setZ(i, z * (1 + taper * (0.095 - 0.185 * channel)))
    }
    muscle.geometry.computeVertexNormals()
    for (const k of [-1, 1]) {
      line(
        a,
        red,
        upper.slice(0, 9).map(([y, w, d, z = 0, x = 0]) => [x + s * w * 0.94, y, z + k * d * 0.34]),
        0.004,
      )
    }
    // Raised wrist cuff and web outlet on the inside of the glove.
    for (const [y, w] of [
      [-0.267, 0.037],
      [-0.286, 0.0358],
    ]) {
      const edge = mesh(f, new T.TorusGeometry(w, 0.0034, 6, 28), ink, 0, y)
      edge.rotation.x = Math.PI / 2
      edge.scale.y = 1.084
    }
    mesh(f, new RoundedBoxGeometry(0.016, 0.042, 0.045, 1, 0.007), ink, -s * 0.035, -0.273, -0.003)
    ell(f, badge, -s * 0.044, -0.271, -0.003, 0.005, 0.011, 0.011)
    ell(f, red, 0, -0.317, 0, 0.042, 0.069, 0.056)
    for (let k = 0; k < 4; k++) ell(f, red, 0.006 * s, -0.373, -0.032 + k * 0.022, 0.017, 0.042, 0.014)
    ell(f, red, -0.023 * s, -0.329, -0.045, 0.023, 0.048, 0.024).rotation.x = 0.4
    const quadriceps: Ring[] = [
      [0.069, 0.057, 0.065, 0.008, -s * 0.022],
      [0.041, 0.084, 0.09, 0.014, -s * 0.019],
      [0.01, 0.095, 0.112, 0.014, -s * 0.011],
      [-0.048, 0.105, 0.123, 0.011, -s * 0.004],
      [-0.109, 0.106, 0.123, 0.002],
      [-0.163, 0.105, 0.122, -0.003, 0.003 * s],
      [-0.212, 0.101, 0.117, -0.006, 0.005 * s],
      [-0.266, 0.092, 0.104, -0.005, 0.005 * s],
      [-0.323, 0.083, 0.09, -0.003, 0.002 * s],
      [-0.371, 0.077, 0.079],
      [-0.406, 0.067, 0.073],
      [-0.45, 0.058, 0.062],
    ]
    const legs = loft(u, suit, quadriceps, 40)
    const points = legs.geometry.attributes.position
    for (let j = 0; j < points.count; j++) {
      const y = points.getY(j),
        x = points.getX(j) * s,
        z = points.getZ(j)
      const flex = Math.exp(-(((y + 0.226) / 0.145) ** 2))
      const tendon = Math.exp(-(((x - 0.033) / 0.019) ** 2))
      points.setZ(
        j,
        z + Math.sign(z) * flex * (0.006 * Math.sin(x * 60) - 0.004 * tendon) * Math.min(1, Math.abs(z) * 13),
      )
    }
    legs.geometry.computeVertexNormals()
    for (const offset of [-1, 1]) {
      line(
        u,
        ink,
        quadriceps.slice(1).map(([y, w, d, z = 0, x = 0]) => {
          const a = 0.57 + Math.sin(13 * y) * 0.162
          return [x + s * (w + 0.003) * Math.cos(a), y, z + offset * (d + 0.002) * Math.sin(a)]
        }),
        0.00186,
      )
    }
    line(
      u,
      suit,
      quadriceps.slice(1).map(([y, w, d, z = 0, x = 0]) => [x + s * w * 0.842, y, z + d * 0.54]),
      0.003,
    )
    ell(b, suit, 0, 0, 0, 0.065, 0.078, 0.068)
    loft(b, suit, [
      [0, 0.062, 0.066],
      [-0.053, 0.069, 0.072, 0.007],
      [-0.101, 0.077, 0.083, 0.015],
      [-0.141, 0.078, 0.086, 0.018],
      [-0.18, 0.075, 0.079, 0.013],
      [-0.269, 0.057, 0.061],
      [-0.414, 0.044, 0.047],
    ])
    panel(
      b,
      [
        [-0.17, 0.078, 0.086, 0.014],
        [-0.204, 0.072, 0.079, 0.009],
        [-0.243, 0.064, 0.07, 0.003],
        [-0.28, 0.058, 0.063, 0.002],
        [-0.32, 0.054, 0.059],
        [-0.36, 0.05, 0.055],
        [-0.391, 0.047, 0.053],
        [-0.426, 0.048, 0.054],
      ],
      7,
    )
    line(
      b,
      red,
      [
        [s * 0.057, -0.226, 0],
        [s * 0.079, -0.117, 0.012],
        [s * 0.058, -0.048, 0.026],
      ],
      0.013,
    )
    // Sculpt the instep, the heel and a flexible, grooved outsole.
    loft(
      shoe,
      red,
      [
        [0.032, 0.044, 0.051, 0.004],
        [0.011, 0.051, 0.073, -0.012],
        [-0.013, 0.055, 0.102, -0.038],
        [-0.034, 0.063, 0.131, -0.062],
        [-0.056, 0.064, 0.134, -0.062],
        [-0.069, 0.059, 0.129, -0.062],
      ],
      36,
    )
    const rubber = new T.MeshStandardMaterial({ color: 0x170f16, roughness: 0.76 })
    for (const [z, w, d] of [
      [0.018, 0.053, 0.056],
      [-0.111, 0.063, 0.082],
    ]) {
      ell(shoe, rubber, 0, -0.069, z, w, 0.016, d)
      for (let k = -2; k <= 2; k++) {
        const dz = d * k * 0.29,
          span = w * 0.62 * (1 - 0.073 * k * k)
        line(
          shoe,
          k === 0 ? red : ink,
          [
            [-span, -0.082, z + dz],
            [0, -0.086, z + dz - 0.014],
            [span, -0.082, z + dz],
          ],
          0.0044,
        )
      }
    }
    ell(shoe, ink, 0, -0.065, -0.057, 0.045, 0.014, 0.057)
    for (let k = 0; k < 3; k++)
      line(
        shoe,
        ink,
        [
          [s * 0.052, -0.063, -0.145 + k * 0.031],
          [s * 0.062, -0.043, -0.13 + k * 0.031],
          [s * 0.049, -0.012, -0.118 + k * 0.031],
        ],
        0.0018,
      )
  }
  const classic = referenceSuit(maps, pelvis, torso, head, limbs, lens)
  mats.push(...classic.mats)
  knit.forEach(bake)
  for (const part of knit) tailor(part, part === chest, [suit, red], true)
  // Reuse a shaded knit for the feet during the apartment scenes.
  const socks = limbs.map(({ foot }) =>
    ell(
      foot,
      new T.MeshStandardMaterial({ color: 0x434b55, normalMap: maps.knit }),
      0,
      -0.015,
      -0.045,
      0.058,
      0.067,
      0.123,
    ),
  )

  let web = false,
    plain = false
  // Flux wears an induction pack with two rotating half-rings and finned ear guards.
  const pack = group(torso, 0, 0.335, 0.143)
  const guards = group(head)
  ell(pack, dark, 0, 0, 0, 0.144, 0.167, 0.063)
  ell(pack, trim, 0, 0, 0.034, 0.131, 0.132, 0.046)
  ell(pack, shell, 0, 0, 0.057, 0.119, 0.119, 0.036)
  const rotors = group(pack, 0, 0, 0.083)
  for (const s of [-1, 1]) {
    const coil = mesh(rotors, new T.TorusGeometry(0.105, 0.008, 6, 32, 2.48), neon)
    coil.rotation.z = s * Math.PI * 0.5
    line(
      pack,
      trim,
      [
        [s * 0.098, 0.083, 0],
        [s * 0.15, 0.125, -0.035],
        [s * 0.22, 0.08, -0.052],
      ],
      0.016,
    )
    line(
      pack,
      neon,
      [
        [s * 0.119, 0.064, 0.009],
        [s * 0.165, 0.105, -0.018],
        [s * 0.212, 0.067, -0.029],
      ],
      0.006,
    )
    ell(guards, shell, s * 0.151, 0.11, 0.012, 0.022, 0.074, 0.074)
    ell(guards, neon, s * 0.165, 0.11, 0.012, 0.015, 0.052, 0.052)
    ell(guards, dark, s * 0.171, 0.11, 0.012, 0.012, 0.039, 0.038)
    patch(guards, shell, [
      [s * 0.152, 0.11, 0.04],
      [s * 0.144, 0.169, 0.016],
      [s * 0.112, 0.284, 0.166],
      [s * 0.121, 0.164, 0.109],
    ])
    line(
      guards,
      neon,
      [
        [s * 0.145, 0.159, 0.041],
        [s * 0.118, 0.259, 0.14],
      ],
      0.005,
    )
  }
  patch(pack, neon, [
    [0.032, 0.089, 0.094],
    [-0.061, -0.008, 0.094],
    [0.007, -0.008, 0.094],
  ])
  patch(pack, neon, [
    [-0.032, -0.087, 0.094],
    [0.061, 0.02, 0.094],
    [-0.006, 0.02, 0.094],
  ])
  bake(wings)
  bake(pack)
  bake(guards)
  bake(rotors)
  const tails = group(torso)
  const scarves = [0, 1].map((i) => {
    const geo = new T.PlaneGeometry(1, 1, 24, 5)
    const cloth = mesh(tails, geo, fabric)
    cloth.frustumCulled = false
    const seam = mesh(tails, new T.PlaneGeometry(1, 1, 24, 1), neon)
    seam.frustumCulled = false
    return (t: number, speed: number) => {
      for (const [part, n] of [
        [cloth, 5],
        [seam, 1],
      ] as const) {
        const attr = part.geometry.attributes.position
        for (let j = 0; j <= n; j++)
          for (let k = 0; k <= 24; k++) {
            const f = k / 24,
              a = (n === 5 ? j / 5 : 0.78 + j * 0.047) - 0.5
            const u = f * (i ? 0.75 : 1.05) - Math.abs(a) * 0.083 * f
            const twist = Math.sin(t * 3 - 7 * u + i) * 0.82
            attr.setXYZ(
              j * 25 + k,
              -0.11 - u * (0.77 - speed * 0.32),
              0.547 +
                a * 0.119 * Math.cos(twist) +
                u * (0.09 - 0.28 * i + 0.11 * Math.cos(5 * u - t * 3 + i) + speed * 0.24) -
                u * u * 0.18,
              0.092 +
                (0.35 + speed * 0.55) * u +
                0.08 * Math.sin(u * 8 - 3 * t) * u +
                a * 0.095 * twist +
                (n === 1 ? 0.003 : 0),
            )
          }
        attr.needsUpdate = true
        if (n === 5) part.geometry.computeVertexNormals()
      }
    }
  })
  const strands = Array.from({ length: 6 }, (_, i) => {
    const tube = mesh(torso, new T.PlaneGeometry(1, 1, 18, 1), i % 2 ? fabric : neon)
    tube.frustumCulled = false
    return tube
  })
  // The flight surfaces and articulated outriggers follow the rib cage.
  const foils = group(torso)
  const laminate = new T.MeshStandardMaterial({
    color: 0x193549,
    metalness: 0.52,
    roughness: 0.32,
    side: T.DoubleSide,
  })
  const webbing = new T.MeshBasicMaterial({
    color: 0x46dccc,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.43,
  })
  const shoulders = [-1, 1].map((s) => {
    const panel = group(foils, s * 0.14, 0.4, 0.119)
    const leading = [0, 0, 0],
      tip = [s * 1.82, -0.32, 0.06],
      keel = [0, -0.97, 0.018]
    const scallops = [
      [s * 1.12, -0.385, 0.025],
      [s * 1.07, -0.65, 0.052],
      [s * 0.63, -0.59, 0.025],
      [s * 0.47, -0.86, 0.025],
      [s * 0.27, -0.75, 0.041],
      keel,
    ]
    let prev = tip
    for (const [i, p] of scallops.entries()) {
      patch(panel, i % 2 ? webbing : laminate, [leading, prev, p])
      line(panel, neon, [prev, p], 0.009)
      if (i % 2) line(panel, trim, [leading, p], 0.013)
      prev = p
    }
    line(panel, shell, [leading, [s * 0.71, -0.059, 0.04], tip], 0.038)
    line(panel, neon, [[0, 0, 0.036], [s * 0.71, -0.054, 0.078], tip], 0.013)
    bake(panel)
    return panel
  })
  const pinions = group(torso, 0, 0.31, 0.12)
  const spars = [-1, 1].flatMap((s) =>
    [-1, 1].map((y) => {
      const limb = group(pinions, s * 0.094, y * 0.075)
      const elbow = group(limb, 0, 0.89)
      const claw = group(elbow, 0, 0.84)
      for (const segment of [limb, elbow]) {
        loft(segment, shell, [
          [0, 0.105, 0.106],
          [0.31, 0.068, 0.07],
          [0.74, 0.055, 0.053],
          [0.85, 0.084, 0.082],
        ])
        line(
          segment,
          neon,
          [
            [0, 0.06, 0.106],
            [0, 0.39, 0.069],
            [0, 0.791, 0.071],
          ],
          0.014,
        )
        ell(segment, trim, 0, 0, 0, 0.12, 0.12, 0.12)
        bake(segment)
      }
      loft(claw, trim, [
        [0, 0.08, 0.11],
        [0.21, 0.11, 0.11],
        [0.62, 0.012, 0.014, -0.17],
      ])
      line(
        claw,
        neon,
        [
          [0, 0.07, 0.11],
          [0, 0.22, 0.114],
          [0, 0.6, -0.142],
        ],
        0.018,
      )
      bake(claw)
      return { limb, elbow, claw, s, y }
    }),
  )
  let soak = 0,
    lastPose = 0
  function actionPose(g: Game) {
    const wet = g.rain && !g.inside && !g.story.modal
    soak = T.MathUtils.damp(
      soak,
      wet ? 1 : 0,
      wet ? 1.7 : 0.67,
      Math.max(0, Math.min(0.1, g.time - lastPose)),
    )
    lastPose = g.time
    const t = g.time,
      f = g.flight,
      c = g.fight
    const v = Math.hypot(g.v.x, g.v.z)
    const prelude = g.story.modal === 'title' || g.story.modal === 'modes'
    const grip = prelude ? T.MathUtils.smoothstep(g.filmTime - hold, 4.88, 5.34) : g.anchor ? 1 : 0
    classic.pose(
      grip,
      prelude ? T.MathUtils.smoothstep(g.filmTime - hold, 4.1, 4.78) : Math.min(1, g.cast * 4),
      v,
      soak,
    )
    for (const [i, sock] of socks.entries()) {
      sock.visible = plain && g.inside && ['bedroom', 'flat'].includes(g.story.life.zone)
      everyday[7 + i * 5].visible = plain && !sock.visible
    }
    if (plain) {
      const talking = g.story.modal === 'scene' && g.story.dialogue[g.story.line]?.startsWith('Peter')
      if (peterFace?.morphTargetInfluences)
        peterFace.morphTargetInfluences[0] = talking ? Math.max(0, g.speech) : 0
      bag.visible = !g.inside || g.story.life.zone === 'lab' || g.story.life.zone === 'stairs'
      const eyes = gaze(t, 6)
      const blink = g.story.modal === 'report' && g.story.life.morning ? 0 : eyes.open
      civilianFace.eyes.set(blink, eyes.drift)
    }
    const glide = f.gliding && !g.onWall
    foils.visible = glide
    pinions.visible = c.pinions > 0
    tails.visible = g.hero === 0 && !glide && !web && !plain
    if (glide) {
      webbing.color.copy(neon.color)
      shoulders.forEach((p, i) => (p.rotation.y = (i ? 1 : -1) * (0.21 + Math.sin(t * 4) * 0.055)))
    }
    if (pinions.visible) {
      const u = 1 - c.pinions / 1.1
      pinions.scale.setScalar(Math.min(1, (1 - u) * 5, u * 11))
      for (const { limb, elbow, claw, s, y } of spars) {
        limb.rotation.z = -s * (Math.PI * 0.5 - y * 0.68)
        limb.rotation.x = 0.41 * Math.sin(t * 8 + y)
        elbow.rotation.x = -1.41 + 0.65 * Math.cos(u * 8 + s)
        claw.rotation.x = -0.57
      }
    }
    const angle = f.trick ? (1 - f.trick / 0.56) * Math.PI * 2 : 0
    const action = c.attack ? Math.sin((Math.PI * c.elapsed) / c.duration) : 0
    const phase = c.attack ? c.elapsed / c.duration : 0
    pelvis.rotation.set(0, 0, 0)
    if (g.inside && g.story.modal === 'scene') head.rotation.y = -0.068
    if (g.grounded && !c.dodge && !c.attack && g.story.modal !== 'title') {
      const stride = g.stride,
        walk = Math.min(1, v / 1.6),
        run = T.MathUtils.smoothstep(v, 2.45, 9)
      const load = Math.sin(g.landing * Math.PI)
      const sway = strideSample(stride, v).swing
      pelvis.position.y =
        0.94 -
        (plain ? 0 : 0.017) * (1 - walk) -
        0.039 * walk -
        0.028 * run -
        0.021 * walk * Math.cos(2 * stride - 0.46) -
        0.172 * load
      const idle = (1 - walk) * (1 - load)
      const breath = idle * Math.sin(t * 2.42)
      pelvis.rotation.y = -0.093 * sway + idle * (plain ? 0.073 : 0.104)
      pelvis.rotation.z = -0.065 * g.steer * walk + 0.024 * walk * Math.sin(stride)
      torso.rotation.set(
        -0.036 - 0.204 * run - 0.28 * load + 0.012 * breath - (plain ? 0 : 0.087) * idle,
        0.021 + 0.19 * sway - idle * (plain ? 0.11 : 0.216),
        -0.025 * Math.sin(stride) * walk,
      )
      head.rotation.y = -0.03 - 0.083 * sway + 0.028 * Math.cos(t * 1.33)
      head.rotation.z = -pelvis.rotation.z * 0.57
      const listening = g.story.voice !== 0
      head.rotation.x =
        0.055 +
        0.19 * run +
        0.23 * load +
        (listening ? -0.15 + 0.023 * Math.sin(t * 1.8) : 0.014 * Math.sin(t))
      if (g.story.modal === 'scene') {
        torso.rotation.y += 0.078 * Math.cos(t * 0.92)
        head.rotation.z = listening ? -0.09 : 0.03 * Math.sin(t * 0.74)
        head.rotation.y += 0.12 * Math.sin(t * 1.25)
      }
      for (const { s, arm, forearm, thigh, shin, foot } of limbs) {
        const cycle = stride + (s < 0 ? Math.PI : 0)
        const { reach, lift, roll, swing } = strideSample(cycle, v)
        const z = reach + s * (plain ? 0.068 : 0.137) * (1 - walk)
        const height = pelvis.position.y - 0.086 - lift
        const span = Math.min(0.868, Math.hypot(height, z))
        const knee = Math.acos(
          T.MathUtils.clamp((span * span - 0.45 ** 2 - 0.418 ** 2) / (2 * 0.45 * 0.418), -1, 1),
        )
        thigh.rotation.x =
          Math.atan2(z, height) + Math.atan2(0.418 * Math.sin(knee), 0.45 + 0.418 * Math.cos(knee))
        thigh.rotation.z = s * (0.09 - 0.128 * walk + 0.113 * load)
        shin.rotation.x = -knee
        foot.rotation.x = knee - thigh.rotation.x - roll
        foot.rotation.z = -thigh.rotation.z
        foot.rotation.y = -s * (0.104 - 0.077 * walk)
        arm.rotation.x = -0.105 - 0.23 * run - (0.31 + 0.43 * run) * swing + 0.4 * load
        arm.rotation.y = s * (0.045 + 0.17 * run)
        arm.rotation.z = s * ((plain ? 0.124 : 0.164) + 0.046 * run + 0.36 * load)
        forearm.rotation.x =
          0.235 +
          (plain ? 0.055 : 0.22) * idle +
          0.034 * breath +
          0.96 * run -
          0.129 * run * swing +
          0.043 * walk * Math.sin(cycle)
      }
    }
    if (
      plain &&
      g.story.modal === 'report' &&
      g.story.life.zone === 'lab' &&
      g.story.life.report[1] === 'A bite on the wrist' &&
      g.story.life.biteAt >= 0
    ) {
      const arm = limbs[1]
      arm.arm.rotation.x = 0.66
      arm.forearm.rotation.x = 1.74
      head.rotation.x = -0.27
    }
    if (g.anchor) {
      const tension = g.anchor
        .clone()
        .sub(g.p)
        .normalize()
        .applyAxisAngle(new V(0, 1, 0), g.facing)
      const arc = Math.min(1, g.cableAge * 6)
      pelvis.rotation.x = arc * T.MathUtils.clamp(tension.z * 0.75 + g.v.y * 0.011, -0.88, 0.81)
      pelvis.rotation.z = arc * T.MathUtils.clamp(-tension.x * 0.63, -0.64, 0.64)
      torso.rotation.y = -0.27 + tension.x * 0.32
      for (const { s, arm, forearm, thigh, shin } of limbs) {
        if (s === 1) {
          const a = g.anchor.clone()
          root.updateMatrixWorld(true)
          torso.worldToLocal(a).sub(arm.position).normalize()
          arm.quaternion.setFromUnitVectors(new V(0, -1, 0), a)
          forearm.rotation.x = 0.1
        } else arm.rotation.x = -0.67 + g.v.y * 0.016
        thigh.rotation.x = (s === 1 ? 0.91 : -0.19) + 0.39 * Math.sin(g.cableAge * 4 + s)
        shin.rotation.x = -0.74 - 0.49 * Math.cos(g.cableAge * 3 + s)
      }
    }
    if (g.dressing > 0) {
      const a = (1 - g.dressing / 0.72) * Math.PI
      pelvis.rotation.y = a * 2
      for (const { arm, s, forearm } of limbs) {
        arm.rotation.set(0.73 + Math.sin(a) * 1.21, 0, s * 0.31)
        forearm.rotation.x = 1.55 * Math.sin(a)
      }
    }
    if (web && (g.story.modal === 'title' || g.story.modal === 'modes' || g.story.modal === 'archive')) {
      // A loaded one-handed swing. Roll at the hips, counter-rotate the
      // shoulders and fold the leading leg under the body.
      const a = g.filmTime - hold
      const reach = T.MathUtils.smoothstep(a, 4.14, 4.96)
      const load = T.MathUtils.smoothstep(a, 4.7, 5.94)
      const roll = Math.sin(Math.PI * T.MathUtils.smoothstep(a, 3.08, 5.6))
      const drift = Math.sin(t * 0.64)
      pelvis.position.y = 0.94 + 0.038 * drift
      pelvis.rotation.set(-0.43 + 0.035 * drift, 0.25, -0.39)
      torso.rotation.set(-0.12, -0.54 + 0.07 * drift, 0.1)
      head.rotation.set(0.58 + 0.79 * (1 - load), -0.315 - 0.055 * drift - 0.31 * roll, -0.09)
      pelvis.rotation.x -= 0.87 * (1 - load)
      pelvis.rotation.z += 0.47 * (1 - load) - 0.94 * roll
      torso.rotation.y += 0.55 * (1 - load)
      torso.rotation.x -= 0.22 * (1 - load)
      for (const { s, arm, forearm, thigh, shin, foot } of limbs) {
        const lead = s > 0
        arm.rotation.set(lead ? 0.58 : -0.58 - 0.09 * drift, -s * 0.19 * load, lead ? 2.39 : -1.21)
        forearm.rotation.set(lead ? 0.48 : 0.46, 0.02, lead ? 0.13 : -0.17)
        thigh.rotation.set(lead ? 1.83 : -0.59, 0.22 * s, s * (lead ? 1.21 : 0.73))
        shin.rotation.set(lead ? -1.87 : -0.49 - 0.1 * drift, 0, lead ? -0.23 : 0.05)
        foot.rotation.set(lead ? -0.75 : -0.37, -s * 0.18, -s * 0.18)
        arm.rotation.z = T.MathUtils.lerp(s * 1.32, arm.rotation.z, lead ? reach : load)
        arm.rotation.x += lead ? 0.74 * roll : -0.23 * (1 - load)
        forearm.rotation.x += lead ? 0.55 * roll : 0.25 * (1 - load)
        thigh.rotation.x = T.MathUtils.lerp(lead ? 0.1 : -0.33, thigh.rotation.x, load)
        thigh.rotation.z *= 0.36 + 0.64 * load
        shin.rotation.x = T.MathUtils.lerp(lead ? -0.58 : -0.86, shin.rotation.x, load)
      }
      if (g.filmTime < launch + 0.68) {
        // Plant both boots on the parapet, transfer weight into a crouch and
        // extend through the knees before opening into the free-fall pose.
        const clock = g.filmTime
        const ramp = (x: number, y: number) => T.MathUtils.smoothstep(clock, x, y)
        const inhale = Math.sin((clock - 2.2) * 2.34)
        const look = ramp(2.6, 3.9)
        const bend = ramp(4.7, 5.35) * (1 - ramp(5.34, launch + 0.04))
        const flight = ramp(launch - 0.05, launch + 0.68)
        const mix = (base: number, fall: number) => T.MathUtils.lerp(base, fall, flight)
        const rotate = (node: T.Group, x: number, y: number, z: number) => {
          const r = node.rotation
          r.set(mix(x, r.x), mix(y, r.y), mix(z, r.z))
        }
        const height = 0.929 - 0.26 * bend
        pelvis.position.y = mix(height, pelvis.position.y)
        rotate(pelvis, -0.18 * bend, 0.08 - 0.09 * bend, 0.018)
        rotate(torso, -0.036 - 0.39 * bend + 0.014 * inhale, -0.21 + 0.07 * look, 0.018 * inhale)
        rotate(
          head,
          -0.205 + 0.222 * look + 0.428 * bend,
          -0.32 + 0.56 * look + 0.054 * inhale,
          0.06 - 0.091 * look,
        )
        for (const { s, arm, forearm, thigh, shin, foot } of limbs) {
          const lead = s === 1
          const reach = lead ? 0.117 : -0.123
          const knee = Math.acos(
            T.MathUtils.clamp(
              ((height - 0.079) ** 2 + reach * reach - 0.45 ** 2 - 0.418 ** 2) / (0.9 * 0.418),
              -1,
              1,
            ),
          )
          const hip =
            Math.atan2(reach, height - 0.079) +
            Math.atan2(0.418 * Math.sin(knee), 0.45 + 0.418 * Math.cos(knee))
          rotate(thigh, hip + 0.18 * bend, 0, s * (0.105 + 0.25 * bend))
          rotate(shin, -knee, 0, 0)
          rotate(foot, knee - hip, -s * 0.125, -s * (0.105 + 0.25 * bend))
          rotate(arm, -0.165 + s * 0.073 - 0.49 * bend, -s * 0.103, s * (0.18 + 0.02 * inhale + 0.24 * bend))
          rotate(forearm, 0.33 + 0.064 * s + 0.033 * inhale + 0.24 * bend, -0.02 * s, -s * 0.062)
        }
      }
      return
    }
    if (g.story.frequency.id === 0 && g.story.frequency.hold > 0 && g.grounded && v < 1.6) {
      const tension = Math.sin((Math.PI * g.story.frequency.hold) / 2.7)
      pelvis.position.y = 0.84 - 0.07 * tension
      pelvis.rotation.set(0.17 * tension, 0.27, 0)
      torso.rotation.set(0.09 * tension, -0.24, 0)
      head.rotation.x = -0.19 * tension
      for (const { s, arm, forearm, thigh, shin, foot } of limbs) {
        arm.rotation.set(1.19 + 0.17 * tension, 0, -s * 0.18)
        forearm.rotation.x = 0.33
        thigh.rotation.x = 0.46 + 0.47 * s
        shin.rotation.x = -0.91
        foot.rotation.x = 0.91 - thigh.rotation.x
      }
      return
    }
    if (glide || f.diving || f.zip) {
      pelvis.rotation.x = glide ? -1.28 : f.diving ? -2.45 : -1.05
      pelvis.rotation.z = glide ? -0.51 * f.bank : 0
      torso.rotation.set(0, 0, 0)
      head.rotation.x = 0.65
    } else if (f.trick) {
      if (f.trickId === 0) pelvis.rotation.x = -angle
      if (f.trickId === 1) pelvis.rotation.z = angle
      if (f.trickId === 2) {
        pelvis.rotation.x = -0.58
        pelvis.rotation.y = angle
      }
    } else if (g.onWall) {
      pelvis.rotation.x = -0.17
      torso.rotation.set(-0.15, 0.105 * Math.sin(t * 16), 0)
      head.rotation.x = 0.59
    } else if (c.dodge > 0) {
      const roll = Math.PI * (1 - c.dodge / 0.32)
      pelvis.rotation.z = -roll * 2 * c.dodgeSide
      pelvis.position.y -= 0.31 * Math.sin(roll)
    } else if (c.attack) {
      const side = c.chain % 2 === 0 ? -1 : 1
      torso.rotation.y = -side * action * 0.97
      torso.rotation.x = c.attack === 'uppercut' ? 0.25 * action : -0.32 * action
      if (c.attack === 'finish' || c.chain === 4) pelvis.rotation.y = phase * Math.PI * 2
    }
    for (const { s, arm, forearm, thigh, shin } of limbs) {
      if (glide || f.diving || f.zip) {
        thigh.rotation.set(0.02, 0, s * (glide ? 0.29 : 0.11))
        shin.rotation.x = -0.16
        arm.rotation.set(f.zip ? 2.66 : f.diving ? -0.58 : 0, 0, s * (glide ? 1.53 : 0.19))
        forearm.rotation.x = 0.08
      } else if (f.trick || c.dodge > 0) {
        thigh.rotation.x = 1.68
        shin.rotation.x = -1.99
        arm.rotation.set(1.12, 0, s * 0.38)
      } else if (g.onWall) {
        const phase = s * (f.stuck && g.v.y === 0 ? 0.48 : Math.sin(t * 16))
        thigh.rotation.x = 0.74 + 0.55 * phase
        shin.rotation.x = -0.94 - 0.41 * phase
        arm.rotation.x = 1.96 - 0.63 * phase
        arm.rotation.z = s * 0.38
      } else if (c.webPose > 0 && s > 0) {
        torso.rotation.y = -0.3
        arm.rotation.set(1.48, 0.05, 0.15)
        forearm.rotation.x = 0.19
      } else if (c.parry) {
        arm.rotation.set(1.18, 0, -s * 0.34)
        forearm.rotation.x = 1.39
      } else if (c.attack) {
        const active = (c.chain % 2 === 0 ? -1 : 1) === s
        arm.rotation.z = 0.28 * s
        arm.rotation.x = active ? 0.6 + (c.attack === 'uppercut' ? 1.89 : 0.95) * action : 0.84
        forearm.rotation.x = active ? 1.36 * (1 - action) : 1.27
        if (active && (c.chain === 3 || c.chain === 4 || c.attack === 'finish')) {
          thigh.rotation.x = 1.84 * action
          shin.rotation.x = -0.68 * (1 - action)
        }
      } else if (c.danger && g.grounded) {
        const guard = 0.5 + 0.5 * Math.sin(3.2 * t)
        arm.rotation.x = 0.35 + 0.19 * s + 0.073 * guard
        arm.rotation.z = s * (0.35 + 0.075 * guard)
        forearm.rotation.x = 1.21 + 0.14 * guard - 0.23 * s
        if (v < 1.2) {
          thigh.rotation.x += 0.35 + 0.26 * s
          thigh.rotation.z += 0.12 * s
          shin.rotation.x -= 0.42 + 0.08 * s
          torso.rotation.x = -0.18 + 0.015 * guard
          torso.rotation.y = 0.36
          head.rotation.y = -0.35
          pelvis.position.y -= 0.064 + 0.01 * guard
        }
      }
    }
  }
  function change(id: number, skin: number, casual = false) {
    plain = casual
    everyday.forEach((o) => (o.visible = plain))
    const traditional = !id && skin === 6
    classic.show(traditional && !plain)
    legacy.visible = !traditional && skin >= (id ? 2 : 4) && !plain
    web = skin >= (id ? 2 : 4)
    for (const panel of knit) panel.visible = web && !traditional && !plain
    for (const piece of armor) piece.visible = !web && !plain
    wings.visible = tails.visible = id === 0 && !web && !plain
    pack.visible = guards.visible = id === 1 && !web && !plain
    const p = heroes[id].suits[skin]
    red.color.setHex(p.shell).multiplyScalar(web ? 0.86 : 1)
    badge.color.setHex(p.trim)
    ink.color.setHex(id ? 0x821323 : 0x310e19)
    neon.color.setHex(p.accent)
    fabric.color.copy(neon.color).multiplyScalar(0.42)
    shell.color.setHex(p.shell)
    suit.color.setHex(p.suit).multiplyScalar(web ? 0.78 : 1)
    trim.color.setHex(p.trim)
    for (const l of limbs) {
      l.arm.position.x = l.s * (traditional && !plain ? 0.192 : web && !plain ? 0.222 : 0.203)
      l.thigh.position.x = l.s * (traditional && !plain ? 0.101 : 0.107)
    }
    root.scale.set(id ? 0.957 : plain ? 0.962 : 1.02, id ? 0.973 : plain ? 1 : 1.037, id ? 0.977 : 1)
  }
  change(0, 0)
  function pose(
    t: number,
    v: number,
    air: boolean,
    swing: boolean,
    cast: number,
    cloak: boolean,
    tethers: boolean,
    id: number,
  ) {
    const run = air ? 0 : Math.min(1, v * 0.1),
      flow = Math.min(v * 0.039, 1),
      cycle = t * 13
    const breath = Math.sin(t * 2) * 0.007
    pelvis.position.y = 0.911 + breath * 0.24 + run * 0.045 * Math.cos(cycle * 2) - (air ? 0.14 : 0)
    torso.rotation.z = head.rotation.z = 0
    torso.rotation.x = -0.055 - run * 0.32 - (air ? (swing ? -0.17 : 0.46) : 0) - cast * 0.22
    torso.rotation.y = 0.18 + 0.23 * run * Math.sin(cycle) - cast * 0.44
    torso.position.y = 0.082 + breath
    head.rotation.y = -0.38 + 0.12 * Math.sin(t * 0.83) + 0.27 * flow
    head.rotation.x = -0.067 + 0.2 * run + (air ? 0.31 : 0)
    for (const { s, arm, forearm, thigh, shin, foot } of limbs) {
      forearm.rotation.set(0, 0, 0)
      thigh.rotation.y = 0
      shin.rotation.set(0, 0, 0)
      arm.rotation.y = 0
      arm.rotation.z = s * (0.177 + breath * 2 + (air ? 0.79 : 0) + 0.1 * run)
      arm.rotation.x = 0.085 + s * (0.135 + run * 0.99 * Math.sin(cycle)) + (air ? -0.6 : 0)
      if (s === 1 && (swing || cast > 0)) {
        arm.rotation.z = 0.23
        arm.rotation.x = swing ? 2.83 : 1.5
      }
      forearm.rotation.x = 0.32 + 0.75 * run + (air ? 0.2 : 0)
      thigh.rotation.z = s * (0.225 - 0.12 * run)
      thigh.rotation.x =
        0.201 + s * 0.19 + run * s * 0.91 * Math.sin(cycle) + (air ? (s === 1 ? 1.08 : 0.12) : 0)
      shin.rotation.x =
        -0.39 - run * (0.45 + 0.45 * Math.cos(cycle) * s) - (air ? (s === 1 ? 0.78 : 0.53) : 0)
      foot.rotation.x = -thigh.rotation.x - shin.rotation.x - (air ? 0.83 : 0)
      foot.rotation.z = -thigh.rotation.z
      foot.rotation.y = -s * 0.19
    }
    if (!id && !web && !plain) for (const scarf of scarves) scarf(t, flow)
    rotors.rotation.z = t + cast * 6
    strands.forEach((strip, i) => {
      strip.visible = tethers || cast > 0.09 || cloak
      if (!strip.visible) return
      const attr = strip.geometry.attributes.position
      for (let j = 0; j <= 18; j++)
        for (let k = 0; k < 2; k++) {
          const f = j / 18,
            a = i * 1.047 + t * 2 + f * 3.1
          const w = f * (0.32 + 0.18 * Math.sin(t * 6 + f * 5 + i) + cast * 0.54)
          attr.setXYZ(
            j + k * 19,
            Math.cos(a) * (0.16 + w) + (0.5 - k) * 0.028 * (1 - f),
            0.36 + Math.sin(a) * w - 0.27 * f,
            0.12 + f * (1.17 + cast * 1.4) + 0.15 * Math.sin(a * 2) * f,
          )
        }
      attr.needsUpdate = true
    })
    for (const m of mats) {
      if (m.transparent !== cloak) {
        m.transparent = cloak
        m.depthWrite = !cloak
        m.needsUpdate = true
      }
      m.opacity = cloak ? (m === neon ? 0.44 : 0.079) : 1
    }
    if (id === 1) head.rotation.y += 0.18
  }
  let highMap: T.CompressedTexture | undefined
  function setWeave(high: boolean) {
    if (high === !!highMap) return
    if (high) highMap = pcWeave()
    else {
      highMap?.dispose()
      highMap = undefined
    }
    suit.bumpMap = highMap ?? weave
    suit.roughnessMap = highMap ?? weave
    suit.needsUpdate = true
  }
  root.traverse((o) => {
    if (o instanceof T.Mesh && !o.material.transparent) {
      o.castShadow = true
      o.receiveShadow = true
    }
  })
  return {
    root,
    pose,
    change,
    setWeave,
    actionPose(g: Game) {
      actionPose(g)
      spineIK(g, root, pelvis, torso, head)
      plantLimbs(g, root, limbs)
      classic.deform()
    },
    facePoint: (out: T.Vector3) => head.localToWorld(out.set(0, 0.094, -0.012)),
    grip: () => limbs[1].forearm.localToWorld(new V(-0.027, -0.347, 0)),
    hand: () => limbs[1].forearm.localToWorld(new V(0, -0.3, 0)),
  }
}
