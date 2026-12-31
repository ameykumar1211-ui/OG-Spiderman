import * as T from 'three'
import type { Game } from './game.ts'
import type { Surfaces } from './lighting.ts'
import { neighbor } from './story.ts'
import { antennaOffsets } from './siege.ts'

const V = T.Vector3,
  sphere = new T.SphereGeometry(1, 24, 16),
  cone = new T.ConeGeometry(1, 1, 12),
  box = new T.BoxGeometry()
const metal = (color: number, metalness = 0.66, roughness = 0.36) =>
  new T.MeshStandardMaterial({ color, metalness, roughness })
const glow = (color: number) => new T.MeshBasicMaterial({ color })
function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const b = new T.Group()
  parent.add(b)
  b.position.set(x, y, z)
  return b
}
function part(
  parent: T.Object3D,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  geo: T.BufferGeometry = sphere,
) {
  const obj = new T.Mesh(geo, m)
  parent.add(obj)
  obj.position.set(x, y, z)
  obj.scale.set(w, h, d)
  return obj
}
function ring(parent: T.Object3D, m: T.Material, y: number, z: number, r: number, thickness: number) {
  return part(parent, m, 0, y, z, 1, 1, 1, new T.TorusGeometry(r, thickness, 8, 52))
}
const steel = metal(0x385269),
  copper = metal(0xd79a60, 0.77),
  rubber = metal(0x0c121e, 0.36, 0.33),
  pearl = metal(0xd0c4a0, 0.46)
const cyan = glow(0x5efff3),
  amber = glow(0xffb54a),
  violet = glow(0xd870ff)
function cast(root: T.Object3D) {
  root.traverse((o) => {
    if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial)
      o.castShadow = o.receiveShadow = true
  })
}
// Smooth arcs between shoulder, elbow and target with separate tapered
// sections for the plated and liquid limbs. All links in each set share a draw.
function arms(parent: T.Group, solid: boolean, skin: T.Material) {
  const pieces = 25
  const tubes = new T.InstancedMesh(new T.CylinderGeometry(0.85, 1, 1, 12), skin, 8 * pieces)
  const joints = new T.InstancedMesh(new T.SphereGeometry(1, 10, 7), solid ? copper : skin, 8 * pieces)
  const band = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 12), solid ? cyan : violet, 8 * pieces)
  parent.add(tubes, joints, band)
  for (const inst of [tubes, joints, band]) {
    inst.instanceMatrix.setUsage(T.DynamicDrawUsage)
    inst.frustumCulled = false
  }
  const yAxis = new V(0, 1, 0),
    p = new V(),
    q = new V(),
    tangent = new V(),
    tmp = new T.Object3D()
  const paths = Array.from({ length: 8 }, () => new T.CubicBezierCurve3())
  return (
    t: number,
    endpoint: T.Vector3,
    wave: number,
    claw: T.Vector3,
    smash: T.Vector3,
    strike: number,
    fall = 0,
  ) => {
    let k = 0,
      m = 0
    for (let i = 0; i < 8; i++) {
      const path = paths[i],
        s = i % 2 ? 1 : -1,
        j = i >> 1
      const w = Math.sin(t * 0.87 + i * 3)
      path.v0.set(s * (3 + j), -3 + j, 0)
      path.v1.set(s * (11 + j * 3), -8 + j * 5 + w * 6, -4 + w * 9)
      path.v2.set(s * (26 - j * 3) + w * 4, Math.cos(i + t) * 6 + 4 * j - 6, 12 + j * 3)
      path.v3.set(s * (22 - 3 * j) + 6 * w, Math.sin(2 * i + t) * 5 + j * 5 - 8, 15 + 6 * w)
      if (i === wave % 8) {
        path.v3.copy(endpoint)
        path.v2.set(s * 15, 9, 15)
      }
      if (i === (wave + 1) % 8) {
        path.v3.copy(claw)
        path.v2.set(s * 10, 3, 18)
      }
      if (i === (wave + 3) % 8 && strike > 0) path.v3.lerp(smash, strike)

      if (fall > 0) {
        path.v1.y += (-4 - path.v1.y) * fall
        path.v2.y += (-6 - path.v2.y) * fall
        path.v3.y += (-6.2 - path.v3.y) * fall
      }
      path.getPoint(0, p)
      for (let n = 0; n < pieces; n++) {
        path.getPoint((n + 1) / pieces, q)
        tangent.copy(q).sub(p)
        const len = tangent.length()
        const radius = (solid ? 1.69 : 2.33) * (1 - (0.84 * n) / pieces)
        tmp.quaternion.setFromUnitVectors(yAxis, tangent.normalize())
        tmp.position.lerpVectors(p, q, 0.5)
        tmp.scale.set(radius, len * 1.15, radius)
        tmp.updateMatrix()
        tubes.setMatrixAt(k, tmp.matrix)
        tmp.position.copy(p)
        tmp.scale.set(radius * 1.06, solid ? radius * 0.61 : radius * 1.09, radius * 1.06)
        tmp.updateMatrix()
        joints.setMatrixAt(k++, tmp.matrix)
        if (n % 4 === 2) {
          tmp.scale.set(radius * 1.075, 0.095, radius * 1.075)
          tmp.updateMatrix()
          band.setMatrixAt(m++, tmp.matrix)
        }
        p.copy(q)
      }
    }
    band.count = m
    tubes.instanceMatrix.needsUpdate =
      joints.instanceMatrix.needsUpdate =
      band.instanceMatrix.needsUpdate =
        true
  }
}
function leviathans(scene: T.Scene, maps: Surfaces) {
  const oct = group(scene),
    tar = group(scene),
    shell = group(oct),
    skull = group(tar)
  const ink = new T.MeshPhysicalMaterial({
    color: 0x19142f,
    metalness: 0.36,
    roughness: 0.26,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
    normalMap: maps.stoneNormals,
    normalScale: new T.Vector2(0.23, 0.23),
  })
  const octArms = arms(oct, true, steel),
    gooArms = arms(tar, false, ink)
  part(shell, steel, 0, 2, -2, 9, 10, 8)
  part(shell, rubber, 0, 1, 3, 7.8, 6.8, 5)
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6
    const segment = part(
      shell,
      i % 2 ? steel : pearl,
      Math.sin(angle) * 7.38,
      1 + Math.cos(angle) * 7.52,
      2,
      2.5,
      1.23,
      5,
    )
    segment.rotation.z = -angle
    part(shell, copper, Math.sin(angle) * 6.25, 1 + Math.cos(angle) * 6.25, 6, 1, 1, 1)
  }
  for (let i = 0; i < 4; i++)
    ring(shell, [pearl, steel, copper, cyan][i], 1, 6 + i * 0.64, 6 - i * 0.83, i === 3 ? 0.18 : 0.49)
  part(shell, metal(0x032632, 0.26, 0.08), 0, 1, 7.31, 3.61, 3.61, 2.42)
  const pupil = group(shell, 0, 1, 9.61)
  ring(pupil, cyan, 0, 0, 1.24, 0.14)
  part(pupil, cyan, 0, 0, 0, 0.54, 0.54, 0.41)
  for (const s of [-1, 1]) {
    part(shell, rubber, s * 2.6, -6, 1.57, 4.1, 2.1, 3.79)
    part(shell, copper, s * 2.06, -8.67, 2.72, 1.16, 6.64, 1.16, cone).rotation.z = s * 2.69
  }
  // Pitch is an oil-slick, six-eyed burrowing creature with a ridged carapace.
  part(skull, ink, 0, -8, -6, 16, 10, 10)
  part(skull, ink, 0, 1, 0, 8.66, 8.05, 8.2)
  part(skull, ink, 0, -1.55, 5.7, 6, 4, 5)
  for (const s of [-1, 1]) {
    part(skull, ink, 6.68 * s, 1.33, 2.1, 3.42, 6.1, 4.4).rotation.z = s * -0.4
    for (let i = 0; i < 3; i++) {
      const x = s * (1.87 + 1.88 * i),
        y = 1.82 + 1.22 * i,
        z = 8.45 - i * 1.19
      part(skull, rubber, x, y, z, 1.77 - i * 0.22, 1.1, 0.84).rotation.z = s * 0.53
      part(skull, violet, x, y, z + 0.59, 1.27 - i * 0.2, 0.4, 0.41).rotation.z = s * 0.53
    }
    for (let j = 0; j < 6; j++) {
      part(
        skull,
        ink,
        s * (5.1 + 1.7 * j),
        6.32 - 1.48 * j,
        -3.7,
        2.09,
        10 + 1.23 * j,
        2.4,
        cone,
      ).rotation.z = -s * (0.56 + j * 0.079)
      part(skull, violet, s * (5.69 + 1.77 * j), 6.81 - 1.53 * j, -2.05, 0.4, 5.51, 0.68, cone).rotation.z =
        -s * (0.55 + j * 0.081)
    }
    part(skull, ink, 4.47 * s, -3.64, 8.41, 1.72, 8, 2.24, cone).rotation.z = 2.82 * s
  }
  const end = new V(),
    claw = new V(),
    smash = new V()
  return (g: Game) => {
    const a = g.story.siege ?? (g.outing ? g.story.damage : null),
      t = g.time
    oct.visible = a?.monster === 'Nautilus'
    cyan.color.setHex(a?.generatorFight && a.defeated ? 0x15202b : 0x5efff3)
    tar.visible = a?.monster === 'Pitch'
    if (!a || (!oct.visible && !tar.visible)) return
    const root = oct.visible ? oct : tar
    root.position
      .copy(g.fight.center)
      .add(new V(0, 9 - 29 * a.fall * a.fall - 18 * (1 - a.rise), -39 - 4 * a.fall))
    const direct = a.direct && g.story.modal !== 'scene' && !!a.unit
    const facing = direct ? Math.atan2(g.p.x - a.unit!.pos.x, g.p.z - a.unit!.pos.z) : 0
    const slump = a.generatorFight ? Math.min(1, a.fall * 1.7) ** 2 : 0
    root.rotation.y = facing
    root.scale.setScalar(direct ? 0.285 : 1)
    if (direct)
      root.position
        .copy(a.unit!.pos)
        .add(
          new V(
            -3.5 * Math.sin(facing),
            a.generatorFight ? 2.9 - 1.13 * slump : 2.9 - 8 * a.fall,
            -3.5 * Math.cos(facing),
          ),
        )
    end.copy(a.pad).sub(root.position)
    end.y += 3
    const head = oct.visible ? shell : skull
    head.position.y = 0.76 * Math.sin(t * 1.13)
    head.rotation.set(
      0.146 - 0.37 * a.recoil + a.fall * 0.61 + Math.sin(t * 0.91) * 0.06,
      0.21 * Math.sin(t * 0.69),
      0.09 * Math.cos(t * 1.2),
    )
    head.rotation.z += slump * 1.41
    if (slump) head.position.y *= 1 - slump
    pupil.position.x = 1.03 * Math.sin(t * 1.1)
    claw.copy(g.outing ? a.lastStrike : g.drones[0].pos).sub(root.position)
    claw.y += 1.44
    smash.copy(a.lastStrike).sub(root.position)
    if (direct) {
      const unit = a.unit!
      end.set(-8, unit.tell ? 9 : -7, 17 + Math.min(15, unit.pos.distanceTo(g.p) * 3.5))
      claw.set(0, -4.7, 12.3)
      smash.set(0, -7, Math.min(31, 12.3 + unit.pos.distanceTo(g.p) * 3.51))
      if (unit.bind) head.rotation.z += 0.26 * Math.sin(12 * t)
    }
    const windUp = a.age < 1.1 && a.count % 6 === 0 && a.collapsed === a.phase * 2
    const crush = windUp
      ? Math.max(0, (a.age - 0.64) / 0.46)
      : a.collapsed
        ? Math.max(0, 1 - a.blastAge * 1.27)
        : 0
    ;(oct.visible ? octArms : gooArms)(
      t - a.fall * 3.65,
      end,
      direct ? a.volley : a.count + a.missed,
      claw,
      smash,
      direct ? (a.unit!.attack ? 1 : 0) : crush,
      slump,
    )
  }
}
function thief(scene: T.Scene, maps: Surfaces) {
  const root = group(scene),
    body = group(root, 0, 0.96)
  const hoodie = metal(0x3d4853, 0.04, 0.9),
    cloth = metal(0x182030, 0.05, 0.95),
    skin = metal(0xb07351, 0.02, 0.7),
    bag = metal(0xae302b, 0.07, 0.6)
  part(body, cloth, 0, -0.031, 0, 0.207, 0.167, 0.14)
  part(body, hoodie, 0, 0.266, 0, 0.241, 0.366, 0.174)
  part(body, hoodie, 0, 0.588, 0.061, 0.21, 0.169, 0.181)
  const face = new T.Mesh(maps.head, maps.skinMat)
  face.position.set(0, 0.62, -0.046)
  face.rotation.y = Math.PI
  body.add(face)
  part(body, cloth, 0, 0.679, -0.098, 0.089, 0.062, 0.068)
  part(body, cloth, 0, 0.822, -0.04, 0.112, 0.077, 0.121)
  part(body, cloth, 0, 0.816, -0.143, 0.104, 0.014, 0.092)
  part(body, bag, 0, 0.269, 0.197, 0.215, 0.32, 0.124)
  part(body, bag, 0.122, 0.135, -0.149, 0.146, 0.218, 0.085)
  const limbs = [-1, 1].map((s) => {
    const arm = group(body, 0.227 * s, 0.492),
      f = group(arm, 0, -0.296),
      leg = group(root, 0.118 * s, 0.896),
      shin = group(leg, 0, -0.417)
    part(arm, hoodie, 0, -0.119, 0, 0.102, 0.219, 0.091)
    part(f, hoodie, 0, -0.127, 0, 0.091, 0.204, 0.081)
    part(f, skin, 0, -0.322, 0, 0.063, 0.089, 0.071)
    part(leg, cloth, 0, -0.157, 0, 0.116, 0.307, 0.128)
    part(shin, cloth, 0, -0.189, 0, 0.099, 0.254, 0.108)
    part(shin, rubber, 0, -0.419, -0.053, 0.102, 0.09, 0.189)
    part(body, bag, s * 0.167, 0.314, -0.072, 0.037, 0.269, 0.069)
    return { arm, f, leg, shin, s }
  })
  cast(root)
  const beacon = group(scene)
  beacon.position.copy(neighbor)
  const halo = ring(beacon, amber, 0.08, 0, 1.87, 0.064)
  halo.rotation.x = Math.PI / 2
  const marker = part(beacon, amber, 0, 2.44, 0, 0.29, 0.52, 0.29, new T.OctahedronGeometry())
  return (g: Game) => {
    const d = g.drones[0],
      t = g.time
    beacon.position.copy(g.story.owner)
    beacon.visible = g.story.stage?.task === 'theft' && !g.story.collapse && !g.story.backToClass
    marker.rotation.y = t * 2
    marker.position.y = 2.48 + 0.13 * Math.sin(2 * t)
    root.visible = (beacon.visible || g.outing) && (!!d?.hp || !!d?.pinned)
    if (!root.visible) return
    root.position.copy(d.pos)
    root.rotation.y = Math.atan2(d.pos.x - g.p.x, d.pos.z - g.p.z)
    const walk = d.pinned ? 0 : d.pos.distanceTo(g.p) > 2.6 ? Math.sin(t * 10) : 0
    body.rotation.x = d.pinned ? -0.17 : d.stun ? 0.4 : -0.17
    for (const { arm, f, leg, shin, s } of limbs) {
      arm.rotation.set(s > 0 && d.attack ? 1.7 : 0.52 - s * 0.41 * walk, 0.1, s * 0.23)
      f.rotation.x = d.attack ? 0.14 : 1.2
      leg.rotation.set(s * walk * 0.78 + 0.25, 0, s * 0.13)
      shin.rotation.x = -0.44 - 0.43 * s * walk
    }
  }
}
export function threats(scene: T.Scene, maps: Surfaces) {
  const person = thief(scene, maps),
    monsters = leviathans(scene, maps)
  const field = group(scene)
  const nodes = antennaOffsets.map((off, i) => {
    const pad = group(field)
    pad.position.copy(off)
    const m = glow(0xffc33e)
    const tube = ring(pad, m, 0.061, 0, 4.33, 0.068)
    tube.rotation.x = Math.PI / 2
    const indicator = ring(pad, m, 0.057, 0, 3.83, 0.047)
    indicator.rotation.x = Math.PI / 2
    const post = group(pad, i === 2 ? 0 : i ? 3.1 : -3.1, 0, i === 2 ? 3.1 : -1.5)
    part(post, steel, 0, 1.69, 0, 0.81, 3.38, 0.81, box)
    part(post, pearl, 0, 0.34, 0, 1.26, 0.68, 1.26, box)
    part(post, m, 0, 2.36, 0, 0.91, 1.15, 0.91, box)
    part(post, copper, 0, 3.69, 0, 0.124, 1.73, 0.124, box)
    for (const y of [1.16, 1.47, 3.24, 3.53]) part(post, rubber, 0, y, 0, 1, 0.15, 1, box)
    const diamond = part(pad, m, 0, 3, 0, 0.45, 0.65, 0.45, new T.OctahedronGeometry())
    cast(post)
    return { post, m, tube, indicator, diamond }
  })
  const core = group(scene)
  const shell = metal(0xac712e, 0.36, 0.59)
  shell.normalMap = maps.stoneNormals
  shell.normalScale.set(0.66, 0.66)
  shell.roughnessMap = maps.stoneArm
  const inner = glow(0xffca73)
  part(core, inner, 0, 0, 0, 0.63, 0.63, 0.63, new T.IcosahedronGeometry(1, 2))
  const orbit = group(core)
  const shards = Array.from({ length: 13 }, (_, i) => {
    const h = (2 * i) / 13 - 1,
      a = i * 2.4,
      r = Math.sqrt(1 - h * h)
    const b = part(
      orbit,
      shell,
      Math.sin(a) * r,
      h,
      Math.cos(a) * r,
      0.49,
      0.52,
      0.51,
      new T.DodecahedronGeometry(),
    )
    b.rotation.set(i, a, a)
    return b
  })
  const arch = ring(core, inner, 0, 0, 1.13, 0.024)
  // Segmented pincers at the end of Nautilus's attacking arm.
  const pincer = group(core)
  const ribs = Array.from({ length: 4 }, (_, i) => {
    const joint = group(pincer)
    joint.rotation.z = (Math.PI * i) / 2 + 0.62
    const finger = group(joint, 0, 0.76, -0.55)
    part(finger, copper, 0, 0.08, 0.46, 0.34, 0.26, 1.04, box).rotation.x = -0.18
    part(finger, steel, 0, 0.11, 0.04, 0.25, 0.23, 0.39)
    part(finger, cyan, 0, 0.222, 0.46, 0.156, 0.05, 0.63, box)
    part(finger, rubber, 0, 0.1, 0.89, 0.235, 0.212, 0.264)
    part(finger, steel, 0, -0.053, 1.22, 0.135, 0.64, 0.155, cone).rotation.x = 2.09
    return finger
  })
  ring(pincer, copper, 0, -0.21, 0.86, 0.119)
  ring(pincer, steel, 0, 0.01, 0.682, 0.152)
  ring(pincer, cyan, 0, 0.11, 0.699, 0.034)
  cast(core)
  const line = new T.InstancedMesh(new T.CylinderGeometry(0.05, 0.07, 1, 6), inner, 24)
  line.frustumCulled = false
  field.add(line)
  const x = new V(),
    y = new V(),
    from = new V(),
    to = new V(),
    up = new V(0, 1, 0),
    beam = new T.Object3D()
  const glowLight = new T.PointLight(0xffca73, 0, 5)
  core.add(glowLight)
  return (g: Game) => {
    person(g)
    monsters(g)
    const a = g.story.siege,
      t = g.time,
      d = g.drones[0]
    field.visible = core.visible = !!a && !!d?.hp
    if (!a || !d || a.defeated) return
    if (a.direct) field.visible = false
    field.position.copy(g.fight.center)
    nodes.forEach(({ m, indicator, diamond, tube, post }, i) => {
      diamond.visible = indicator.visible = tube.visible = a.target === i
      m.color.setHex(a.target === i ? (a.ready ? 0x43ffe6 : 0xffbf39) : 0x4c9cc8)
      diamond.rotation.y = t
      diamond.position.y = 3.62 + Math.sin(t * 3) * 0.2
      indicator.scale.setScalar(1 - a.charge * 0.94)
      if (i === a.target) to.copy(antennaOffsets[i]).add(post.position).addScaledVector(up, 3.98)
    })
    core.position.copy(d.pos)
    core.position.y += 1.56 + Math.sin(t * 3) * 0.18
    orbit.rotation.set(t * 0.32, t * 1.48, t * 0.51)
    const kind = a.monster
    const light = kind === 'Sandman' ? 0xff9c37 : kind === 'Pitch' ? 0xd373ff : 0x52fff2
    inner.color.setHex(a.broken ? 0x54ffac : light)
    glowLight.color.copy(inner.color)
    glowLight.intensity = d.hit ? 19 : 7
    shell.color.setHex(
      d.hit ? 0xffffff : kind === 'Sandman' ? 0xaa7243 : kind === 'Pitch' ? 0x251230 : 0x237281,
    )
    shell.normalScale.setScalar(kind === 'Sandman' ? 0.74 : kind === 'Pitch' ? 0.3 : 0.07)
    shell.metalness = kind === 'Nautilus' ? 0.82 : 0.12
    shards.forEach((b, i) => {
      b.visible = kind !== 'Nautilus' && i / 13 >= Math.min(0.97, a.damage / a.required)
    })
    pincer.visible = kind === 'Nautilus'
    pincer.rotation.y = Math.atan2(g.p.x - d.pos.x, g.p.z - d.pos.z)
    pincer.rotation.z = d.bind ? 0 : Math.sin(t * 1.3) * 0.42
    for (const finger of ribs) finger.rotation.x = d.tell ? 0.58 : a.broken ? -0.52 : 0.08 * Math.sin(t * 4.7)
    arch.visible = !pincer.visible
    arch.rotation.set(0.8, t, 0)
    core.scale.setScalar(d.tell ? 1.3 : d.hit ? 0.86 : 1)
    if (a.direct) return
    from.set(0, 10, -35)
    x.copy(from)
    for (let i = 0; i < 24; i++) {
      y.lerpVectors(from, to, (i + 1) / 24)
      const offset = Math.sin(((i + 1) / 24) * Math.PI)
      y.y += offset * (2 + 0.25 * Math.sin(t * 21 + i))
      y.x += offset * 0.4 * Math.sin(i * 4 + t * 15)
      beam.position.lerpVectors(x, y, 0.5)
      beam.scale.set(1, x.distanceTo(y) * 1.08, 1)
      beam.quaternion.setFromUnitVectors(up, x.sub(y).normalize())
      beam.updateMatrix()
      line.setMatrixAt(i, beam.matrix)
      x.copy(y)
    }
    line.instanceMatrix.needsUpdate = true
  }
}
