import * as T from 'three'
import { lanes, bins } from './lanes.ts'
import { generator, BLOCK } from './layout.ts'

// Reuse painted surfaces and draw all the hardware of nearby passages in batches.
function painted(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
function alleyFloor() {
  const rand = generator(751)
  return painted(384, 1536, (c) => {
    c.fillStyle = '#58514e'
    c.fillRect(0, 0, 384, 1536)
    for (let k = 0; k < 8; k++) {
      const y = k * 192
      c.fillStyle = 'rgba(18,18,24,.6)'
      c.fillRect(0, y, 384, 2)
      c.fillRect(192, y, 2, 192)
      for (let i = 0; i < 2; i++) {
        c.fillStyle = 'rgba(146,131,120,' + rand() * 0.23 + ')'
        c.fillRect(192 * i + 4, y + 3, 187, 188)
        c.beginPath()
        c.moveTo(i * 192 + 60, y)
        for (let j = 1; j <= 15; j++) c.lineTo(i * 192 + 60 + 3 * j + rand() * 15, y + j * 5)
        c.strokeStyle = '#28222c73'
        c.stroke()
      }
    }
    for (let j = 0; j < 25000; j++) {
      c.fillStyle = j % 3 ? '#19172222' : '#fff3dc17'
      c.fillRect(rand() * 384, rand() * 1536, rand() * 4 + 1, rand() * 4 + 1)
    }
    for (let y = 80; y < 1536; y += 620) {
      c.fillStyle = '#262431'
      c.fillRect(145, y, 94, 48)
      c.fillStyle = '#685957'
      for (let j = 0; j < 15; j++) c.fillRect(149 + j * 6, y + 3, 2, 42)
    }
    const shade = c.createLinearGradient(0, 0, 384, 0)
    ;['#0c0c19e0', '#13162522', '#15223300', '#10131b22', '#0d1018e9'].forEach((col, i) =>
      shade.addColorStop(i / 4, col),
    )
    c.fillStyle = shade
    c.fillRect(0, 0, 384, 1536)
    for (let j = 0; j < 400; j++) {
      const x = (j % 2 ? 0 : 384) + (j % 2 ? 1 : -1) * rand() ** 3 * 142
      c.fillStyle = ['#c3a573', '#d9cdc1', '#b35525', '#171820'][j % 4]
      c.save()
      c.translate(x, rand() * 1536)
      c.rotate(rand() * 5)
      c.fillRect(0, 0, rand() * 7, rand() * 10)
      c.restore()
    }
  })
}
function mural(i: number) {
  const rand = generator(741 + i)
  return painted(768, 512, (c) => {
    c.fillStyle = ['#452b33', '#264351', '#31504c', '#55585b'][i]
    c.fillRect(0, 0, 768, 512)
    c.save()
    c.translate(384, 255)
    c.rotate(-0.119)
    const accent = ['#f09d56', '#39c7d5', '#e7c162', '#ede6cf'][i]
    c.fillStyle = accent
    for (let k = 0; k < 9; k++) {
      c.beginPath()
      c.arc(-280 + k * 71, Math.sin(6 + k * 31) * 38, 72 + (k % 3) * 18, 0, Math.PI * 2)
      c.fill()
      c.fillRect(-317 + rand() * 630, 0, rand() * 4 + 2, 82 + rand() * 145)
    }
    c.textAlign = 'center'
    c.font = '1000 italic 176px sans-serif'
    c.lineJoin = 'round'
    const name = ['NIGHT', 'M14', 'LOCAL', 'RELAY'][i]
    c.strokeStyle = '#191823'
    c.lineWidth = 29
    c.strokeText(name, 0, 70, 608)
    c.fillStyle = '#ffecc4'
    c.fillText(name, 0, 63, 608)
    c.restore()
    for (let y = 0; y < 512; y += 13) {
      c.fillStyle = '#030b145f'
      c.fillRect(0, y, 768, 4)
      c.fillStyle = '#fff4d455'
      c.fillRect(0, y + 5, 768, 1)
    }
    for (let j = 0; j < 6500; j++) {
      c.fillStyle = j % 3 ? '#0c112730' : '#fee3b33a'
      c.fillRect(rand() * 768, rand() * 512, rand() * 4, rand() * 7)
    }
    c.fillStyle = '#181924'
    c.fillRect(480, 444, 262, 49)
    c.font = 'bold 26px monospace'
    c.textAlign = 'right'
    c.fillStyle = '#ffc659'
    c.fillText('LOADING  /  0' + (i + 1), 710, 479)
  })
}
export function serviceLanes(scene: T.Scene) {
  const group = new T.Group()
  scene.add(group)
  const all: T.InstancedMesh[] = []
  function pool(geo: T.BufferGeometry, mat: T.Material, n: number) {
    const mesh = new T.InstancedMesh(geo, mat, n)
    mesh.count = 0
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    group.add(mesh)
    all.push(mesh)
    return mesh
  }
  const metal = pool(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ roughness: 0.63, metalness: 0.23 }),
    3900,
  )
  const pipe = pool(
    new T.CylinderGeometry(0.5, 0.5, 1, 8),
    new T.MeshStandardMaterial({ metalness: 0.39, roughness: 0.51 }),
    1600,
  )
  const bulbs = pool(new T.BoxGeometry(), new T.MeshBasicMaterial({ color: 0xffdfa3 }), 240)
  const concrete = new T.MeshStandardMaterial({ map: alleyFloor(), roughness: 0.81 })
  const road = pool(new T.PlaneGeometry(), concrete, 40)
  const shutters = [0, 1, 2, 3].map((i) =>
    pool(new T.PlaneGeometry(), new T.MeshStandardMaterial({ map: mural(i), roughness: 0.67 }), 30),
  )
  const beam = painted(128, 128, (c) => {
    const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    gr.addColorStop(0, '#ffba5aab')
    gr.addColorStop(0.54, '#ff963037')
    gr.addColorStop(1, '#f7871500')
    c.fillStyle = gr
    c.fillRect(0, 0, 128, 128)
  })
  const glow = pool(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: beam,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    220,
  )
  // One soft contact decal per bin and steam billowing out of the nearest grates.
  const haze = painted(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.56, 'rgba(250,250,255,.5)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
  })
  const shadow = pool(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: haze,
      transparent: true,
      color: 0x080914,
      depthWrite: false,
      opacity: 0.76,
    }),
    64,
  )
  const vents: T.Vector3[] = []
  const steam = Array.from({ length: 16 }, () => {
    const p = new T.Sprite(
      new T.SpriteMaterial({ map: haze, transparent: true, depthWrite: false, color: 0xc4cee4 }),
    )
    group.add(p)
    return p
  })
  const temp = new T.Object3D(),
    transform = new T.Matrix4(),
    matrix = new T.Matrix4(),
    color = new T.Color()
  const list = Array.from(lanes.values()).flat()
  let lastX = Infinity,
    lastZ = Infinity,
    lastQ = -1
  function add(
    m: T.InstancedMesh,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c = 0xffffff,
    yaw = 0,
    tilt = 0,
    roll = 0,
  ) {
    if (m.count >= m.instanceMatrix.count) return
    temp.position.set(x, y, z)
    temp.scale.set(w, h, d)
    temp.rotation.set(tilt, yaw, roll, 'YXZ')
    temp.updateMatrix()
    m.setMatrixAt(m.count, matrix.multiplyMatrices(transform, temp.matrix))
    if (m === metal || m === pipe) m.setColorAt(m.count, color.setHex(c))
    m.count++
  }
  return (view: T.Vector3, q: number, inside: boolean, wet: boolean, time: number) => {
    group.visible = !inside && view.y < 66
    concrete.roughness = wet ? 0.31 : 0.86
    if (!group.visible) return
    for (const [i, b] of steam.entries()) {
      const p = vents[Math.floor(i / 8)]
      b.visible = q > 0 && !!p
      if (!b.visible) continue
      const u = (time * 0.53 + i / 8) % 1
      b.position.copy(p)
      b.position.x += 0.21 * Math.cos(i * 4 + u * 2) + 0.413 * u * u
      b.position.y += 1.28 * u
      b.position.z += 0.25 * Math.sin(i * 1.45 + time)
      b.scale.setScalar(0.38 + 1.19 * u)
      b.material.opacity = (wet ? 0.093 : 0.058) * Math.sin(Math.PI * u)
    }
    if (q === lastQ && Math.abs(view.x - lastX) < 9 && Math.abs(view.z - lastZ) < 9) return
    lastQ = q
    lastX = view.x
    lastZ = view.z
    for (const mesh of all) mesh.count = 0
    vents.length = 0
    const radius = [49, 74, 103][q]
    const distance = (l: { x: number; z: number }) => (l.x - view.x) ** 2 + (l.z - view.z) ** 2
    for (const l of list
      .filter((l) => distance(l) < radius ** 2)
      .sort((a, b) => distance(a) - distance(b))
      .slice(0, 25)) {
      const { width: w, length: len, seed } = l
      transform.makeRotationY(l.alongZ ? 0 : Math.PI / 2).setPosition(l.x, 0, l.z)
      const r = generator(seed),
        iron = 0x282932,
        gun = 0x51505a,
        rust = 0x894633
      const fine = q > 0 && distance(l) < (q > 1 ? 74 : 48) ** 2
      add(
        road,
        0,
        0.018,
        0,
        w + 0.02,
        len > BLOCK / 2 ? BLOCK - 21 : BLOCK / 2 - 13,
        1,
        0xffffff,
        0,
        -Math.PI / 2,
      )
      const long = len > 32
      if (q && vents.length < 2 && distance(l) < 42 ** 2) {
        vents.push(
          new T.Vector3(0, 0.024, (0.5 - 724 / 1536) * (long ? BLOCK - 21 : BLOCK / 2 - 13)).applyMatrix4(
            transform,
          ),
        )
      }
      for (const s of [-1, 1]) {
        const side = (offset: number) => s * (w / 2 - offset)
        const angle = (-Math.PI * s) / 2
        const sign = seed % 2 ? 1 : -1
        const z = s * sign * (long ? len * 0.33 : len * 0.16)
        add(metal, side(0.045), 0.17, 0, 0.12, 0.32, len, gun)
        add(metal, side(0.05), 3.66, 0, 0.17, 0.19, len, iron)
        add(metal, side(0.04), 1.53, z, 0.14, 3.02, 4.65, iron)
        add(shutters[Math.floor(r() * 4)], side(0.122), 1.51, z, 4.26, 2.92, 1, 0xffffff, angle)
        for (const k of [-1, 1]) {
          add(metal, side(0.125), 1.54, z + 2.21 * k, 0.21, 3.08, 0.13, gun)
          add(pipe, side(0.19), 6.1, z + k * 2.59, 0.109, 12.2, 0.109, k < 0 ? rust : gun)
          for (let i = 0; i < (fine ? 6 : 2); i++)
            add(pipe, side(0.19), 0.63 + 1.94 * i, z + k * 2.59, 0.154, 0.104, 0.154, iron)
        }
        add(metal, side(0.21), 3.17, z, 0.47, 0.35, 4.81, gun)
        add(bulbs, side(0.343), 2.96, z, 0.143, 0.073, 1.56)
        add(glow, side(0.263), 2.15, z, 4.05, 3.72, 1, 0xffffff, angle)
        add(glow, side(0.92), 0.046, z, 3.36, 4.9, 1, 0xffffff, 0, -Math.PI / 2)
        const door = -s * sign * (long ? len * 0.34 : len * 0.296)
        add(metal, side(0.082), 1.24, door, 0.23, 2.48, 1.65, iron)
        add(metal, side(0.213), 1.18, door, 0.054, 2.36, 1.37, r() > 0.5 ? 0x365153 : 0x803533)
        add(metal, side(0.276), 1.13, door + 0.463, 0.076, 0.052, 0.241, 0xc5a471)
        add(metal, side(0.251), 1.86, door, 0.043, 0.36, 0.69, iron)
        for (let i = 0; i < 5; i++) add(metal, side(0.284), 1.731 + i * 0.06, door, 0.018, 0.014, 0.68, gun)
        add(bulbs, side(0.183), 2.65, door, 0.24, 0.112, 0.37)
        add(glow, side(0.28), 2.36, door, 2.4, 2.7, 1, 0xffffff, angle)
        if (fine)
          for (let i = 0; i < (long ? 4 : 2); i++) {
            const t = -len * 0.36 + i * 6.92,
              y = 4.61 + r() * 1.6
            add(metal, side(0.242), y, t, 0.513, 0.931, 1.47, 0xbaafa0)
            add(pipe, side(0.518), y, t, 0.819, 0.076, 0.819, iron, 0, 0, Math.PI / 2)
            add(pipe, side(0.564), y, t, 0.231, 0.046, 0.231, gun, 0, 0, Math.PI / 2)
            for (let k = -4; k <= 4; k++)
              add(metal, side(0.596), y + k * 0.093, t, 0.023, 0.017, 1.2, 0x999387)
            add(metal, side(0.181), y - 0.75, t + 0.59, 0.239, 0.774, 0.214, rust)
          }
      }
      for (const { s, t } of bins(l)) {
        const x = s * (w / 2 - 0.58),
          paint = r() > 0.52 ? 0x265451 : 0x2c4557
        add(shadow, x - s * 0.098, 0.03, t, 2.06, 3.39, 1, 0xffffff, 0, -Math.PI / 2)
        add(metal, x, 0.65, t, 0.94, 1.01, 1.97, paint)
        add(metal, x, 1.17, t, 1.03, 0.105, 2.06, iron)
        for (const a of [-1, 1]) {
          add(metal, x, 0.64, t + a * 0.824, 1.01, 1.13, 0.076, paint)
          add(pipe, x, 0.127, t + a * 0.78, 0.224, 0.93, 0.224, iron, 0, 0, Math.PI / 2)
        }
        add(metal, x - s * 0.49, 0.76, t, 0.038, 0.36, 0.77, 0xcebb98)
        for (let j = 0; j < 4; j++)
          add(metal, x - s * 0.519, 0.76, t + (j - 1.5) * 0.168, 0.028, 0.36, 0.087, 0xb05722, 0, -0.43)
        for (let j = 0; j < 7; j++) add(metal, x, 1.239, t + (j - 3) * 0.255, 0.941, 0.042, 0.069, gun)
      }
      for (let j = 0; j < (long ? 4 : 2); j++) {
        const y = 5.16 + r() * 4.17,
          t = ((j + 0.5) * len) / (long ? 4 : 2) - len / 2
        for (let k = 0; k < 8; k++) {
          const a = (k - 4) / 4,
            b = a + 0.25
          const dy = 0.94 * (b * b - a * a)
          add(
            pipe,
            ((a + b) * w) / 4,
            y + 0.47 * (a * a + b * b),
            t,
            0.033,
            Math.hypot(w / 8, dy) + 0.02,
            0.033,
            iron,
            0,
            0,
            -Math.atan2(w / 8, dy),
          )
          if (k % 2 === 1) {
            add(metal, (a * w) / 2, y + 0.94 * a * a - 0.081, t, 0.092, 0.162, 0.092, iron)
            add(bulbs, (a * w) / 2, y + 0.94 * a * a - 0.213, t, 0.098, 0.119, 0.098)
          }
        }
      }
    }
    for (const m of all) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
      m.visible = m.count > 0
    }
  }
}
