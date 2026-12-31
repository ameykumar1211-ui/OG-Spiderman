import { MathUtils, Vector3 } from 'three'
import { clearRay } from './flight.ts'

// Lower values get a fully articulated rig. Keep the people we're speaking
// to and those in front of the lens detailed on small mobile budgets.
export function portraitRank(range2: number, forward: number, talking: boolean, mission: boolean) {
  return range2 + (forward < 0 ? 160 : 0) - (talking ? 1024 : mission ? 512 : 0)
}

export function walkingPhase(x: number, z: number, heading: number, stride: number) {
  // Use continuous world distance. Local track distance wraps every block.
  const along = x * Math.sin(heading) + z * Math.cos(heading)
  return MathUtils.euclideanModulo(along, stride) / stride
}

const eye = new Vector3(),
  ray = new Vector3()
export function sunlightAtFace(
  x: number,
  y: number,
  z: number,
  heading: number,
  sun: Vector3,
  power: number,
) {
  if (power < 0.12 || sun.y < 0.01) return 0
  const light =
    MathUtils.smoothstep(Math.sin(heading) * sun.x + Math.cos(heading) * sun.z, 0.32, 0.94) * power
  if (light <= 0) return 0
  eye.set(x, y, z)
  ray.copy(eye).addScaledVector(sun, 135)
  return clearRay(eye, ray) ? light : 0
}

export type Reaction = { talking: boolean; attention: number; elevation: number; glare: number }

// Nudge ordinary walkers apart near crossings. Keep the adjustment
// separate from the gait clock, otherwise an avoidance step reverses feet.
export type Walker = { x: number; z: number; id: number; fixed: boolean }
export function spaceWalkers(people: Walker[], heroX: number, heroZ: number) {
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < people.length; i++) {
      const p = people[i]
      if (!p.fixed) {
        const x = p.x - heroX,
          z = p.z - heroZ
        const d = Math.hypot(x, z)
        if (d < 0.88) {
          p.x += d > 1e-4 ? x * (0.88 / d - 1) : p.id % 2 ? -0.88 : 0.88
          p.z += d > 1e-4 ? z * (0.88 / d - 1) : 0
        }
      }
      for (let j = 0; j < i; j++) {
        const q = people[j]
        if (p.fixed && q.fixed) continue
        const x = p.x - q.x,
          z = p.z - q.z
        const sq = x * x + z * z
        if (sq >= 0.68 * 0.68) continue
        const d = Math.sqrt(sq)
        const sep = (0.68 - d) * (p.fixed || q.fixed ? 1 : 0.5)
        const ax = sep * (d > 1e-4 ? x / d : p.id < q.id ? -1 : 1),
          az = sep * (d > 1e-4 ? z / d : 0)
        if (!p.fixed) {
          p.x += ax
          p.z += az
        }
        if (!q.fixed) {
          q.x -= ax
          q.z -= az
        }
      }
    }
  }
}
