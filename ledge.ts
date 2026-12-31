import * as T from 'three'
import { approach, launch } from './opening.ts'
import type { Surfaces } from './lighting.ts'

// Galvanized capping on a masonry parapet. The top surface is the foot plane.
export function rooftop(maps: Surfaces) {
  const roof = new T.Group()
  approach(launch, roof.position)
  const stone = new T.MeshStandardMaterial({
    map: maps.stone,
    normalMap: maps.stoneNormals,
    color: 0x5a5453,
    roughness: 0.83,
  })
  const cap = new T.MeshStandardMaterial({
    color: 0x3b4350,
    roughness: 0.38,
    metalness: 0.71,
    normalMap: maps.stoneNormals,
    normalScale: new T.Vector2(0.055, 0.055),
  })
  const brass = new T.MeshStandardMaterial({ color: 0x95836c, roughness: 0.37, metalness: 0.83 })
  const edge = new T.MeshStandardMaterial({ color: 0x0f151d, roughness: 0.76 })
  function block(m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    const box = new T.Mesh(new T.BoxGeometry(w, h, d), m)
    box.position.set(x, y, z)
    box.receiveShadow = true
    roof.add(box)
  }
  const bolt = new T.CylinderGeometry(0.017, 0.018, 0.016, 6)
  for (let i = -4; i <= 4; i++) {
    const x = i * 1.44
    block(stone, x, -0.556, 0, 1.437, 1, 0.808)
    block(edge, x, -0.115, 0, 1.44, 0.086, 0.831)
    block(cap, x, -0.039, 0, 1.434, 0.078, 0.89)
    block(brass, x, -0.032, -0.447, 1.425, 0.007, 0.007)
    block(cap, x - 0.71, 0.004, 0, 0.032, 0.008, 0.89)
    for (const s of [-1, 1]) {
      const screw = new T.Mesh(bolt, brass)
      screw.position.set(x + 0.63 * s, 0, -0.38)
      roof.add(screw)
    }
    for (let j = 0; j < 7; j++) {
      block(edge, x + (j - 3) * 0.19, -0.636, -0.405, 0.15, 0.61, 0.009)
      block(cap, x + (j - 3) * 0.19, -0.636, -0.415, 0.101, 0.61, 0.025)
    }
  }
  block(edge, 0, -3.07, 5.61, 12.963, 4.2, 12.03)
  const shade = new T.Mesh(
    new T.PlaneGeometry(1.35, 0.84),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 v; void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 v;void main(){vec2 p=v*vec2(2.,1.6);gl_FragColor=vec4(.008,.009,.013,.84*exp(-5.*dot(p,p)));}',
    }),
  )
  shade.rotation.x = -Math.PI / 2
  shade.position.set(0, 0.002, 0.02)
  roof.add(shade)
  return { roof, shade }
}
