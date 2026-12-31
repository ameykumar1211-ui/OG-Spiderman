import { Matrix4, Euler, MathUtils, Object3D, Quaternion, Vector3 as V } from 'three'
import { ground, nearbyBlocks } from './layout.ts'
import type { Game } from './game.ts'
import { strideSample } from './stride.ts'

// Rig segments run along local -Y. The pole selects the plane in which
// the knee or elbow bends. All inputs are in the upper joint's parent frame.
const down = new V(0, -1, 0),
  axis = new V(),
  bend = new V(),
  joint = new V(),
  dir = new V(),
  q = new Quaternion()
export function solveChain(upper: Object3D, lower: Object3D, tipLength: number, goal: V, pole: V) {
  const a = lower.position.length(),
    b = tipLength
  axis.subVectors(goal, upper.position)
  const r = axis.length()
  if (r < 1e-6) axis.copy(down)
  else axis.divideScalar(r)
  const d = MathUtils.clamp(r, Math.abs(a - b) + 0.0001, a + b - 0.0001)
  bend.copy(pole).addScaledVector(axis, -axis.dot(pole))
  if (bend.lengthSq() < 1e-8) {
    bend.set(Math.abs(axis.x) < 0.8 ? 1 : 0, 0, Math.abs(axis.x) < 0.8 ? 0 : 1)
    bend.addScaledVector(axis, -axis.dot(bend))
  }
  const along = (d * d + a * a - b * b) / (2 * d)
  joint
    .copy(axis)
    .multiplyScalar(along)
    .addScaledVector(bend.normalize(), Math.sqrt(Math.max(0, a * a - along * along)))
  dir.copy(down).applyQuaternion(upper.quaternion)
  upper.quaternion.premultiply(q.setFromUnitVectors(dir, bend.copy(joint).normalize())).normalize()
  dir.copy(axis).multiplyScalar(d).sub(joint).applyQuaternion(q.copy(upper.quaternion).invert()).normalize()
  lower.quaternion.setFromUnitVectors(down, dir)
}

export function wallOffset(g: Game) {
  const { x, y, z } = g.p,
    n = g.flight.wall
  let gap = Infinity
  for (const b of nearbyBlocks(x, z, 1.1)) {
    if (b.h < y - 0.05) continue
    const dx = x - b.x,
      dz = z - b.z
    if (Math.abs(dx * n.z - dz * n.x) > (n.x ? b.d : b.w) * 0.5 + 0.32) continue
    const depth = dx * n.x + dz * n.z - (n.x ? b.w : b.d) * 0.5
    if (depth >= -0.1) gap = Math.min(gap, depth)
  }
  return 0.52 - (gap < 1.1 ? gap : 0.23)
}

interface Limb {
  s: number
  arm: Object3D
  forearm: Object3D
  thigh: Object3D
  shin: Object3D
  foot: Object3D
}
const goal = new V(),
  pole = new V(),
  orientation = new Euler(),
  sole = new Quaternion()
export function plantLimbs(g: Game, root: Object3D, limbs: Limb[]) {
  const f = g.flight,
    c = g.fight
  if (g.story.modal || c.dodge || f.trick || g.dressing > 0) return
  const wall = g.onWall && !g.civilian
  const speed = Math.hypot(g.v.x, g.v.z),
    walk = Math.min(1, speed / 1.6)
  const stepping = g.grounded && !c.attack && !c.danger
  let target = f.line
  if (!target && c.webPose > 0) {
    for (let i = g.effects.length - 1; i >= 0; --i) {
      const shot = g.effects[i]
      if (shot.kind === 'web') {
        target = shot.to
        break
      }
    }
  }
  if (!wall && !stepping && !target) return
  root.updateWorldMatrix(true, false)
  for (const { s, arm, forearm, thigh, shin, foot } of limbs) {
    const phase = wallStep(g.p.y, s, 1.12)
    const normal = want.copy(hipUp)
    if (target && s === 1 && !g.civilian) {
      const reach = f.anchor ? 0.552 + 0.055 * MathUtils.smoothstep(f.pendulum.tension, 0, 42) : 0.606
      arm.parent!.worldToLocal(goal.copy(target)).sub(arm.position).setLength(reach).add(arm.position)
      solveChain(arm, forearm, 0.3, goal, pole.set(s * 0.54, -0.48, 0.88))
    } else if (wall) {
      goal.set(s * 0.32, 1.49 + phase, -0.472).applyMatrix4(root.matrixWorld)
      solveChain(arm, forearm, 0.3, arm.parent!.worldToLocal(goal), pole.set(s * 0.87, -0.67, 0.67))
    }
    if (!wall && !stepping) continue
    const hip = thigh.parent!
    if (wall) {
      goal.set(s * 0.223, 0.369 + wallStep(g.p.y, -s, 1.12), -0.422)
      orientation.set(1.49, -0.09 * s, 0.08 * s)
      pole.set(s * 0.72, 0.16, -0.36)
    } else {
      const { reach, lift, roll } = strideSample(g.stride + (s < 0 ? Math.PI : 0), speed)
      goal.set(
        s * (0.174 - 0.094 * walk + 0.086 * Math.sin(g.landing * Math.PI)),
        0.086 + lift,
        -reach - s * (g.civilian ? 0.068 : 0.137) * (1 - walk),
      )
      if (!g.inside) {
        dir.copy(goal).applyMatrix4(root.matrixWorld)
        // On a corner zip pull the support foot onto the ledge instead
        // of probing the street at the bottom of the building.
        if (f.perch > 0) {
          const b = nearbyBlocks(g.p.x, g.p.z, 0.7).find(
            (b) =>
              b.h === g.p.y &&
              Math.abs(g.p.x - b.x) <= b.w * 0.5 + 0.25 &&
              Math.abs(g.p.z - b.z) <= b.d * 0.5 + 0.25,
          )
          if (b) {
            dir.x = MathUtils.clamp(dir.x, b.x - b.w * 0.5 + 0.09, b.x + b.w * 0.5 - 0.09)
            dir.z = MathUtils.clamp(dir.z, b.z - b.d * 0.5 + 0.09, b.z + b.d * 0.5 - 0.09)
            goal.copy(dir).applyMatrix4(inverse.copy(root.matrixWorld).invert())
          }
        }
        soleNormal(dir.x, dir.z, normal).applyQuaternion(q.copy(root.quaternion).invert())
        const offset = ground(dir.x, dir.z) - g.p.y
        if (Math.abs(offset) < 0.32) goal.y += offset / root.scale.y
      }
      pole.set(s * 0.14, 0, -1)
      orientation.set(-roll, -s * (0.104 - 0.077 * walk), 0)
    }
    goal.sub(hip.position).applyQuaternion(q.copy(hip.quaternion).invert())
    solveChain(thigh, shin, foot.position.length(), goal, pole)
    sole.copy(hip.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert()
    foot.quaternion
      .copy(sole)
      .multiply(tilt.setFromUnitVectors(hipUp, normal))
      .multiply(q.setFromEuler(orientation))
  }
}

const inverse = new Matrix4()
const hipUp = new V(0, 1, 0),
  want = new V(),
  current = new V(),
  twist = new Quaternion(),
  localV = new V(),
  tilt = new Quaternion()
function aimJoint(part: Object3D, direction: V, weight: number, limit: number) {
  current.copy(hipUp).applyQuaternion(part.quaternion)
  twist.setFromUnitVectors(current, direction)
  const angle = 2 * Math.acos(MathUtils.clamp(twist.w, -1, 1))
  tilt.identity().slerp(twist, Math.min(weight, limit / Math.max(0.00001, angle)))
  part.quaternion.premultiply(tilt).normalize()
}

// Constrained, proximal-to-distal correction of the hip, chest and neck.
// Solve before reaching with the hand, so chest motion cannot detach the line.
export function spineIK(g: Game, root: Object3D, pelvis: Object3D, chest: Object3D, head: Object3D) {
  if (g.story.modal || g.civilian || g.fight.dodge || g.dressing > 0 || g.flight.trick) return
  const f = g.flight
  if (f.perch > 0 && g.grounded) {
    const weight = MathUtils.smoothstep(f.perch, 0, 0.25)
    pelvis.position.y -= 0.235 * weight
    chest.rotation.x -= 0.31 * weight
    head.rotation.x += 0.21 * weight
  }
  if (!g.anchor) return
  const load = MathUtils.smoothstep(f.pendulum.tension, 0, 78)
  const onset = MathUtils.smoothstep(f.age, 0.02, 0.25)
  const w = onset * (0.29 + 0.71 * load)
  q.copy(root.quaternion).invert()
  localV.copy(g.v).applyQuaternion(q)
  want.subVectors(g.anchor, g.p).normalize().applyQuaternion(q)
  // Inertia trails the hips behind the shoulder line at the bottom of an arc.
  want.y = Math.max(0.39, want.y)
  want.x += MathUtils.clamp(localV.x * 0.011, -0.32, 0.32)
  want.z += MathUtils.clamp(localV.z * 0.0085, -0.47, 0.47)
  want.normalize()
  aimJoint(pelvis, want, 0.43 * w, 0.29)
  want.applyQuaternion(q.copy(pelvis.quaternion).invert())
  aimJoint(chest, want, 0.73 * w, 0.48)
  // Stabilize gaze in the root frame even when the torso rolls under load.
  want.copy(hipUp).applyQuaternion(q.copy(pelvis.quaternion).multiply(chest.quaternion).invert())
  aimJoint(head, want, 0.49 * w, 0.34)
}

export function soleNormal(x: number, z: number, out: V) {
  const h = ground(x, z),
    d = 0.105
  const sample = (a: number, b: number) => {
    const y = ground(a, b)
    return Math.abs(y - h) < 0.09 ? y : h
  }
  return out.set(sample(x - d, z) - sample(x + d, z), 2 * d, sample(x, z - d) - sample(x, z + d)).normalize()
}

// Relative distance of a palm/sole from its neutral contact. On the support
// half of each cycle dy/dheight = -1 so its world height stays fixed.
export function wallStep(height: number, side: number, period: number) {
  const phase = MathUtils.euclideanModulo(height / period + (side < 0 ? 0.5 : 0), 1)
  if (phase < 0.5) return (0.25 - phase) * period
  const t = 2 * phase - 1
  return (0.5 * t - 0.25 - Math.sin(2 * Math.PI * t) / (2 * Math.PI)) * period
}
