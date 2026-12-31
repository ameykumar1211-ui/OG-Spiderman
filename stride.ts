import { MathUtils } from 'three'

// One cycle per two steps. Blend a daily walk through a jog into the longer,
// shorter-contact sprint. Cadence is measured in cycles per second.
export function cadence(speed: number) {
  return Math.min(speed * 0.72, 0.75 + speed * 0.116, 2.16)
}
export function strideSample(phase: number, speed: number) {
  const run = MathUtils.smoothstep(speed, 2.1, 5.8)
  const sprint = MathUtils.smoothstep(speed, 5.8, 12)
  const t = (phase / (Math.PI * 2)) % 1
  const weight = MathUtils.smoothstep(speed, 0, 1)
  const stride = speed / Math.max(0.01, cadence(speed))
  const stance = Math.min(0.56 - run * 0.19, (0.68 + run * 0.18 + sprint * 0.11) / Math.max(0.01, stride))
  const distance = stride * stance
  const u = Math.max(0, (t - stance) / (1 - stance))
  const arc = Math.sin(u * Math.PI)
  // Heel strike, toe roll, recovery and forward reach, in hip space.
  const reach =
    distance * (t < stance ? 0.5 - t / stance : -0.5 + u * u * (3 - 2 * u) - 0.16 * Math.sin(2 * Math.PI * u))
  const lift = arc * arc * (0.079 + 0.152 * run + 0.046 * sprint) * (1.04 + 0.59 * Math.cos(Math.PI * u))
  const roll = arc * (0.084 + 0.49 * run) * Math.cos(Math.PI * u * 0.83)
  const swing = Math.cos(2 * Math.PI * (t + 0.25 - stance * 0.5))
  return { reach: reach * weight, lift: lift * weight, roll: roll * weight, swing: swing * weight }
}

// The same commuter moves into the next block at the end of each period.
// Split the light cycle into a brisk crossing, sidewalk walk and curb wait.
// Integrating the ease in/out prevents snapping when crossing the block seam.
export function pedestrianTrack(
  time: number,
  i: number,
  j: number,
  axis: number,
  sign: number,
  slot: number,
) {
  const row = axis ? j : i
  const rank = slot % 4
  const start = rank * 16 + Math.floor(slot / 4) * 1.35 + ((row * row) % 5) * 0.18
  const t = time + 8 * axis - start
  const block = Math.floor(t / 64)
  const phase = t - 64 * block
  const origin = (axis ? i : j) - sign * block
  const id = Math.abs(row * 491 + origin * 217 + sign * 37 + axis * 23 + 31 * slot + 35088)
  const lane = 8.54 + 0.38 * (id % 5) + 0.19 * Math.sin(0.55 * time + id)
  const end = 53 + (id % 8)
  const out = 16.8 / (8.6 - 0.27)
  const slow = (72 - 16.8 - out * 0.54) / (end - 8.6 - 0.54 - 0.42)
  let distance = 0,
    speed = 0
  if (phase < 0.54) {
    speed = (out * phase) / 0.54
    distance = 0.5 * phase * speed
  } else if (phase < 8.6) {
    speed = out
    distance = (phase - 0.27) * out
  } else if (phase < 9.68) {
    const v = phase - 8.6
    speed = out + ((slow - out) * v) / 1.08
    distance = 16.8 + v * (out + speed) * 0.5
  } else if (phase < end - 0.84) {
    speed = slow
    distance = 72 - (end - 0.42 - phase) * slow
  } else if (phase < end) {
    speed = ((end - phase) * slow) / 0.84
    distance = 72 - 0.5 * speed * (end - phase)
  } else distance = 72
  const along = sign * (distance - 8.4)
  return {
    id,
    x: i * 72 + (axis ? along : -sign * lane),
    z: j * 72 + (axis ? sign * lane : along),
    speed,
    distance,
  }
}
