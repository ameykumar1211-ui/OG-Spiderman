import { cornerShops } from './frontage.ts'
import * as T from 'three'
import type { Game } from './game.ts'
import { generator, avenues } from './layout.ts'
import { lostBag, neighbor } from './story.ts'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const V = T.Vector3
const up = new V(0, 1, 0)

// Crossed helical strands hug the target and fan out to anchors in the street.
function restraints(scene: T.Scene) {
  const root = new T.Group()
  const lines: number[] = []
  const rnd = generator(126)
  const line = (a: T.Vector3, b: T.Vector3) => lines.push(...a.toArray(), ...b.toArray())
  for (let j = 0; j < 18; j++) {
    let prev = new V()
    for (let i = 0; i <= 60; i++) {
      const t = i / 60,
        a = j * 2.38 + (j % 2 ? 1 : -1) * t * 8
      const y = t * 1.9 - 0.96
      const r = Math.sqrt(1 - y * y) * (0.95 + rnd() * 0.09)
      const p = new V(Math.cos(a) * r, y, Math.sin(a) * r)
      if (i) line(prev, p)
      prev = p
    }
  }
  const silk = new T.LineBasicMaterial({ color: 0xf3f8ff, transparent: true, opacity: 0.82 })
  const thread = new T.BufferGeometry()
  thread.setAttribute('position', new T.Float32BufferAttribute(lines, 3))
  root.add(new T.LineSegments(thread, silk))
  root.add(
    new T.Mesh(
      new T.SphereGeometry(0.97, 24, 16),
      new T.MeshStandardMaterial({
        roughness: 0.6,
        transparent: true,
        opacity: 0.21,
        depthWrite: false,
        color: 0xdaedff,
      }),
    ),
  )
  const strands = new T.InstancedMesh(
    new T.CylinderGeometry(0.018, 0.012, 1, 5),
    new T.MeshBasicMaterial({ color: 0xe5efff }),
    24,
  )
  const o = new T.Object3D(),
    p = new V(),
    q = new V(),
    v = new V()
  strands.frustumCulled = false
  scene.add(root, strands)
  return (g: Game) => {
    const d = g.drones.find((d) => d.bind > 0 && (d.hp || d.pinned))
    root.visible = strands.visible = !!d
    if (!d) return
    const a = g.story.siege,
      r = a ? (d.tell ? 1.8 : 1.48) : d.heavy ? 1.06 : d.drone ? 0.68 : 0.74
    root.position.copy(d.pos)
    root.position.y += a ? 1.48 : d.drone ? 0 : 1.03
    root.scale.set(r, a ? r : d.drone ? 0.62 : 1.04, r)
    for (let i = 0; i < 24; i++) {
      const ang = Math.floor(i / 3) * Math.PI * 0.25 + i * 0.018
      p.copy(root.position)
      p.y += Math.sin(i * 1.38) * 0.35
      q.set(
        d.pos.x + Math.cos(ang) * (r * 1.91 + 0.39 * (i % 3)),
        g.fight.active ? d.pos.y + 0.046 : d.pos.y - 1,
        d.pos.z + Math.sin(ang) * (2 * r + 0.45 * (i % 3)),
      )
      o.position.lerpVectors(p, q, 0.5)
      v.subVectors(q, p)
      o.scale.set(1, v.length(), 1)
      o.quaternion.setFromUnitVectors(up, v.normalize())
      o.updateMatrix()
      strands.setMatrixAt(i, o.matrix)
    }
    strands.instanceMatrix.needsUpdate = true
  }
}
function errands(scene: T.Scene) {
  const bag = new T.Group()
  const red = new T.MeshStandardMaterial({ color: 0xe52420, roughness: 0.75 })
  const black = new T.MeshStandardMaterial({ color: 0x23232a, roughness: 0.72 })
  const base = new T.Mesh(new RoundedBoxGeometry(0.54, 0.38, 0.29, 2, 0.086), red)
  base.position.y = 0.218
  bag.add(base)
  for (const side of [-1, 1]) {
    const strap = new T.Mesh(new T.TorusGeometry(0.124, 0.017, 6, 24), black)
    strap.position.set(0, 0.391, side * 0.095)
    bag.add(strap)
    const band = new T.Mesh(new T.BoxGeometry(0.026, 0.382, 0.301), black)
    band.position.set(0.145 * side, 0.229, 0)
    bag.add(band)
  }
  bag.traverse((o) => (o.castShadow = true))
  const target = new T.Group(),
    m = new T.MeshBasicMaterial({ color: 0xffcc57 })
  const marker = new T.Mesh(new T.RingGeometry(1.12, 1.18, 54), m)
  marker.rotation.x = -Math.PI * 0.5
  marker.position.y = 0.053
  target.add(marker)
  const beacon = new T.Mesh(new T.OctahedronGeometry(0.27), m)
  target.add(beacon)
  scene.add(bag, target)
  return (g: Game) => {
    const s = g.story
    bag.visible = g.outing && ['thief', 'bag', 'return'].includes(s.opening)
    target.visible = (bag.visible && (s.opening === 'bag' || s.carrying)) || !!s.siege?.stranded
    if (!target.visible && !bag.visible) return
    bag.position.copy(g.pull.cargo === 'bag' ? g.pull.item : lostBag)
    bag.rotation.y = -0.37
    if (s.carrying) {
      bag.position
        .copy(g.p)
        .add(
          new V(0.412 * Math.cos(g.facing), 0.415 + 0.05 * Math.sin(g.time * 9), 0.412 * Math.sin(g.facing)),
        )
      bag.rotation.y = -g.facing + 1.57
    }
    target.position.copy(s.siege?.stranded ?? (s.carrying ? neighbor : lostBag))
    beacon.position.y = (bag.visible && !s.carrying ? 1.24 : 2.65) + Math.sin(g.time * 2.9) * 0.14
    beacon.rotation.y = g.time * 2
    beacon.scale.y = 1.52
    m.color.setHex(s.siege ? 0x65ffdb : 0xffcc57)
  }
}

export function incidents(scene: T.Scene) {
  const web = restraints(scene),
    task = errands(scene)
  const block = new T.Group()
  scene.add(block)
  const shop = cornerShops(block)
  const rnd = generator(872)
  const chunks = new T.InstancedMesh(
    new T.DodecahedronGeometry(),
    new T.MeshStandardMaterial({ roughness: 0.91 }),
    460,
  )
  const fixtures = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ roughness: 0.58, metalness: 0.33 }),
    720,
  )
  const lights = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 124)
  const soot = new T.InstancedMesh(
    new T.CircleGeometry(1, 21),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.46, depthWrite: false }),
    36,
  )
  const draws = [chunks, fixtures, lights, soot]
  block.add(...draws)
  for (const mesh of draws) {
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  }
  fixtures.castShadow = chunks.castShadow = true
  const o = new T.Object3D(),
    color = new T.Color()
  function put(
    batch: T.InstancedMesh,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    if (batch.count >= batch.instanceMatrix.count) return
    o.position.set(x, y, z)
    o.rotation.set(rx, ry, rz, 'YXZ')
    o.scale.set(w, h, d)
    o.updateMatrix()
    batch.setMatrixAt(batch.count, o.matrix)
    batch.setColorAt(batch.count++, color.setHex(col))
  }
  const shards = Array.from({ length: 350 }, (_, i) => ({
    r: 0.063 + rnd() ** 3 * 0.49,
    dx: rnd() * 2 - 1,
    dz: rnd() * 2 - 1,
    speed: 3 + rnd() * 7,
    v: 3 + rnd() * 7,
    delay: rnd() * 0.29,
    col: [0x524842, 0x8e7968, 0x302e2d, 0x595357, 0xad9681][i % 5],
  }))
  const scorch = [new V(11, 0, -14), new V(-6, 0, -14), new V(15, 0, 4), new V(-14, 0, 8)]
  const pylons = [new V(10, 0, -12), new V(-11, 0, -11), new V(12, 0, 7), new V(-12, 0, 8)]
  return (g: Game) => {
    web(g)
    task(g)
    const a = g.story.siege ?? g.story.damage,
      center =
        g.fight.active || g.story.returning ? g.fight.center : avenues.find((p) => p.distanceTo(g.p) < 84)
    block.visible = !!center && center.y === 0
    if (!center || !block.visible) return
    block.position.copy(center)
    const level = a?.collapsed ?? 0
    const struck = level ? 1 + Math.floor(level / 2) : 0
    const age = a?.blastAge ?? 0
    for (const mesh of draws) mesh.count = 0
    for (let i = 0; i < 4; i++) {
      // Intact signal masts tilt and fall when that corner is hit.
      const { x, z } = pylons[i],
        dx = Math.sign(x)
      const falling = struck > i
      const t = falling
        ? (level === 1 || level % 2 === 0) && struck === i + 1
          ? Math.min(1, age * 0.85)
          : 1
        : 0
      const r = dx * t * t * 1.53,
        ca = Math.cos(r),
        sa = Math.sin(r)
      const pole = (u: number, v: number, w: number, h: number, d: number, c: number, lit = false) => {
        put(lit ? lights : fixtures, x + u * ca + v * sa, v * ca - u * sa + 0.14, z, w, h, d, c, 0, 0, -r)
      }
      pole(0, 3.15, 0.158, 6.3, 0.158, 0x454955)
      pole(-dx * 1.75, 6.2, 3.6, 0.126, 0.165, 0x454955)
      pole(-dx * 3, 5.61, 0.5, 1.28, 0.47, 0x25232a)
      if (!falling) {
        const active = g.road.signal(g.time, 0, Math.round(center.x / 72))
        for (let j = 0; j < 3; j++) {
          const h = 5.235 + j * 0.37
          pole(-dx * 3, h, 0.272, 0.24, 0.488, 0x080c14)
          if (j === active) pole(-dx * 3, h, 0.225, 0.215, 0.513, [0x23ed9c, 0xffac27, 0xff3625][j], true)
        }
      }
      if (!falling) continue
      const pt = scorch[i]
      for (let n = 0; n < 5; n++)
        put(
          soot,
          pt.x + Math.cos(n) * 0.82,
          0.042 + 0.003 * n,
          pt.z + Math.sin(n),
          2.15 + n * 0.36,
          1.9 + n * 0.28,
          1,
          0x1a1518,
          -Math.PI / 2,
          n,
        )
      for (let k = 0; k < 76; k++) {
        const b = shards[i * 76 + k]
        const sec = t === 1 ? 3 : Math.max(0, age - b.delay)
        const travel = 1 - Math.exp(-sec * 2.1)
        const y = Math.max(b.r * 0.57, sec * (b.v - sec * 8.2))
        put(
          chunks,
          pt.x + b.dx * b.speed * 0.74 * travel,
          y,
          pt.z + b.dz * b.speed * 0.72 * travel,
          b.r,
          b.r * 0.7,
          b.r * 0.98,
          b.col,
          k + sec * 1.4,
          k * 3,
          sec * 1.6,
        )
      }
    }
    // The outer corner of each shop block has a destructible glass curtain
    // wall. Broken bays expose the dark interior and structural columns.
    for (let i = 0; i < 4; i++) {
      const sx = i % 2 ? 1 : -1,
        sz = i > 1 ? 1 : -1
      const hit = level >= [2, 1, 6, 4][i]
      shop(i, sx, sz, hit, g.story.life.daylight, g.rain)
      if (!hit) {
        const mid = 16.47 * sx,
          steel = 0x24252b,
          brass = 0xbc9660
        for (const y of [0.14, 3.93, 6.89]) {
          put(fixtures, mid, y, sz * 25.043, 13.98, 0.124, 0.235, steel)
          put(fixtures, mid, y + 0.068, sz * 24.96, 13.94, 0.025, 0.083, brass)
        }
        for (let j = 0; j < 6; j++) {
          const x = sx * (9.565 + j * 2.764)
          put(fixtures, x, 3.48, sz * 25.042, 0.125, 6.89, 0.15, steel)
          put(fixtures, x, 1.982, sz * 24.95, 0.041, 3.74, 0.036, brass)
        }
        for (let j = -2; j <= 2; j++) {
          put(fixtures, mid + j * 2.76, 3.86, sz * 24.55, 2.751, 0.09, 1.14, 0x242f38)
          put(lights, mid + j * 2.76, 3.796, sz * 24.24, 2.43, 0.039, 0.041, 0xffdfad)
          put(fixtures, mid + j * 2.76, 6.976, sz * 25.106, 2.755, 0.147, 0.84, 0x625f57)
        }
        for (const side of [-1, 1]) {
          put(fixtures, mid + side * 0.128, 1.43, sz * 24.984, 0.037, 0.76, 0.069, brass)
          put(fixtures, mid + side * 0.648, 0.29, sz * 25.062, 1.216, 0.23, 0.067, brass)
        }
        put(fixtures, mid, 0.033, sz * 24.57, 2.54, 0.052, 1.02, steel)
        // Recessed side entrance and ribbed stone return.
        for (let j = 0; j < 9; j++)
          put(fixtures, 9.51 * sx, 3.48, sz * (25.42 + j * 0.39), 0.112, 6.96, 0.078, 0x393636)
        for (let j = 0; j < 4; j++)
          put(fixtures, 9.42 * sx, 1.73 + j * 1.49, sz * 27, 0.116, 0.065, 3.21, brass)
      }
      for (let j = 0; j < 5; j++) {
        const x = sx * (10.93 + j * 2.77),
          z = sz * 27
        const height = hit ? Math.max(0.44, j * 1.17 - 1) : 7
        put(fixtures, x, height * 0.5, z, 2.76, height, 3.2, hit ? 0x393332 : 0x6e6966)
        put(fixtures, x, 2.1, sz * 25.28, 0.24, 4.2, 0.32, 0xaca59d, 0, 0, hit ? -0.32 * sx : 0)
        if (!hit || j === 4) {
          put(fixtures, x, 2.16, sz * 25.37, 2.46, 3.83, 0.22, 0x243443)
          put(fixtures, x, 5.4, sz * 25.37, 2.53, 2.21, 0.22, 0x465862)
          put(lights, x, 3.87, sz * 25.23, 2.26, 0.093, 0.19, 0xf5c58c)
        } else {
          put(fixtures, x, 2, sz * 25.7, 2.78, 0.19, 0.66, 0x726757, 0, 0, 0.87 * sx)
          for (let k = 0; k < 8; k++) {
            const b = shards[i * 40 + j * 8 + k]
            put(
              chunks,
              x + b.dx * 1.5,
              b.r + 0.12,
              sz * (23.6 + b.dz * 1.55),
              b.r * 1.85,
              b.r,
              b.r * 2,
              b.col,
              k,
              0,
              j,
            )
          }
        }
      }
    }
    for (const mesh of draws) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
}
