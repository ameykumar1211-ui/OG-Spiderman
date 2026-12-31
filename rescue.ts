import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { deck } from './combat.ts'
import { waterTank } from './life.ts'
import type { Game } from './game.ts'
const V = T.Vector3
const steel = new T.MeshStandardMaterial({ color: 0x4b626e, metalness: 0.69, roughness: 0.36 })
const yellow = new T.MeshStandardMaterial({ color: 0xe59521, roughness: 0.49 })
const dark = new T.MeshStandardMaterial({ color: 0x141820, metalness: 0.36 })
const pane = new T.MeshStandardMaterial({ color: 0x1d3650, metalness: 0.76, roughness: 0.15 })
const white = new T.MeshBasicMaterial({ color: 0xf4fdff })
function shape(parent: T.Group, m: T.Material, geo: T.BufferGeometry, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, m)
  o.position.set(x, y, z)
  o.castShadow = o.receiveShadow = true
  parent.add(o)
  return o
}
function bar(
  parent: T.Group,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  return shape(parent, m, new T.BoxGeometry(w, h, d), x, y, z)
}
function socket() {
  const root = new T.Group()
  const light = new T.MeshBasicMaterial({ color: 0xffb134 })
  shape(root, steel, new T.CylinderGeometry(0.45, 0.61, 1.82, 14), 0, 0.91)
  for (let i = 0; i < 4; i++)
    shape(root, i % 2 ? dark : yellow, new T.CylinderGeometry(0.62, 0.62, 0.135, 14), 0, 0.42 + i * 0.14)
  shape(root, dark, new T.CylinderGeometry(0.62, 0.62, 0.79, 18), 0, 1.9)
  for (const h of [1.6, 1.94, 2.2]) shape(root, light, new T.CylinderGeometry(0.65, 0.65, 0.102, 24), 0, h)
  const halo = shape(root, light, new T.TorusGeometry(0.92, 0.032, 6, 40), 0, 1.9)
  halo.rotation.x = Math.PI / 2
  const core = shape(root, light, new T.IcosahedronGeometry(0.33, 1), 0, 2.46)
  return { root, light, halo, core }
}
const up = new V(0, 1, 0)
export function rescueProps(scene: T.Scene) {
  const mast = socket()
  mast.root.position.copy(waterTank).y -= 2.46
  const line = new T.CylinderGeometry(0.092, 0.092, 1, 9)
  const power = (() => {
    const node = socket()
    const struts = []
    bar(node.root, dark, 0, 0.21, 0, 3.44, 0.42, 2.06)
    for (const side of [-1, 1]) {
      const x = side * 1.14
      bar(node.root, steel, x, 1.32, 0, 0.82, 2.31, 1.46)
      bar(node.root, yellow, x, 2.45, 0, 0.87, 0.18, 1.52)
      bar(node.root, yellow, x, 0.57, 0, 0.87, 0.29, 1.52)
      bar(node.root, dark, x, 1.52, 0.742, 0.65, 1.32, 0.06)
      for (let j = 0; j < 9; j++)
        struts.push(new T.BoxGeometry(0.57, 0.044, 0.12).translate(x, 1 + j * 0.115, 0.81))
      bar(node.root, node.light, x, 2.22, 0.77, 0.56, 0.08, 0.08)
      shape(node.root, dark, new T.CylinderGeometry(0.14, 0.19, 0.43, 10), x, 2.72)
      shape(node.root, node.light, new T.SphereGeometry(0.14, 12, 8), x, 2.96)
    }
    shape(node.root, steel, mergeGeometries(struts))
    const rotor = shape(node.root, node.light, new T.TorusGeometry(0.69, 0.08, 8, 28), 0, 1.97, 0.49)
    const glow = new T.PointLight(0xff9a24, 12, 6)
    glow.position.set(0, 2.4, 1)
    node.root.add(glow)
    const cable = new T.InstancedMesh(
      line,
      new T.MeshStandardMaterial({ color: 0x14262e, emissive: 0x08425b }),
      24,
    )
    cable.frustumCulled = false
    const pulse = new T.Mesh(new T.SphereGeometry(0.161, 12, 8), node.light)
    scene.add(node.root, cable, pulse)
    return { node, cable, pulse, rotor, glow }
  })()
  const wall = new T.Group()
  wall.position.copy(deck).add(new V(-5, 0, -16.6))
  scene.add(mast.root, wall)
  const uprights = []
  for (let i = -3; i <= 3; i++) {
    const x = i * 3.52
    uprights.push(new T.BoxGeometry(0.24, 16, 0.5).translate(x, 8, 0.4))
    for (let j = 0; j < 4; j++) {
      const y = 2 + j * 4
      if (i < 3) bar(wall, pane, x + 1.76, y, 0, 3.34, 3.78, 0.31)
      uprights.push(new T.BoxGeometry(3.45, 0.12, 0.28).translate(x + 1.76, y + 0.64, 0.26))
      uprights.push(new T.BoxGeometry(0.11, 3.98, 0.28).translate(x + 1.76, y, 0.26))
    }
  }
  for (let j = 1; j <= 4; j++) uprights.push(new T.BoxGeometry(22, 0.4, 1).translate(0, j * 4, 0.21))
  shape(wall, steel, mergeGeometries(uprights))
  for (let i = 0; i < 14; i++) bar(wall, i % 2 ? dark : yellow, -9.75 + i * 1.5, 3.87, 1.42, 1.52, 0.29, 0.85)
  bar(wall, steel, 0, 3.76, 1.85, 21, 0.16, 3.5)
  const braces = [-7, 0, 7].map((x, i) => {
    const y = [9, 7, 10][i]
    const joint = new T.MeshBasicMaterial({ color: 0xff8133 })
    shape(wall, joint, new T.TorusGeometry(0.61, 0.08, 6, 24), x, y, 1.2)
    const strands = []
    for (let j = -3; j <= 3; j++) {
      const points = [
        new V(x + j * 0.024, y, 1.21),
        new V(x + j * 0.5, y + 0.43, 1.55),
        new V(x + j * 1.25, 15.8, 1.15),
      ]
      strands.push(new T.TubeGeometry(new T.CatmullRomCurve3(points), 9, 0.035, 5))
    }
    const cords = shape(wall, white, mergeGeometries(strands))
    return { cords, joint }
  })
  const tmp = new T.Object3D(),
    a = new V(),
    b = new V(),
    u = new V()
  return (g: Game) => {
    const s = g.story,
      threat = s.siege
    mast.root.visible = g.outing && s.life.training
    mast.light.color.setHex(s.life.beat === 'leaveRoof' ? 0x40ffe0 : 0xff9b1e)
    wall.visible = s.collapse
    if (wall.visible) {
      const danger = 1 - s.collapseTime / 75
      wall.rotation.x = (0.113 + danger * 0.21 + 0.009 * Math.sin(4 * g.time)) * (1 - 0.31 * s.beams)
      braces.forEach(({ cords, joint }, i) => {
        cords.visible = i < s.beams
        joint.color.setHex(i < s.beams ? 0x60ffe5 : i === s.beams ? 0xffbd29 : 0x833735)
      })
    }
    const { node, cable, pulse, rotor, glow } = power
    node.root.visible = !!threat?.generatorFight && s.modal !== 'scene'
    pulse.visible = cable.visible = node.root.visible && !!threat?.powered
    if (!node.root.visible || !threat?.unit) return
    const source = threat.supply
    node.root.position.copy(source)
    const active = threat.powered
    node.light.color.setHex(!active ? 0x201c19 : threat.spark > 0 ? 0xfff6dc : 0xffa00b)
    glow.intensity = !active ? 0 : 18 + 80 * threat.spark
    node.root.rotation.z = threat.spark * 0.14 * Math.sin(53 * g.time)
    node.root.scale.y = 1 - 0.65 * Math.min(1, threat.fall * 3)
    node.halo.visible = rotor.visible = active
    rotor.rotation.y = 0.56 * Math.sin(3 * g.time)
    node.halo.scale.setScalar(1.2 + 0.35 * Math.sin(5 * g.time))
    node.core.rotation.y = g.time
    if (!cable.visible) return
    cable.material.emissive.setHex(active ? 0xf36100 : 0x075276)
    const boss = threat.unit.pos
    const range = Math.hypot(boss.x - source.x, boss.z - source.z)
    function at(t: number, out: T.Vector3) {
      out.lerpVectors(source, boss, t)
      const wave = Math.sin(t * Math.PI)
      out.y += 2.42 - 0.6 * t + wave * (Math.min(6, range * 0.14) + 0.2 * Math.sin(t * 14 + g.time * 3))
      out.x += wave * Math.sin(t * 5) * 1.4
    }
    at(0, a)
    for (let j = 0; j < 24; j++) {
      at((j + 1) / 24, b)
      tmp.position.lerpVectors(a, b, 0.5)
      tmp.scale.set(1, a.distanceTo(b) + 0.02, 1)
      tmp.quaternion.setFromUnitVectors(up, u.subVectors(b, a).normalize())
      tmp.updateMatrix()
      cable.setMatrixAt(j, tmp.matrix)
      a.copy(b)
    }
    cable.instanceMatrix.needsUpdate = true
    at((g.time * 0.67) % 1, pulse.position)
  }
}
