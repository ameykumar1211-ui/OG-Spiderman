import * as T from 'three'
import { makeAunt } from './hero.ts'
import type { Game } from './game.ts'
import type { Surfaces } from './lighting.ts'
import {
  readers,
  flightX,
  footZ,
  landingZ,
  upperY,
  campusPeople,
  classroomRows,
  lectures,
  bays,
} from './campus.ts'
type Box = (
  root: T.Group,
  m: number | T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r?: number,
) => T.Mesh
type Label = (text: string, bg?: string) => T.Material
function painting(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
function medallion(ctx: CanvasRenderingContext2D) {
  ctx.translate(256, 256)
  ctx.fillStyle = '#113441'
  ctx.strokeStyle = ctx.fillStyle = '#193846'
  ctx.beginPath()
  ctx.arc(0, 0, 253, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#e6bf73'
  ctx.lineWidth = 5
  for (const r of [240, 224, 165]) {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.fillStyle = '#fadd9d'
  ctx.textAlign = 'center'
  ctx.font = 'bold 33px Georgia'
  const letters = 'MIDTOWN COLLEGE  ◆  NEW YORK  ◆  '
  for (let i = 0; i < letters.length; i++) {
    ctx.fillText(letters[i], 0, -183)
    ctx.rotate((2 * Math.PI) / letters.length)
  }
  ctx.font = 'bold 132px Georgia'
  ctx.fillText('M', 0, 35)
  ctx.font = '24px Georgia'
  ctx.fillText('1 8 9 6', 0, 85)
}
export function buildCollege(
  lab: T.Group,
  front: T.Group,
  maps: Surfaces,
  box: Box,
  sign: Label,
  light: (o: T.Group, x: number, y: number, z: number, c: number, n: number) => T.PointLight,
) {
  const navy = 0x183b48,
    brass = 0xb68d54,
    pale = 0xe2d5bd,
    frame = 0x263236
  const sun = new T.MeshBasicMaterial({ color: 0xffedc8 })
  const sky = new T.MeshBasicMaterial({ color: 0xb3d6ee })
  const stone = new T.MeshStandardMaterial({ map: maps.concrete, color: pale })
  const brick = new T.MeshStandardMaterial({ map: maps.brick, color: 0xa56452, roughness: 0.89 })
  const wood = new T.MeshStandardMaterial({ map: maps.timber, color: 0xd9b486, roughness: 0.46 })
  const glass = new T.MeshStandardMaterial({ color: 0x477689, metalness: 0.82, roughness: 0.18 })
  const seal = new T.MeshBasicMaterial({ map: painting(512, 512, medallion), alphaTest: 0.5 })
  function badge(parent: T.Group, x: number, y: number, z: number, w: number, flat = false) {
    const disc = new T.Mesh(new T.PlaneGeometry(w, w), seal)
    disc.position.set(x, y, z)
    if (flat) disc.rotation.x = -Math.PI / 2
    const holder = new T.Group()
    holder.add(disc)
    parent.add(holder)
  }
  // A limestone entrance and clock tower share the occupied city block.
  box(front, stone, 0, 10.46, -1.59, 11, 12.78, 0.31)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = side * (7.25 + i * 3.49)
      box(front, brick, x, 8.5, -1.45, 3.51, 16.94, 0.36)
      for (let floor = 0; floor < 4; floor++) {
        const y = 2.28 + floor * 3.91
        box(front, stone, x, y, -1.21, 2.34, 3.05, 0.22)
        box(front, glass, x, y, -1.05, 1.98, 2.78, 0.13)
        box(front, frame, x, y, -0.95, 0.08, 2.81, 0.12)
        box(front, frame, x, y + 0.52, -0.95, 2, 0.08, 0.12)
        box(front, stone, x, y - 1.5, -1.01, 2.63, 0.21, 0.55)
      }
    }
    for (const j of [1, 2, 3]) {
      const x = side * (j * 1.87 - 0.74)
      box(front, glass, x, 9.91, -1.3, 1.76, 10.8, 0.28)
      box(front, stone, x + 0.82 * side, 9.48, -0.65, 0.47, 10.54, 1.6)
      for (const y of [5.21, 8.4, 11.6]) box(front, brass, x, y, -1, 1.86, 0.13, 0.42)
    }
    box(front, sign('M   /   1896', '#7f2b2d'), side * 7.36, 7.9, -0.56, 2.9, 0.66, 0.1)
  }
  for (const y of [0.49, 4.36, 16.48, 16.94]) box(front, stone, 0, y, -1.23, 46, 0.37, 0.89)
  box(front, stone, 0, 14.56, -0.48, 11.21, 3.86, 1.56)
  badge(front, 0, 14.61, 0.35, 3.21)
  const clock = new T.MeshBasicMaterial({
    map: painting(512, 512, (ctx) => {
      ctx.fillStyle = '#132935'
      ctx.fillRect(0, 0, 512, 512)
      ctx.translate(256, 256)
      ctx.fillStyle = '#fff1ce'
      ctx.beginPath()
      ctx.arc(0, 0, 237, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#2b3843'
      for (let i = 0; i < 12; i++) {
        ctx.fillRect(-8, -222, 16, 46)
        ctx.rotate(Math.PI / 6)
      }
    }),
  })
  box(front, clock, 0, 21.5, -23.95, 6, 6, 0.15)
  const hands = [0, 1].map((i) => {
    const hand = new T.Group()
    front.add(hand)
    hand.position.set(0, 21.5, -23.79)
    box(hand, frame, 0, i ? 0.95 : 0.63, 0, 0.15, i ? 2.17 : 1.56, 0.06)
    return hand
  })
  // Skylit gallery, inset stone floor and repeated ribs.
  const tile = new T.MeshStandardMaterial({ color: 0xd9cdb8, map: maps.concrete, roughness: 0.36 })
  box(lab, tile, 0, -0.084, 11.3, 40, 0.17, 15.4)
  box(lab, stone, 0, 3.7, 19.12, 40, 7.4, 0.24)
  box(lab, stone, 0, 3.99, 3.52, 40, 1.09, 0.21)
  // One continuous staircase and reading gallery above all three wings.
  const X = flightX,
    Y = upperY,
    rise = Y / 26,
    run = (footZ - landingZ) / 26
  box(lab, tile, 0, Y - 0.08, -1.2, 40, 0.16, 9.6)
  box(lab, tile, X, Y - 0.08, 5.15, 2.71, 0.16, 3.1)
  box(lab, stone, 0, Y + 2.81, -1.2, 40, 0.12, 9.6)
  box(lab, sky, 0, Y + 1.42, -6.07, 40, 2.84, 0.14)
  for (let i = -10; i <= 10; i++) box(lab, frame, i * 2, Y + 1.4, -5.93, 0.09, 2.82, 0.16)
  for (const side of [-1, 1]) {
    box(lab, brick, side * 20, Y + 1.4, -1.2, 0.15, 2.8, 9.6)
    const end = side * 20,
      start = X + side * 1.37
    box(lab, stone, (end + start) / 2, Y + 1.39, 3.5, Math.abs(end - start), 2.8, 0.21)
    box(lab, brass, X + 1.29 * side, Y + 0.9, 5.11, 0.075, 0.08, 3.31)
    for (let k = 0; k < 8; k++) box(lab, frame, X + 1.29 * side, Y + 0.46, 3.66 + k * 0.43, 0.034, 0.92, 0.04)
    const x = side * 12
    box(
      lab,
      sign(side < 0 ? '02    /    LIBRARY' : '02    /    PHOTO CLUB'),
      x,
      Y + 2.25,
      -5.78,
      5.8,
      0.81,
      0.09,
    )
    box(lab, wood, x, Y + 0.76, -1, 4.62, 0.12, 1.39)
    for (const d of [-2, 2]) box(lab, frame, x + d, Y + 0.38, -1, 0.12, 0.76, 1.19)
    for (let k = 0; k < 4; k++) {
      const a = x - 1.68 + 1.11 * k
      box(lab, navy, a, Y + 0.86, -1, 0.55, 0.063, 0.37)
      if (side === 1) {
        box(lab, frame, a, Y + 1, -1.17, 0.4, 0.28, 0.24)
        box(lab, glass, a, Y + 0.99, -1, 0.22, 0.21, 0.19, 0.07)
      } else box(lab, 0xffefd0, a, Y + 0.901, -1, 0.49, 0.029, 0.32)
      const h = x - 5.1 + 3.44 * k
      for (let row = 0; row < 4; row++) {
        const y = Y + row * 0.39 + 0.18
        box(lab, wood, h, y, -5.43, 3.36, 0.061, 0.61)
        for (let n = 0; n < 17; n++) {
          const height = 0.21 + 0.105 * Math.abs(Math.sin(n + row))
          box(
            lab,
            [0x69413a, navy, 0x9e723f, 0x395f54, 0xc8ba93][(row * 7 + n * 3 + k) % 5],
            h - 1.45 + 0.18 * n,
            y + 0.028 + height / 2,
            -5.42,
            0.168,
            height,
            0.38,
          )
        }
      }
    }
    // Suspended studio lamps, a runner, steel supports for the stacks
    // and prints hung in the photo club.
    for (let n = -3; n <= 3; n++) {
      const u = x + 2.13 * n
      box(lab, frame, u, Y + 2.68, -1, 0.23, 0.13, 4.75)
      box(lab, sun, u, Y + 2.6, -1, 0.21, 0.052, 4.62)
    }
    box(lab, side < 0 ? 0x83432c : navy, x, Y + 0.009, -1, 6.93, 0.014, 3.72)
    for (const sign of [-1, 1]) {
      box(lab, brass, x + sign * 3.28, Y + 0.019, -1, 0.035, 0.009, 3.42)
      box(lab, brass, x, Y + 0.019, -1 + sign * 1.68, 6.6, 0.009, 0.029)
    }
    for (let n = 0; n < 5; n++) {
      box(lab, wood, x - 6.82 + n * 3.42, Y + 0.81, -5.43, 0.092, 1.62, 0.63)
      const u = x - 6.17 + n * 2.97
      box(lab, wood, u, Y + 1.52, 3.33, 2.32, 1.46, 0.07)
      box(lab, 0xf1dfc4, u, Y + 1.52, 3.28, 2.21, 1.35, 0.035)
      box(lab, side < 0 ? navy : 0x785445, u, Y + 1.54, 3.255, 1.97, 1.1, 0.028)
      for (let j = 0; j < 11; j++) {
        const h = 0.18 + 0.66 * Math.abs(Math.sin(j * 42.57 + n))
        box(lab, side < 0 ? brass : 0xffd391, u - 0.84 + j * 0.166, Y + 1.09 + h * 0.5, 3.22, 0.12, h, 0.029)
      }
    }
    light(lab, x, Y + 2.32, -0.77, 0xffe1c4, 16)
  }
  for (let n = 0; n < 26; n++) {
    const z = footZ - run * (n + 0.5),
      h = (n + 1) * rise
    box(lab, stone, X, h - 0.113, z, 2.69, 0.226, run + 0.02)
    box(lab, brass, X, h + 0.001, z + 0.141, 2.67, 0.007, 0.047)
    for (const s of [-1, 1]) {
      box(lab, frame, X + s * 1.29, h + 0.46, z, 0.04, 0.92, 0.043)
      box(lab, wood, X + s * 1.29, h + 0.92, z, 0.082, 0.089, 0.41).rotation.x = Math.atan(rise / run)
    }
  }
  box(lab, sign('2F   /   LIBRARY   •   PHOTO CLUB', '#7a3323'), X, Y + 2.01, 3.75, 2.91, 0.45, 0.075)
  light(lab, X, Y + 1.95, 1.8, 0xffe3ca, 11)
  box(lab, sky, 0, 7.48, 11.35, 40, 0.1, 15.8)
  for (let i = -10; i <= 10; i++) {
    box(lab, frame, i * 2, 7.32, 11.31, 0.11, 0.27, 15.77)
    box(lab, 0xb4a995, i * 2, 0.004, 11.31, 0.013, 0.007, 15.4)
  }
  for (let i = 0; i < 8; i++) box(lab, 0xb4a995, 0, 0.005, 4.4 + 2 * i, 40, 0.006, 0.013)
  for (let i = 0; i < 4; i++) {
    const z = 4.13 + 4.65 * i
    box(lab, navy, 0, 7.23, z, 40, 0.42, 0.15)
    box(lab, sun, 0, 7, z, 38, 0.04, 0.062)
  }
  for (const side of [-1, 1]) {
    box(lab, stone, side * 12.3, -0.078, -1.22, 15.4, 0.17, 9.68)
    box(lab, stone, side * 12.3, 2.2, -6.06, 15.46, 4.45, 0.19)
    box(lab, stone, side * 12.3, 4.49, -1.2, 15.6, 0.18, 9.68)
    box(lab, stone, side * 20, 2.22, -1.2, 0.18, 4.5, 9.72)
    box(lab, stone, side * 4.6, 2.18, -4.74, 0.16, 4.46, 2.67)
    box(lab, stone, side * 4.6, 3.94, -0.2, 0.14, 1.04, 7.65)
    for (const x of [7.6, 12, 16.4]) {
      box(lab, frame, x * side, 4.16, -1.25, 0.48, 0.13, 6)
      box(lab, sun, x * side, 4.07, -1.25, 0.39, 0.07, 5.86)
    }
    box(lab, sky, side * 20, 3.8, 11.3, 0.08, 7.6, 15.4)
    for (let i = 0; i < 11; i++) box(lab, frame, 19.9 * side, 3.8, 3.67 + i * 1.51, 0.19, 7.6, 0.089)
    for (const y of [0.55, 2.47, 4.45, 6.45]) box(lab, frame, 19.91 * side, y, 11.35, 0.18, 0.13, 15.45)
    for (const z of [6.2, 12.55, 17.3]) {
      box(lab, stone, 6.55 * side, 3.6, z, 0.64, 7.3, 0.64)
      for (const y of [0.27, 6.98]) box(lab, navy, 6.55 * side, y, z, 0.78, 0.54, 0.78)
      box(lab, brass, 6.55 * side, 0.59, z, 0.76, 0.065, 0.76)
    }
    box(lab, navy, 6.55 * side, 0.25, 9.4, 1, 0.5, 3.6)
    box(lab, wood, 6.55 * side, 0.51, 9.4, 1.11, 0.1, 3.71)
    for (const z of [9.75, 14.15]) {
      box(lab, wood, 15.36 * side, 0.77, z, 5.59, 0.09, 1.3)
      for (const x of [13, 17.5]) box(lab, frame, x * side, 0.36, z, 0.13, 0.73, 1.14)
      for (let j = 0; j < 6; j++)
        box(
          lab,
          j % 3 ? navy : brass,
          side * (13.5 + 0.6 * j),
          0.86,
          z + 0.16 * Math.sin(j),
          0.39,
          0.08,
          0.54,
        ).rotation.y = 0.21 * j
    }
    for (const x of [3.63, 3.79])
      box(lab, x === 3.63 ? navy : brass, x * side, 0.011, 11.21, 0.095, 0.009, 15.48)
    for (let k = 0; k < 5; k++) {
      const x = side * (4.45 + 3.42 * k)
      box(lab, brick, x, 3.6, 18.95, 3.42, 7.26, 0.18)
      box(lab, glass, x, 3.15, 18.81, 2.82, 5.26, 0.17)
      for (const y of [2, 4]) box(lab, frame, x, y, 18.65, 2.84, 0.095, 0.14)
    }
  }
  badge(lab, 0, 0.02, 10.15, 5.54, true)
  for (let i = 0; i < 4; i++) box(lab, glass, i * 1.3 - 1.95, 1.58, 18.94, 1.25, 3.16, 0.16)
  box(lab, sign('EXIT    /    M14', '#195640'), 0, 3.44, 18.78, 4, 0.59, 0.16)
  // Interior wayfinding, door reveals, and high clerestory glass.
  for (const [i, x] of bays.entries()) {
    const width = x ? 2.24 : 3.23
    for (const side of [-1, 1]) {
      const edge = x ? (side * x > 0 ? 8 : 7.4) : 4.6
      const center = x + (side * (edge + width)) / 2
      box(lab, brick, center, 1.71, 3.56, edge - width, 3.48, 0.24)
      box(lab, navy, x + side * (width + 0.046), 1.55, 3.56, 0.13, 3.15, 0.42)
      box(lab, brass, x + side * (width + 0.046), 1.57, 3.79, 0.034, 3.14, 0.034)
      if (x) {
        box(lab, frame, center, 1.84, 3.55, 3.98, 1.98, 0.31)
        box(lab, glass, center, 1.84, 3.55, 3.71, 1.74, 0.37)
        box(lab, frame, center, 1.84, 3.55, 0.072, 1.81, 0.4)
      }
    }
    box(lab, navy, x, 3.37, 3.56, 2 * width + 0.24, 0.84, 0.49)
    box(
      lab,
      sign(['WEST   /   LOCKERS', 'BIOLOGY   /   201', 'PHYSICS   /   101'][i]),
      x,
      3.35,
      3.83,
      4.42,
      0.65,
      0.041,
    )
    box(lab, sun, x, 2.937, 3.57, 2 * width, 0.02, 0.29)
    for (let k = -2; k <= 2; k++) {
      if (Math.abs(x + 1.93 * k - X) < 2.32) continue
      box(lab, frame, x + 1.93 * k, 5.43, 3.62, 1.94, 2.8, 0.26)
      box(lab, glass, x + 1.93 * k, 5.43, 3.75, 1.83, 2.6, 0.09)
    }
  }
  badge(lab, 0, 5.48, 3.84, 2.52)
  for (const side of [-1, 1]) {
    if (side < 0) {
      box(lab, sign('↑   2F LIBRARY', '#7a3323'), -4.25, 3.18, 16.45, 3.44, 0.56, 0.093)
      for (const x of [-5.78, -2.81]) box(lab, frame, x, 5.34, 16.45, 0.028, 3.84, 0.028)
      continue
    }
    box(
      lab,
      sign(side < 0 ? '‹    LOCKERS' : 'PHYSICS    ›', '#174553'),
      side * 4.32,
      3.13,
      7.1,
      3.66,
      0.59,
      0.086,
    )
    for (const x of [2.81, 5.78]) box(lab, frame, side * x, 5.3, 7.1, 0.029, 3.8, 0.029)
  }
  // Lockers, louvres, combination locks and Peter's hinged door.
  const hinge = new T.Group()
  lab.add(hinge)
  hinge.position.set(-12.31, 0, -5.04)
  for (let i = -10; i <= 10; i++) {
    const x = -12 + i * 0.65
    box(lab, frame, x, 1.25, i ? -5.47 : -5.81, 0.65, 2.5, i ? 0.81 : 0.1)
    const o = i ? lab : hinge,
      dx = i ? x : 0.31,
      z = i ? -5.04 : 0
    box(o, i ? (i % 4 ? navy : 0x2a5663) : 0x9e3628, dx, 1.29, z, 0.624, 2.31, 0.072)
    for (let j = 0; j < 5; j++) box(o, frame, dx, 2.03 - 0.057 * j, z + 0.049, 0.33, 0.018, 0.027)
    box(o, brass, dx + 0.195, 1.19, z + 0.056, 0.083, 0.19, 0.055)
    box(o, frame, dx + 0.195, 1.21, z + 0.09, 0.059, 0.069, 0.032)
  }
  box(hinge, sign('P. PARKER    14'), 0.31, 1.61, 0.05, 0.58, 0.125, 0.03)
  box(lab, wood, -12, 1.15, -5.19, 0.57, 0.036, 0.2)
  box(lab, pale, -12.09, 1.36, -5.16, 0.176, 0.397, 0.15)
  box(lab, sign('PETER    /    14', '#74291c'), -12, 2.78, -5.32, 2.65, 0.44, 0.13)
  for (const s of [-1, 1]) {
    const x = -12 + 3.39 * s
    box(lab, wood, x, 0.478, -0.23, 3.69, 0.09, 0.64)
    for (const i of [-1, 1]) box(lab, frame, x + 1.55 * i, 0.23, -0.23, 0.09, 0.45, 0.53)
    for (let i = 0; i < 11; i++) {
      const z = -4.45 + 0.69 * i
      box(lab, navy, -12 + 6.87 * s, 1.27, z, 0.72, 2.54, 0.665)
      box(lab, brass, -12 + 6.48 * s, 1.22, z, 0.07, 0.18, 0.09)
    }
  }
  // Lecture benches, a worked example and the demonstration pendulum.
  for (const z of classroomRows)
    for (const s of [-1, 1]) {
      const x = 12 + 3.75 * s
      box(lab, wood, x, 0.768, z - 0.18, 4.35, 0.077, 0.64)
      box(lab, navy, x, 0.46, z - 0.44, 4.16, 0.56, 0.049)
      for (let i = -1; i <= 1; i++) {
        const a = x + i * 1.41
        box(lab, frame, a, 0.37, z - 0.22, 0.082, 0.75, 0.53)
        box(lab, navy, a, 0.45, z + 0.33, 0.58, 0.09, 0.46)
        box(lab, navy, a, 0.73, z + 0.531, 0.58, 0.55, 0.086)
        box(lab, frame, a, 0.24, z + 0.33, 0.082, 0.46, 0.092)
        box(lab, pale, a, 0.82, z - 0.18, 0.26, 0.02, 0.37).rotation.y = i * 0.2
      }
    }
  box(lab, wood, 12, 2.12, -5.85, 11.3, 2.97, 0.12)
  const boards = lectures.map(([title, , , , , formula], idx) => {
    const mat = new T.MeshBasicMaterial({
      map: painting(1536, 384, (c) => {
        c.fillStyle = '#163733'
        c.fillRect(0, 0, 1536, 384)
        c.fillStyle = '#efcb80'
        c.font = '32px sans-serif'
        c.fillText('P H Y S I C S    /    1 0 1                                     0' + (idx + 1), 61, 66)
        c.fillStyle = 'ivory'
        c.font = 'italic 70px Georgia'
        c.fillText(title, 55, 167, 824)
        c.font = 'italic 92px Georgia'
        c.fillText(formula, 55, 316)
        c.strokeStyle = '#93d8c4'
        c.lineWidth = 4
        c.beginPath()
        c.moveTo(962, 54)
        c.lineTo(962, 320)
        c.lineTo(1458, 320)
        c.stroke()
        c.beginPath()
        for (let i = 0; i <= 420; i++)
          c.lineTo(
            962 + i,
            310 - 235 * [(i * i) / 420 ** 2, Math.sqrt(i / 420), (i * i) / 420 ** 2, i / 420][idx],
          )
        c.stroke()
        c.fillStyle = 'ivory'
        c.font = '26px Georgia'
        c.fillText(['a', 'T', 'E', 'F'][idx], 924, 68)
        c.fillText(['v', 'L', 'v', 'x'][idx], 1478, 326)
      }),
    })
    const board = new T.Group()
    lab.add(board)
    box(board, mat, 12, 2.12, -5.746, 11.12, 2.76, 0.079)
    return board
  })
  const pendulum = new T.Group()
  lab.add(pendulum)
  pendulum.position.set(14.3, 3.97, -4.18)
  box(pendulum, frame, 0, -1.19, 0, 0.017, 2.38, 0.017)
  box(pendulum, brass, 0, -2.41, 0, 0.34, 0.34, 0.34, 0.155)
  for (const x of [-12, 12]) light(lab, x, 3.35, -3.18, 0xffebc6, 22)
  light(lab, 0, 5, 8.7, 0xffdeb4, 35)
  // Baked skylight projections and contact penumbrae keep the cost independent
  // of the number of panes and chairs on mobile.
  const pattern = painting(1024, 512, (c) => {
    c.filter = 'blur(6px)'
    c.transform(1, 0, -0.63, 1, 296, 0)
    c.fillStyle = '#ffe1a2'
    for (let x = 0; x < 7; x++) for (let y = 0; y < 4; y++) c.fillRect(8 + x * 110, y * 124 + 9, 100, 112)
  })
  const pool = new T.Mesh(
    new T.PlaneGeometry(39, 14.7),
    new T.MeshBasicMaterial({
      map: pattern,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  pool.rotation.x = -Math.PI / 2
  pool.position.set(0, 0.026, 11.31)
  lab.add(pool)
  const ao = new T.MeshBasicMaterial({
    map: painting(96, 96, (c) => {
      const grad = c.createRadialGradient(48, 48, 4, 48, 48, 48)
      grad.addColorStop(0, '#23180c99')
      grad.addColorStop(1, '#25190000')
      c.fillStyle = grad
      c.fillRect(0, 0, 96, 96)
    }),
    transparent: true,
    depthWrite: false,
  })
  for (const [x, z] of campusPeople) box(lab, ao, x, 0.019, z, 1.31, 0.002, 0.82)
  const people = [...campusPeople, ...readers]
  const actors: ReturnType<typeof makeAunt>[] = []
  return (g: Game, dt: number) => {
    const l = g.story.life
    hands[0].rotation.z = (-l.hour * Math.PI) / 6
    hands[1].rotation.z = -l.hour * Math.PI * 2
    if (!lab.visible) return
    const t = performance.now() * 0.001
    pool.material.opacity = 0.035 + l.daylight * 0.225
    hinge.rotation.y = T.MathUtils.damp(
      hinge.rotation.y,
      g.story.modal === 'report' && l.report[1] === 'Peter’s locker' ? -1.65 : 0,
      9,
      dt,
    )
    boards.forEach((b, i) => (b.visible = i === l.school.topic))
    pendulum.rotation.z = 0.47 * Math.cos(t * 2)
    // Build one classmate per frame to avoid stalling the first visit.
    if (actors.length < people.length) {
      const [x, z, rot, id] = people[actors.length],
        person = makeAunt(maps, id, 131 + actors.length)
      person.root.position.set(x, actors.length >= campusPeople.length ? upperY : 0, z)
      person.root.rotation.y = rot
      lab.add(person.root)
      actors.push(person)
    }
    actors.forEach((actor, i) => {
      const p = actor.root.position
      actor.root.visible = Math.hypot(g.p.x - p.x, g.p.z - p.z) < 16
      if (!actor.root.visible) return
      if (i === 0)
        actor.root.rotation.y =
          g.story.modal === 'campus' && l.school.which === 2
            ? Math.atan2(p.x - g.p.x, p.z - g.p.z)
            : Math.PI + 0.44 * Math.sin(0.91 * t)
      if (i > 0 && !p.y && p.x > 4.6 && p.z < 3.56) actor.study(t + i * 1.23)
      else actor.update(t + i * 1.8, i === 0 || Math.sin(t * 0.67 + i) > 0.65)
    })
  }
}
