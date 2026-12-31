import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { evacuated } from './vehicles.ts'
import { bridgePoints } from './frequency.ts'
import type { Game } from './game.ts'
const V = T.Vector3
const lit = (color: number) => new T.MeshBasicMaterial({ color })
const metal = (color: number, roughness = 0.35) =>
  new T.MeshStandardMaterial({ color, roughness, metalness: 0.58 })

function attach(group: T.Group, geo: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(geo, material)
  obj.position.set(x, y, z)
  group.add(obj)
  return obj
}

function display() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 96
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#141411'
  ctx.fillRect(0, 0, 512, 96)
  ctx.font = 'bold 52px monospace'
  ctx.fillStyle = '#ffbd39'
  ctx.fillText('M14  EMERGENCY', 26, 66, 460)
  ctx.fillStyle = '#100e0b88'
  for (let x = 0; x < 512; x += 4) ctx.fillRect(x, 0, 1, 96)
  for (let y = 0; y < 96; y += 4) ctx.fillRect(0, y, 512, 1)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshBasicMaterial({ map })
}

function beam(a: T.Vector3, b: T.Vector3, r: number) {
  const geo = new T.CylinderGeometry(r, r, a.distanceTo(b), 8)
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), b.clone().sub(a).normalize()))
  return geo.translate(...a.clone().lerp(b, 0.5).toArray())
}

function radioTower(p: T.Vector3) {
  const tower = new T.Group()
  tower.position.copy(p)
  const ribs: T.BufferGeometry[] = []
  const h = p.y - 3,
    segments = Math.ceil(h / 1.8)
  for (let i = 0; i < 4; i++) {
    const v = (j: number, k: number) =>
      new V(
        Math.sin(j * Math.PI * 0.5 + 0.785) * 0.73,
        (-k * h) / segments,
        Math.cos(j * Math.PI * 0.5 + 0.785) * 0.73,
      )
    ribs.push(beam(v(i, 0), v(i, segments), 0.094))
    for (let j = 0; j < segments; j++) {
      ribs.push(beam(v(i, j), v(i + 1, j), 0.044), beam(v(i, j), v(i + 1, j + 1), 0.046))
    }
  }
  ribs.push(beam(new V(0, 0, 0), new V(0, 3.4, 0), 0.06))
  for (let i = -3; i <= 3; i++)
    ribs.push(beam(new V(-1.2, 2 + i * 0.27, 0), new V(1.2, 2 + i * 0.27, 0), 0.04))
  attach(tower, mergeGeometries(ribs), metal(0x829aaa))
  const amber = lit(0xff692c)
  const base = metal(0x203143)
  attach(tower, new T.CylinderGeometry(0.89, 0.89, 1.8, 16), base)
  attach(tower, new T.CylinderGeometry(0.84, 1.4, 1.6, 12), base, 0, -h + 0.8)
  attach(tower, new T.BoxGeometry(3.6, 0.22, 1.96), base, -1.71, -1.72)
  for (let j = -1; j <= 1; j++) {
    attach(tower, new T.CylinderGeometry(0.92, 0.92, 0.128, 24), amber, 0, j * 0.57)
  }
  attach(tower, new T.SphereGeometry(0.154, 10, 10), amber, 0, 3.4)
  const wave = attach(tower, new T.TorusGeometry(1.16, 0.032, 6, 42), amber)
  wave.rotation.x = Math.PI * 0.5
  const glow = new T.PointLight(0xff641f, 24, 5)
  glow.position.set(-1.24, 0.1, 0)
  tower.add(glow)
  return { tower, amber, glow, wave }
}

// Build mission props once. An inactive scene costs no draw calls or lights.
export function transmissions(scene: T.Scene) {
  const bus = evacuated(true),
    stripes = lit(0x1564ac),
    board = display()
  const glass = metal(0x192735, 0.08)
  const warning = lit(0xff7620)
  const web = new T.MeshBasicMaterial({ color: 0xe0f6ff })
  const webbing: T.Mesh[] = []
  for (let j = 0; j < 3; j++) {
    const strands = []
    for (let i = -3; i <= 3; i++) {
      const origin = new V(-1.14 + j * 1.14, -1.12, 4.44)
      strands.push(beam(origin, new V(i * 0.37, -0.25 + Math.abs(i) * 0.24, 4.45), 0.018))
    }
    webbing.push(attach(bus, mergeGeometries(strands), web))
  }
  attach(bus, new T.PlaneGeometry(2.22, 0.414), board, 0, 0.89, 4.43)
  attach(bus, new T.PlaneGeometry(2.22, 0.414), board, 0, 0.89, -4.43).rotation.y = Math.PI
  for (const side of [-1, 1]) {
    attach(bus, new T.BoxGeometry(0.03, 0.29, 8.69), stripes, side * 1.24, -0.44, 0)
    attach(bus, new T.BoxGeometry(0.09, 2.2, 1.28), glass, side * 1.242, -0.12, -3.5)
    attach(bus, new T.BoxGeometry(0.1, 2.1, 0.048), stripes, side * 1.242, -0.12, -3.5)
    attach(bus, new T.PlaneGeometry(2.2, 0.414), board, side * 1.29, 0.83, -1.17).rotation.y =
      (side * Math.PI) / 2
    attach(bus, new T.BoxGeometry(0.26, 0.18, 0.18), warning, 0.92 * side, 1.46, 4.22)
  }
  const tethers = [-1, 1].map(() => {
    const wire = new T.Mesh(new T.CylinderGeometry(0.022, 0.013, 1, 6), web)
    scene.add(wire)
    return wire
  })
  const up = new V(0, 1, 0)
  const lamps = new T.PointLight(0xff4810, 27, 7)
  lamps.position.set(0, 0.29, 4.95)
  bus.add(lamps)
  const box = new T.Group()
  const paint = new T.MeshStandardMaterial({ color: 0xff6411, emissive: 0xa52d00, roughness: 0.34 })
  attach(box, new RoundedBoxGeometry(1.46, 0.92, 0.96, 3, 0.095), paint)
  for (let i = -1; i <= 1; i += 2) {
    attach(box, new RoundedBoxGeometry(0.14, 0.95, 0.99, 2, 0.045), glass, i * 0.51)
    attach(box, new T.BoxGeometry(0.81, 0.44, 0.02), glass, 0, 0, i * 0.49)
    for (let j = -3; j <= 3; j++)
      attach(box, new T.BoxGeometry(0.06, 0.125 + Math.cos(4 * j) * 0.097, 0.02), web, j * 0.1, 0, i * 0.507)
  }
  const trace = attach(box, new T.TorusGeometry(1.16, 0.033, 6, 40), warning)
  const ring = attach(new T.Group(), new T.RingGeometry(2.1, 2.28, 44), lit(0xff8c3d))
  ring.rotation.x = -Math.PI * 0.5
  const towers = bridgePoints.map(radioTower)
  const wires = new T.Group()
  bridgePoints.slice(1).forEach((p, i) => {
    const a = bridgePoints[i].clone().add(new V(0, 2.95, 0))
    const b = p.clone().add(new V(0, 2.95, 0))
    const cable = new T.QuadraticBezierCurve3(
      a,
      a
        .clone()
        .lerp(b, 0.5)
        .add(new V(0, -12, 0)),
      b,
    )
    attach(wires, new T.TubeGeometry(cable, 36, 0.05, 5), metal(0x495259))
    for (let j = 1; j <= 8; j++)
      attach(wires, new T.SphereGeometry(0.14, 8, 6), towers[i].amber, ...cable.getPoint(j / 9).toArray())
  })
  scene.add(bus, box, ring, wires, ...towers.map((d) => d.tower))
  const pulses = Array.from({ length: 3 }, () => {
    const mat = new T.MeshBasicMaterial({
      color: 0x8ffff2,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
    const disc = new T.Mesh(new T.RingGeometry(0.96, 1, 96), mat)
    disc.rotation.x = -Math.PI / 2
    scene.add(disc)
    return disc
  })
  return (g: Game) => {
    const s = g.story,
      q = s.frequency,
      t = g.time
    const id =
      s.modal === 'report' && q.count > 0 && s.index === 4
        ? 0
        : s.modal === 'report' && s.index === 11
          ? 2
          : q.id
    bus.visible = id === 0
    box.visible = ring.visible = id === 1
    wires.visible = id === 2
    for (const [i, wire] of tethers.entries()) {
      wire.visible = bus.visible && q.hold > 0 && !g.flight.zip && q.active && g.distance < 44
      if (!wire.visible) continue
      const from = g.p.clone().add(new V(i ? 0.29 : -0.29, 1.25, -0.59).applyAxisAngle(up, -g.facing))
      const to = q.point.clone().add(new V(i ? 0.96 : -0.96, -0.74, 4.48).applyAxisAngle(up, q.angle))
      wire.position.copy(from).lerp(to, 0.5)
      wire.scale.y = from.distanceTo(to)
      wire.quaternion.setFromUnitVectors(up, to.sub(from).normalize())
    }
    if (bus.visible) {
      bus.position.copy(q.point)
      bus.rotation.y = q.angle
      lamps.intensity = 9 + 24 * Math.pow(Math.sin(7 * t), 6)
      warning.color.setHex(lamps.intensity > 13 ? 0xffe37d : 0xff4c16)
      webbing.forEach((obj, i) => (obj.visible = i < q.count))
    }
    if (box.visible) {
      box.position.copy(q.point)
      box.rotation.set(0.31 * t, 1.3 * t, -0.66 * t)
      trace.scale.setScalar(1.08 + 0.18 * Math.sin(5 * t))
      ring.position.copy(q.point).y = 0.12
      ring.scale.setScalar(0.64 + q.point.y / 34)
    }
    towers.forEach(({ tower, amber, glow, wave }, i) => {
      tower.visible = wires.visible
      if (!tower.visible) return
      amber.color.setHex(i < q.count ? 0x36fff6 : i === q.count ? 0xffb12c : 0xff4130)
      glow.color.copy(amber.color)
      glow.visible = wave.visible = i === q.count
      wave.scale.setScalar(1.2 + 0.26 * Math.sin(5 * t))
    })
    pulses.forEach((ring, i) => {
      const h =
        s.modal === 'choice'
          ? g.time - s.knockTime - i * 0.16
          : s.stage?.task === 'end' && s.alternate
            ? g.time - s.pulseStart - i * 0.6
            : -1
      ring.visible = h >= 0 && h < 2
      if (ring.visible) {
        ring.position.copy(g.p).add(new V(-0.54, 0.08, 0))
        ring.scale.setScalar(0.2 + h * h * 6)
        ring.material.opacity = Math.min(1, (2 - h) * 0.89)
      }
    })
  }
}
