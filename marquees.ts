import * as T from 'three'
import { roofs, generator, type Block, ground } from './layout.ts'

const ads = [
  ['SPECTRUM', 'CITY RADIO   /   88.7 FM', '#30e7ff'],
  ['NIGHT OWL', 'BOOKS    •    OPEN LATE', '#ff852b'],
  ['M E T R O', 'MIDTOWN   /   CINEMA', '#ff3863'],
  ['NORTHSTAR', 'EXPRESS   /   M14', '#94a2ff'],
  ['AQUA', 'EAST RIVER   •   SWIM CLUB', '#48ffd1'],
  ['ORBIT', 'MUSEUM OF SCIENCE', '#ffbb42'],
  ['STUDIO  8', 'LIVE   /   FROM MIDTOWN', '#ff568f'],
  ['HUDSON', 'THE EVENING PRESS', '#84b6ff'],
]
export function signPlan(b: Block) {
  if (b.w < 17 || b.d < 16 || b.h < 17 || (b.x === -252 && b.z === 324) || ground(b.x, b.z) > b.h) return
  const r = generator((Math.floor(b.seed * 4294967296) ^ 0x9613bcdc) >>> 0)
  const midtown = b.x < 0 && b.x > -720 && Math.abs(b.z) < 620
  if (r() > (midtown ? 0.34 : 0.116)) return
  // Face the closest avenue rather than the gap between two split lots.
  const dx = b.x - (Math.floor(b.x / 72) + 0.5) * 72
  const dz = b.z - (Math.floor(b.z / 72) + 0.5) * 72
  const side = Math.abs(dx) > Math.abs(dz) || (Math.abs(dx) === Math.abs(dz) && r() > 0.54)
  let sign = Math.sign(side ? dx : dz) || (r() < 0.5 ? 1 : -1)
  if (!side && [0, 4, 5].includes(b.style) && b.h < 99 && sign === (b.z % 72 > 36 ? -1 : 1)) sign = -sign
  const w = Math.min(21, (side ? b.d : b.w) * (0.55 + 0.32 * r()))
  const id = Math.floor(r() * ads.length)
  return {
    x: b.x + (side ? sign * (0.5 * b.w + 1.05) : 0),
    z: b.z + (side ? 0 : sign * (0.5 * b.d + 1.05)),
    y: Math.min(b.h - 4 - w * 0.18, 11 + r() * 0.66 * b.h),
    w,
    id,
    angle: side ? (sign * Math.PI) / 2 : sign === 1 ? 0 : Math.PI,
  }
}
function signage() {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 256 * ads.length
  const ctx = canvas.getContext('2d')!
  ads.forEach(([brand, tag, color], i) => {
    ctx.save()
    ctx.translate(0, i * 256)
    ctx.fillStyle = '#060e1e'
    ctx.fillRect(0, 0, 768, 256)
    ctx.shadowBlur = 16
    ctx.shadowColor = ctx.strokeStyle = ctx.fillStyle = color
    ctx.lineWidth = 5
    ctx.strokeRect(12, 12, 744, 232)
    ctx.beginPath()
    for (let k = 0; k < 4; k++) {
      const angle = i / 3 + k * 0.49
      ctx.ellipse(116, 128, 75, 28, angle, 0, Math.PI * 2)
    }
    ctx.stroke()
    ctx.font = '900 italic 86px "Barlow Condensed",sans-serif'
    ctx.fillText(brand, 224, 139, 495)
    ctx.fillStyle = '#fff4e7'
    ctx.font = '700 31px "Barlow",sans-serif'
    ctx.fillText(tag, 232, 192, 467)
    ctx.restore()
  })
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}
// All eight signs share a single atlas, one instanced plane and a softer
// additive plane. Compact visible instances only when changing streaming cells.
export function nightSkyline(scene: T.Scene) {
  const signs = roofs.flatMap((b) => signPlan(b) ?? [])
  const lights = roofs.filter(
    (b) =>
      b.w > 18 &&
      b.d > 16 &&
      b.h > 58 &&
      (b.seed < 0.24 || (b.z < 277 && b.z > 50 && b.x > -312 && b.x < 0 && b.seed < 0.53)) &&
      ground(b.x, b.z) === b.h &&
      !(b.x === -252 && b.z === 324),
  )
  const u = { mapAtlas: { value: signage() }, night: { value: 0 }, time: { value: 0 }, wet: { value: 0 } }
  const panel = new T.PlaneGeometry()
  const row = new T.InstancedBufferAttribute(new Float32Array(256), 1)
  panel.setAttribute('row', row)
  const screen = new T.InstancedMesh(
    panel,
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: `attribute float row; varying vec2 at;void main(){
     at=vec2(uv.x,(7.-row+.004+.992*uv.y)/8.);
     gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
  }`,
      fragmentShader: `varying vec2 at; uniform sampler2D mapAtlas;uniform float night;
   void main(){
     vec3 ad=texture2D(mapAtlas,at).rgb;
     float band=abs(fract(at.y*1040.)-.5);
     float led=1.-.27*(1.-smoothstep(.0,.15,band))*(1.-smoothstep(.1,.4,fwidth(at.y)*1040.));
     gl_FragColor=vec4(ad*(.72+4.25*night)*led,1.);
   }`,
    }),
    256,
  )
  const haze = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `varying vec2 at;varying vec3 tint;void main(){
     at=(uv-.5)*2.;tint=instanceColor;
     gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
   }`,
      fragmentShader: `varying vec2 at; varying vec3 tint; uniform float night,wet;
     void main(){float a=1.-smoothstep(.04,1.,length(at));gl_FragColor=vec4(tint,a*a*night*(.18+.27*wet));}`,
    }),
    256,
  )
  const pedestal = new T.InstancedMesh(
    new T.CylinderGeometry(0.47, 0.7, 1.84, 12),
    new T.MeshStandardMaterial({ color: 0x595c62, metalness: 0.6, roughness: 0.31 }),
    24,
  )
  pedestal.castShadow = true
  const beam = new T.InstancedMesh(
    new T.CylinderGeometry(7.8, 0.39, 1, 16, 1, true),
    new T.ShaderMaterial({
      uniforms: u,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      vertexShader: `varying float travel;varying vec3 normalV,eye;void main(){
      vec4 point=instanceMatrix*vec4(position,1.);
      travel=uv.y;normalV=normalize(mat3(instanceMatrix)*vec3(normal.x,0.,normal.z));
      eye=cameraPosition-point.xyz;
      gl_Position=projectionMatrix*viewMatrix*point;
   }`,
      fragmentShader: `varying float travel;varying vec3 normalV,eye;uniform float wet,time,night;
     void main(){
       float opticalPath=pow(max(0.,dot(normalize(normalV),normalize(eye))),1.45);
       float falloff=(1.-smoothstep(.04,1.,travel))/(1.+travel*4.);
       float mist=.87+.13*sin(time*.8-travel*25.);
       gl_FragColor=vec4(.52,.73,1.,night*falloff*opticalPath*mist*(.76+.44*wet));
     }`,
    }),
    24,
  )
  // Mount the display in front of projecting piers and window sills.
  const cases = new T.InstancedMesh(
    new T.BoxGeometry(1.008, 1.024, 1.06).translate(0, 0, -0.55),
    new T.MeshStandardMaterial({ color: 0x232933, roughness: 0.38, metalness: 0.74 }),
    256,
  )
  cases.castShadow = cases.receiveShadow = true
  const batches = [screen, cases, haze, beam, pedestal]
  for (const m of batches) {
    m.frustumCulled = false
    m.count = 0
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(m)
  }
  const obj = new T.Object3D(),
    col = new T.Color(),
    up = new T.Vector3(0, 1, 0),
    dir = new T.Vector3()
  let active: Block[] = []
  let key = ''
  return (view: T.Vector3, level: number, day: number, wet: number, time: number, inside: boolean) => {
    u.night.value = 1 - day
    u.time.value = time
    u.wet.value = wet
    for (const m of batches) m.visible = !inside
    if (inside) return
    beam.visible = pedestal.visible = level > 0 && day < 0.96
    haze.visible = level > 0 && day < 0.99
    const cx = Math.round(view.x / 48) * 48,
      cz = Math.round(view.z / 48) * 48
    const cell = cx + '/' + cz + '/' + level
    if (key !== cell) {
      key = cell
      const d = (a: { x: number; z: number }) => (a.x - cx) ** 2 + (a.z - cz) ** 2
      const radius = [206, 360, 565][level]
      const subset = signs
        .filter((a) => d(a) < radius ** 2)
        .sort((a, b) => d(a) - d(b))
        .slice(0, 256)
      screen.count = cases.count = haze.count = subset.length
      subset.forEach(({ x, y, z, w, angle, id }, i) => {
        obj.position.set(x, y, z)
        obj.rotation.set(0, angle, 0)
        obj.scale.set(w, w / 3, 1)
        obj.updateMatrix()
        screen.setMatrixAt(i, obj.matrix)
        cases.setMatrixAt(i, obj.matrix)
        row.setX(i, id)
        obj.translateZ(0.19)
        obj.scale.set(w * 1.7, w * 0.85, 1)
        obj.updateMatrix()
        haze.setMatrixAt(i, obj.matrix)
        haze.setColorAt(i, col.set(ads[id][2]))
      })
      cases.instanceMatrix.needsUpdate =
        row.needsUpdate =
        screen.instanceMatrix.needsUpdate =
        haze.instanceMatrix.needsUpdate =
          true
      if (haze.instanceColor) haze.instanceColor.needsUpdate = true
      active = lights
        .filter((a) => d(a) < radius ** 2)
        .sort((a, b) => d(a) - d(b))
        .slice(0, level === 2 ? 18 : 7)
      beam.count = pedestal.count = active.length
      active.forEach(({ x, z, w, d, h }, i) =>
        pedestal.setMatrixAt(i, obj.matrix.makeTranslation(x + w * 0.34, h + 0.92, z + d * 0.34)),
      )
      pedestal.instanceMatrix.needsUpdate = true
    }
    if (!beam.visible) return
    active.forEach(({ x, z, h, w, d, seed }, i) => {
      const phase = time * 0.18 + seed * 83
      dir.set(Math.sin(phase) * 0.67, 1, Math.cos(phase) * 0.67).normalize()
      const length = 80 + 126 * seed
      obj.position.set(x + w * 0.34, h + 1.82, z + d * 0.34).addScaledVector(dir, length / 2)
      obj.quaternion.setFromUnitVectors(up, dir)
      obj.scale.set(1, length, 1)
      obj.updateMatrix()
      beam.setMatrixAt(i, obj.matrix)
    })
    beam.instanceMatrix.needsUpdate = true
  }
}
