import { fitSuit } from './tailor.ts'
// Pattern pieces share a longitudinal UV convention. The quarter meridian is
// the sternum, the third quarter the spine. Only the side seam is split.
import * as T from 'three'
import type { Surfaces } from './lighting.ts'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

type Limb = { s: number; arm: T.Group; forearm: T.Group; thigh: T.Group; shin: T.Group; foot: T.Group }
type Row = [height: number, radius: number, depth: number, z?: number, x?: number]
type Region = 'mask' | 'jersey' | 'sleeve' | 'leg'
const { sin, cos, PI, abs, exp } = Math
const bell = (a: number) => exp(-a * a)
const smooth = T.MathUtils.smoothstep
const red = '#b30822',
  blue = '#145080'
function pattern(region: Region) {
  const canvas = document.createElement('canvas'),
    c = canvas.getContext('2d')!
  const chest = region === 'jersey',
    mask = region === 'mask'
  canvas.width = chest ? 2048 : 1024
  canvas.height = mask ? 640 : chest ? 1536 : 1024
  c.scale(canvas.width / 1000, canvas.height / 1000)

  const stroke = (path: Path2D, color: string, width: number) => {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke(path)
  }
  const ground = (color: string, light: string) => {
    const g = c.createLinearGradient(0, 0, 1000, 0)
    for (let j = 0; j < 5; j++) g.addColorStop(j / 4, j % 2 ? light : color)
    c.fillStyle = g
    c.fillRect(0, 0, 1000, 1000)
  }
  function seam(p: Path2D) {
    stroke(p, '#160d1b92', 5)
    c.save()
    c.translate(0.6, 1.8)
    c.setLineDash([2.63, 2.07])
    stroke(p, '#f4b299b8', 0.94)
    c.setLineDash([])
    c.translate(0, -3.3)
    stroke(p, '#ffebdf59', 1.2)
    c.restore()
  }
  function webs(count: number, rows: number, width: number) {
    const p = new Path2D()
    const step = 1000 / count,
      length = 1000 / rows
    for (let i = 0; i <= count; i++) {
      const x = i * step
      p.moveTo(x, -4)
      p.lineTo(x, 1004)
      for (let j = 0; j <= rows; j++) {
        const y = (j + 0.2) * length
        p.moveTo(x, y)
        p.quadraticCurveTo(x + step * 0.5, y + length * 0.31, x + step, y)
      }
    }
    c.save()
    c.translate(0, width * 0.78)
    stroke(p, '#ff714856', width * 1.38)
    c.restore()
    stroke(p, '#650f29', width * 1.28)
    stroke(p, '#230e1c', width * 0.68)
  }
  function spider(front: boolean) {
    const path = new Path2D(
      'M -8 -19 L -6 -28 L -2 -30 L 0 -27 L 2 -30 L 6 -28 L 8 -19 L 6 -8 L 14 7 L 11 24 L 0 44 L -11 24 L -14 7 L -6 -8 Z',
    )
    const limbs = [
      'M 4 -18 L 22 -35 L 27 -69 L 33 -39 L 30 -30 L 7 -9 Z',
      'M 5 -11 L 39 -20 L 51 -41 L 49 -15 L 12 -3 Z',
      'M 9 -4 L 44 5 L 49 21 L 43 56 L 38 14 L 9 5 Z',
      'M 9 4 L 31 24 L 29 50 L 23 75 L 22 32 L 8 12 Z',
    ]
    for (const s of [-1, 1])
      for (const d of limbs) path.addPath(new Path2D(d), new DOMMatrix([s, 0, 0, 1, 0, 0]))
    c.save()
    c.translate(front ? 250 : 750, front ? 333 : 447)
    c.scale(front ? 0.85 : 1.08, front ? 1.33 : 1.43)
    c.lineJoin = 'round'
    c.shadowColor = '#120810ba'
    c.shadowBlur = 5
    c.shadowOffsetY = 4
    stroke(path, '#130d1b', front ? 2.8 : 1.7)
    c.shadowColor = 'transparent'
    const g = c.createLinearGradient(-47, -65, 25, 60)
    const shades = front
      ? ['#060811', '#42414d', '#0b0e18', '#281e29', '#080712']
      : ['#970b28', '#f03641', '#98102a', '#dd1533', '#a40b20']
    shades.forEach((color, i) => g.addColorStop(i / 4, color))
    c.fillStyle = g
    c.fill(path, 'nonzero')
    stroke(path, front ? '#77717b' : '#ed5260', 0.7)
    c.restore()
  }
  if (chest) {
    ground('#082747', '#1c588e')
    const p = new Path2D(
      'M-2 -4 H1002 V346 Q892 217 750 313 Q608 217 500 346 Q404 272 368 430 L340 691 Q340 726 443 736 L1002 736 V808 H414 Q331 808 250 873 Q172 808 87 808 H-2 V736 H59 Q160 726 160 691 L132 430 Q96 272 -2 346 Z',
    )
    c.save()
    c.clip(p)
    ground('#810919', '#b50622')
    webs(24, 15, 1.68)
    c.restore()
    seam(p)
    for (const s of [-1, 1]) {
      c.save()
      c.translate(250, 0)
      c.scale(s, 1)
      const stitch = new Path2D(
        'M111 494 C125 585 110 669 154 701 L223 719 M155 381 L200 496 L224 512 M168 449 L199 531 L223 544',
      )
      stroke(stitch, '#07132877', 2.3)
      c.restore()
    }
    spider(false)
    spider(true)
  } else if (mask) {
    ground('#85041f', '#b80924')
    const p = new Path2D()
    const trace = (a: number, v: number) => {
      const d = a - 250
      return a - 0.44 * d * bell((v - 477) / 350) * bell(d / 221)
    }
    for (let i = -1; i <= 17; i++) {
      const u = i * 62.5
      for (let j = 0; j <= 48; j++) {
        const v = (j / 48) * 1000
        if (!j) p.moveTo(trace(u, v), v)
        else p.lineTo(trace(u, v), v)
      }
      for (let j = 0; j < 10; j++) {
        const v = 61 + 102 * j
        const y = (x: number) => v + (v - 480) * -0.45 * bell((x - 250) / 129)
        p.moveTo(trace(u, v), y(u))
        p.quadraticCurveTo(trace(u + 31.25, v), y(u + 31.25) + 22, trace(u + 62.5, v), y(u + 62.5))
      }
    }
    c.save()
    c.translate(0, 3)
    stroke(p, '#fa635742', 4.4)
    c.restore()
    stroke(p, '#3a0a1e', 3.4)
  } else {
    ground('#082b4e', blue)
    const p = new Path2D(
      region === 'leg'
        ? 'M-3 620 L501 620 Q720 661 1003 620 V1004 H-3Z'
        : 'M-3 0 H1003 V202 Q825 198 752 370 L679 541 Q815 574 1003 575 V1003 H-3 V575 Q151 574 321 541 L248 370 Q175 198 -3 202Z',
    )
    c.save()
    c.clip(p)
    ground('#840418', red)
    webs(12, region === 'leg' ? 19 : 14, 3)
    c.restore()
    seam(p)
    if (region === 'leg') {
      for (const x of [0, 500, 1000]) {
        const path = new Path2D('M' + x + ' 0 q-38 280 -8 472 l8 141')
        stroke(path, '#091e3580', 4)
      }
    }
  }
  // Fine fibre mottling is baked once. Mipmaps remove it at street distance.
  const noise = c.getImageData(0, 0, canvas.width, canvas.height)
  let seed = 183
  for (let i = 0; i < noise.data.length; i += 4) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    const scale = 0.917 + (seed >>> 24) * 0.00065
    for (let k = 0; k < 3; k++) noise.data[i + k] *= scale
  }
  c.putImageData(noise, 0, 0)
  const texture = new T.CanvasTexture(canvas)
  texture.wrapS = T.RepeatWrapping
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

// Cubic Hermite sections preserve joint positions while rounding the transitions.
function radii(rows: Row[], y: number) {
  let b = 1
  while (b < rows.length - 1 && rows[b][0] < y) b++
  const a = b - 1,
    lo = Math.max(0, a - 1),
    hi = Math.min(rows.length - 1, b + 1)
  const dy = rows[b][0] - rows[a][0],
    f = (y - rows[a][0]) / dy
  return [1, 2, 3, 4].map((k) => {
    const m = rows[a][k] ?? 0,
      n = rows[b][k] ?? 0
    const p = ((n - (rows[lo][k] ?? 0)) * dy) / (rows[b][0] - rows[lo][0])
    const q = (((rows[hi][k] ?? 0) - m) * dy) / (rows[hi][0] - rows[a][0])
    return m + (n - m) * (3 - 2 * f) * f * f + f * (1 - f) * (p * (1 - f) - q * f)
  })
}

const maskRows: Row[] = [
  [-0.034, 0.034, 0.041, -0.053],
  [-0.024, 0.051, 0.065, -0.036],
  [-0.003, 0.069, 0.085, -0.021],
  [0.021, 0.076, 0.096, -0.01],
  [0.059, 0.084, 0.106, -0.006],
  [0.094, 0.087, 0.11, 0],
  [0.128, 0.089, 0.114, 0.004],
  [0.16, 0.084, 0.11, 0.006],
  [0.184, 0.072, 0.096, 0.01],
  [0.205, 0.05, 0.067, 0.011],
  [0.216, 0.027, 0.037, 0.011],
  [0.221, 0.0002, 0.0003, 0.011],
]
function maskProfile(x: number, y: number, z: number) {
  const l = abs(x)
  const spot = (u: number, v: number, w: number, h: number) => bell((l - u) / w) * bell((y - v) / h)
  const r =
    z < 0
      ? 0.015 * spot(0, 0.061, 0.018, 0.03) +
        0.006 * spot(0.046, 0.054, 0.026, 0.022) -
        0.005 * spot(0.041, 0.094, 0.03, 0.021) +
        0.004 * spot(0, 0.017, 0.036, 0.012) +
        0.005 * spot(0.04, 0.124, 0.027, 0.009) -
        0.003 * spot(0.06, 0.026, 0.018, 0.012)
      : 0
  const ao = 1 - 0.33 * spot(0, -0.025, 0.071, 0.025) - 0.29 * spot(0.04, 0.09, 0.04, 0.026)
  return [x, y, z - r, ao]
}
function maskMesh(material: T.Material) {
  const lo = -0.034,
    hi = 0.221,
    count = 108,
    lines = 78
  const pos = [],
    uv = [],
    shade = [],
    indices = []
  for (let j = 0; j <= lines; j++) {
    const y = lo + ((hi - lo) * j) / lines,
      [w, d, z] = radii(maskRows, y)
    for (let i = 0; i <= count; i++) {
      const a = (i / count - 0.25) * PI * 2
      const [x, b, h, c] = maskProfile(w * sin(a), y, z - d * cos(a))
      pos.push(x, b, h)
      shade.push(c, c, c)
      uv.push(i / count, j / lines)
      const k = j * (count + 1) + i
      if (j && i) indices.push(k - count - 2, k - 1, k, k - count - 2, k, k - count - 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(shade, 3))
  geo.computeVertexNormals()
  const normal = geo.attributes.normal,
    v = new T.Vector3()
  for (let j = 0; j <= lines; j++) {
    const k = j * (count + 1)
    v.fromBufferAttribute(normal, k)
      .add(new T.Vector3().fromBufferAttribute(normal, k + count))
      .normalize()
    for (const i of [0, count]) normal.setXYZ(i + k, v.x, v.y, v.z)
  }
  return new T.Mesh(geo, material)
}
function eyepiece(s: number, k: number) {
  const pos = [],
    index = [],
    uv = []
  const outline = new T.CatmullRomCurve3(
    [
      [0.01, 0.078],
      [0.023, 0.091],
      [0.055, 0.117],
      [0.079, 0.139],
      [0.08, 0.106],
      [0.075, 0.077],
      [0.064, 0.058],
      [0.048, 0.053],
      [0.027, 0.056],
    ].map(([x, y]) => new T.Vector3(x, y, 0)),
    true,
  )
  for (let j = 0; j <= 9; j++)
    for (let i = 0; i <= 56; i++) {
      const p = outline.getPoint(i / 56),
        t = (k * j) / 9
      const x = 0.045 + (p.x - 0.045) * t,
        y = 0.087 + (p.y - 0.087) * t
      const [w, d, z] = radii(maskRows, y)
      const depth =
        z -
        d * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)) -
        0.005 -
        0.007 * (1 - t * t) -
        (k < 1 ? 0.0016 : 0.002 * bell((t - 0.89) / 0.07)) -
        0.007 * bell(x / 0.022)
      pos.push(s * x, y, depth)
      uv.push(x * 10, y * 10)
      const a = j * 57 + i
      if (j && i) index.push(a - 58, a - 1, a, a - 58, a, a - 57)
    }
  const geo = new T.BufferGeometry()
  geo.setIndex(index)
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  return geo
}
function oval(x: number, y: number, z: number, w: number, h: number, d: number, tilt = 0) {
  return new T.SphereGeometry(1, 16, 11).scale(w, h, d).rotateX(tilt).translate(x, y, z)
}
function shoe(s: number) {
  const parts = [],
    sole = []
  for (const bottom of [false, true]) {
    const geo = new T.SphereGeometry(1, 36, 28),
      p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const forward = smooth(-z, -0.25, 0.78)
      p.setXYZ(
        i,
        x * (0.044 + 0.02 * forward) - s * 0.011 * forward,
        bottom
          ? -0.068 + 0.01 * y + 0.016 * bell((z + 1) / 0.24)
          : -0.036 +
              Math.max(-0.031, y * (0.039 + 0.058 * bell((z - 0.54) / 0.51))) +
              0.014 * bell((z + 1) / 0.27),
        z * 0.14 - 0.078,
      )
    }
    geo.computeVertexNormals()
    if (bottom) sole.push(geo)
    else parts.push(geo)
  }
  parts.push(oval(0, 0.005, -0.003, 0.042, 0.058, 0.056))
  return [mergeGeometries(parts), mergeGeometries(sole)]
}
export function referenceSuit(
  maps: Surfaces,
  pelvis: T.Group,
  torso: T.Group,
  head: T.Group,
  limbs: Limb[],
  lens: T.MeshStandardMaterial,
) {
  const pieces: T.Object3D[] = []
  const mats: T.MeshStandardMaterial[] = []
  const moisture = { value: 0 }
  function knit(region: Region) {
    const tex = pattern(region)
    const m = new T.MeshStandardMaterial({
      map: tex,
      normalMap: maps.knit,
      normalScale: new T.Vector2(0.32, 0.32),
      vertexColors: true,
      metalness: 0.072,
      roughness: 0.92,
      roughnessMap: maps.fabricArm,

      side: T.DoubleSide,
    })
    m.onBeforeCompile = (shader) => {
      shader.uniforms.moisture = moisture
      shader.fragmentShader =
        'uniform float moisture;\n' +
        shader.fragmentShader
          .replace(
            '#include <normal_fragment_maps>',
            `
        #include <normal_fragment_maps>
        // Recover the relief of the printed web independently of the fibre normal.
        // Convert the height gradient into view space, retaining the cloth weave.
        vec3 threadColor=texture2D(map,vMapUv).rgb;
        float piping=1.-smoothstep(.009,.121,max(threadColor.r,threadColor.b));
        vec2 grid=vMapUv*vec2(119.,142.);
        vec2 cell=floor(grid);
        float seed=fract(sin(dot(cell,vec2(11.1,37.2)))*375.48);
        vec2 bead=fract(grid)-.5+.43*(vec2(seed,fract(seed*54.2))-.5);
        float drops=moisture*step(.74,seed)*(1.-smoothstep(.19,.82,length(fwidth(grid))));
        float dome=1.-smoothstep(.0,.084,dot(bead,bead));
        vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
        vec3 a=cross(dy,normal),b=cross(normal,dx);
        float det=dot(dx,a);
        float relief=piping*.000495+drops*dome*.00072;
        vec3 slope=(a*dFdx(relief)+b*dFdy(relief))*sign(det);
        normal=normalize(normal-slope/max(abs(det),.000000013));
        roughnessFactor=mix(roughnessFactor,.216,clamp(.43*piping+drops*dome,0.,1.));
      `,
          )
          .replace(
            '#include <opaque_fragment>',
            `
       float rim=pow(1.0-max(0.,dot(normal,normalize(vViewPosition))),3.);
       // A fine, antialiased diamond weave inside the larger fabric folds.
       vec2 lattice=vMapUv*vec2(460.,570.);
       float weave=sin((lattice.x+lattice.y)*3.14159)*sin((lattice.x-lattice.y)*3.14159);
       float resolvable=1.-smoothstep(.23,1.1,length(fwidth(lattice)));
       outgoingLight *= 1.+.145*weave*resolvable;
       float fuzz=pow(rim,.55)*(.076+.038*weave*resolvable);
       outgoingLight+=fuzz*sqrt(diffuseColor.rgb)*vec3(.87,.98,1.12);
       outgoingLight+=drops*exp(-dot(bead+.087,bead+.087)*274.)*vec3(.71,.84,.97);
       outgoingLight+=rim*(diffuseColor.rgb*.22+vec3(.014,.017,.022));
       #include <opaque_fragment>
     `,
          )
    }
    mats.push(m)
    return m
  }
  const fit = fitSuit(maps.classic, [knit('jersey'), knit('sleeve'), knit('leg')], pelvis, torso, head, limbs)
  const hood = maskMesh(knit('mask'))
  head.add(hood)
  pieces.push(fit.skin, hood)
  const pearl = lens.clone()
  pearl.color.setHex(0x9aa5b3)
  pearl.emissive.setHex(0x394150)
  pearl.roughness = 0.28
  pearl.metalness = 0.32
  pearl.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 screenUv;\n' +
      shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nscreenUv = uv;')
    shader.fragmentShader =
      'varying vec2 screenUv;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float f=max(0.,dot(normal,normalize(vViewPosition)));
      // A reflected building line follows the curvature of each lens.
      vec3 viewRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      vec2 skyUV=vec2(atan(viewRay.x,viewRay.z)*6.,viewRay.y*3.);
      float ridge=fract(sin(floor(skyUV.x)*32.8)*137.21)*.88-.09;
      float visibleSky=smoothstep(ridge-.02,ridge+.05,skyUV.y);
      vec2 grid=abs(fract(skyUV*vec2(4.,6.))-.5);
      float office=1.-smoothstep(.16,.46,max(grid.x,grid.y));
      outgoingLight*=.79+.3*visibleSky+.092*office*(1.-visibleSky);
      outgoingLight+=vec3(.15,.21,.28)*visibleSky*(1.-f*.57);
      vec2 cells=screenUv*33.;
      float fade=1.-smoothstep(.28,.84,length(fwidth(cells)));
      float mesh=smoothstep(.24,.46,length(fract(cells)-.5));
      outgoingLight=mix(outgoingLight,vec3(.65,.7,.78),.12)*(.55+.55*smoothstep(.53,1.29,screenUv.y));
      outgoingLight *= mix(vec3(.23,.35,.49),vec3(.96,.97,1.),smoothstep(.08,.84,f))*(1.-.29*fade*mesh);
      outgoingLight+=vec3(.85,1.,1.19)*1.65*pow(max(0.,dot(normalize(vec3(-.31,.47,.9)),normal)),64.);
      #include <opaque_fragment>
    `,
      )
  }
  mats.push(pearl)
  const rubber = new T.MeshStandardMaterial({
    color: 0x09090f,
    side: T.DoubleSide,
    roughness: 0.35,
    metalness: 0.2,
  })
  const glove = new T.MeshStandardMaterial({
    color: 0x9d071f,
    normalMap: maps.knit,
    normalScale: new T.Vector2(0.22, 0.22),
    roughness: 0.54,
    metalness: 0.115,
  })
  const sole = new T.MeshStandardMaterial({ color: 0x640b1d, roughness: 0.78 })
  mats.push(glove, sole, rubber)
  const fingers: { joint: T.Group; knuckle: T.Group; s: number; i: number }[] = []
  for (const l of limbs) {
    const { s, forearm, shin, foot, thigh } = l
    const eye = new T.Group()
    head.add(eye)
    eye.add(new T.Mesh(eyepiece(s, 1), rubber), new T.Mesh(eyepiece(s, 0.73), pearl))
    const boots = new T.Group()
    foot.add(boots)
    const [upper, bottom] = shoe(s)
    boots.add(new T.Mesh(upper, glove), new T.Mesh(bottom, sole))
    const palm = new T.Group()
    forearm.add(palm)
    palm.add(
      new T.Mesh(
        mergeGeometries([
          oval(0, -0.328, 0, 0.029, 0.061, 0.046),
          oval(-0.016 * s, -0.345, -0.04, 0.017, 0.046, 0.016, 0.52),
        ]),
        glove,
      ),
    )
    for (let i = 0; i < 4; i++) {
      const joint = new T.Group()
      joint.position.set(0, -0.356 + 0.006 * abs(i - 1), -0.032 + 0.021 * i)
      const h = [0.031, 0.035, 0.032, 0.026][i]
      const knuckle = new T.Group()
      knuckle.position.y = -1.11 * h
      joint.add(new T.Mesh(oval(0, -h * 0.55, 0, 0.0112, h * 0.85, 0.0112), glove), knuckle)
      knuckle.add(
        new T.Mesh(
          mergeGeometries([
            oval(0, -h * 0.41, 0, 0.0106, h * 0.67, 0.0103),
            oval(-s * 0.004, -h * 1.02, 0, 0.009, h * 0.47, 0.009).rotateZ(-s * 0.115),
          ]),
          glove,
        ),
      )
      palm.add(joint)
      fingers.push({ joint, knuckle, s, i })
    }
    pieces.push(boots, palm, eye)
  }
  let enabled = false
  return {
    mats,
    deform() {
      if (enabled) fit.update()
    },
    show(active: boolean) {
      enabled = active
      for (const part of pieces) part.visible = active
    },
    pose(grip: number, cast: number, speed: number, rain = 0) {
      // A water film flattens the knit and changes dielectric roughness.
      // The masks, shoulders and lenses catch more water than the legs.
      moisture.value = rain
      for (const [i, material] of mats.entries()) {
        if (i >= 4) break
        const wet = rain * (i === 2 ? 0.62 : 1)
        material.roughness = 0.92 - 0.32 * wet
        material.normalScale.setScalar(0.32 - 0.074 * wet)
      }
      glove.roughness = 0.54 - 0.17 * rain
      pearl.roughness = 0.28 - 0.154 * rain
      if (!enabled) return
      for (const { i, s, joint, knuckle } of fingers) {
        const folding = i === 1 || i === 2 ? 1 : 0
        const curl = s > 0 ? Math.max(grip, cast * folding) : Math.min(0.42, speed * 0.034)
        joint.rotation.z = -s * (0.17 + 0.052 * i + curl * 0.84)
        knuckle.rotation.z = -s * (0.3 + 0.056 * i + curl * 1.22)
        joint.rotation.x = (1.4 - i) * (0.094 + 0.09 * cast) * (1 - curl)
      }
    },
  }
}
