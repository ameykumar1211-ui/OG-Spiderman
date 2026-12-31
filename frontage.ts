import * as T from 'three'
import { generator } from './layout.ts'

// Street-facing display cases share one mipmapped atlas. The mullions, canopy,
// lamps and door pulls have physical depth so they also cast and reflect.
const tenants = [
  ['HUDSON PRESS', 'NEWS   /   BOOKS   /   STATIONERY', '#193130', '#e1ae69'],
  ['METRO  CINEMA', 'TODAY     •     4:15     7:30     9:45', '#361923', '#ff6356'],
  ['PARK AVE.', 'TAILORS   •   EST.  1956', '#1f2a36', '#a9d6d9'],
  ['THE ORCHARD', 'FRESH   /   LOCAL   /   DAILY', '#393123', '#ffbb65'],
]
function arcadeMap() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const c = canvas.getContext('2d')!
  const rnd = generator(9271)
  function rect(x: number, y: number, w: number, h: number, paint: string | CanvasGradient) {
    c.fillStyle = paint
    c.fillRect(x, y, w, h)
  }
  function type(label: string, x: number, y: number, size: number, color: string, font = 'sans-serif') {
    c.fillStyle = color
    c.font = 'bold ' + size + 'px ' + font
    c.textAlign = 'center'
    c.fillText(label, x, y)
  }
  function glow(x: number, y: number, size: number, color: string) {
    const beam = c.createRadialGradient(x, y, 1, x, y, size)
    beam.addColorStop(0, color + 'c9')
    beam.addColorStop(1, color + '00')
    rect(x - size, y - size, size * 2, size * 2, beam)
  }
  for (let k = 0; k < 4; k++) {
    c.save()
    c.translate(0, k * 512)
    c.scale(2, 1)
    const [name, line, paint, trim] = tenants[k]
    rect(0, 0, 1024, 512, paint)
    for (let i = 0; i < 5; i++) {
      const x = i * 205
      c.save()
      c.beginPath()
      c.rect(x + 5, 17, 195, 479)
      c.clip()
      rect(x, 13, 204, 490, '#151821')
      for (let j = 0; j < 2; j++) {
        const y = j ? 229 : 16
        const h = j ? 262 : 137
        const wash = c.createLinearGradient(0, y, 0, y + h)
        wash.addColorStop(0, '#201b23')
        wash.addColorStop(0.2, k === 1 ? '#542e28' : '#80513a')
        wash.addColorStop(0.46, '#cb9058')
        wash.addColorStop(1, '#302326')
        rect(x + 11, y + 2, 182, h, wash)
        rect(x + 17, y + 7, 168, h - 14, '#4329255c')
        for (let a = 0; a < 12; a++) rect(x + 18 + a * 14, y + 9, 1.25, h - 18, '#100d1439')
        const lamp = x + 101 + (i - 2) * 9
        glow(lamp, y + 47, 104, '#f8be73')
        rect(lamp - 1, y, 2, 25, '#191517')
        rect(lamp - 24, y + 23, 48, 7, '#20181a')
        rect(lamp - 20, y + 29, 40, 3, '#ffefc5')
        glow(lamp, y + 34, 26, '#fff3be')
        if (!j) {
          // Office transom with slatted blinds, screens and filing cabinets.
          const num = 2 + Math.floor(rnd() * 6)
          for (let a = 0; a < num; a++) rect(x, y + a * 8, 205, 5, '#242128cf')
          const left = x + 34 + rnd() * 60
          rect(x + 12, 126, 183, 7, '#201919')
          rect(left, 88, 62, 31, '#291f24')
          rect(left + 24, 118, 8, 10, '#292124')
          rect(left + 4, 91, 54, 24, k === 1 ? '#473741' : '#59707b')
          for (let a = 0; a < 5; a++) rect(left + 8, 94 + a * 4, 8 + rnd() * 31, 1, '#9ac4c594')
          for (let a = 0; a < 9; a++) rect(x + 135 + 5 * a, 92 + rnd() * 10, 4, 30, '#362b29')
        }
      }
      if (i === 2) {
        for (const d of [x + 8, x + 102]) {
          rect(d, 224, 94, 271, '#211d1b')
          rect(d + 5, 236, 84, 221, '#473429')
          rect(d + 9, 239, 76, 214, '#241e2299')
          for (const y of [280, 301, 322]) rect(d + 9, y, 76, 3, '#f0ce962b')
          rect(d + 5, 466, 83, 17, '#736052')
        }
        type('P U S H', x + 64, 393, 8, '#fff3d8')
        type('P U S H', x + 139, 393, 8, '#fff3d8')
        rect(x + 38, 259, 128, 36, '#191818')
        type('OPEN', x + 102, 285, 23, trim)
      } else if (k === 1 || k === 2) {
        const colors = ['#8b4b3e', '#1e414e', '#704445', '#c87b3e', '#3e5266']
        rect(x + 19, 274, 167, 192, '#1a171d')
        rect(x + 24, 279, 157, 182, trim)
        rect(x + 27, 282, 151, 176, colors[i])
        c.fillStyle = '#f5c48d'
        c.beginPath()
        c.arc(x + 104, 356, 52, 0, Math.PI * 2)
        c.fill()
        for (let a = 0; a < 22; a++)
          rect(x + 27 + a * 7, 364 + Math.sin(a * 0.6) * 15 - rnd() * 28, 7, 104, '#28212a')
        type(
          k === 1 ? ['DUSK', 'ORBIT', '', 'NORTH', 'ECHO'][i] : 'A / W',
          x + 102,
          426,
          28,
          '#ffedcb',
          'Georgia',
        )
        type(k === 1 ? 'A   S H O R T   F I L M' : 'CUSTOM FIT', x + 102, 446, 8, trim)
      } else {
        for (let n = 0; n < 4; n++) {
          const y = 334 + n * 42
          for (let b = 0; b < 21; b++) {
            const color = ['#c86237', '#daa54c', '#9c3927', '#617269', '#efd19a', '#4d3840'][
              Math.floor(rnd() * 6)
            ]
            const h = 12 + rnd() * 23
            const a = x + 19 + b * 8
            if (k === 0) {
              rect(a, y - h, 6.8, h, color)
              rect(a + 1, y - h + 4, 4, 1.7, '#fff2c4')
              rect(a + 2, y - h + 9, 2, 5, '#251d26b7')
            } else {
              for (let j = 0; j < 3; j++) {
                c.fillStyle = color
                c.beginPath()
                c.arc(a, y - 6 - j * 9 + rnd() * 3, 5.6, 0, Math.PI * 2)
                c.fill()
                rect(a - 2, y - 10 - j * 9, 3, 1.4, '#ffde87a0')
              }
            }
          }
          rect(x + 13, y, 180, 8, '#312322')
          rect(x + 13, y, 180, 2, '#f8d39e')
          rect(x + 70, y - 4, 42, 10, '#e5bd7d')
        }
      }
      rect(x, 471, 205, 31, paint)
      const shine = c.createLinearGradient(x + 40, 120, x + 240, 290)
      for (const [at, col] of [
        [0, '#88a8c436'],
        [0.37, '#89a7c615'],
        [0.38, '#c5e2ff49'],
        [0.53, '#d8e7f648'],
        [0.54, '#89a7c611'],
        [1, '#08274354'],
      ] as const)
        shine.addColorStop(at, col)
      rect(x, 0, 205, 501, shine)
      for (const a of [x + 8, x + 102, x + 192]) rect(a, 15, 4, 134, '#211f20')
      rect(x, 55, 205, 3, '#372d29')
      c.restore()
    }
    rect(0, 153, 1024, 77, '#110e12')
    rect(0, 156, 1024, 67, paint)
    for (let j = 0; j < 3; j++) rect(0, 160 + j * 29, 1024, 1.4, trim)
    rect(178, 157, 668, 66, paint)
    for (let j = 0; j < 26; j++) {
      const x = j < 13 ? j * 13 + 9 : 854 + (j - 13) * 13
      rect(x, 186, 4, 5, '#ffe6ac')
      glow(x + 2, 189, 10, trim)
    }
    c.shadowColor = trim
    c.shadowBlur = 10
    type(name, 512, 199, 46, '#fff0c9', k % 2 ? 'sans-serif' : 'Georgia')
    c.shadowBlur = 0
    type(line, 512, 217, 13, trim)
    for (let j = 0; j < 2900; j++) rect(rnd() * 1024, rnd() * 512, 1, 1 + rnd() * 2, '#140f1922')
    c.restore()
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

export function cornerShops(block: T.Group) {
  const daylight = { value: 1 },
    rain = { value: 0 }
  const material = new T.MeshBasicMaterial({ map: arcadeMap() })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.daylight = daylight
    shader.uniforms.rain = rain
    shader.vertexShader =
      'varying vec3 shopRay;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
     #include <project_vertex>
     shopRay=mvPosition.xyz;
     vMapUv.y=(vMapUv.y+3.-float(gl_InstanceID))*.25;
   `,
      )
    shader.fragmentShader =
      'varying vec3 shopRay; uniform float daylight,rain;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
     #include <map_fragment>
     float v=fract(vMapUv.y*4.);
     float signPanel=step(.565,v)*step(v,.7);
     float edge=abs(fract(vMapUv.x*5.)-.5);
     vec3 ray=normalize(shopRay);
     float face=1.-abs(dot(ray,normalize(cross(dFdx(shopRay),dFdy(shopRay)))));
     vec3 worldDir=inverseTransformDirection(ray,viewMatrix);
     vec2 skyline=vec2(atan(worldDir.x,worldDir.z)*7.,worldDir.y*3.);
     float tower=.24+.7*fract(sin(floor(skyline.x)*277.74)*153.652);
     float air=smoothstep(tower-.08,tower+.05,skyline.y+.62);
     vec2 grid=abs(fract(skyline*vec2(6.,11.))-.5);
     float lights=step(max(grid.x,grid.y),.26);
     vec3 sheen=vec3(.17,.285,.45)*(.52+.48*daylight)*(air+.11*lights+.42*rain);
     diffuseColor.rgb*=mix(1.45,.8,daylight)+.68*signPanel;
     diffuseColor.rgb+=sheen*(.11+.83*face*face)*(1.-signPanel)*(1.-smoothstep(.42,.489,edge));
   `,
      )
  }
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(), material, 4)
  const temp = new T.Object3D()
  mesh.frustumCulled = false
  block.add(mesh)
  const pool = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      uniforms: { daylight, rain },
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;uniform float daylight,rain; void main(){
     float x=abs(v.x-.5)*2.;
     float strength=(1.-smoothstep(.45,1.,x))*(1.-smoothstep(0.,.988,v.y));
     strength*=.74+.26*sin(47.*v.x)*cos(v.y*1.57);
     gl_FragColor=vec4(vec3(.143,.082,.036)*strength*(1.26-daylight)*(.75+.37*rain),1.);
   }`,
    }),
    4,
  )
  pool.frustumCulled = false
  block.add(pool)
  return (i: number, sx: number, sz: number, hit: boolean, light: number, wet: boolean) => {
    daylight.value = light
    rain.value = +wet
    temp.position.set(16.47 * sx, 3.51, 25.107 * sz)
    temp.rotation.set(0, sz < 0 ? 0 : Math.PI, 0, 'YXZ')
    temp.scale.set(hit ? 0 : 13.8, hit ? 0 : 6.88, 1)
    temp.updateMatrix()
    mesh.setMatrixAt(i, temp.matrix)
    mesh.instanceMatrix.needsUpdate = true
    temp.rotation.set(-Math.PI / 2, sz < 0 ? 0 : Math.PI, 0, 'YXZ')
    temp.position.set(16.47 * sx, 0.012, 21.6 * sz)
    temp.scale.set(hit ? 0 : 20, 7.16, 1)
    temp.updateMatrix()
    pool.setMatrixAt(i, temp.matrix)
    pool.instanceMatrix.needsUpdate = true
  }
}
