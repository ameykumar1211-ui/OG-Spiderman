import { ambientContact } from './contactLight.ts'
import { highlights } from './bloom.ts'
import * as T from 'three'
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js'
import type { Game } from './game.ts'
import { ground, inRiver } from './layout.ts'
import type { materials } from './materials.ts'

export async function loadSurfaces(scene: T.Scene, renderer: T.WebGLRenderer) {
  const tex = new T.TextureLoader()
  const load = async (url: string, tile = 1) => {
    const map = await tex.loadAsync(url)
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
    map.repeat.set(tile, tile)
    return map
  }
  const [
    portrait,
    classic,
    atlas,
    skin,
    pores,
    env,
    asphalt,
    normal,
    arm,
    stone,
    stoneNormals,
    stoneArm,
    knit,
    fabricArm,
    brick,
    timber,
    timberN,
    timberR,
    concrete,
  ] = await Promise.all([
    fetch('./portrait.bin').then((r) => r.arrayBuffer()),
    fetch('./classic.bin').then((r) => r.arrayBuffer()),
    load('./residents.png'),
    load('./portrait.jpg'),
    load('./portrait-n.jpg'),
    new HDRLoader().loadAsync('./sunset.hdr'),
    load('./asphalt-Diffuse.jpg'),
    load('./asphalt-nor_gl.jpg'),
    load('./asphalt-arm.jpg'),
    load('./rock-Diffuse.jpg', 2),
    load('./rock-nor_gl.jpg', 2),
    load('./rock-arm.jpg', 2),
    load('./fabric-nor_gl.jpg', 1.25),
    load('./fabric-arm.jpg', 1.25),
    load('./brick_wall_001-Diffuse.jpg'),
    load('./herringbone_parquet-Diffuse.jpg'),
    load('./herringbone_parquet-nor_gl.jpg'),
    load('./herringbone_parquet-arm.jpg'),
    load('./concrete_wall_006-Diffuse.jpg'),
  ])
  const head = new T.BufferGeometry()
  const count = new Uint32Array(portrait, 0, 1)[0]
  head.setAttribute('position', new T.BufferAttribute(new Float32Array(portrait, 4, count * 3), 3))
  head.setAttribute('uv', new T.BufferAttribute(new Float32Array(portrait, 4 + 12 * count, count * 2), 2))
  head.setIndex(new T.BufferAttribute(new Uint16Array(portrait, 4 + 20 * count), 1))
  head.computeVertexNormals()
  skin.flipY = pores.flipY = true
  atlas.colorSpace = skin.colorSpace = T.SRGBColorSpace
  const skinMat = new T.MeshStandardMaterial({
    map: skin,
    normalMap: pores,
    roughness: 0.64,
    normalScale: new T.Vector2(0.48, 0.48),
  })
  for (const m of [timber, timberN, timberR]) m.repeat.set(3.3, 2.51)
  timber.colorSpace = T.SRGBColorSpace
  stone.colorSpace = T.SRGBColorSpace
  env.mapping = T.EquirectangularReflectionMapping
  // Three prefilters the linear radiance map into its roughness-dependent cube atlas.
  scene.environment = env
  scene.environmentIntensity = 0.59
  scene.environmentRotation.y = -0.28
  return {
    head,
    classic,
    atlas,
    skinMat,
    asphalt,
    normal,
    arm,
    stone,
    stoneNormals,
    stoneArm,
    knit,
    fabricArm,
    brick,
    timber,
    timberN,
    timberR,
    concrete,
  }
}
export type Surfaces = Awaited<ReturnType<typeof loadSurfaces>>
type Uniforms = ReturnType<typeof materials>['uniforms']
const film = `
varying vec2 at;
uniform sampler2D frame,bloom;
uniform sampler2D depth;
uniform sampler2D heights;
uniform mat4 world;
uniform mat4 inverseProjection;
uniform vec2 pixel;
uniform float wet;
uniform float detail;
uniform float clock;
uniform float warmth;
uniform float daylight,solarPower,lowSun;
uniform vec3 keyLight,solarTint;
uniform vec2 solarScreen;
uniform vec2 lens;
uniform float indoors;
float grain(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711056,.00583715))));}
float terrain(vec2 p){return texture2D(heights,p/2592.+.5).r*255.;}
// Accumulate in-scattered sunlight and transmittance to the first visible surface.
vec3 scatter(vec3 c,float z,float jitter){
 vec4 view=inverseProjection*vec4(at*2.-1.,z*2.-1.,1.);
 vec3 v=view.xyz/view.w;
 vec3 ray=normalize(mat3(world)*v);
 vec3 light=keyLight;
 float distanceLimit=min(length(v),430.);
 float align=max(dot(ray,light),0.);
 // Henyey-Greenstein phase, with sunlight blocked by the block height field.
 const float g=.7;
 float forwardScatter=(1.-g*g)*.055/pow(1.+g*g-2.*g*align,1.5);
 float transmittance=1.;
 vec3 radiance=vec3(0.);
 float count=4.+detail*3.+max(0.,detail-2.)*5.;
 float dl=distanceLimit/count;
 for(int i=0;i<18;i++){
   if(float(i)>=count)break;
   vec3 p=world[3].xyz+ray*dl*(float(i)+jitter);
   float layer=exp(-max(0.,p.y)*.008);
   float lit=smoothstep(-8.,6.,p.y+34.*light.y-terrain(p.xz+light.xz*34.));
   lit*=smoothstep(-19.,10.,p.y+98.*light.y-terrain(p.xz+light.xz*98.));
   if(detail>1.5)lit*=smoothstep(-2.5,2.,p.y+10.*light.y-terrain(p.xz+light.xz*10.));
   float mist=.81+.19*sin(p.z*.07+p.x*.043+clock*.29);
   float loss=1.-exp(-dl*(.00029+wet*.00041)*mist*(.35+layer));
   vec3 sun=solarTint*solarPower*(1.19+.42*lowSun);
   sun+=vec3(.17,.34,.62)*(1.-daylight)*(.99-.42*wet);
   vec3 air=mix(vec3(.03,.067,.14),vec3(.24,.33,.47),daylight)+lit*sun*(.47+3.8*forwardScatter);
   radiance+=air*loss*transmittance;
   transmittance*=1.-loss;
 }
 // March a shorter segment through the four pairs of downlights at each
 // crossing. Stop at the depth buffer so cars and pedestrians occlude fog.
 if(detail>1.5 && world[3].y<26. && daylight<.96){
   float stride=min(length(v),66.)/16.;
   float energy=0.;
   for(int i=0;i<16;i++){
     vec3 p=world[3].xyz+ray*stride*(float(i)+jitter);
     if(p.y<0.||p.y>6.|| (p.x>0.&&p.x<288.))continue;
     vec2 k=abs(mod(p.xz+36.,72.)-36.);
     vec2 delta=vec2(min(k.x,k.y),max(k.x,k.y))-vec2(6.45,18.);
     float h=6.-p.y;
     float radius=.37+h*.75;
     float cone=1.-smoothstep(0.,radius*radius,dot(delta,delta));
     energy+=cone*stride/(2.+h*h);
   }
   radiance+=vec3(1.,.62,.32)*energy*(1.-daylight)*(.086+.23*wet);
 }
 float street=1.-smoothstep(4.,68.,world[3].y);
 float glow=(.18*pow(align,14.)+.43*pow(align,88.))*street*(1.-wet);
 float veil=(1.-exp(-length(v)*.013))*glow*solarPower*.21;
 // Integrate bright gaps in the actual depth buffer toward the disc. A
 // roof edge, a moving bus or a branch can interrupt individual shafts.
 if(detail>.5 && solarPower>.02 && align>.75 && solarScreen.x>-0.1 && solarScreen.x<1.1 && solarScreen.y>-.1 && solarScreen.y<1.1){
   vec2 toLight=solarScreen-at;
   float through=0.;
   float n=detail>1.5?12.:7.;
   for(int j=0;j<12;j++){
     if(float(j)>=n)break;
     float t=(float(j)+jitter)/n;
     float openSky=smoothstep(.99993,.999994,texture2D(depth,clamp(at+toLight*t,0.,1.)).x);
     through+=openSky*(.36+.64*t);
   }
   float source=smoothstep(.99992,.99999,texture2D(depth,clamp(solarScreen,0.,1.)).x);
   float mask=smoothstep(.75,.98,align)*solarPower*(.39+.61*lowSun);
   veil+=mask*(through/n*.36+source*.16*pow(align,46.))*(1.-exp(-length(v)*.1));
 }
 return c*transmittance+radiance+solarTint*veil;
}
vec3 curve(vec3 x){
 // Luminance-preserving toe and gradual highlight rolloff.
 vec3 toe=x*(x+.061)/(x+.091);
 return mix(toe,.72+.28*(1.-exp(-(toe-.72)*3.57)),step(.72,toe));
}
// CoC grows with diopters relative to the subject. Depth rejection keeps
// near surfaces sharp where their outline overlaps a bright background.
vec3 aperture(vec3 base, float z, float noise){
 float focus=lens.x;
 float distanceToEye=.065/max(.000001,1.00001625-z);
 float radius=lens.y*smoothstep(.18,1.,abs(1.-focus/distanceToEye));
 if(radius<.55) return base;
 vec3 sum=base;
 float weight=1.;
 for(int i=0;i<16;i++){
    float a=float(i)*2.399963+noise*.7;
    vec2 p=at+vec2(cos(a),sin(a))*pixel*radius*sqrt((float(i)+.5)/16.);
    float other=texture2D(depth,p).r;
    float take=smoothstep(-.002,.0001,other-z);
    vec3 tint=texture2D(frame,p).rgb;
    take*=1.+min(2.,max(tint.r,tint.g)*.35);
    sum+=take*tint;weight+=take;
 }
 return sum/weight;
}

// March a reflected view ray against the same depth buffer as the visible
// traffic. Offscreen and occluded hits retain the planar reflection pass.
float viewDepth(vec2 uv){
 return .065/(1.-texture2D(depth,uv).r*(1.-.065/4000.));
}
vec3 traceRoad(vec3 base,float z,float noise){
 vec4 v4=inverseProjection*vec4(at*2.-1.,z*2.-1.,1.);
 vec3 origin=v4.xyz/v4.w;
 vec3 p=(world*vec4(origin,1.)).xyz;
 vec2 lane=abs(mod(p.xz+36.,72.)-36.);
 if(abs(p.y)>.045||min(lane.x,lane.y)>7.68||-origin.z>64.)return base;
 vec3 up=vec3(world[0].y,world[1].y,world[2].y);
 vec3 dir=reflect(normalize(origin),up);
 vec2 scale=-.5/vec2(inverseProjection[0][0],inverseProjection[1][1]);
 float d=.1+.057*noise;
 float prev=d;
 for(int i=0;i<28;i++){
   if(i>=19&&detail<2.5)break;
   prev=d;
   d+=.145+d*(detail>2.5?.177:.26);
   vec3 q=origin+dir*d;
   vec2 uv=.5+scale*q.xy/q.z;
   vec2 edge=min(uv,1.-uv);
   if(min(edge.x,edge.y)<.003||q.z>-.1)break;
   float gap=-q.z-viewDepth(uv);
   if(gap<0.)continue;
   // Bisect until the sample lies on the first visible surface.
   for(int j=0;j<4;j++){
     float mid=(d+prev)*.5;
     vec3 b=origin+dir*mid;
     vec2 testUv=.5+scale*b.xy/b.z;
     float offset=-b.z-viewDepth(testUv);
     if(offset>0.){uv=testUv;d=mid;gap=offset;}else prev=mid;
   }
   if(gap>.12+d*.047||d<.26)break;
   float fade=smoothstep(.003,.065,min(edge.x,edge.y))*(1.-smoothstep(35.,64.,-origin.z));
   vec2 ripple=vec2(sin(p.z*43.+clock*2.),noise-.5)*pixel*1.65;
   vec3 hit=texture2D(frame,uv+ripple).rgb;
   float fresnel=pow(1.-abs(dot(up,dir)),3.);
   return mix(base,hit*vec3(.73,.78,.84),wet*fade*(.15+.32*fresnel));
 }
 return base;
}
${ambientContact}
void main(){
 vec3 c=texture2D(frame,at).rgb;
 float n=grain(gl_FragCoord.xy);
 float z=texture2D(depth,at).x;
 if(wet>.08&&detail>1.5&&indoors<.5&&z<.9993)c=traceRoad(c,z,n);
 if(lens.y>0.)c=aperture(c,z,n);
 if(detail>.5){
   vec3 avg=(texture2D(frame,at+vec2(pixel.x,0.)).rgb+texture2D(frame,at-vec2(pixel.x,0.)).rgb+
             texture2D(frame,at+vec2(0.,pixel.y)).rgb+texture2D(frame,at-vec2(0.,pixel.y)).rgb)*.25;
   c+=texture2D(bloom,at).rgb*mix(.245,.147,daylight);
   if(lens.y>0.&&detail>1.5){
     // Narrow horizontal bloom from bright points only, in linear space.
     vec3 streak=vec3(0.);
     for(int j=1;j<=5;j++){
       float k=float(j);
       vec2 dx=vec2(pixel.x*(k*k*1.81),0.);
       vec3 a=texture2D(frame,at+dx).rgb;
       vec3 b=texture2D(frame,at-dx).rgb;
       streak+=(clamp(a-.93,0.,2.)+clamp(b-.93,0.,2.))/(k+.48);
     }
     c+=streak*vec3(.023,.026,.034);
   }
   c+=clamp(c-avg,-.09,.09)*(lens.y>0.?.085:.21);
 }
 float visibility=contactAO(z,n);
 c*=mix(vec3(visibility,visibility*.981+.019,visibility*.89+.11),vec3(1.),smoothstep(.4,1.35,max(c.r,max(c.g,c.b))));
 if(indoors<.5)c=scatter(max(c,0.),z,n);
 else c*=vec3(1.031,.998,.967);
 c=max(c,vec3(0.));
 float l=dot(c,vec3(.2126,.7152,.0722));
 vec3 tint=mix(vec3(.924,.996,1.079),vec3(1.055,1.003,.941),smoothstep(.04,.66,l));
 // Photographic highlight desaturation, with a cooler shoulder in rain.
 c=mix(vec3(l),c,1.038-.175*smoothstep(.51,1.32,l))*tint;
 c*=mix(vec3(1.),vec3(.958,1.009,1.035),wet*(1.-indoors));
 c*=mix(vec3(1.),vec3(1.08,.99,.91),warmth);
 c*=1.08-.24*dot(at-.5,at-.5);
 c=curve(max(vec3(0.),c));
 c=1.055*pow(max(c,vec3(.00001)),vec3(.416667))-.055;
 c+=vec3(.009,.014,.028)*(1.-smoothstep(.02,.36,l));
 gl_FragColor=vec4(c+(n-.5)*.007,1.);
}`

export function lighting(
  scene: T.Scene,
  renderer: T.WebGLRenderer,
  camera: T.PerspectiveCamera,
  sun: T.DirectionalLight,
  u: Uniforms,
  touch: boolean,
) {
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const bloom = highlights(renderer, hdr, touch)
  const frame = new T.WebGLRenderTarget(4, 4, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    samples: !touch && hdr ? Math.min(2, renderer.capabilities.maxSamples) : 0,
    depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType),
  })
  const screen = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const pixel = new T.Vector2()
  const grade = new T.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    uniforms: {
      frame: { value: frame.texture },
      bloom: { value: null as T.Texture | null },
      depth: { value: frame.depthTexture },
      pixel: { value: pixel },
      world: { value: camera.matrixWorld },
      inverseProjection: { value: camera.projectionMatrixInverse },
      warmth: { value: 0 },
      lens: { value: new T.Vector2() },
      keyLight: u.keyLight,
      solarTint: u.solarTint,
      solarPower: u.solarPower,
      lowSun: u.lowSun,
      solarScreen: { value: new T.Vector2() },
      daylight: u.daylight,
      indoors: { value: 0 },
      clock: u.clock,
      wet: u.wet,
      detail: u.detail,
      heights: u.heights,
    },
    vertexShader: 'varying vec2 at; void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: film,
  })
  screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), grade))

  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  sun.castShadow = true
  scene.add(sun.target)
  const resolution = touch ? 1024 : 2048
  sun.shadow.mapSize.set(resolution, resolution)
  sun.shadow.bias = -0.000088
  sun.shadow.normalBias = 0.019
  const cam = sun.shadow.camera
  cam.near = 0.25
  cam.far = 184
  const catcher = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShadowMaterial({
      opacity: 0.48,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  )
  catcher.rotation.x = -Math.PI / 2
  catcher.receiveShadow = true
  scene.add(catcher)
  const mirror = new T.WebGLRenderTarget(4, 4, { type: hdr ? T.HalfFloatType : T.UnsignedByteType })
  mirror.texture.generateMipmaps = true
  mirror.texture.minFilter = T.LinearMipmapLinearFilter
  const reflected = new T.PerspectiveCamera()
  const up = new T.Vector3(0, 1, 0),
    look = new T.Vector3()
  const clip = new T.Plane(),
    cp = new T.Vector4(),
    corner = new T.Vector4()
  const dim = new T.Vector2()
  const lightOffset = new T.Vector3(19, 23, -40).multiplyScalar(2.4)
  const screenSun = new T.Vector3()
  const across = new T.Vector3().crossVectors(up, lightOffset).normalize()
  const vertical = new T.Vector3().crossVectors(lightOffset, across).normalize()
  let extent = 0
  function drawMirror(y: number, width: number, height: number, quality: number) {
    const factor = quality === 2 && u.detail.value === 3 ? 0.86 : [0.24, 0.4, 0.57][quality]
    const scale = Math.min(factor, (touch ? 972 : 2056) / Math.max(width, height))
    mirror.setSize(Math.ceil(width * scale), Math.ceil(height * scale))
    reflected.copy(camera)
    reflected.position.y = 2 * y - camera.position.y
    camera.getWorldDirection(look).reflect(up).add(reflected.position)
    reflected.up.set(0, 1, 0).applyQuaternion(camera.quaternion).reflect(up)
    reflected.lookAt(look)
    reflected.updateMatrixWorld()
    // Oblique projection removes geometry under the reflective plane.
    clip.set(up, -y - 0.025).applyMatrix4(reflected.matrixWorldInverse)
    cp.set(clip.normal.x, clip.normal.y, clip.normal.z, clip.constant)
    const m = reflected.projectionMatrix.elements
    corner.set((Math.sign(cp.x) + m[8]) / m[0], (Math.sign(cp.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14])
    cp.multiplyScalar(2 / cp.dot(corner))
    m[2] = cp.x
    m[6] = cp.y
    m[10] = cp.z + 1
    m[14] = cp.w
    reflected.projectionMatrixInverse.copy(reflected.projectionMatrix).invert()
    u.mirrorMatrix.value.multiplyMatrices(reflected.projectionMatrix, reflected.matrixWorldInverse)
    u.reflected.value = null
    u.planeHeight.value = -999
    const auto = renderer.shadowMap.autoUpdate
    renderer.shadowMap.autoUpdate = false
    try {
      renderer.setRenderTarget(mirror)
      renderer.render(scene, reflected)
    } finally {
      renderer.shadowMap.autoUpdate = auto
    }
    u.reflected.value = mirror.texture
    u.planeHeight.value = y
  }
  return (g: Game, q: number, ultra = false) => {
    if (ultra) u.detail.value = 3
    const target = Math.min(
      renderer.capabilities.maxTextureSize,
      ultra ? (touch ? 2048 : 4096) : q === 0 ? 512 : resolution,
    )
    if (sun.shadow.mapSize.x !== target) {
      sun.shadow.mapSize.set(target, target)
      sun.shadow.map?.dispose()
      sun.shadow.map = null
    }
    renderer.getDrawingBufferSize(dim)
    const w = dim.x,
      h = dim.y,
      p = g.p
    frame.setSize(w, h)
    pixel.set(1 / w, 1 / h)
    grade.uniforms.warmth.value = g.story.siege?.monster === 'Sandman' ? 0.8 : g.rain ? 0 : 0.36
    const m = g.story.modal
    const june = m === 'report' && g.story.life.talkingToJune
    const commute = g.story.life.school.ride > 0
    const cinematic =
      g.meeting.framing ||
      commute ||
      june ||
      m === 'dispatch' ||
      m === 'radio' ||
      m === 'title' ||
      m === 'scene' ||
      m === 'campus' ||
      m === 'choice' ||
      m === 'credits'
    const focus = g.meeting.framing
      ? g.meeting.focus
      : commute
        ? Math.max(2, camera.position.distanceTo(g.story.life.school.bus) - 2.91)
        : june
          ? camera.position.distanceTo(g.story.life.june.p.clone().add(new T.Vector3(0, 1.51, 0)))
          : m === 'dispatch'
            ? 1.56
            : m === 'radio'
              ? 2.14
              : m === 'scene' && g.story.frequency.active && !g.story.line
                ? camera.position.distanceTo(g.story.frequency.point)
                : m === 'title'
                  ? Math.max(0.3, camera.position.distanceTo(g.filmFace) - 0.052)
                  : m === 'campus'
                    ? 1.34
                    : m === 'scene' && g.story.siege
                      ? 14
                      : camera.position.distanceTo(p.clone().add(new T.Vector3(0, 1.36, 0)))
    grade.uniforms.lens.value.set(
      focus,
      cinematic && q > 0 ? Math.min(9, h * (g.meeting.framing ? 0.011 : m === 'title' ? 0.0031 : 0.0046)) : 0,
    )
    grade.uniforms.indoors.value = g.inside ? 1 : 0
    const floor = Math.floor(ground(p.x, p.z))
    camera.updateMatrixWorld()
    screenSun.copy(camera.position).addScaledVector(u.sun.value, 500).project(camera)
    if (screenSun.z > 1) screenSun.set(-5, -5, 0)
    grade.uniforms.solarScreen.value.set(0.5 + 0.5 * screenSun.x, 0.5 + 0.5 * screenSun.y)
    if (g.inside) lightOffset.set(19, 23, -40)
    else lightOffset.copy(u.keyLight.value)
    lightOffset.setLength(128)
    across.crossVectors(up, lightOffset).normalize()
    vertical.crossVectors(lightOffset, across).normalize()
    const size = g.inside ? 5.7 : g.fight.active ? 25 : floor === 0 ? (q === 0 ? 16 : 29) : 13
    if (size !== extent) {
      extent = size
      cam.left = cam.bottom = -size
      cam.right = cam.top = size
      cam.updateProjectionMatrix()
    }
    const center =
      g.fight.active && !g.story.siege?.direct && g.fight.center.distanceTo(p) < 15 ? g.fight.center : p
    sun.target.position.copy(center)
    // Keep the light frustum aligned with the texel grid in both transverse axes.
    const step = (2 * size) / target
    for (const axis of [across, vertical]) {
      const scalar = center.dot(axis)
      sun.target.position.addScaledVector(axis, Math.round(scalar / step) * step - scalar)
    }
    sun.position.copy(sun.target.position).add(lightOffset)
    catcher.position.set(center.x, floor + 0.016, center.z)
    catcher.scale.setScalar(size * 1.93)
    catcher.material.opacity = (1 - 0.72 * u.wet.value) * 0.46
    catcher.visible = !g.inside && floor >= 0 && p.y - floor < 12 && floor === 3
    const y =
      floor === 0 && p.y < 54 && (u.wet.value > 0.02 || q > 0)
        ? 0
        : floor > 3 && p.y - floor < 18 && (g.fight.active || u.wet.value > 0.02 || g.story.modal === 'title')
          ? floor
          : -3
    const nearWater = inRiver(p.x) || (p.x > -390 && p.x < 630)
    if (
      !g.inside &&
      ((y >= 0 && (q > 0 || u.wet.value > 0.02)) || (nearWater && q > 0 && y === -3)) &&
      camera.position.y > y + 0.08
    )
      drawMirror(y, w, h, q)
    else u.planeHeight.value = -999
    renderer.setRenderTarget(frame)
    renderer.render(scene, camera)
    grade.uniforms.bloom.value = bloom(frame, u.detail.value)
    renderer.setRenderTarget(null)
    renderer.render(screen, ortho)
  }
}
