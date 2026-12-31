import type { MeshStandardMaterial } from 'three'

// Use the garment's local coordinates, so the warp and weft travel with
// the rigid limb. Fade the threads when they are smaller than one pixel.
export function tailoring(material: MeshStandardMaterial) {
  material.customProgramCacheKey = () => 'drapedClothing'
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 clothP;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nclothP=position;')
    shader.fragmentShader =
      'varying vec3 clothP;\n' +
      shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
    #include <normal_fragment_maps>
    vec3 P=clothP;
    float away=length(vViewPosition);
    if(away<9.){
      vec2 thread=vec2(P.x+.63*P.z,P.y)*317.;
      float weave=(.54*sin(thread.x*6.28)+.46*sin(thread.y*6.28))*(1.-smoothstep(.32,1.11,length(fwidth(thread))));
      float underarm=smoothstep(.05,.185,abs(P.x))*(1.-smoothstep(.12,.245,abs(P.y-.32)));
      float folds=P.y*76.+abs(P.x)*57.+4.*sin(19.*P.y+13.*P.x+9.*P.z);
      float pull=.087+.68*underarm+.34*(1.-smoothstep(.02,.18,abs(P.y-.065)));
      float ripple=sin(folds)+.39*sin(1.84*folds);
      float seam=.48+.52*cos(P.y*22.+sin(P.z*18.)*3.);
      float shade=1.+.069*weave+.156*pull*ripple*seam;
      float blend=1.-smoothstep(3.,9.,away);
      diffuseColor.rgb*=mix(1.,shade,blend);
      vec3 upThread=normalize(mat3(viewMatrix)*vec3(0.,1.,0.));
      vec3 tangent=normalize(upThread-normal*dot(normal,upThread)+vec3(.00004));
      normal=normalize(normal+blend*tangent*(.24*cos(folds)*pull+.097*weave));
    }
   `,
      )
  }
}

// All cuts use one shader program. A ribbed cap, swept strands, stubble
// and short curls vary by a per-rig uniform rather than a material swap.
export function strandFinish(material: MeshStandardMaterial) {
  const cut = { value: 0 }
  material.customProgramCacheKey = () => 'portraitFibers'
  material.onBeforeCompile = (shader) => {
    shader.uniforms.hairStyle = cut
    shader.vertexShader =
      'varying vec3 strandP;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nstrandP=position;')
    shader.fragmentShader =
      'varying vec3 strandP;uniform float hairStyle;\n' +
      shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
    #include <normal_fragment_maps>
    vec3 h=strandP;
    float theta=atan(h.x,-h.z+.00001);
    float scale=length(fwidth(h));
    float hairNear=1.-smoothstep(.002,.01,scale);
    if(hairNear>.001){
      float weave=sin(theta*141.+.76*sin(h.y*614.));
      float comb=theta*117.+sin(h.y*31.+3.*h.z)*8.+17.*h.y;
      float grain=.64*sin(comb)+.36*sin(1.9*comb+sin(10.*theta)*3.);
      float curls=sin(410.*h.x+268.*h.y+3.*sin(h.z*513.))*cos(259.*h.y+sin(h.x*327.)*2.);
      bool hat=hairStyle==8.||hairStyle==9.;
      bool crop=hairStyle==0.||hairStyle==3.||hairStyle==4.;
      float strands=hat?weave:(crop?curls:grain);
      float value=1.+strands*(hat?.18:.47);
      if(hat){
        float edge=abs(fract(theta*.95493)-.5);
        value*=.93-.24*(1.-smoothstep(.002,.027,edge));
        if(h.y<.14&&h.z>-.116)value*=.28;
      }
      if(hairStyle==0.)value*=.38+.53*smoothstep(.158,.26,h.y);
      if(crop)value*=.68+.32*abs(sin(29.*theta+110.*h.y));
      diffuseColor.rgb*=mix(1.,value,hairNear);
      normal=normalize(normal+vec3(.056,-.113,.042)*hairNear*strands);
    }
   `,
      )
  }
  return cut
}
