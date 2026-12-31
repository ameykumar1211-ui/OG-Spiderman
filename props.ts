import * as T from 'three'
import type { Game } from './game.ts'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { evacuated } from './vehicles.ts'
const V = T.Vector3

export function looseItems(scene: T.Scene) {
  const base = new T.Group(),
    steel = new T.MeshStandardMaterial({ color: 0x313943, roughness: 0.38, metalness: 0.67 })
  const caseMat = new T.MeshStandardMaterial({ color: 0xc95d19, roughness: 0.65, metalness: 0.19 })
  const light = new T.MeshStandardMaterial({ color: 0xffcc54, roughness: 0.32, emissive: 0x824113 })
  const bolt = (mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) => {
    const mesh = new T.Mesh(new RoundedBoxGeometry(w, h, d, 1, 0.018), mat)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    base.add(mesh)
    return mesh
  }
  bolt(caseMat, 0, 0, 0, 0.8, 0.64, 0.61)
  for (const s of [-1, 1]) {
    bolt(steel, s * 0.28, 0, 0, 0.09, 0.72, 0.67)
    bolt(steel, 0, 0.12, s * 0.314, 0.84, 0.025, 0.035)
    for (const i of [-1, 0, 1])
      bolt(light, i * 0.129, -0.071, s * 0.32, 0.08, 0.185, 0.023).rotation.z = -0.36
  }
  const vehicles = [evacuated(false), evacuated(true)]
  scene.add(...vehicles)
  const cases = Array.from({ length: 5 }, () => base.clone())
  const outline = new T.LineSegments(
    new T.EdgesGeometry(new T.BoxGeometry(0.91, 0.78, 0.76)),
    new T.LineBasicMaterial({ color: 0xffdb64, transparent: true }),
  )
  const points = new Float32Array(3 * 2 * 3 * 24)
  const thread = new T.BufferGeometry()
  const attr = new T.BufferAttribute(points, 3)
  thread.setAttribute('position', attr)
  const silk = new T.LineSegments(thread, new T.LineBasicMaterial({ color: 0xf1fcff }))
  silk.frustumCulled = false
  scene.add(...cases, outline, silk)
  return (g: Game, hand: () => T.Vector3) => {
    const b = g.pull
    const closest = g.outing ? -1 : b.closest(g)
    outline.visible = false
    outline.scale.setScalar(1)
    vehicles.forEach((v, i) => {
      const flying = b.cargo === (i === 0 ? 'car' : 'bus')
      v.visible = !!g.story.siege && (flying || (!!b.props[i] && b.spent !== i))
      if (!v.visible) return
      v.position.copy(flying ? b.item : b.props[i])
      v.rotation.set(flying ? b.elapsed * 3 : 0, flying ? b.elapsed * 4 : 0, 0)
      if (closest === i) {
        outline.visible = true
        outline.scale.set(i ? 2.87 : 2.37, i ? 4.26 : 2.22, i ? 11.91 : 6.21)
        outline.position.copy(v.position)
        outline.rotation.set(0, 0, 0)
      }
    })
    for (let i = 0; i < 4; i++) {
      const crate = cases[i],
        p = b.props[i]
      crate.visible =
        !g.story.siege && !!p && !g.inside && !g.outing && i !== b.spent && g.story.modal !== 'title'
      if (!crate.visible) continue
      crate.position.copy(p)
      crate.rotation.y = i * 1.37 + 0.24
      if (i === closest) {
        outline.visible = true
        outline.position.copy(p)
        outline.quaternion.copy(crate.quaternion)
        outline.material.opacity = 0.74 + 0.2 * Math.sin(5 * g.time)
      }
    }
    const flying = cases[4]
    flying.visible = b.cargo === 'crate'
    if (flying.visible) {
      flying.position.copy(b.item)
      flying.rotation.set(b.elapsed * 7, b.elapsed * 3, 0.17)
    }
    silk.visible = !!b.cargo && b.elapsed <= 0.76
    if (!silk.visible) return
    const from = hand()
    const to = b.item.clone()
    if (b.cargo === 'bag') to.y += 0.28
    const path = new V(),
      side = new V(),
      last = new V()
    let n = 0
    for (let j = 0; j < 3; j++) {
      last.copy(from)
      for (let i = 1; i <= 24; i++) {
        const u = (i / 24) * Math.min(b.elapsed / 0.14, 1)
        const a = Math.PI * (j * 0.666 + u * 5 - b.elapsed * 3)
        side
          .set(Math.sin(a), Math.cos(a), Math.sin(a))
          .multiplyScalar(Math.sin(u * Math.PI) * (0.026 + 0.096 * (1 - Math.min(1, b.elapsed * 5))))
        path.lerpVectors(from, to, u).add(side)
        path.y -= Math.sin(u * Math.PI) * 0.12
        attr.setXYZ(n++, last.x, last.y, last.z)
        attr.setXYZ(n++, path.x, path.y, path.z)
        last.copy(path)
      }
    }
    attr.needsUpdate = true
  }
}
