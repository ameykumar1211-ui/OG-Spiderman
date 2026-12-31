import * as T from 'three'
import type { Game } from './game.ts'
import { nightBoxes, nightStop, nightClinic } from './night.ts'
const V = T.Vector3

// Each wire has a fixed high end and a free end on the sidewalk. The Web
// action reels it up about the high end, so the contact point stays anchored.
export function outage(scene: T.Scene) {
  const root = new T.Group()
  root.visible = false
  scene.add(root)
  const steel = new T.MeshStandardMaterial({ color: 0x5d6b73, metalness: 0.64, roughness: 0.32 })
  const iron = new T.MeshStandardMaterial({ color: 0x171b24, roughness: 0.45, metalness: 0.42 })
  const prism = new T.MeshStandardMaterial({ color: 0xce8b32, roughness: 0.4, metalness: 0.28 })
  const edge = new T.BoxGeometry()
  function block(
    parent: T.Group,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const shape = new T.Mesh(edge, m)
    shape.scale.set(w, h, d)
    shape.position.set(x, y, z)
    shape.castShadow = true
    parent.add(shape)
    return shape
  }
  const circuits = nightBoxes.map((p, i) => {
    const cabinet = new T.Group()
    root.add(cabinet)
    cabinet.position.copy(p).y = 0
    const lamp = new T.MeshBasicMaterial({ color: 0xffa120 })
    block(cabinet, steel, 0, 0.72, 0, 0.59, 1.44, 0.72)
    block(cabinet, iron, 0, 0.07, 0, 0.71, 0.14, 0.83)
    block(cabinet, iron, -0.308, 0.72, 0, 0.03, 1.32, 0.63)
    block(cabinet, steel, -0.327, 0.73, 0, 0.02, 1.25, 0.595)
    block(cabinet, iron, 0, 1.47, 0, 0.66, 0.1, 0.76)
    block(cabinet, lamp, 0, 1.405, 0, 0.637, 0.04, 0.75)
    block(cabinet, iron, -0.344, 1.105, 0, 0.03, 0.285, 0.44)
    block(cabinet, lamp, -0.367, 1.12, 0, 0.019, 0.14, 0.34)
    for (let k = 0; k < 6; k++) block(cabinet, iron, -0.35, 0.32 + k * 0.05, 0, 0.04, 0.016, 0.45)
    block(cabinet, iron, 0, 2.25, 0.24, 0.13, 4.5, 0.13)
    block(cabinet, steel, 0, 4.35, 0.17, 0.18, 0.18, 0.65)
    for (let k = 0; k < 4; k++) block(cabinet, prism, 0, 3.73 + k * 0.08, 0.23, 0.175, 0.044, 0.16)
    const glow = new T.PointLight(0xff8411, 7, 6)
    glow.position.set(-0.62, 1.46, -0.46)
    cabinet.add(glow)
    const pivot = new T.Group()
    pivot.position.set(0, 4.32, -0.12)
    cabinet.add(pivot)
    const wire = new T.CatmullRomCurve3([
      new V(),
      new V(0.06, -1.7, -0.37),
      new V(0.18, -3.82, -1.65),
      new V(-0.25, -4.245, -2.73),
      new V(-0.51, -4.18, -3.36),
    ])
    const cable = new T.Mesh(new T.TubeGeometry(wire, 30, 0.048, 8, false), iron)
    cable.castShadow = true
    pivot.add(cable)
    const tip = wire.getPoint(1)
    block(pivot, prism, tip.x, tip.y, tip.z, 0.13, 0.115, 0.21)
    const sparks = new T.Group()
    pivot.add(sparks)
    sparks.position.copy(tip)
    for (let j = 0; j < 12; j++) block(sparks, lamp, 0, 0, 0, 0.012, 0.08, 0.012)
    return (age: number, secured: number, lift: number) => {
      const safe = i < secured
      const amount = safe ? (i === secured - 1 ? 1 - lift ** 2 : 1) : 0
      pivot.scale.y = 1 - amount * 0.865
      lamp.color.set(safe ? 0x5affce : 0xffac39).multiplyScalar(safe ? 1.4 : 2)
      glow.color.set(safe ? 0x28ffd3 : 0xff790a)
      glow.intensity = safe ? 3 : 8 + 2 * Math.sin(age * 3 + i)
      sparks.visible = !safe
      if (!safe)
        sparks.children.forEach((s, j) => {
          const a = (age * 2.4 + j * 0.179 + i * 0.15) % 1
          s.position.set(
            Math.cos(j * 4) * a * 0.37,
            a * (1 - a) * (0.83 + j * 0.06),
            Math.sin(j * 4) * a * 0.47,
          )
          s.rotation.z = -Math.cos(j * 4) * a * 2.9
          s.scale.y = 0.065 * (1 - a)
        })
    }
  })
  const key = new T.PointLight(0xffc09b, 10, 8)
  const fill = new T.PointLight(0x5faaff, 7, 6)
  const clinic = new T.PointLight(0x63fff4, 14, 9)
  key.position.copy(nightStop).add(new V(1.5, 2.25, -0.92))
  fill.position.copy(nightStop).add(new V(-0.7, 1.93, 0.85))
  clinic.position.copy(nightClinic).add(new V(-1.2, 2.4, -0.85))
  root.add(key, fill, clinic)
  return (g: Game) => {
    const n = g.story.night
    root.visible = n.active
    if (!n.active) return
    for (const circuit of circuits) circuit(n.age, n.secured, n.lift)
    key.intensity = n.partner === 'Luis' ? 35 : 10
  }
}
