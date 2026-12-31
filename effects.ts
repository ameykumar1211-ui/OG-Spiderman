import { cableSag } from './pendulum.ts'
import { looseItems } from './props.ts'
import { createField } from './robots.ts'
import * as T from 'three'
import { ground, generator } from './layout.ts'
import type { Game, FX } from './game.ts'
import { heroes } from './hero.ts'
const V = T.Vector3
function orb(size: number, color: number) {
  return new T.Mesh(new T.SphereGeometry(size, 12, 9), new T.MeshBasicMaterial({ color }))
}
function cable(n: number, color: number) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3))
  const line = new T.Line(geo, new T.LineBasicMaterial({ color, transparent: true }))
  line.frustumCulled = false
  return line
}
function ring(radius: number, color: number) {
  return new T.Mesh(
    new T.TorusGeometry(radius, radius * 0.028, 6, 64),
    new T.MeshBasicMaterial({ color, transparent: true, side: T.DoubleSide }),
  )
}
function makeDrone() {
  const obj = new T.Group()
  const metal = new T.MeshStandardMaterial({ color: 0x2d3646, metalness: 0.52 })
  const body = new T.Mesh(new T.OctahedronGeometry(0.88, 1), metal)
  body.scale.set(1.4, 0.81, 1)
  obj.add(body)
  for (const s of [-1, 1]) {
    const fin = new T.Mesh(new T.BoxGeometry(1.2, 0.28, 1.2), metal)
    fin.rotation.z = 0.36 * s
    fin.position.x = s * 1.36
    obj.add(fin)
    const ion = orb(0.34, 0xff6433)
    ion.position.set(s * 1.84, 0.1, 0)
    obj.add(ion)
  }
  const eye = orb(0.3, 0xff3c11)
  eye.position.z = 0.76
  obj.add(eye)
  return obj
}
export function makeEffects(scene: T.Scene) {
  const field = createField(scene),
    items = looseItems(scene)
  const gold = 0xffcf56
  const thread = cable(12, 0xc9fff9)
  const beacon = ring(12, gold),
    halo = ring(12.6, gold)
  halo.material.opacity = 0.38
  const hook = orb(0.32, 0x9fffff)
  const drones = Array.from({ length: 6 }, makeDrone)
  const bolts = Array.from({ length: 12 }, () => orb(0.52, 0xff4918))
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.86, 1.65),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 coord;void main(){coord=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 coord;void main(){float a=length(coord*vec2(.87,1.15));gl_FragColor=vec4(.03,.012,.045,.68*(1.-smoothstep(.0,.51,a)));}',
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  const feet = [-1, 1].map(() => {
    const f = shadow.clone()
    f.scale.set(0.22, 0.28, 1)
    scene.add(f)
    return f
  })
  const effects = new Map<FX, ReturnType<typeof ring> | ReturnType<typeof cable>>()
  scene.add(thread, hook, beacon, halo, ...drones, ...bolts, shadow)
  const rnd = generator(472)
  const birds = new T.BufferGeometry(),
    n = 36
  const birdData = new T.BufferAttribute(new Float32Array(n * 4 * 3), 3)
  const flock = Array.from({ length: n }, () => [rnd(), rnd(), rnd(), rnd()])
  birds.setAttribute('position', birdData)
  const birdsMesh = new T.LineSegments(
    birds,
    new T.LineBasicMaterial({ color: 0x252433, opacity: 0.76, transparent: true }),
  )
  birdsMesh.frustumCulled = false
  scene.add(birdsMesh)
  return (g: Game, camera: T.Camera, hand: () => T.Vector3) => {
    field(g)
    items(g, hand)
    const color = heroes[g.hero].suits[g.suits[g.hero]].accent
    const p = g.p,
      t = g.time
    birdsMesh.visible = p.distanceToSquared(new V(-229, 112, 301)) < 550 ** 2
    flock.forEach(([u, v, w, h], i) => {
      const x = -240 + Math.sin(t * 0.084 + h * 0.5) * 85 + u * 66
      const z = 85 + v * 70
      const y = 141 + Math.sin(t * 0.61 + i) * 3 + w * 14
      const dy = Math.cos(i + t * 6) * 0.49
      birdData.setXYZ(i * 4, x - 0.68, y + dy, z)
      birdData.setXYZ(i * 4 + 1, x, y, z)
      birdData.setXYZ(i * 4 + 2, x, y, z)
      birdData.setXYZ(i * 4 + 3, x + 0.68, y + dy, z)
    })
    birdData.needsUpdate = true
    shadow.position.set(p.x, ground(p.x, p.z) + 0.022, p.z)
    shadow.visible = shadow.position.y > p.y - 3
    feet.forEach((f, i) => {
      const s = i ? 1 : -1
      f.visible = g.grounded
      f.position
        .set(s * 0.303, 0.013, -s * 0.169)
        .applyAxisAngle(new V(0, 1, 0), -g.facing)
        .add(p)
    })
    beacon.position.copy(g.target)
    beacon.visible = halo.visible =
      !g.calls.active &&
      !g.story.frequency.active &&
      !g.story.modal &&
      !g.inside &&
      !g.civilian &&
      g.story.stage?.task !== 'rescue' &&
      g.story.stage?.task !== 'errand' &&
      !g.story.returning &&
      !g.fight.active &&
      g.distance < 240
    beacon.lookAt(camera.position.x, g.target.y, camera.position.z)
    halo.position.copy(beacon.position)
    halo.quaternion.copy(beacon.quaternion)
    halo.scale.setScalar(1.03 + 0.056 * Math.sin(t * 3))
    thread.visible = hook.visible = !!g.flight.line
    if (g.flight.line) {
      const start = hand()
      hook.position.copy(g.flight.line)
      const att = thread.geometry.attributes.position
      const sag = g.anchor ? cableSag(g.rope, g.p.distanceTo(g.anchor), g.cableAge) : 0
      const wind = sag * 0.094 * Math.sin(g.time * 4.2)
      const a = new V()
      for (let i = 0; i < 12; i++) {
        const f = i / 11
        a.lerpVectors(start, g.flight.line, f)
        const bend = 4 * f * (1 - f)
        att.setXYZ(i, a.x + wind * bend, a.y - bend * sag, a.z)
      }
      att.needsUpdate = true
    }
    drones.forEach((obj, i) => {
      const d = g.drones[i]
      obj.visible = !!d?.hp && d.drone
      if (obj.visible) {
        obj.position.copy(d.pos)
        obj.lookAt(p)
      }
    })
    bolts.forEach((obj, i) => {
      obj.visible = !!g.bolts[i]
      if (obj.visible) obj.position.copy(g.bolts[i].pos)
    })
    for (const fx of g.effects) {
      if (fx.delay > 0) continue
      if (!effects.has(fx)) {
        const mesh = ['arc', 'web', 'blade'].includes(fx.kind)
          ? cable(19, fx.kind === 'web' ? 0xbbf9ff : fx.kind === 'blade' ? 0xffffff : color)
          : ring(
              1,
              fx.kind === 'gate'
                ? gold
                : fx.kind === 'hit'
                  ? 0xff4610
                  : fx.kind === 'purify' || fx.kind === 'impact'
                    ? 0xffffff
                    : color,
            )
        effects.set(fx, mesh)
        scene.add(mesh)
        mesh.position.copy(fx.from)
        mesh.rotation.x = -Math.PI / 2
      }
      const mesh = effects.get(fx)!
      mesh.material.opacity = fx.life
      if (mesh instanceof T.Line) {
        const att = mesh.geometry.attributes.position
        if (fx.kind === 'web' && g.fight.webPose > 0) {
          fx.from.copy(hand())
          mesh.position.copy(fx.from)
        }
        for (let i = 0; i < 19; i++) {
          const f = i / 18
          const a = fx.to.clone().sub(fx.from).multiplyScalar(f)
          const off = () => Math.sin(f * Math.PI) * (rnd() - 0.5) * (fx.kind === 'arc' ? 1.5 : 0.085)
          att.setXYZ(i, a.x + off(), a.y + off(), a.z + off())
        }
        att.needsUpdate = true
      } else {
        mesh.position.y = fx.from.y + (fx.kind === 'impact' ? 0 : 0.6)
        if (fx.kind === 'impact' || fx.kind === 'evade' || fx.kind === 'hit')
          mesh.quaternion.copy(camera.quaternion)
        mesh.scale.setScalar(
          (1.01 - fx.life) *
            (fx.kind === 'impact'
              ? 0.73
              : fx.kind === 'evade'
                ? 1.6
                : fx.kind === 'blast'
                  ? 17
                  : fx.kind === 'purify' || fx.kind === 'nova'
                    ? 12
                    : fx.kind === 'gate'
                      ? 51
                      : 4.5),
        )
        if (fx.kind === 'pull') mesh.scale.setScalar(fx.life * 21)
      }
    }
    for (const [fx, obj] of effects) {
      if (fx.life <= 0 || !g.effects.includes(fx)) {
        scene.remove(obj)
        obj.material.dispose()
        obj.geometry.dispose()
        effects.delete(fx)
      }
    }
  }
}
