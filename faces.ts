import * as T from 'three'

// Blend independent local displacements in scan space. Keep the eye margins
// fixed so the separate blinking eyelids stay registered at every weight.
export function features(source: T.BufferAttribute | T.InterleavedBufferAttribute, frontSign: number) {
  const shapes = Array.from({ length: 5 }, () => source.clone())
  const bell = (a: number) => Math.exp(-a * a)
  for (let i = 0; i < source.count; i++) {
    const x = source.getX(i),
      y = source.getY(i),
      z = source.getZ(i)
    const side = Math.abs(x),
      front = T.MathUtils.smoothstep(frontSign * z, 0.008, 0.081)
    const jaw = bell((y - 0.033) / 0.042),
      cheek = bell((y - 0.075) / 0.026) * bell((side - 0.053) / 0.034)
    const nose = bell(x / 0.018) * bell((y - 0.081) / 0.024)
    const chin = bell(x / 0.037) * bell((y - 0.012) / 0.025)
    const brow = bell((side - 0.034) / 0.028) * bell((y - 0.136) / 0.015)
    shapes[0].setX(i, x * (1 + 0.22 * jaw))
    shapes[1].setXYZ(i, x * (1 + 0.132 * front * cheek), y, z + frontSign * 0.012 * front * cheek)
    shapes[2].setXYZ(
      i,
      x * (1 + 0.34 * nose * front),
      y - 0.004 * nose * front,
      z + frontSign * 0.014 * front * nose,
    )
    shapes[3].setXYZ(i, x, y - 0.012 * jaw, z + frontSign * 0.011 * front * chin)
    shapes[4].setXYZ(i, x, y + 0.004 * front * brow, z + 0.009 * frontSign * front * brow)
  }
  return shapes
}
export function portrait(id: number) {
  let n = Math.imul(id + 29, 2654435761) >>> 0
  return Array.from({ length: 5 }, () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 2147483648 - 1
  })
}
export function crowdFaces(head: T.BufferGeometry) {
  const source = head.attributes.position,
    shapes = features(source, 1)
  return Array.from({ length: 16 }, (_, id) => {
    const geo = head.clone(),
      pos = geo.attributes.position,
      weights = portrait(id)
    for (let i = 0; i < pos.count; i++) {
      const a = new T.Vector3().fromBufferAttribute(source, i)
      const v = a.clone(),
        offset = new T.Vector3()
      shapes.forEach((s, k) => v.addScaledVector(offset.fromBufferAttribute(s, i).sub(a), weights[k]))
      pos.setXYZ(i, v.x, v.y, v.z)
    }
    geo.computeVertexNormals()
    return geo
  })
}

// Atlas registration in source pixels. Each entry is the pupil midpoint,
// half the interpupillary distance, and the vertical distance to the lips.
// Sample from bind space so the colour follows cheek and jaw deformation.
export const landmarks = [
  [159, 134, 64, 128],
  [472, 135, 60, 130],
  [787, 138, 62, 129],
  [1101, 135, 64, 133],
  [159, 419, 60, 127],
  [474, 417, 64, 131],
  [786, 419, 59, 131],
  [1102, 419, 57, 129],
  [159, 745, 59, 130],
  [473, 745, 60, 129],
  [787, 747, 63, 136],
  [1102, 747, 57, 135],
  [161, 1045, 66, 124],
  [471, 1040, 59, 135],
  [787, 1046, 60, 132],
  [1106, 1042, 61, 139],
]
export function assignPortrait(m: T.MeshStandardMaterial, atlas: T.Texture, scaleY: number, reverse = false) {
  const tile = { value: new T.Vector4() },
    eyes = { value: new T.Vector2(1, 0) },
    expression = { value: new T.Vector3() },
    traits = { value: new T.Vector3() }
  const base = m.onBeforeCompile
  m.onBeforeCompile = function (shader, renderer) {
    base.call(this, shader, renderer)
    shader.uniforms.residentSheet = { value: atlas }
    shader.uniforms.faceTile = tile
    shader.uniforms.eyes = eyes
    shader.uniforms.traits = traits
    shader.uniforms.expression = expression
    shader.uniforms.restOrientation = { value: new T.Vector3(reverse ? 1 : -1, 1 / scaleY, reverse ? 1 : -1) }
    shader.vertexShader =
      'varying vec3 facial; uniform vec3 restOrientation;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n facial=position*restOrientation;',
      )
    shader.fragmentShader =
      'varying vec3 facial; uniform sampler2D residentSheet; uniform vec4 faceTile; uniform vec2 eyes;uniform vec3 traits,expression;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
     #include <map_fragment>
     vec2 point=vec2(facial.x, .112-facial.y);
     float cheek=1.-smoothstep(.054,.077,abs(point.x));
     float blend=cheek*smoothstep(.025,.066,facial.z)*smoothstep(-.003,.026,facial.y)*(1.-smoothstep(.162,.193,facial.y));
     vec2 socket=vec2((abs(point.x)-.032)/.018,point.y/.0085);
     float lid=1.-smoothstep(.65,1.35,length(socket));
     vec2 photoPos=point*faceTile.zw/vec2(.032,.068);
     // Match the tip of the nose without moving the eyes or lips.
     photoPos.y+=9.*exp(-pow(abs(point.y-.034)/.016,2.)-pow(abs(point.x)/.028,2.));
     photoPos.x+=eyes.y*lid;
     float cheekLift=expression.x*smoothstep(.008,.024,abs(point.x))*(1.-smoothstep(.024,.044,abs(point.x)));
     photoPos.y+=cheekLift*5.*(1.-smoothstep(.006,.026,abs(point.y-.064)));
     vec2 uvFace=faceTile.xy+photoPos;
     vec2 low=floor(faceTile.xy/313.5)*313.5;
     uvFace=clamp(uvFace,low+vec2(7.),low+vec2(306.));
     vec3 albedo=texture2D(residentSheet,vec2(uvFace.x,1254.-uvFace.y)/1254.).rgb;
     vec3 shut=texture2D(residentSheet,vec2(uvFace.x,1254.-faceTile.y+23.)/1254.).rgb;
     float lash=1.-smoothstep(.07,.245,abs(socket.y-.28+.23*socket.x*socket.x));
     albedo=mix(albedo,shut*(1.-.68*lash),lid*(1.-eyes.x));
     // Pigment varies across the bridge of the nose and the upper cheeks.
     // Fade details below a pixel so the pattern follows the face at distance.
     vec2 dots=point*295.+traits.x*71.;
     vec2 index=floor(dots);
     float seed=fract(sin(dot(index,vec2(16.78,47.13)))*187.3);
     float fleck=1.-smoothstep(.07,.275,length(fract(dots)-.5));
     float band=1.-smoothstep(.006,.027,abs(point.y-.021));
     float resolve=1.-smoothstep(.31,1.15,length(fwidth(dots)));
     float spots=band*resolve*step(.86,seed)*fleck*traits.y;
     albedo*=1.-spots*vec3(.24,.38,.41);
     float lip=1.-smoothstep(.004,.013,abs(point.y-.068));
     lip*=1.-smoothstep(.017,.032,abs(point.x));
     albedo*=mix(vec3(1.),vec3(1.02,.916,.928),lip*traits.z);
     // Fade mouth detail at street distance and match the jaw morph.
     float openMouth=expression.y*.0041;
     float mouth=abs(point.y-.068-openMouth*.61+.003*cheekLift);
     float aa=clamp(fwidth(point.y),.0008,.009);
     float aperture=(1.-smoothstep(openMouth,openMouth+aa,mouth))*lip*expression.y;
     albedo=mix(albedo,vec3(.052,.013,.016),aperture*.83);
     float smileFold=abs(abs(point.x)-.023-(point.y-.054)*.38);
     albedo*=1.-.15*cheekLift*(1.-smoothstep(.0004,.003,smileFold))*(1.-smoothstep(.006,.021,abs(point.y-.06)));
     float chin=smoothstep(.052,.085,point.y+.24*abs(point.x))*(1.-lip);
     albedo*=1.-expression.z*chin*resolve*fleck*(.22+seed*.28);
     float temple=smoothstep(.041,.076,abs(point.x));
     float browShadow=1.-smoothstep(.002,.019,abs(point.y+.004));
     albedo*=1.-.09*temple-.071*browShadow*(1.-lid);
     diffuseColor.rgb=mix(diffuseColor.rgb,albedo*.91,blend);
     diffuseColor.rgb*=1.-.18*(1.-smoothstep(.004,.037,facial.y));
    `,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <roughnessmap_fragment>',
        `
       #include <roughnessmap_fragment>
       roughnessFactor=mix(roughnessFactor,.275,lid*eyes.x*blend);
       float tZone=1.-smoothstep(.012,.036,abs(point.x));
       roughnessFactor-=blend*(.079*lip+.046*tZone*(1.-lid)+.023*resolve*seed);
     `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
       // A small corneal catchlight moves with the camera and goes out when blinking.
       vec2 pupil=vec2((point.x-sign(point.x)*.032)/.018,point.y/.0085);
       vec2 shine=pupil+vec2(.103+eyes.y*.027,.22)+normalize(vViewPosition).xy*.25;
       float spot=exp(-dot(shine*vec2(12.,6.),shine*vec2(12.,6.)));
       outgoingLight+=vec3(.39,.43,.48)*spot*eyes.x*lid*blend;
       float wrap=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
       outgoingLight+=vec3(.094,.033,.016)*diffuseColor.rgb*wrap;
       #include <opaque_fragment>
     `,
      )
  }
  m.customProgramCacheKey = () => (reverse ? 'crowd-scan' : 'character-scan')
  return {
    eyes: eyes.value,
    expression: expression.value,
    select(i: number, person = i) {
      const id = portrait(person)
      traits.value.set(id[0], 0.5 + 0.5 * id[1], 0.5 + 0.5 * id[2])
      expression.value.z = i === 12 || i === 13 ? 0.86 : 0
      tile.value.fromArray(landmarks[i])
    },
  }
}

// Individual fixations, fast gaze shifts and occasional double blinks.
export function gaze(t: number, id: number) {
  const seed = ((Math.imul(id, 44357) >>> 0) % 1021) / 1021
  const period = 2.74 + seed * 2.14
  const phase = (t + seed * 5.32 + period * 2) % period
  const blink = (x: number) => Math.min(1, Math.abs(x) * (x < 0 ? 15.3 : 8.9))
  const open = Math.min(blink(phase - 0.96), seed > 0.79 ? blink(phase - 1.197) : 1)
  const tick = t * (0.74 + 0.45 * seed) + seed * 31,
    k = Math.floor(tick)
  const offset = (i: number) => Math.sin(i * 27.912 + seed * 47) * 2.85
  const drift = T.MathUtils.lerp(offset(k), offset(k + 1), T.MathUtils.smoothstep(tick - k, 0.91, 1))
  return { open, drift }
}
