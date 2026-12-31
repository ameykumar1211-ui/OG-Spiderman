import { finishTile, finishGLSL, urbanMaterial } from './urbanPbr.ts'
import { roadFinish } from './roadFinish.ts'
import { rooms } from './roomShader.ts'
import * as T from 'three'
import type { Surfaces } from './lighting.ts'
import { roofs, BOUND } from './layout.ts'

export async function skyline(renderer: T.WebGLRenderer, mobile: boolean) {
  if (mobile && renderer.extensions.has('WEBGL_compressed_texture_astc')) {
    try {
      const bytes = new Uint8Array(await (await fetch('./sky-6x6.astc')).arrayBuffer())
      if (bytes.length !== Math.ceil(2048 / 6) * Math.ceil(1024 / 6) * 16) throw Error()
      const sky = new T.CompressedTexture(
        [{ data: bytes, width: 2048, height: 1024 }],
        2048,
        1024,
        T.RGBA_ASTC_6x6_Format,
      )
      sky.minFilter = T.LinearFilter
      sky.wrapS = T.RepeatWrapping
      sky.needsUpdate = true
      return sky
    } catch {
      /* The base JPEG works without GPU compression. */
    }
  }
  const sky = await new T.TextureLoader().loadAsync(mobile ? './sky-mobile.jpg' : './sky.jpg')
  sky.wrapS = T.RepeatWrapping
  return sky
}

// Orthographic height field used for sun visibility and ambient occlusion.
function heights() {
  const n = 1536,
    k = n / (BOUND * 2)
  const data = new Uint8Array(n * n)
  for (const { x, z, w, h, d } of roofs) {
    for (let y = Math.round((z - d / 2 + BOUND) * k); y < Math.round((z + d / 2 + BOUND) * k); y++)
      for (let a = Math.round((x - w / 2 + BOUND) * k); a < Math.round((x + w / 2 + BOUND) * k); a++)
        data[y * n + a] = Math.max(data[y * n + a], Math.min(255, h))
  }
  const t = new T.DataTexture(data, n, n, T.RedFormat)
  t.magFilter = t.minFilter = T.LinearFilter
  t.needsUpdate = true
  return t
}
const common =
  finishGLSL +
  `
uniform sampler2D panorama;
uniform sampler2D heights;
uniform float daylight;
uniform float wet;
uniform float pulse;
uniform float clock;
uniform sampler2D masonry;
uniform sampler2D cement;
uniform sampler2D asphalt;
uniform sampler2D roadNormal;
uniform sampler2D surfaceARM;
uniform sampler2D reflected;
uniform mat4 mirrorMatrix;
uniform float planeHeight;
uniform float visibility;
uniform float detail;
uniform vec4 steps[4];
varying vec3 pos;
uniform vec3 sun,solarTint;
uniform float solarPower,lowSun;
float hash(vec2 p){
  vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
vec3 skyColor(vec3 dir){
  float u=atan(dir.x,-dir.z)*.159155+.545;
  float v=asin(clamp(dir.y,-.999,.999))*.31831+.484;
  vec3 c=texture2D(panorama,vec2(u,v)).rgb;
  float d=length(dir-sun);
  float blue=1.-lowSun;
  vec3 zenith=mix(vec3(.678,.818,.954),vec3(.181,.405,.729),smoothstep(.0,.82,dir.y));
  float cloud=smoothstep(.39,.91,c.r);
  c=mix(c,mix(zenith,vec3(.99,.98,.965),.76*cloud),blue*.83);
  float halo=exp(-3.4*d);
  float low=1.-smoothstep(.04,.52,dir.y);
  vec3 col=clamp((c-.53)*1.26+.5,0.,1.)*vec3(.86,.92,1.03);
  col+=low*lowSun*vec3(.23,.05,-.045)+vec3(.18,.05,.0)*halo*lowSun;
  col=mix(col,vec3(1.,.75,.56),.28*low*lowSun);
  col+=solarTint*.54*exp(-9.*d)*solarPower;
  col+=solarTint*.82*exp(-23.*d)*solarPower;
  col+=solarPower*(vec3(2.58,2.26,1.81)*(1.-smoothstep(.012,.014,d))+.66*solarTint*exp(-62.*d));
  return mix(col,c*vec3(.42,.55,.72)+vec3(.07,.1,.16),wet*.90);
}
float field(vec2 p){
  return texture2D(heights,p/2592.+.5).r*255.;
}
float lightAt(vec3 p){
  if(solarPower<.005)return 0.;
  float occ=0.;
  for(int i=0;i<6;i++){
    float t=6.+float(i*i)*5.7;
    vec2 s=p.xz+t*sun.xz;
    float h=p.y+sun.y*t;
    float shade=smoothstep(0.,7.,field(s)-h);
    if(detail>.5&&distance(p,cameraPosition)<120.){
      vec2 offset=vec2(.914,.391)*(.43+t*.013);
      shade=.5*shade+.25*smoothstep(0.,7.,field(s+offset)-h)
                       +.25*smoothstep(0.,7.,field(s-offset)-h);
    }
    occ+=shade;
  }
  return 1.-smoothstep(.025,1.33,occ);
}
vec3 mirrorColor(vec3 point,vec2 perturb,vec3 fallback,float roughness){
 if(abs(point.y-planeHeight)>.1)return fallback;
 vec4 clip=mirrorMatrix*vec4(point,1.);
 if(clip.w<=.001)return fallback;
 vec2 screen=clip.xy/clip.w*.5+.5+perturb;
 vec2 edge=min(screen,1.-screen);
 float fade=smoothstep(.0,.038,min(edge.x,edge.y));
 if(fade<=0.)return fallback;
 float level=clamp(roughness*roughness*6.7+length(perturb)*13.,0.,5.);
 vec3 reflectedColor=textureLod(reflected,screen,level).rgb;
 return mix(fallback,pow(max(reflectedColor,0.),vec3(.454545)),fade);
}
vec3 paving(vec3 base,vec3 dir,float dist,float rain){
 if(dist>112.)return base;
 vec2 uv=pos.xz*.188;
 vec3 N=texture2D(roadNormal,uv).xyz*2.-1.;
 vec3 arm=texture2D(surfaceARM,uv).rgb;
 vec3 color=texture2D(asphalt,uv).rgb;
 // Water collects in low patches. Wet aggregate retains a broad lobe
 // between pools. Rain rings perturb even the smoothest pools.
 vec2 basins=pos.xz*vec2(.68,.36);
 float depression=.42*sin(basins.x+sin(basins.y*1.6))+.28*sin(basins.y+basins.x*1.9);
 depression+=.31*texture2D(surfaceARM,uv*.26).g-.18*arm.r;
 float pool=smoothstep(.045,.34,depression)*smoothstep(.14,.91,rain);
 N.xy*=1.-.87*pool;
 // A drop perturbs the reflection in a small expanding ring. Break up the
 // street mirror between shallow puddles and exposed wet aggregate.
 if(wet>.05&&dist<32.){
   vec2 cells=pos.xz*2.7;
   vec2 id=floor(cells);
   vec2 delta=fract(cells)-.5+.22*(vec2(hash(id),hash(id+1.))-.5);
   float age=fract(hash(id+2.)+clock*1.5);
   float radius=length(delta);
   float wave=radius-age*.39;
   float envelope=(1.-smoothstep(.012,.065,abs(wave)))*(1.-age);
   N.xy+=delta/max(.001,radius)*sin(wave*89.)*envelope*wet*.58;
   float film=.5+.5*sin(.9*pos.z+sin(pos.x*2.)+.8*sin(pos.z*1.7));
   rain*=.73+.27*smoothstep(.2,.68,film+.24*arm.b);
 }
 if(wet>.24 && dist<17. && detail>.5 && abs(pos.y)<.02){
    for(int i=0;i<4;++i){
      vec4 mark=steps[i];
      float age=clock-mark.z;
      if(age<0.||age>.87)continue;
      vec2 delta=pos.xz-mark.xy;
      float d=length(delta);
      float wave=d-.068-age*(.56+mark.w*.48);
      float h=exp(-wave*wave*297.);
      N.xy+=delta/(.01+d)*(.57+.48*mark.w)*h*sin(58.*wave)*(1.-age/.87);
      base+=h*(1.-age)*.054;
    }
 }
 vec3 n=normalize(vec3(N.x*.21,1.,N.y*.21));
 urbanSlope=n-vec3(0.,1.,0.);
 float ndv=max(.04,dot(n,-dir));
 float ndl=max(.01,dot(n,sun));
 vec3 h=normalize(sun-dir);
 float nh=max(0.,dot(n,h));
 float rough=mix(clamp(arm.g*(1.-.52*rain),.19,.97),.078,pool);
 urbanRough=rough;
 float a2=pow(rough,4.);
 float den=1.+nh*nh*(a2-1.);
 float ggx=a2/max(.0001,3.14159*den*den);
 float fresnel=.04+.96*pow(1.-ndv,5.);
 float k=(rough+1.)*(rough+1.)*.125;
 float vis=.25/((ndv*(1.-k)+k)*(ndl*(1.-k)+k));
 vec3 c=base*clamp(.75+color*1.44,.65,1.45)*(.74+.26*arm.x);
 c+=solarTint*solarPower*min(.31,ggx*fresnel*vis*ndl)*lightAt(pos);
 vec3 bounce=mirrorColor(pos,N.xy*(.011+.013*rough),skyColor(reflect(dir,n)),rough);
 c=mix(c,bounce,clamp((.069+.56*rain+.26*pool)*(fresnel+.36)*(1.-rough*.43),0.,.75));
 return mix(c,base,smoothstep(80.,112.,dist));
}
vec3 haze(vec3 c,vec3 dir,float dist){
  float h=pow(max(0.,dot(dir,sun)),7.);
  vec3 air=mix(vec3(.66,.61,.67),vec3(1.,.755,.53),h);
  air=mix(air,vec3(.39,.47,.57),wet);
  float fog=1.-exp(-dist*(.00128+wet*.0012));
  fog=max(fog,smoothstep(.72,1.,dist/visibility));
  c=mix(c,air,fog);
  c+=solarPower*solarTint*.19*pow(h,8.)*(.24+fog);
  vec3 night=mix(c*vec3(.34,.44,.65),vec3(.11,.172,.275),fog*.82);
  return mix(night,c,daylight);
}
`
const cityVertex = `
varying vec3 pos;
varying vec3 norm;
varying vec3 local;
varying vec2 type;
varying vec3 sizeB;
attribute vec2 boxType;
void placeSurface(){
  type=boxType;
  norm=normal;
  sizeB=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
  local=(position+.5)*sizeB;
  pos=(instanceMatrix*vec4(position,1.)).xyz;

}
`
const cityFragment =
  common +
  rooms +
  `
varying vec3 norm;
varying vec3 local;
varying vec2 type;
varying vec3 sizeB;
vec3 citySurface(){
  vec3 delta=pos-cameraPosition;
  float dist=length(delta);
  vec3 dir=delta/dist;
  float style=floor(type.x+.5);
  float seed=floor(type.y*4096.+.5)/4096.;
  float side=abs(norm.x);
  float top=step(.5,norm.y);
  float lit=max(0.,dot(norm,sun));
  float shadow=dist<210.+detail*230.?lightAt(pos+norm*2.):.61;
  float light=shadow*solarPower;
  vec3 amb=vec3(.41,.48,.61)*(.56+.44*min(1.,pos.y/65.));
  vec3 key=solarTint*light;
  vec3 diffuse=amb+key*(lit+top*.31);
  vec3 base=mix(vec3(.24,.25,.28),vec3(.65,.62,.57),seed);
  vec3 c=base*diffuse;
  if(style<6.5){
    if(top>.5){
      vec2 edge=min(local.xz,sizeB.xz-local.xz);
      vec2 slab=fract(pos.xz*.78);
      float stain=hash(floor(pos.xz*1.8))*.05+hash(floor(pos.xz*45.))*.10;
      float seam=.7+.3*smoothstep(0.,.023,min(slab.x,slab.y));
      c=vec3(.36+seed*.14-stain)*diffuse*seam;
      c*=.64+.36*smoothstep(.1,1.3,min(edge.x,edge.y));
      if(min(edge.x,edge.y)<.51){
        c=vec3(.56-stain)*diffuse;
        c*=.7+.3*step(.012,fract((pos.x+pos.z)*.64));
      }
      if(dist<21.){
        float nearest=min(edge.x,edge.y);
        if(nearest<1.42){
          float along=edge.x<edge.y?pos.z:pos.x;
          vec2 cuts=vec2(fract(along*.725),fract(nearest*2.1));
          float seam=min(cuts.x,1.-cuts.x);
          c=vec3(.61-stain)*diffuse*(.78+hash(vec2(floor(along*.725),.0))*.22);
          c*=.49+.51*smoothstep(.001,.005,seam);
          c+=step(.995,cuts.x)*.119;
          c*=.7+.3*smoothstep(.0,.011,cuts.y);
          c*=.6+.4*smoothstep(.0,.066,1.42-nearest);
          if(nearest<.058)c*=1.35;
          if(nearest<.036)c*=.46;
          if(length(vec2(seam-.062,abs(nearest-.71)-.60))<.016)c*=.38;
        }
      }
      vec3 r=reflect(dir,norm);
      c=paving(c,dir,dist,wet);
      c+=pow(max(0.,dot(r,sun)),86.)*vec3(.9,.54,.29)*(.28+wet)*shadow;
    }else{
      float span=mix(sizeB.x,sizeB.z,side);
      float x=mix(local.x,local.z,side);
      bool glass=style==1.||style==2.||style==3.;
      // Vary the bay pitch, proportions and finish once per building.
      float era=fract(seed*13.87);
      float palette=fract(seed*39.11);
      bool arches=(style==0.||style==4.)&&era>.48;
      bool ribbon=(style==2.||style==3.)&&era<.43;
      float wide=glass?mix(1.82,3.47,era):(style==5.?2.34:mix(2.54,4.26,era));
      float levels=max(1.,floor(sizeB.y/3.4));
      vec2 uv=vec2(x*max(1.,floor(span/wide))/span,local.y*levels/sizeB.y);
      vec2 pane=fract(uv);
      vec2 grid=floor(uv);
      float rn=hash(grid+seed*533.);
      float rn2=hash(vec2(grid.y,seed*19.));
      vec2 border=min(pane,1.-pane);
      float corner=min(x,span-x);
      if(style==0.)base=vec3(.48,.245,.17)+seed*.14;
      if(style==5.)base=vec3(.66,.6,.5);
      if(style==4.)base=vec3(.42,.32,.29);
      if(glass)base=mix(vec3(.16,.20,.265),vec3(.43,.45,.47),seed);
      vec2 margin=glass?vec2(.026,.046):vec2(.202,.21);
      if(style==2.)margin.y=.12;
      if(style==3.)margin.x=.069;
      if(style==5.)margin=vec2(.17,.14);
      if(style==6.)margin=vec2(.104,.139+.083*era);
      if(ribbon) margin=vec2(.011,.19);
      if(arches)margin=vec2(.145,.126);
      if(!glass && !arches) margin.x+=.044*(palette-.5);
      if(style==1.)base=mix(vec3(.172,.245,.261),vec3(.55,.423,.28),palette);
      if(style==6.)base=mix(vec3(.48,.43,.375),vec3(.88,.845,.78),palette);
      float aa=clamp(dist*.000125,.006,.16);
      vec2 m=smoothstep(margin-aa,margin+aa,border);
      float mask=m.x*m.y;
      float head=-1.;
      if(arches){
        head=length(vec2((pane.x-.5)*.71,max(0.,pane.y-.622)))-.247;
        mask*=1.-smoothstep(-aa,aa,head);
      }
      if(corner<.28||pos.y<.35)mask=0.;
      float grime=.92+hash(floor(pos.xy*vec2(7.,4.)))*.08;
      vec3 wall=base*diffuse*grime;
      if(!glass){
        wall*=1.-.42*step(.97,pane.y);
        wall*=.82+.18*step(.09,pane.x);
        if(mod(grid.y,6.)<.5 && pane.y<.115)wall*=1.26;
      }
      if(style==5.||style==3.)wall*=.71+.48*step(.45,pane.x);
      if(style==5. && sizeB.y>100.){
        if(mod(grid.x,3.)<1.)mask*=.19;
        wall*=1.18;
      }
      if(dist<210.){
        vec2 front=vec2(x,pos.y);
        vec3 stone=texture2D(cement,front*.183).rgb;
        vec3 brick=texture2D(masonry,front*vec2(.247,.244)).rgb;
        if(style==0.||style==4.)wall=mix(wall,brick*diffuse*mix(vec3(.68,.49,.39),vec3(1.57,1.31,1.07),palette),.89);
        else wall*=.68+stone*.77;
        // Rain streaks beneath lintels and deep shadows at recessed sills.
        float bay=smoothstep(.006,.032,border.x);
        float streak=hash(vec2(floor(x*13.),grid.y));
        if(!glass){
          float under=smoothstep(.0,.11,margin.y-pane.y)*smoothstep(.09,.19,pane.y);
          wall*=1.-under*(.15+.23*streak)*smoothstep(margin.x-.04,margin.x,border.x);
          float cap=smoothstep(.036,.056,1.-pane.y);
          wall*=mix(.74,1.,cap);
          float reveal=smoothstep(-.034,-.01,min(border.x-margin.x,border.y-margin.y));
          wall*=1.-.44*reveal;
          if(pane.y<margin.y && pane.y>margin.y-.035 && border.x>margin.x-.032)wall=vec3(.81,.72,.62)*diffuse;
        }else{
          wall*=mix(.49,1.1,bay);
          wall+=vec3(.16,.19,.21)*diffuse*(1.-smoothstep(.0,.009,abs(pane.x-.016)));
        }
      }
      if(arches){
        float surround=1.-smoothstep(.045-aa,.045+aa,abs(head));
        wall=mix(wall,vec3(.7,.605,.51)*diffuse,surround*smoothstep(.595,.66,pane.y));
      }
      if(ribbon)wall*=.51+.48*smoothstep(.095,.143,border.y);
      if(style==6.){
        float band=step(.32,fract(grid.y/3.))*step(.84,pane.y);
        wall*=1.-.35*band;
      }
      vec3 r=reflect(dir,norm);
      r.xz+=vec2(rn-.5,rn2-.5)*.027;
      float reflection=smoothstep(-.36,.16,r.y+.13*(seed-.5));
      vec3 reflected=dist<260.+detail*185.?skyColor(r):vec3(.75,.64,.57);
      vec3 windowCol=mix(vec3(.045,.088,.15),reflected,reflection*(glass?.67:.37));
      windowCol*=mix(vec3(.58,.77,.9),vec3(1.,.92,.84),seed)*(.73+.25*rn+.12*rn2);
      windowCol+=vec3(1.,.59,.23)*light*pow(max(0.,dot(r,sun)),27.)*1.4;
      windowCol+=key*lit*(glass?.22:.13)*(.55+rn2*.54);
      if(rn>.876-.11*wet || (rn2>.86 && rn>.51)){
        vec3 lamp=mix(vec3(.95,.57,.255),vec3(1.,.91,.68),hash(grid*7.));
        if(rn>.975)lamp=vec3(.55,.8,1.);
        float interior=.44+.52*hash(grid+.5)+.18*step(.74,pane.y);
        if(pane.x<.18||pane.x>.81)interior*=.62;
        windowCol=mix(windowCol,lamp*interior,.83);
      }
      float facing=clamp(-dot(dir,norm),.001,1.);
      float fresnel=.043+.957*pow(1.-facing,5.);
      float depthMix=0.;
      float occupancy=step(.61,rn*.74+.26*hash(floor(grid*vec2(.25,1.))+seed));
      if(dist<175. && detail>.5 && mask>.001){
        vec3 metres=vec3(span/max(1.,floor(span/wide)),sizeB.y/levels,3.1+3.6*rn);
        vec3 ray=vec3(mix(dir.x,dir.z,side),dir.y,facing)/metres;
        vec3 room=furnishedBay(pane,ray,rn,rn2,occupancy,aa);
        depthMix=1.-smoothstep(86.,175.,dist);
        float show=(glass?.52:.74)*(1.-fresnel)*depthMix;
        if(glass){
          vec2 uvSky=vec2(atan(r.x,r.z)*10.,r.y);
          float skyline=.02+.37*hash(vec2(floor(uvSky.x*2.),seed));
          float shade=1.-smoothstep(skyline-.026,skyline+.01,uvSky.y);
          windowCol*=1.-shade*(.18+.15*step(.76,fract(uvSky.y*29.)));
        }
        windowCol=mix(windowCol,room,show);
        windowCol=mix(windowCol,reflected,.72*fresnel*depthMix);
        if(!glass || style==2.)windowCol*=1.-.62*depthMix*(1.-smoothstep(.005,.012+aa,abs(pane.x-.5)));
      }
      if(pos.y<4.5 && !glass)windowCol+=vec3(.62,.31,.08)*(.22+.7*rn);
      if(pulse>=0.){
        float arrival=pulse*241.-distance(pos.xz,vec2(-229.,301.));
        windowCol+=smoothstep(0.,55.,arrival)*vec3(.52,.26,.076)*step(.39,rn);
        wall+=pow(max(0.,1.-abs(arrival)*.015),2.)*vec3(.21,.63,.89);
      }
      // Separate lit rooms from the dark glass. A vertical mullion, blinds and
      // ceiling coves remain visible after sunset, even at skyline distance.
      vec3 office=mix(vec3(2.68,1.67,.71),vec3(1.19,1.85,2.05),smoothstep(.54,.72,rn2));
      float blind=mix(.52,1.,smoothstep(.05,.09,min(pane.x,1.-pane.x)));
      blind*=mix(.60,1.,step(.12,abs(pane.x-.5))+.28);
      float roomLight=(.27+.67*rn2+.16*step(.72,pane.y))*blind;
      windowCol+=(1.-daylight)*occupancy*office*roomLight*(1.-.71*depthMix);
      if(glass)windowCol*=mix(vec3(.77,.93,1.11),vec3(1.13,1.,.81),palette);
      if(dist<154.){
        float split=min(abs(pane.x-.5),abs(pane.y-(arches?.604:.686)));
        if(arches || (!glass&&era<.51)){
          float muntin=1.-smoothstep(.009,.009+aa,split);
          windowCol=mix(windowCol,vec3(.19,.195,.18)*diffuse,muntin*(1.-smoothstep(98.,154.,dist)));
        }
        if(detail>.5){
          // Deep reveals on masonry and narrow brushed mullions on curtain walls.
          vec2 reveal=border-margin;
          float bevel=min(reveal.x,reveal.y);
          float frameShade=1.-smoothstep(.002,.033+aa,bevel);
          windowCol=mix(windowCol,vec3(.14,.142,.163)*diffuse,frameShade*.86);
          if(!glass){
            float trim=smoothstep(-.061,-.038,bevel)*(1.-smoothstep(-.023,-.006,bevel));
            if(arches) trim*=1.-smoothstep(-.042,-.006,head);
            wall=mix(wall,vec3(.67,.596,.515)*diffuse*(.76+.31*step(.56,pane.y)),trim*.83);
          }else{
            float strip=1.-smoothstep(.003,.012+aa,abs(reveal.x+.009));
            wall+=strip*vec3(.23,.24,.26)*diffuse;
          }
          if(grid.y<.5 && pos.y<1.07)windowCol*=.51;
        }
        if(ribbon)windowCol*=mix(.62,1.,smoothstep(0.,.025,abs(pane.x-.5)));
      }
      if(dist<96.&&pos.y<1.35){
        float grimeAtBase=(1.-smoothstep(.03,1.35,pos.y))*(.36+.64*texture2D(cement,vec2(x*.31,pos.y*.59)).g);
        wall*=1.-.61*grimeAtBase;
      }
      if(dist<192.)cladding(vec2(x,pos.y),norm,mask,glass?.69:.045,wet);
      // Night offices emit their own light independently of the blue skylight.
      float luminous=occupancy*mask*(1.-daylight)*(1.-smoothstep(475.,1320.,dist));
      float nightFall=1.-.78*smoothstep(146.,755.,dist);
      float officePower=.28+.52*hash(vec2(grid.y,seed*985.));
      urbanEmission=luminous*pow(max(windowCol,0.),vec3(2.2))*officePower*nightFall;
      urbanEmission=mix(urbanEmission,min(urbanEmission,vec3(.27,.23,.20)),smoothstep(212.,617.,dist));
      c=mix(wall,windowCol,mask);
      c*=.72+.28*smoothstep(.0,.24,pos.y/sizeB.y);
    }
  }else{
    c=mix(vec3(.22,.23,.26),vec3(.54,.53,.51),seed)*diffuse;
    urbanMetal=.52; urbanRough=.39;
    if(style==7.)c+=.05;
    if(style==9.&&top<.5)c*=.48+.5*step(.4,fract(local.y*5.));
    if(style==10.)c=vec3(1.,.13,.03)*(.72+.28*sin(clock*3.+pos.y));
    if(style==11.)c=vec3(.84,.76,.64)*diffuse;
    if(style==12.)c=vec3(1.,.77,.37);
    if(style==13.)c=vec3(.17,.23,.245)*diffuse;
    if(style==14.)c=vec3(.28,.31,.32)*diffuse;
    if(style==15.)c=vec3(1.,.75,.32);
    if(style==10.||style==12.||style==15.)urbanEmission=c*(1.-daylight)*2.8*exp(-dist*.0026);
  }
  return pow(max(haze(c,dir,dist),vec3(0.)),vec3(2.2));
}
`
const groundVertex = `
varying vec3 pos;
void placeSurface(){
  pos=(modelMatrix*vec4(position,1.)).xyz;

}
`
const groundFrag =
  common +
  `
uniform bool water;
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
${roadFinish}
vec3 citySurface(){
  vec3 delta=pos-cameraPosition;
  float dist=length(delta);
  vec3 dir=normalize(delta);
  vec3 c;
  vec3 r=dir*vec3(1.,-1.,1.);
  if(water){
    float waves=noise(pos.xz*vec2(.37,2.2)+clock*.62)+.41*noise(pos.xz*vec2(.14,.72)-clock*.52);
    r.y+=(waves-.69)*.41;
    vec3 reflectedSky=mirrorColor(pos,vec2(sin(waves*4.),waves-.69)*.017,skyColor(r),.21);
    c=mix(vec3(.038,.135,.207),reflectedSky,.79-.38*abs(dir.y));
    c*=.74+.36*waves;
    c+=vec3(1.,.63,.31)*pow(max(0.,dot(normalize(r),sun)),72.)*1.75*(1.-wet);
  }else{
    vec2 b=abs(mod(pos.xz+36.,72.)-36.);
    float edge=min(b.x,b.y);
    float lane=b.x<b.y?pos.z:pos.x;
    float lit=dist<250.+detail*135.?lightAt(pos):.38;
    float texel=hash(floor(pos.xz*36.));
    float paint=0.;
    if(edge<.24&&edge>.064)paint=.76;
    if(edge>7.18&&edge<7.38)paint=1.;
    if(abs(edge-3.52)<.083&&fract(lane*.2)>.48)paint=.8;
    if(edge<7.25&&abs(max(b.x,b.y)-9.4)<1.25 && fract(edge*.88)>.4)paint=.98;
    float rut=.62+.38*smoothstep(.0,.61,abs(fract(edge/3.5)*3.5-1.75));
    c=vec3(.186,.193,.218)*(.83+.32*texel)*(.8+.2*rut);
    if(dist<100. && detail>.5){
      float abrasion=.52*texel+.48*noise(pos.xz*7.);
      float track=abs(fract(edge/3.5)*3.5-1.75);
      float wear=smoothstep(.32,.54,abrasion+.13*smoothstep(.18,.54,abs(track-.79)));
      paint*=mix(.43+.57*wear,1.,smoothstep(49.,100.,dist));
    }
    c=mix(c,edge<.26?vec3(.88,.51,.08):vec3(.74),paint);
    if(edge>7.7){
      if(dist<100.){
        vec4 aggregate=texture2D(finishTile,pos.xz*.63);
        urbanRough=clamp(aggregate.b+.24-.54*aggregate.a*wet,.21,.95);
        urbanSlope=vec3(aggregate.r-.5,0.,aggregate.g-.5)*.19;
      }
      c=vec3(.48,.46,.45)*(.78+.22*texel);
      if(min(fract(pos.x/2.),fract(pos.z/2.))<.025)c*=.6;
      if(dist<180.)c*=.59+.81*texture2D(cement,pos.xz*.3).rgb;
      bool plaza=length(pos.xz-vec2(-432.,432.))<44.||length(pos.xz-vec2(-576.,-288.))<43.||length(pos.xz-vec2(504.,144.))<43.||length(pos.xz-vec2(-216.,-432.))<43.;
      if(edge>10.8&&!plaza){
        float lawn=noise(pos.xz*2.)*.5+.25*noise(pos.xz*.38)+.25*texel;
        c=mix(vec3(.142,.236,.156),vec3(.41,.491,.247),lawn);
        c*=.79+.4*texel;
      }
    }
    if(dist<99.&&detail>.5)c=finishStreet(c,pos.xz,b,edge,wet,dist,texel);
    // Keep diffuse sky and direct radiance separate. Asphalt receives a
    // grazing lobe while porous concrete picks up warm bounce from the curb.
    float sunlit=lit*solarPower;
    float cosine=clamp(.27+sun.y,.32,1.);
    vec3 skyFill=mix(vec3(.48,.56,.68),vec3(.39,.446,.54),wet);
    vec3 bounce=solarTint*(.079+.12*smoothstep(6.9,11.,edge))*lowSun*solarPower;
    c*=skyFill+bounce+sunlit*solarTint*(.54+.64*cosine);
    streetDirect=sunlit;
    if(edge>7.72) c*=.81+.19*smoothstep(.0,.55,edge-7.72);
    if(edge<7.7){
      float damp=mix(.20+.132*noise(pos.xz*.94),1.,wet);
      c=paving(c,dir,dist,damp);
      float streak=pow(max(dot(normalize(r),sun),0.),54.);
      c+=solarTint*solarPower*lit*streak*(.175+.30*noise(pos.xz*2.))*(.59+.41*lowSun);
      // Irregular granite flakes glint in the sun, fading below a pixel.
      c+=solarTint*sunlit*streak*.31*smoothstep(.82,.99,texel)*(1.-smoothstep(8.,31.,dist));
    }
    if(wet>.03 && abs(planeHeight)>.1){
      r.y+=(texel-.5)*.056;
      vec3 ref=skyColor(r);
      vec3 ray=pos+vec3(0,.1,0);
      for(int i=0;i<16;i++){
        ray+=r*2.4;
        if(field(ray.xz)>ray.y+1.){
          ref=vec3(.12,.15,.18);
          if(hash(floor(ray.xz*.4)+floor(ray.y*.33))>.8)ref=vec3(1.,.64,.32);
          break;
        }
      }
      c=mix(c,ref,wet*(.42+.29*noise(pos.xz))*(1.-abs(r.y)));
    }
    // The same 36 m spacing as the physical street lanterns.
    if(daylight<.998&&dist<185.){
       vec2 d=abs(b-vec2(6.45,18.));
       vec2 e=abs(b-vec2(18.,6.45));
       float fall=min(dot(d,d),dot(e,e));
       float pool=exp(-fall*.029)*(1.-smoothstep(136.,185.,dist));
       float sheen=wet*pow(pool,2.)*(.78+.22*texel);
       c+=vec3(.42,.246,.096)*(1.-daylight)*(pool*.8+sheen*.42);
    }
  }
  return pow(max(haze(c,dir,dist),vec3(0.)),vec3(2.2));
}
`
export function materials(texture: T.Texture, maps: Surfaces) {
  const uniforms = {
    finishTile: { value: finishTile() },
    panorama: { value: texture },
    masonry: { value: maps.brick },
    cement: { value: maps.concrete },
    asphalt: { value: maps.asphalt },
    roadNormal: { value: maps.normal },
    surfaceARM: { value: maps.arm },
    mirrorMatrix: { value: new T.Matrix4() },
    reflected: { value: null as T.Texture | null },
    planeHeight: { value: -999 },
    heights: { value: heights() },
    keyLight: { value: new T.Vector3() },
    sun: { value: new T.Vector3(0.024, 0.16, -0.987).normalize() },
    solarTint: { value: new T.Vector3(1, 0.63, 0.31) },
    solarPower: { value: 1 },
    lowSun: { value: 1 },
    daylight: { value: 1 },
    wet: { value: 0 },
    clock: { value: 0 },
    pulse: { value: -1 },
    visibility: { value: 1840 },
    detail: { value: 2 },
    steps: { value: [] as T.Vector4[] },
  }
  const sky = new T.ShaderMaterial({
    uniforms,
    vertexShader:
      groundVertex + `void main(){placeSurface();gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    side: T.BackSide,
    depthWrite: false,
    fragmentShader:
      common +
      `
    void main(){
      vec3 dir=normalize(pos-cameraPosition);
      vec3 c=skyColor(dir)*mix(vec3(.06,.135,.32),vec3(1.),daylight);
      float moon=length(dir-normalize(vec3(.145,.398,-.906)));
      float glow=.25*exp(-moon*6.)+.37*exp(-moon*19.);
      float disc=1.-smoothstep(.017,.0185,moon);
      c+=vec3(.62,.79,1.)*(glow+disc*(1.38+.43*hash(floor(dir.xy*540.))))*(1.-daylight)*(1.-.55*wet);
      gl_FragColor=vec4(pow(max(mix(c,haze(c,dir,3100.),1.-smoothstep(-.06,.075,dir.y)),vec3(0.)),vec3(2.2)),1.);
    }`,
  })
  const city = urbanMaterial('Midtown facade', uniforms, cityVertex, cityFragment)
  const land = urbanMaterial('Asphalt', { ...uniforms, water: { value: false } }, groundVertex, groundFrag)
  const water = new T.ShaderMaterial({
    uniforms: { ...uniforms, water: { value: true } },
    vertexShader: sky.vertexShader,
    fragmentShader: groundFrag + `void main(){gl_FragColor=vec4(citySurface(),1.);}`,
  })
  return { uniforms, sky, city, land, water }
}
