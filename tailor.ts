// One continuous Classic suit. Positions are in the bind pose from tools/sculpt.py.
// Split only the texture coordinates at panel boundaries, after smoothing normals.
import * as T from 'three'

type Limb = { s: number; arm: T.Group; forearm: T.Group; thigh: T.Group; shin: T.Group; foot: T.Group }
const { abs, atan2, PI, sin, cos, exp } = Math
const step = T.MathUtils.smoothstep
const bell = (x: number) => exp(-x * x)
const geometryCache = new WeakMap<ArrayBuffer, T.BufferGeometry>()

export function cutSuit(data: ArrayBuffer) {
  const existing = geometryCache.get(data)
  if (existing) return existing
  const [count, faces] = new Uint32Array(data, 0, 2)
  if (count < 1 || data.byteLength !== 8 + count * 6 + faces * 6) throw Error('Invalid Classic suit data')
  const xyz = new Int16Array(data, 8, count * 3)
  const tri = new Uint16Array(data, 8 + count * 6)
  const src = new T.BufferGeometry()
  src.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Float32Array.from(xyz, (a) => a / 32000),
      3,
    ),
  )
  src.setIndex(new T.BufferAttribute(tri, 1))
  src.computeVertexNormals()
  const P = src.attributes.position,
    N = src.attributes.normal
  const bones = new Uint16Array(4 * count),
    weights = new Float32Array(4 * count)
  const ao = new Float32Array(count),
    uv = new Float32Array(6 * count)
  const region = new Uint8Array(count)
  for (let i = 0; i < count; i++) {
    const X = P.getX(i),
      x = abs(X),
      y = P.getY(i),
      z = P.getZ(i),
      j = 4 * i
    const s = X < 0 ? -1 : 1,
      base = s < 0 ? 3 : 10
    const u = (x - 0.192) * cos(0.83) + (y - 0.497) * sin(0.83)
    const v = (y - 0.497) * cos(0.83) - (x - 0.192) * sin(0.83)
    const a = (x - 0.101) * cos(0.155) + y * sin(0.155)
    const b = y * cos(0.155) - (x - 0.101) * sin(0.155)
    // Move the inner shoulder with the rib cage, and the deltoid with the arm.
    const shoulder = Math.max(
      step(x - 0.5 * Math.max(0, 0.457 - y) - 0.11 * abs(z), 0.14, 0.276),
      step(x, 0.223, 0.302),
    )
    const hip = 1 - step(b - 0.51 * (x - 0.094), -0.135, 0.045)
    if (x > 0.129 && y > 0.028 && (x > 0.221 || y > 0.249)) {
      const elbow = 1 - step(v, -0.384, -0.24)
      const mid = 2 * shoulder * (1 - shoulder)
      bones.set([1, base, base + 1, base + 2], j)
      weights.set([(1 - shoulder) ** 2, mid, shoulder ** 2 * (1 - elbow), shoulder ** 2 * elbow], j)
      if ((v < -0.085 && x > 0.215) || x > 0.245) region[i] = 1
    } else if (y < 0.012 || (y < 0.109 && x > 0.045)) {
      const knee = 1 - step(b, -0.537, -0.363),
        boot = 1 - step(b, -0.892, -0.783)
      const bend = 2 * hip * (1 - hip)
      bones.set([0, base + 3, base + 4, base + 5], j)
      weights.set([(1 - hip) ** 2, bend, hip ** 2 * (1 - knee), hip ** 2 * knee], j)
      if (boot > 0) {
        bones.set([base + 5, base + 6, 0, 0], j)
        weights.set([1 - boot, boot, 0, 0], j)
      }
      if (b < -0.083) region[i] = 2
    } else {
      const flex = step(y, 0.014, 0.25),
        neck = step(y, 0.585, 0.704)
      bones.set([0, 1, 2, 0], j)
      weights.set([1 - flex, flex - neck, neck, 0], j)
    }
    const angle = (x: number, z: number) => 0.25 + atan2(x, -z) / (2 * PI)
    uv.set(
      [
        angle(X, z * 1.37),
        (y + 0.121) / 0.807,
        angle(u, z * 1.15),
        (v + 0.635) / 0.72,
        angle(s * a, (z - 0.007) * 0.87),
        (b + 0.9) / 0.967,
      ],
      6 * i,
    )
    const front = z < 0
    const occlusion =
      0.33 * bell((y - 0.61) / 0.054) * bell(x / 0.089) +
      0.26 * bell((y - 0.382) / 0.071) * bell((x - 0.195) / 0.044) +
      0.27 * bell((y + 0.098) / 0.089) * bell(x / 0.07) +
      (front
        ? 0.145 * bell((y - 0.388 + 0.023 * (x / 0.2) ** 2) / 0.015) * bell((x - 0.086) / 0.08) +
          0.1 * bell(x / 0.016) * bell((y - 0.381) / 0.146) +
          0.052 * bell(x / 0.105) * bell((y - 0.25) / 0.118) * (1 - cos((y - 0.246) * 82))
        : 0.25 * bell(x / 0.021) * bell((y - 0.361) / 0.163)) +
      0.13 * bell((v + 0.29) / 0.021) * step(x, 0.25, 0.39) +
      0.12 * bell((b + 0.41) / 0.027)
    ao[i] = Math.max(0.44, 1 - occlusion)
  }
  const groups: number[][] = [[], [], []],
    remap = new Map<number, number>()
  const positions = [],
    normals = [],
    tex = [],
    colors = [],
    joints = [],
    influences = []
  for (let f = 0; f < tri.length; f += 3) {
    const i = tri[f],
      j = tri[f + 1],
      k = tri[f + 2]
    const r = region[j] === region[k] ? region[j] : region[i]
    const anchor = uv[i * 6 + r * 2]
    for (let t = f; t < f + 3; t++) {
      const v = tri[t],
        offset = 6 * v + 2 * r
      const wrap = Math.round(anchor - uv[offset])
      const key = v * 16 + 4 * r + wrap + 1
      let idx = remap.get(key)
      if (idx === undefined) {
        idx = positions.length / 3
        remap.set(key, idx)
        positions.push(P.getX(v), P.getY(v), P.getZ(v))
        normals.push(N.getX(v), N.getY(v), N.getZ(v))
        colors.push(ao[v], ao[v], ao[v])
        tex.push(uv[offset] + wrap, uv[offset + 1])
        for (let w = 4 * v; w < 4 * v + 4; w++) {
          joints.push(bones[w])
          influences.push(weights[w])
        }
      }
      groups[r].push(idx)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(influences, 4))
  g.setIndex(groups.flat())
  let cursor = 0
  groups.forEach((a, i) => {
    g.addGroup(cursor, a.length, i)
    cursor += a.length
  })
  geometryCache.set(data, g)
  return g
}

export function fitSuit(
  data: ArrayBuffer,
  materials: T.Material[],
  pelvis: T.Group,
  torso: T.Group,
  head: T.Group,
  limbs: Limb[],
) {
  const joints: T.Group[] = [pelvis, torso, head]
  const inverse = [
    new T.Matrix4(),
    new T.Matrix4().makeTranslation(0, -0.08, 0),
    new T.Matrix4().makeTranslation(0, -0.65, 0),
  ]
  const correctives: { start: T.Quaternion; middle: T.Group; end: T.Group }[] = []
  for (const l of limbs) {
    const add = (end: T.Group, x: number, y: number, angle: number, parts: T.Group[], lengths: number[]) => {
      const middle = new T.Group()
      const start = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), angle)
      middle.position.set(x, end === l.arm ? 0.417 : 0, 0)
      end.parent!.add(middle)
      correctives.push({ middle, end, start })
      const bind = new T.Matrix4().makeRotationZ(angle).setPosition(x, y, 0)
      joints.push(middle, end, ...parts)
      inverse.push(bind.clone().invert(), bind.clone().invert())
      for (const length of lengths)
        inverse.push(
          bind
            .clone()
            .multiply(new T.Matrix4().makeTranslation(0, -length, 0))
            .invert(),
        )
    }
    add(l.arm, l.s * 0.192, 0.497, l.s * 0.83, [l.forearm], [0.31])
    add(l.thigh, l.s * 0.101, 0, l.s * 0.155, [l.shin, l.foot], [0.45, 0.868])
  }
  const skin = new T.SkinnedMesh(cutSuit(data), materials)
  skin.name = 'Classic / fitted suit'
  skin.bind(new T.Skeleton(joints as unknown as T.Bone[], inverse), new T.Matrix4())
  skin.frustumCulled = false
  pelvis.add(skin)
  return {
    skin,
    update() {
      for (const { middle, start, end } of correctives)
        middle.quaternion.copy(start).slerp(end.quaternion, 0.5)
    },
  }
}
