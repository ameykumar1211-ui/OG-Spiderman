import * as T from 'three'
import type { Surfaces } from './lighting.ts'
import { generator } from './layout.ts'

// A separate world behind the 14B windows. Distant planes and front railings
// have different depths so the view changes as the camera crosses the room.
function panorama() {
  const rng = generator(7631)
  const c = document.createElement('canvas')
  c.width = 1536
  c.height = 1024
  const p = c.getContext('2d')!
  const sky = p.createLinearGradient(0, 0, 0, 738)
  sky.addColorStop(0, '#759bc6')
  sky.addColorStop(0.65, '#ffdab1')
  sky.addColorStop(1, '#ffd7bf')
  p.fillStyle = sky
  p.fillRect(0, 0, 1536, 1024)
  for (let n = 0; n < 4; n++) {
    let x = -50
    while (x < 1540) {
      const w = 33 + Math.floor(rng() * 67) + n * 49,
        y = 260 + rng() * 270 + n * 109
      p.fillStyle = ['#b4acac', '#9d9290', '#897978', '#605b5c'][n]
      p.fillRect(x, y, w, 1030 - y)
      p.fillRect(x + w * 0.48, y - 19, w * 0.33, 20)
      if (rng() > 0.68) p.fillRect(x + w * 0.6, y - 82, 3, 74)
      p.fillStyle = ['#a79f9f', '#827d80', '#6e6266', '#4b4649'][n]
      p.fillRect(x + w * 0.78, y, w * 0.22, 1030 - y)
      const step = 5 + n * 5
      for (let a = x + 6; a < x + w * 0.76; a += step)
        for (let b = y + 9; b < 1024; b += 1.4 * step) {
          p.fillStyle = rng() < 0.12 ? '#ffdb9d' : ['#bdb4ab', '#85848a', '#565967', '#393741'][n]
          p.fillRect(a, b, step * 0.53, step * 0.84)
        }
      x += w + 3 + rng() * 25
    }
  }
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  return t
}
type Box = (
  root: T.Group,
  material: number | T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r?: number,
) => T.Mesh
export function furnish(room: T.Group, maps: Surfaces, box: Box) {
  const rng = generator(941),
    sky = panorama()
  const windowMat = new T.MeshBasicMaterial({ map: sky, toneMapped: false })
  const city = new T.MeshBasicMaterial({ map: sky, color: 0xffe9d6 })
  const trim = 0x37343a,
    wood = 0x633c27,
    paper = 0xfff1d3
  const paint = [0x8f3928, 0xbe995c, 0x373d45, 0x215054, 0x2c395d, 0x8f7761, paper]
  const wool = new T.MeshStandardMaterial({ color: 0x9b8067, normalMap: maps.knit, roughness: 0.91 })
  const item = (
    m: number | T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
  ) => box(room, m, x, y, z, w, h, d, r)
  // Full-depth porch. Put the view beyond the rail instead of across the door.
  item(windowMat, 0, 3, -36, 102, 49, 0.05)
  for (const side of [-1, 1]) {
    item(windowMat, side * 29, 3, -9, 0.05, 49, 64)
    item(trim, side * 3.32, 1.05, -5.14, 0.07, 0.075, 3.26)
    for (let n = 0; n < 15; n++) item(trim, side * 3.32, 0.53, -3.61 - n * 0.222, 0.029, 1.06, 0.028)
    for (let i = 0; i < 3; i++) {
      const x = side * (6.7 + i * 5.8),
        h = 4 + rng() * 6
      item(0x72574b, x, h - 11, -18 - i * 4, 4.8, 22, 5)
      item(0x585158, x, h, -18 - i * 4, 5.02, 0.28, 5.3)
      item(trim, x + 0.76, h + 0.46, -18 - i * 4, 1.4, 0.86, 1.61)
      for (let a = 0; a < 4; a++)
        for (let b = 0; b < 12; b++)
          item(
            rng() < 0.12 ? 0xffdda1 : 0x304453,
            x + a * 1.1 - 1.65,
            h - b * 1.52 - 1,
            -15.46 - i * 4,
            0.72,
            1.03,
            0.095,
          )
    }
  }
  for (let i = 0; i < 19; i++)
    item(i % 3 ? 0x896048 : 0x76503d, 0, -0.057, -3.61 - i * 0.17, 6.74, 0.114, 0.164)
  item(trim, 0, 1.05, -6.74, 6.72, 0.08, 0.08)
  for (let i = -17; i <= 17; i++) item(trim, i * 0.193, 0.525, -6.74, 0.026, 1.05, 0.028)
  item(wood, -2.38, 0.34, -4.67, 0.88, 0.64, 0.91, 0.055)
  item(wool, -2.38, 0.68, -4.67, 0.9, 0.14, 0.93, 0.059)
  item(wool, -2.38, 0.85, -4.24, 0.9, 0.54, 0.16, 0.06)
  for (let i = 0; i < 3; i++) {
    let z = -5.19 - i * 0.53
    item(0x95442e, 2.78, 0.24, z, 0.51, 0.48, 0.47, 0.072)
    item(0xac6744, 2.78, 0.51, z, 0.55, 0.09, 0.51, 0.032)
    for (let a = 0; a < 14; a++) {
      let leaf = item(
        a % 2 ? 0x516433 : 0x284e31,
        2.78 + Math.sin(a) * 0.17,
        0.66 + rng() * 0.22,
        z + Math.cos(a) * 0.18,
        0.086,
        0.49,
        0.028,
        0.013,
      )
      leaf.rotation.set(0.72 * Math.cos(a), a * 0.6, -0.77 * Math.sin(a))
    }
  }
  // Pen tray, open lab notebook, street prints drying over the bed.
  for (let i = 0; i < 2; i++) {
    item(paper, 2.86 + i * 0.22, 0.852, -1.66, 0.21, 0.025, 0.29)
    for (let n = 0; n < 8; n++)
      item(0x445167, 2.86 + i * 0.22, 0.866, -1.76 + n * 0.024, 0.11 + rng() * 0.07, 0.002, 0.005)
  }
  item(0x962d22, 3.15, 0.868, -1.59, 0.012, 0.012, 0.195).rotation.y = 0.34
  item(trim, -2.45, 2.25, -3.36, 1.83, 0.009, 0.018)
  for (let i = 0; i < 4; i++) {
    const x = -3.08 + i * 0.41
    item(paper, x, 2.05, -3.33, 0.36, 0.43, 0.022)
    item(i % 2 ? city : paint[i], x, 2.09, -3.316, 0.32, 0.3, 0.012)
    item(wood, x, 2.25, -3.296, 0.04, 0.11, 0.029)
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 14; j++) {
      const x = 1.29 + j * 0.028
      item(wool, s * x, 1.57, -3.13 + 0.04 * Math.sin(1.7 * j), 0.052, 3.06, 0.084, 0.02)
    }
    item(trim, s * 1.07, 1.38, -3.16, 0.029, 0.47, 0.051)
  }
  // Recessed wardrobe with two brass pulls and louvers.
  for (const s of [-1, 1]) {
    item(wood, 2.09 + s * 0.537, 1.36, 3.195, 1.07, 2.72, 0.49, 0.02)
    item(0x77523b, 2.09 + s * 0.537, 1.4, 2.93, 0.913, 2.35, 0.035, 0.012)
    item(0xc3995b, 2.09 + s * 0.083, 1.14, 2.876, 0.03, 0.28, 0.064, 0.01)
    for (let j = 0; j < 15; j++) item(wood, 2.09 + s * 0.537, 2.44 - j * 0.061, 2.89, 0.82, 0.041, 0.042)
  }
  // A reading corner. Shelves, textbooks, a camera and contact prints.
  for (let j = 0; j < 3; j++) {
    const y = 1.13 + j * 0.49
    item(wood, 3.29, y, 0.68, 0.37, 0.059, 2.86)
    let z = -0.56
    for (let n = 0; n < 32; n++) {
      const w = 0.03 + rng() * 0.064,
        h = 0.17 + rng() * 0.2
      if (z + w > 1.98) break
      item(paint[Math.floor(7 * rng())], 3.297, y + 0.029 + h * 0.5, z, 0.247, h, w, 0.004)
      item(0xd9bb82, 3.169, y + h * 0.8, z, 0.01, 0.014, w * 0.88)
      z += w + 0.01
      if (n === 9) z += 0.31
    }
  }
  item(wood, 3.27, 0.48, 0.68, 0.44, 0.96, 2.87, 0.013)
  for (let i = -1; i <= 1; i++) {
    item(0x815c41, 3.023, 0.5, 0.68 + i * 0.895, 0.044, 0.77, 0.87, 0.023)
    item(trim, 2.98, 0.73, 0.68 + i * 0.895, 0.05, 0.022, 0.21)
  }
  for (let i = 0; i < 3; i++) {
    item(trim, -3.439, 1.997, -1.31 + i * 1.44, 0.07, 1.28, 1.053)
    item(paper, -3.397, 1.997, -1.31 + i * 1.44, 0.022, 1.211, 0.984)
    item(i === 1 ? city : paint[i], -3.375, 2.043, -1.31 + i * 1.44, 0.024, 0.99, 0.848)
    if (i !== 1)
      for (let k = 0; k < 9; k++)
        item(
          0xe7c799,
          -3.354,
          1.928 + k * 0.065,
          -1.31 + i * 1.44,
          0.01,
          0.012,
          0.66 * Math.sin(0.33 * k + 0.2),
        )
  }
  item(wood, 2.47, 1.985, -3.36, 1.72, 1.315, 0.08)
  item(0xab7854, 2.47, 1.985, -3.3, 1.62, 1.205, 0.05)
  for (let i = 0; i < 9; i++) {
    const x = 1.907 + (i % 3) * 0.55,
      y = 1.64 + Math.floor(i / 3) * 0.35
    item(paper, x, y, -3.25, 0.45, 0.296, 0.025).rotation.z = (rng() - 0.5) * 0.13
    if (i % 3 === 0) item(city, x, y + 0.013, -3.23, 0.388, 0.211, 0.018)
    else
      for (let j = 0; j < 6; j++)
        item(trim, x - 0.03, y + 0.066 - 0.029 * j, -3.233, 0.192 + rng() * 0.164, 0.008, 0.015)
    item(0x872217, x, y + 0.117, -3.21, 0.033, 0.033, 0.04, 0.015)
  }
  item(0x2f3438, 3.013, 0.922, -1.71, 0.27, 0.18, 0.157, 0.018)
  item(trim, 3.013, 0.922, -1.595, 0.135, 0.135, 0.14, 0.065)
  item(0x456171, 3.013, 0.922, -1.522, 0.095, 0.095, 0.012, 0.005)
  for (let i = 0; i < 3; i++)
    item(paint[i + 1], 1.872, 0.855 + i * 0.038, -1.56, 0.31, 0.038, 0.39, 0.006).rotation.y = 0.12 * i
  item(wool, 0.02, 0.021, 0.5, 2.613, 0.022, 3.62)
  for (const s of [-1, 1]) {
    for (const n of [0, 0.058, 0.17]) item(0x644938, s * (1.242 - n), 0.034, 0.5, 0.026, 0.006, 3.55)
    for (const n of [0, 0.086, 0.13]) item(0x674f41, 0, 0.034, 0.5 + s * (1.7 - n), 2.43, 0.005, 0.029)
  }
  // Model the folds and droop of the blanket rather than printing creases.
  const duvet = new T.PlaneGeometry(2.29, 2.31, 76, 60)
  const pos = duvet.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getY(i)
    const roll = Math.max(0, Math.abs(x) - 0.826),
      end = Math.max(0, z - 0.901)
    const fold =
      0.019 * Math.sin(10 * x + 3 * z) + 0.013 * Math.sin(z * 17 - 9 * x) + 0.008 * Math.cos(z * 21 + x * 17)
    pos.setXYZ(
      i,
      -2.44 + x - Math.sign(x) * roll * 0.58,
      0.827 + fold - 1.2 * (roll + end) + 0.045 * Math.exp(-((z + 0.918) ** 2) * 53),
      0.399 + z - end * 0.69,
    )
  }
  duvet.computeVertexNormals()
  const cloth = new T.MeshStandardMaterial({
    color: 0x354a64,
    normalMap: maps.knit,
    roughness: 0.84,
    side: T.DoubleSide,
  })
  room.add(new T.Mesh(duvet, cloth))
  const sun = new T.PointLight(0xffe4c9, 12, 7)
  sun.position.set(-0.8, 2.22, -2.76)
  room.add(sun)
  return (day: number) => {
    windowMat.color.setRGB(0.06 + day * 1.2, 0.095 + day * 1.08, 0.2 + day * 0.96)
    sun.intensity = 1.9 + day * 19
  }
}
