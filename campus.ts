import { Vector3 as V } from 'three'
export const professor = new V(12, 455, -3.95),
  locker = new V(-12, 455, -5.12),
  collegeDoor = new V(0, 455, 18.45)
export const classroomRows = [-1.65, 0.17, 1.99]
export const bays = [-12, 0, 12]
export const campusPeople = [
  [12, -3.95, Math.PI, 6],
  [8.25, -1.38, 0, 1],
  [15.75, 0.44, 0, 2],
  [9.66, 2.26, 0, 7],
  [14.34, -1.38, 0, 5],
  [-16.9, -3.85, 2.8, 3],
  [-16.45, -2.5, -0.34, 2],
  [8.5, 8.28, 2.4, 4],
  [9.29, 9.11, -0.81, 1],
  [-8.55, 14, 1, 5],
]
// Atrium, central lab and two wings share one continuous collision space.
// Keep the central aisle unobstructed for both the origin and later college days.
export function campusBlocked(x: number, z: number, pad = 0.29, wallsOnly = false) {
  const ax = Math.abs(x)
  if (ax > 20 - pad || z > 19 - pad || z < -6 + pad) return true
  if (Math.abs(z - 3.56) < 0.13 + pad && !bays.some((c) => Math.abs(x - c) < (c ? 2.24 : 3.23) - pad))
    return true
  if (z < 3.55 + pad) {
    if (Math.abs(ax - 4.6) < 0.09 + pad || (ax < 4.6 && z < -3.46 + pad)) return true
  }
  if (wallsOnly) return false
  if (campusPeople.some(([a, b]) => Math.hypot(x - a, z - b) < 0.25 + pad)) return true
  if (z < 3.55) {
    if (ax < 4.6) return (ax < 1.53 && Math.abs(z + 1.65) < 0.81) || (ax > 3.1 && Math.abs(z) < 2.5)
    if (x < 0)
      return (
        z < -4.68 ||
        x < -18.7 ||
        x > -5.85 ||
        (Math.abs(x + 12) > 1.47 && Math.abs(x + 12) < 5.5 && Math.abs(z + 0.23) < 0.68)
      )
    return (
      Math.abs(x - 12) > 1.24 && Math.abs(x - 12) < 6.25 && classroomRows.some((k) => Math.abs(z - k) < 0.78)
    )
  }
  return (
    (Math.abs(ax - 6.55) < 0.62 && [6.2, 12.55, 17.3].some((k) => Math.abs(z - k) < 0.62)) ||
    (ax > 12.2 && ax < 18.5 && [9.75, 14.15].some((k) => Math.abs(z - k) < 1.05)) ||
    (Math.abs(ax - 6.55) < 0.85 && Math.abs(z - 9.39) < 2.1)
  )
}
export const lectures = [
  [
    'Motion on a curve',
    'Speed same reh sakti hai, lekin direction badalne se velocity badalti hai. M14 left turn le toh acceleration kis taraf hoga?',
    'Toward the inside',
    'Straight ahead',
    'Velocity ka arrow centre ki taraf mudta hai. Same speed pe tight turn ko zyaada acceleration chahiye.',
    'a = v² / r',
  ],
  [
    'Timing a swing',
    'Ek full swing ka time period hai. Chhote swings mein period length ke square root pe depend karta hai. Cable chaar guna lambi ho toh period?',
    'Doubles',
    'Quadruples',
    'Chaar ka square root do hai. Lambi cable pe swing mein zyaada time lagta hai.',
    'T = 2π √(L / g)',
  ],
  [
    'Stopping distance',
    'Kinetic energy speed ke square ke saath badhti hai. Same brakes lagaayein aur speed double ho toh stopping distance?',
    'Four times longer',
    'Twice as long',
    'Double speed yaani chaar guna energy. Brakes ko chaar guna kaam karna hai.',
    'E = ½ m v²',
  ],
  [
    'An elastic cable',
    'Elastic limit mein spring ka pull stretch ke proportion mein hai. Do centimetre pe aath newton toh chhe pe kitna?',
    '24 newtons',
    '12 newtons',
    'Stretch teen guna toh force bhi teen guna. Har centimetre pe chaar newton.',
    'F = k x',
  ],
]

// The raised gallery spans the corridor. You can cross beneath it on the way
// to the lockers or walk up the west flight from the entrance.
export const upperY = 4.6,
  flightX = -4.25,
  landingZ = 6.7,
  footZ = 15.4
export const readers = [
  [-9, -1, 1.8, 4],
  [9, -1, -1.8, 7],
]
export function collegeLevel(x: number, z: number, previous: number) {
  const aisle = Math.abs(x - flightX) < 0.94
  if (previous > upperY - 0.08 && z <= landingZ) {
    if (
      Math.abs(x) > 19.6 ||
      z < -5.57 ||
      (z > 3.1 && !aisle) ||
      (Math.abs(x) > 4.6 && z < -4.62) ||
      (Math.abs(Math.abs(x) - 12) < 2.73 && Math.abs(z + 1) < 1.12) ||
      readers.some(([a, b]) => Math.hypot(x - a, z - b) < 0.59)
    )
      return null
    return upperY
  }
  if (aisle && z >= landingZ && z < footZ) {
    const h = (upperY * (footZ - z)) / (footZ - landingZ)
    if (Math.abs(previous - h) < 0.26) return h
    if (h < 2.25 || previous > 0) return null
  } else if (previous > 0 && z < footZ) return null
  if (Math.abs(x - flightX) < 1.56 && z > 10.6 && z < footZ) return null
  return campusBlocked(x, z) ? null : 0
}
