import * as T from 'three'
import { generator } from './layout.ts'

// A seamless, mipmapped finish tile. RG stores slope, B grain roughness,
// A a low-frequency water mask. Reuse across masonry, pane frames and roofs.
export function finishTile(size = 128) {
  const r = generator(73151)
  const heights = Float32Array.from({ length: size * size }, () => r() - 0.5)
  const data = new Uint8Array(size * size * 4)
  const at = (x: number, y: number) => heights[((y + size) % size) * size + ((x + size) % size)]
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4
      const u = (x * 2 * Math.PI) / size,
        v = (y * 2 * Math.PI) / size
      const flow = Math.sin(u * 3 + Math.sin(v * 4)) + Math.cos(v * 2 - u) + Math.sin(v + 2 * u)
      data[i] = 128 + 91 * (at(x + 1, y) - at(x - 1, y))
      data[i + 1] = 128 + 91 * (at(x, y + 1) - at(x, y - 1))
      data[i + 2] = 154 + 78 * heights[i / 4] + 12 * flow
      data[i + 3] = 128 + 41 * flow
    }
  const map = new T.DataTexture(data, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

export const finishGLSL = `
uniform sampler2D finishTile;
float streetDirect=0.;
float urbanRough=.76, urbanMetal=.02, glazing=0.;
vec3 urbanSlope=vec3(0.), urbanEmission=vec3(0.);
void cladding(vec2 front,vec3 axisNormal,float paneMask,float metal,float wetness) {
  vec4 tile=texture2D(finishTile,front*.38);
  vec2 d=(tile.rg-.5)*mix(.37,.012,paneMask);
  vec3 tangent=vec3(abs(axisNormal.z),0.,abs(axisNormal.x));
  urbanSlope=d.x*tangent+vec3(0.,d.y,0.);
  glazing=paneMask;
  urbanMetal=mix(metal,.045,paneMask);
  urbanRough=mix(clamp(.24+.8*tile.b-.28*wetness*tile.a,.22,.95),.083+.06*tile.b,paneMask);
}
`
// Preserve the authored room illumination and mirrored radiance, then
// resolve local direct lights, PCF shadows and HDR image-based reflections
// through Three's physical shading chunks. No extra geometry pass.
export function urbanMaterial(
  name: string,
  uniforms: Record<string, T.IUniform>,
  vertex: string,
  surface: string,
) {
  const m = new T.MeshStandardMaterial({ name, roughness: 0.8, metalness: 0, fog: false })
  m.customProgramCacheKey = () => name
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n' + vertex)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nplaceSurface();')
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', '#include <shadowmask_pars_fragment>\n' + surface + '\nvoid main() {')
      .replace(
        '#include <normal_fragment_maps>',
        `
        vec3 baseRadiance=citySurface();
        if(streetDirect>.001){
          // The coarse height field covers the whole city. Within the
          // moving shadow frustum, include real foliage, actors and cars.
          float shade=1.-getShadowMask();
          baseRadiance*=mix(vec3(1.),vec3(.19,.245,.37),shade*streetDirect);
        }
        float rangeFade = (1.-smoothstep(64.,detail>.5?186.:85.,length(vViewPosition)));
        normal=normalize(normal+mat3(viewMatrix)*urbanSlope);
        roughnessFactor=urbanRough;
        metalnessFactor=urbanMetal;
        diffuseColor.rgb=baseRadiance;
      `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
        vec3 glints=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
        vec3 bodyLight=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;
        outgoingLight = mix(baseRadiance,bodyLight,rangeFade*(1.-glazing)*.29)
          + min(glints,vec3(3.)) * rangeFade * mix(.58,.23,glazing)
          + urbanEmission;
        #include <opaque_fragment>
      `,
      )
  }
  return m
}
