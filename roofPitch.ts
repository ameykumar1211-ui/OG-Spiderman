import * as T from 'three'
import { roofGrades } from './layout.ts'

// Prefabricated pitched service covers. Four trapezoids share the exact
// dimensions used for collision and ankle placement in layout.
export function pitchedCovers(scene: T.Scene) {
  const pos: number[] = []
  const outer = [
    [-3, 0, -3],
    [-3, 0, 3],
    [3, 0, 3],
    [3, 0, -3],
  ]
  const inner = outer.map(([x, , z]) => [x / 3, 0.42, z / 3])
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    pos.push(...outer[i], ...outer[j], ...inner[j], ...inner[j], ...inner[i], ...outer[i])
  }
  pos.push(...inner[0], ...inner[1], ...inner[2], ...inner[2], ...inner[3], ...inner[0])
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.computeVertexNormals()
  const paint = new T.MeshStandardMaterial({ color: 0x65747d, roughness: 0.41, metalness: 0.56 })
  const deck = new T.InstancedMesh(geo, paint, roofGrades.size)
  deck.receiveShadow = true
  const mat = new T.Matrix4()
  let i = 0
  for (const { x, y, z } of roofGrades.values()) deck.setMatrixAt(i++, mat.makeTranslation(x, y, z))
  scene.add(deck)
}
