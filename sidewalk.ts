import * as T from 'three'
import type { Game } from './game.ts'
import { generator, inRiver } from './layout.ts'

// Four recent contacts are enough for two strides. Store the world position
// on impact. Using the current foot position would drag ripples down the road.
export class Steps {
  marks = Array.from({ length: 4 }, () => new T.Vector4(0, 0, -999, 0))
  private cursor = 0
  private previous = -1
  private lastTime = 0
  private airborne = false
  update(g: Game) {
    const step = Math.floor(g.stride / Math.PI)
    if (g.time < this.lastTime) for (const point of this.marks) point.z = -999
    this.lastTime = g.time
    const landing = g.grounded && this.airborne
    if (g.grounded && !g.inside && g.rain && g.p.y === 0 && (landing || step !== this.previous)) {
      const speed = Math.hypot(g.v.x, g.v.z)
      if (landing || speed > 0.85) {
        const foot = step % 2 ? 0.122 : -0.122
        const c = Math.cos(g.facing),
          s = Math.sin(g.facing)
        this.marks[this.cursor].set(
          g.p.x + foot * c + 0.17 * s,
          g.p.z + foot * s - 0.17 * c,
          g.time,
          landing ? 1 : 0.4 + Math.min(0.4, speed * 0.053),
        )
        this.cursor = (this.cursor + 1) % this.marks.length
      }
    }
    this.previous = step
    this.airborne = !g.grounded && !g.inside
  }
}

function grate() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const c = canvas.getContext('2d')!
  c.fillStyle = '#3e3930'
  c.fillRect(0, 0, 256, 256)
  c.fillStyle = '#17191b'
  c.fillRect(6, 6, 244, 244)
  c.lineWidth = 4
  for (let i = 0; i < 17; i++) {
    c.beginPath()
    c.arc(128, 128, 25 + i * 8, 0, Math.PI * 2)
    c.strokeStyle = i % 4 === 0 ? '#54504a' : '#3d3e3c'
    c.stroke()
  }
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16
    c.beginPath()
    c.moveTo(128, 128)
    c.lineTo(128 + 170 * Math.cos(a), 128 + 170 * Math.sin(a))
    c.stroke()
  }
  for (const x of [12, 244])
    for (const y of [12, 244]) {
      c.fillStyle = '#797971'
      c.fillRect(x - 4, y - 4, 8, 8)
      c.fillStyle = '#141718'
      c.fillRect(x - 3, y - 1, 6, 2)
    }
  const m = new T.CanvasTexture(canvas)
  m.colorSpace = T.SRGBColorSpace
  m.anisotropy = 4
  return m
}
export function treeBeds(scene: T.Scene) {
  const plate = new T.InstancedMesh(
    new T.PlaneGeometry(1.68, 1.68),
    new T.MeshStandardMaterial({ map: grate(), roughness: 0.6, metalness: 0.32 }),
    64,
  )
  const leaf = new T.BufferGeometry()
  leaf.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [-0.08, 0, 0, -0.018, 0.009, 0.04, 0.081, 0.007, 0, -0.02, 0.003, -0.043, 0.002, 0.013, 0],
      3,
    ),
  )
  leaf.setIndex([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4])
  leaf.computeVertexNormals()
  const litter = new T.InstancedMesh(leaf, new T.MeshLambertMaterial({ side: T.DoubleSide }), 64 * 24)
  const temp = new T.Object3D(),
    tint = new T.Color()
  let last = ''
  for (const m of [plate, litter]) {
    m.count = 0
    m.frustumCulled = false
    m.receiveShadow = true
    scene.add(m)
  }
  return (locations: T.Vector3[], q: number) => {
    const next = q + '|' + locations.map((p) => p.x + ':' + p.z).join('/')
    if (next === last) return
    last = next
    plate.count = litter.count = 0
    for (const p of locations) {
      const x = p.x,
        z = p.z
      if (inRiver(x)) continue
      const radius = Math.min(Math.abs(x - Math.round(x / 72) * 72), Math.abs(z - Math.round(z / 72) * 72))
      if (radius < 8.26 || (!p.y && radius > 11.92)) continue
      const rand = generator(Math.floor(x * 1437 + z * 7319))
      temp.position.set(x, 0.022, z)
      temp.scale.setScalar(1)
      temp.rotation.set(-Math.PI / 2, 0, 0)
      temp.updateMatrix()
      plate.setMatrixAt(plate.count++, temp.matrix)
      for (let k = 0; k < q * 12; k++) {
        const a = rand() * Math.PI * 2,
          r = 0.49 + rand() ** 2 * 2.4
        temp.position.set(x + Math.sin(a) * r, 0.028, z + Math.cos(a) * r)
        temp.scale.setScalar(0.44 + rand() * 0.71)
        temp.rotation.set(0.055, rand() * 6.28, -0.07)
        temp.updateMatrix()
        litter.setColorAt(
          litter.count,
          tint.setHex([0x895832, 0x965422, 0x635027, 0xcb8f33, 0xb59b58][k % 5]),
        )
        litter.setMatrixAt(litter.count++, temp.matrix)
      }
    }
    plate.instanceMatrix.needsUpdate = litter.instanceMatrix.needsUpdate = true
    if (litter.instanceColor) litter.instanceColor.needsUpdate = true
  }
}

// Short vapour plumes rising from specific storm drains. They inherit the
// camera basis, drift with the wind and vanish when their block leaves view.
export function steam(scene: T.Scene) {
  const time = { value: 0 },
    density = { value: 0 }
  const mesh = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      uniforms: { time, density },
      depthWrite: false,
      transparent: true,
      vertexShader: `uniform float time;varying vec2 v;varying float age;
   void main(){
     vec3 world=instanceMatrix[3].xyz;
     float seed=dot(world.xz,vec2(.143,.391))+float(gl_InstanceID%7)*.145;
     age=fract(time*.408+seed);
     world+=vec3(age*age*.88+.12*sin(seed*17.+time),1.72*age,.14*cos(seed*51.+time));
     vec4 p=viewMatrix*vec4(world,1.);
     p.xy+=position.xy*vec2(1.31,1.17)*(.33+age);
     gl_Position=projectionMatrix*p;v=uv*2.-1.;
   }`,
      fragmentShader: `uniform float density;varying vec2 v;varying float age;
   void main(){
     vec2 q=v;
     q.x+=.13*sin(6.*q.y-7.*age)+.064*sin(16.*q.y+9.*age);
     float k=1.-smoothstep(.1,.93,length(q));
     k*=.68+.21*cos(v.x*12.+4.*age)*cos(v.y*11.-age*3.)+.09*sin(v.y*30.+age*16.);
     gl_FragColor=vec4(.56,.62,.68,density*k*sin(age*3.14159)*(1.-age));
   }`,
    }),
    7 * 25,
  )
  const matrix = new T.Matrix4()
  mesh.frustumCulled = false
  scene.add(mesh)
  return (g: Game, view: T.Vector3, q: number) => {
    mesh.count = 0
    mesh.visible = q > 0 && !g.inside && view.y < 32
    if (!mesh.visible) return
    time.value = g.time
    density.value = g.rain ? 0.23 : 0.14
    const cx = Math.round(view.x / 72),
      cz = Math.round(view.z / 72)
    for (let i = cx - 2; i <= cx + 2; i++)
      for (let j = cz - 2; j <= cz + 2; j++) {
        if (i >= 0 && i <= 4) continue
        const x = i * 72 + ((i + j) % 2 ? 7.31 : -7.31)
        const z = j * 72 + (j % 3 ? 12.96 : -12.96)
        if (Math.hypot(view.x - x, view.z - z) > (q === 1 ? 49 : 84)) continue
        matrix.makeTranslation(x, 0.046, z)
        for (let n = 0; n < 7; n++) mesh.setMatrixAt(mesh.count++, matrix)
      }
    mesh.instanceMatrix.needsUpdate = true
  }
}
