import * as T from 'three'
import { ledges, towers } from './calls.ts'
import { evacuated } from './vehicles.ts'
import type { Game } from './game.ts'
const V = T.Vector3
export function callScenes(scene: T.Scene) {
  const taxi = evacuated(false)
  for (const part of taxi.children)
    if (part instanceof T.Mesh && part.material instanceof T.MeshPhysicalMaterial)
      part.material.color.set(0xffb600)
  const metal = new T.MeshStandardMaterial({ color: 0x343941, roughness: 0.56, metalness: 0.63 })
  const glass = new T.MeshStandardMaterial({ color: 0x619fc2, roughness: 0.27, metalness: 0.74 })
  const lamp = (color: number) => new T.MeshBasicMaterial({ color })
  const on = lamp(0x55ffe3),
    off = lamp(0xff9420)
  function piece(
    o: T.Object3D,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), m)
    o.add(mesh)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    return mesh
  }
  const sign = piece(taxi, off, 0, 0.827, 0, 0.69, 0.24, 0.43)
  for (let i = -2; i <= 2; i++) piece(taxi, metal, 0.117 * i, 0.848, -0.219, 0.053, 0.079, 0.02)
  const webbing = new T.Group()
  taxi.add(webbing)
  const silk = lamp(0xd3e5ff)
  for (let i = 0; i < 10; i++) {
    const band = piece(webbing, silk, 0, -0.071, -2.427, 2.136, 0.029, 0.025)
    band.position.y += 0.25 * Math.sin(i * 2)
    band.rotation.z = Math.cos(i * 4) * 0.28
  }
  const pads = ledges.map((p) => {
    const o = new T.Group()
    o.position.copy(p)
    scene.add(o)
    piece(o, metal, 0, -1.19, 0.63, 5, 0.17, 2.69)
    for (const s of [-1, 1]) {
      piece(o, metal, 2.29 * s, -0.53, -0.569, 0.095, 1.31, 0.095)
      piece(o, metal, 2.29 * s, -1.96, 0.82, 0.123, 0.13, 2.8).rotation.x = 0.71
      piece(o, metal, 2.29 * s, 0.06, 0.68, 0.092, 0.081, 2.56)
    }
    piece(o, metal, 0, -0.27, -0.569, 4.62, 0.064, 0.085)
    for (let i = -6; i <= 6; i++) piece(o, metal, i * 0.32, -0.74, -0.569, 0.037, 0.912, 0.03)
    const blaze = piece(o, off, 0, -0.1, 1.737, 2.18, 2.07, 0.083)
    return { o, blaze }
  })
  const radios = towers.map((p) => {
    const o = new T.Group()
    scene.add(o)
    o.position.copy(p)
    piece(o, metal, 0, -1.99, 0, 0.19, 2, 0.19)
    piece(o, glass, 0, -0.86, 0, 1.1, 1.04, 0.41)
    piece(o, metal, 0, 0.59, 0, 0.109, 3.8, 0.11)
    const light = piece(o, off, 0, 2.42, 0, 0.28, 0.35, 0.28)
    const waves = [1.2, 2, 2.8].map((r) => {
      const ring = new T.Mesh(new T.TorusGeometry(r, 0.042, 6, 34), off)
      ring.rotation.x = Math.PI / 2
      o.add(ring)
      return ring
    })
    return { o, light, waves }
  })
  const beacon = new T.Mesh(new T.OctahedronGeometry(0.49), off)
  const siren = new T.PointLight(0xff7622, 9, 14)
  scene.add(taxi, beacon, siren)
  return (g: Game) => {
    const a = g.calls,
      t = g.time
    taxi.visible = a.id === 0
    siren.visible = a.id === 1 || a.id === 0
    beacon.visible = a.active && !a.win
    if (beacon.visible) {
      beacon.position.copy(a.point)
      beacon.position.y += 2.07 + 0.18 * Math.sin(t * 3)
      beacon.material = a.inReach(g) ? on : off
      beacon.rotation.y = t * 2
    }
    if (taxi.visible) {
      taxi.position.copy(a.point)
      taxi.rotation.y = a.angle
      sign.material = Math.cos(t * 13) > 0 ? off : on
      webbing.visible = a.count > 0
      webbing.scale.y = 0.3 + 0.24 * a.count
    }
    if (siren.visible) {
      siren.position.copy(a.point)
      siren.position.y += 1
      siren.intensity = a.id === 0 ? 5 + 4 * Math.cos(t * 13) : 25 + 5 * Math.sin(t * 12)
    }
    pads.forEach(({ o, blaze }, i) => {
      o.visible = a.id === 1
      blaze.scale.y = 1.06 + 0.09 * Math.sin(t * 7 + i)
    })
    radios.forEach(({ o, light, waves }, i) => {
      o.visible = a.id === 2
      light.material = i < a.count ? on : off
      waves.forEach((w, j) => {
        w.material = i < a.count ? on : off
        w.visible = i === a.count || i < a.count
        w.position.y = 1.7 + 0.23 * Math.sin(t * 3 - j)
      })
    })
  }
}
