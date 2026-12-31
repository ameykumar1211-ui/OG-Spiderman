import { treeBeds } from './sidewalk.ts'
import * as T from 'three'
import { roofs, avenues, generator } from './layout.ts'

// Stream nearby ironwork and roof equipment in a fixed number of draw calls.
export function cityDetails(scene: T.Scene) {
  const mat = new T.MeshStandardMaterial({ roughness: 0.68, metalness: 0.23 })
  const cube = new T.InstancedMesh(new T.BoxGeometry(), mat, 17000)
  const round = new T.InstancedMesh(new T.CylinderGeometry(0.5, 0.5, 1, 22), mat, 1700)
  const roof = new T.InstancedMesh(new T.ConeGeometry(0.5, 1, 20), mat, 110)
  const meshes = [cube, round, roof]
  for (const m of meshes) {
    m.frustumCulled = false
    m.count = 0
    m.receiveShadow = true
    scene.add(m)
  }
  const temp = new T.Object3D(),
    color = new T.Color()
  const draw = (
    m: T.InstancedMesh,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    angle = 0,
  ) => {
    if (m.count >= m.instanceMatrix.count) return
    temp.position.set(x, y, z)
    temp.rotation.z = angle
    temp.scale.set(w, h, d)
    temp.updateMatrix()
    m.setMatrixAt(m.count, temp.matrix)
    m.setColorAt(m.count++, color.setHex(c))
  }
  const blocks = roofs.filter((b) => b.w > 15 && b.d > 13 && b.h > 15)
  let last = ''
  return (view: T.Vector3, q: number) => {
    const x0 = Math.round(view.x / 48) * 48,
      z0 = Math.round(view.z / 48) * 48
    const id = x0 + ',' + z0 + ',' + q
    if (id === last) return
    last = id
    for (const m of meshes) m.count = 0
    const iron = 0x363334
    const radius = [104, 159, 218][q]
    const nearby = blocks.filter((b) => Math.hypot(b.x - x0, b.z - z0) < radius + 124)
    nearby.sort((a, b) => (a.x - x0) ** 2 + (a.z - z0) ** 2 - (b.x - x0) ** 2 - (b.z - z0) ** 2)
    for (const b of nearby) {
      if (b.x === -1044 && b.z === 396) continue
      const range = Math.hypot(b.x - x0, b.z - z0)
      if (b.seed > 0.63 && !(b.x === -474 && b.z === 475) && b.h < 124) {
        const x = b.x - b.w * 0.27,
          z = b.z - b.d * 0.26,
          y = b.h
        for (const a of [-1, 1])
          for (const j of [-1, 1]) {
            draw(cube, x + a * 1.4, y + 1.46, z + j * 1.4, 0.21, 3.04, 0.21, iron)
            draw(cube, x, y + 1.46, z + j * 1.4, 3.97, 0.11, 0.093, iron, a * 0.78)
          }
        draw(round, x, y + 5.52, z, 4.58, 5.24, 4.58, b.seed > 0.77 ? 0x895d43 : 0x9d7044)
        draw(roof, x, y + 8.94, z, 5.18, 1.69, 5.18, 0x526167)
        for (let i = 0; i < 7; i++) draw(round, x, y + 3.03 + 0.83 * i, z, 4.68, 0.109, 4.68, iron)
        for (const a of [-1, 1]) draw(cube, x + a * 0.32, y + 4.35, z + 2.39, 0.06, 8.7, 0.06, iron)
        if (range < radius)
          for (let i = 0; i < 22; i++) draw(cube, x, y + 0.33 + 0.39 * i, z + 2.39, 0.73, 0.065, 0.074, iron)
      }
      if (range > radius) continue
      if ([0, 4, 5].includes(b.style) && b.h < 99) {
        const side = b.z % 72 > 36 ? -1 : 1
        const x = b.x + (b.seed - 0.5) * b.w * 0.48
        const z = b.z + side * (b.d * 0.5 + 0.67)
        const floorHeight = b.h / Math.max(1, Math.floor(b.h / 3.4))
        for (let i = 2; i * floorHeight < b.h - 1; i++) {
          const y = i * floorHeight + 0.26
          draw(cube, x, y, z, 5.91, 0.14, 1.47, iron)
          draw(cube, x, y + 0.96, z + side * 0.63, 5.91, 0.089, 0.093, iron)
          draw(cube, x, y + 0.52, z + side * 0.63, 5.91, 0.052, 0.055, iron)
          for (let k = 0; k <= 12; k++)
            draw(cube, x - 2.9 + 0.483 * k, y + 0.48, z + side * 0.63, 0.042, 0.96, 0.056, iron)
          for (const s of [-1, 1]) {
            draw(cube, x + s * 2.89, y + 0.96, z, 0.056, 0.066, 1.41, iron)
            draw(
              cube,
              x,
              y - floorHeight / 2,
              z + 0.31 * s,
              Math.hypot(3.62, floorHeight),
              0.128,
              0.094,
              iron,
              (i % 2 ? 1 : -1) * Math.atan(floorHeight / 3.62),
            )
          }
          if (range < radius * 0.73)
            for (let n = 0; n < 11; n++)
              draw(
                cube,
                x + (i % 2 ? 1 : -1) * (n / 11 - 0.5) * 3.62,
                y + floorHeight * (n / 11 - 1),
                z,
                0.35,
                0.04,
                0.68,
                iron,
              )
        }
      }
      // Architectural details project from all street-facing sides. These
      // share one instance pool with the rooftop equipment and escape stairs.
      if (range > radius * 0.91) continue
      const era = (b.seed * 13.87) % 1
      const floors = Math.max(1, Math.floor(b.h / 3.4)),
        step = b.h / floors
      for (const sx of [true, false])
        for (const side of [-1, 1]) {
          const span = sx ? b.d : b.w,
            depth = (sx ? b.w : b.d) * 0.5
          const trim = (
            u: number,
            y: number,
            w: number,
            h: number,
            d: number,
            color: number,
            off = d * 0.39,
          ) => {
            draw(
              cube,
              b.x + (sx ? side * (depth + off) : u),
              y,
              b.z + (sx ? u : side * (depth + off)),
              sx ? d : w,
              h,
              sx ? w : d,
              color,
            )
          }
          // Window-mounted condensers, stone surrounds and projecting lobby roofs.
          const street = side * ((sx ? b.x : b.z) - 72 * (Math.floor((sx ? b.x : b.z) / 72) + 0.5)) >= 0
          if (street && q > 0 && range < 87 && b.x !== -474) {
            const stone = [0, 4, 5, 6].includes(b.style)
            const bays = Math.floor(span / (b.style === 5 ? 2.34 : 2.54 + 1.72 * era))
            const seed = generator(Math.floor(b.seed * 56711) + (sx ? 771 : 21) + side)
            const cap = b.seed > 0.5 ? 0xb69c76 : 0x829094
            if (stone) {
              for (let j = 1; j < Math.min(floors, 9); j++) {
                const u = ((Math.floor(seed() * bays) + 0.5) * span) / bays - span / 2
                const y = (j + (b.style === 5 || era > 0.48 ? 0.13 : 0.209)) * step
                trim(u, y, 1.72, 0.137, 0.454, cap)
                if (seed() < 0.38) {
                  trim(u, y + 0.284, 1.091, 0.452, 0.607, 0xb8ada0)
                  for (let n = 0; n < 5; n++)
                    trim(u - 0.088, y + 0.138 + n * 0.071, 0.78, 0.036, 0.047, iron, 0.551)
                } else if (seed() < 0.36) {
                  trim(u, y + 0.166, 1.15, 0.23, 0.415, 0x995739)
                  for (let k = -2; k <= 2; k++)
                    trim(
                      u + k * 0.217,
                      y + 0.303,
                      0.239,
                      0.09 + 0.234 * seed(),
                      0.315,
                      k % 2 ? 0x526a31 : 0x294530,
                    )
                }
              }
            } else if (b.seed > 0.23) {
              trim(0, 3.815, 6.63, 0.249, 2.67, iron)
              trim(0, 3.721, 6.52, 0.047, 0.081, cap, 2.393)
              for (const k of [-1, 1]) {
                trim(k * 2.91, 2.01, 0.218, 3.94, 0.23, cap, 0.154)
                trim(k * 2.91, 3.59, 0.281, 0.144, 2.21, iron)
                trim(k * 0.91, 1.61, 0.074, 3.22, 0.095, iron, 0.242)
              }
              trim(0, 3.21, 2.01, 0.095, 0.153, iron, 0.228)
            }
          }
          if ([0, 4, 5].includes(b.style)) {
            const c = b.style === 5 ? 0xc9b699 : b.seed > 0.5 ? 0x967e6f : 0x625047
            trim(0, b.h - 0.77, span + 0.54, 0.25, 0.56, c)
            trim(0, b.h - 1.16, span + 0.33, 0.11, 0.31, c)
            trim(0, step * 1.32, span + 0.2, 0.18, 0.36, c)
            if (b.style === 5) {
              const n = Math.ceil(span / 5)
              for (let j = 0; j <= n; j++) {
                const u = (j / n - 0.5) * (span - 0.7)
                trim(u, b.h / 2, 0.48, b.h, 0.37, c)
                trim(u, b.h - 1.47, 0.84, 0.37, 0.51, 0xd2bc97)
              }
            } else if (era > 0.56 && range < 112) {
              const n = Math.floor(span / (2.54 + 1.72 * era))
              for (let i = 0; i < n; i++)
                trim(((i + 0.5) * span) / n - span * 0.5, b.h - 1.09, 0.48, 0.57, 0.55, c)
            }
          } else if (b.style === 6) {
            for (let j = 2; j < floors; j += 3) {
              trim(0, j * step, span + 0.85, 0.32, 0.93, 0xb5afa6)
              trim(0, j * step + 0.87, span + 0.71, 0.085, 0.114, iron, 0.78)
              for (const k of [-0.46, 0, 0.46]) trim(k * span, j * step + 0.46, 0.073, 0.82, 0.09, iron, 0.78)
            }
          } else if (era < 0.43 && b.style !== 1) {
            for (let j = 1; j < floors; j++)
              trim(0, j * step, span + 0.6, 0.49, 0.43, b.seed > 0.5 ? 0xc3c0b5 : 0x53616b)
          } else {
            const n = Math.max(2, Math.floor(span / (1.82 + 1.65 * era)))
            for (let j = 0; j <= n; j += era > 0.78 ? 1 : 2) {
              trim(
                (j / n - 0.5) * (span - 0.09),
                b.h / 2,
                0.137,
                b.h,
                0.16 + 0.36 * era,
                b.style === 1 ? 0x9e7956 : 0x88959e,
              )
            }
            if (era > 0.47) trim(0, b.h - 2.5, span + 0.48, 0.235, 0.36, 0xb4b9b3)
          }
        }
    }
    for (const m of meshes) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
  }
}

// Each avenue plane tree has a branched silhouette and a canopy of small leaf clusters.
export function planeTrees(scene: T.Scene, locations: T.Vector3[]) {
  const rng = generator(9803),
    p = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3()
  const coords: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    normals: number[] = []
  const shade = new T.Color()
  // Serrated leaf sprigs replace the old opaque diamond clusters. The leaf
  // surfaces have bent normals to approximate light filtering through a crown.
  const cv = document.createElement('canvas')
  cv.width = cv.height = 256
  const ctx = cv.getContext('2d')!
  for (let j = 0; j < 11; j++) {
    const x = 128 + (j === 10 ? 0 : (j % 2 ? 1 : -1) * (45 + rng() * 33)),
      y = j === 10 ? 43 : 199 - 14 * j + rng() * 15
    ctx.strokeStyle = '#655e32'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(125, 255)
    ctx.quadraticCurveTo(128, y + 59, x, y)
    ctx.stroke()
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate((rng() - 0.5) * 1.58)
    ctx.beginPath()
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16,
        r = (i % 2 ? 0.84 : 1) * (0.87 + 0.13 * Math.cos(5 * a))
      ctx.lineTo(33 * r * Math.sin(a), 39 * r * Math.cos(a))
    }
    const grad = ctx.createLinearGradient(-25, -36, 8, 36)
    grad.addColorStop(0, '#ffffcb')
    grad.addColorStop(0.56, '#ced69d')
    grad.addColorStop(1, '#81916c')
    ctx.fillStyle = grad
    ctx.fill()
    ctx.fillStyle = '#d5dc94'
    ctx.fillRect(-0.72, -28, 1.44, 63)
    ctx.restore()
  }
  const map = new T.CanvasTexture(cv)
  map.anisotropy = 4
  const norm = new T.Vector3()
  for (let i = 0; i < 1320; i++) {
    const l = i % 17,
      phi = l * 2.4,
      radius = (1.12 + 0.31 * Math.sin(l * 67)) * Math.cbrt(rng())
    const u = rng() * 6.283,
      v = rng() * 2 - 1,
      r = radius * Math.sqrt(1 - v * v)
    const reach = 1.77 - 0.052 * l + 0.34 * Math.sin(l * 19)
    p.set(
      Math.cos(phi) * reach + r * Math.cos(u),
      4.18 + l * 0.153 + v * radius,
      Math.sin(phi) * reach + r * Math.sin(u),
    )
    a.set(rng() - 0.5, rng() - 0.4, rng() - 0.5)
      .normalize()
      .multiplyScalar(0.176 + rng() * 0.17)
    b.set(rng() - 0.5, rng() - 0.5, rng() - 0.5)
      .cross(a)
      .normalize()
      .multiplyScalar(0.181 + rng() * 0.16)
    shade.setHSL(0.184 + 0.043 * rng(), 0.48 + 0.2 * rng(), 0.068 + rng() * 0.081 + 0.053 * (p.y - 3))
    norm
      .set(p.x, p.y - 4.3, p.z)
      .addScaledVector(a, 2)
      .normalize()
    for (const j of [0, 1, 2, 0, 2, 3]) {
      const w = j === 1 || j === 2 ? 1 : -1,
        h = j > 1 ? 1 : -1
      coords.push(p.x + a.x * w + b.x * h, p.y + a.y * w + b.y * h, p.z + a.z * w + b.z * h)
      normals.push(norm.x, norm.y, norm.z)
      uv.push(0.5 + w * 0.5, 0.5 + h * 0.5)
      shade.toArray(colors, colors.length)
    }
  }
  const geo = new T.BufferGeometry()
  for (const [key, data, n] of [
    ['position', coords, 3],
    ['normal', normals, 3],
    ['uv', uv, 2],
    ['color', colors, 3],
  ] as const)
    geo.setAttribute(key, new T.Float32BufferAttribute(data, n))
  const leafMat = new T.MeshLambertMaterial({ map, side: T.DoubleSide, vertexColors: true, alphaTest: 0.41 })
  const wind = { value: 0 }
  leafMat.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind
    shader.vertexShader =
      'uniform float wind;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    transformed.x+=.018*max(0.,position.y-3.)*sin(wind*1.9+instanceMatrix[3].x+position.z*1.5+position.y);
    `,
      )
  }
  const leaves = new T.InstancedMesh(geo, leafMat, 64)
  leaves.onBeforeRender = () => {
    wind.value = performance.now() * 0.001
  }
  const trunk = new T.InstancedMesh(
    new T.CylinderGeometry(0.096, 0.179, 1, 11),
    new T.MeshLambertMaterial({ color: 0x4f4235 }),
    1664,
  )
  for (const m of [trunk, leaves]) {
    m.frustumCulled = false
    m.castShadow = m.receiveShadow = true
    scene.add(m)
  }
  const temp = new T.Object3D()
  const beds = treeBeds(scene)
  const spots = avenues.flatMap((center) =>
    [-1, 1].flatMap((s) =>
      [-1, 1].flatMap((k) =>
        [
          [20.56, 21.68],
          [22, 15],
          [10, 31],
        ].map(([x, z]) => center.clone().add(new T.Vector3(s * x, 0.04, k * z))),
      ),
    ),
  )
  const nearby = new Set<T.Vector3>()
  return (view: T.Vector3, q: number) => {
    nearby.clear()
    trunk.count = leaves.count = 0
    const distance = (p: T.Vector3) => (p.x - view.x) ** 2 + (p.z - view.z) ** 2
    const near = spots.filter((p) => distance(p) < [74, 128, 174][q] ** 2)
    const range = [29, 52, 84][q] ** 2
    const street = locations.filter((p) => distance(p) < range).sort((a, b) => distance(a) - distance(b))
    for (const p of street.slice(0, Math.max(0, Math.min([6, 18, 40][q], 64 - near.length)))) {
      nearby.add(p)
      near.push(p)
    }
    beds(near.slice(0, 64), q)
    for (const place of near.slice(0, 64)) {
      const yaw = place.x * 0.5 + place.z * 0.181,
        scale = 1.015 + 0.164 * Math.sin(yaw)
      temp.position.copy(place)
      temp.rotation.set(0, yaw, 0)
      temp.scale.setScalar(scale)
      temp.updateMatrix()
      leaves.setMatrixAt(leaves.count++, temp.matrix)
      for (let j = 0; j < 17; j++) {
        const phi = j * 2.4 + yaw
        const high = 4.18 + j * 0.153,
          radius = 1.77 - 0.052 * j + 0.34 * Math.sin(j * 19)
        const off = new T.Vector3(Math.cos(phi) * radius, 0, -Math.sin(phi) * radius)
        const start = new T.Vector3().copy(place).addScaledVector(off, 0.12 * scale)
        start.y += scale * (2.88 + 0.04 * j)
        const end = off.clone().setY(high).multiplyScalar(scale).add(place)
        temp.position.lerpVectors(start, end, 0.5)
        temp.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP, end.clone().sub(start).normalize())
        temp.scale.set(0.212 * scale, start.distanceTo(end), 0.212 * scale)
        temp.updateMatrix()
        trunk.setMatrixAt(trunk.count++, temp.matrix)
      }
      for (let i = 0; i <= 5; i++) {
        const a = i * 2.4 + yaw
        temp.position
          .copy(place)
          .add(
            new T.Vector3(
              i ? Math.cos(a) * 0.61 : 0,
              i ? 3.59 : 1.93,
              i ? -Math.sin(a) * 0.61 : 0,
            ).multiplyScalar(scale),
          )
        temp.rotation.set(0, a, i ? -0.626 : 0, 'YXZ')
        temp.scale.set(i ? 0.51 : 1, i ? 2.44 : 3.92, i ? 0.51 : 1).multiplyScalar(scale)
        temp.updateMatrix()
        trunk.setMatrixAt(trunk.count++, temp.matrix)
      }
    }
    trunk.instanceMatrix.needsUpdate = leaves.instanceMatrix.needsUpdate = true
    return nearby
  }
}
