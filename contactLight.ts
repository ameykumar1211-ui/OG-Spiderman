// Reconstruct the receiving surface with a one-sided normal at depth edges.
// Project samples into metres, preserving a similar shadow radius at each
// resolution. Contact darkening excludes the sky and luminous highlights.
export const ambientContact = `
vec3 eyePoint(vec2 uv,float z) {
  vec4 p=inverseProjection*vec4(uv*2.-1.,2.*z-1.,1.);
  return p.xyz/p.w;
}
vec3 neighbor(vec2 uv){
  return eyePoint(uv,texture2D(depth,uv).x);
}
float contactAO(float z,float grainValue) {
  if(detail<.5 || z>.99896) return 1.;
  vec3 p=eyePoint(at,z);
  vec2 stepX=vec2(pixel.x,0.), stepY=vec2(0.,pixel.y);
  vec3 a=p-neighbor(at-stepX),b=neighbor(at+stepX)-p;
  vec3 c=p-neighbor(at-stepY),d=neighbor(at+stepY)-p;
  vec3 n=cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d);
  n*=inversesqrt(max(1.e-16,dot(n,n)));
  float radius=mix(.121,.72,smoothstep(.55,8.,-p.z));
  float projected=clamp(radius/(-p.z*2.*inverseProjection[1].y*pixel.y),3.,37.);
  float count=detail>1.5?12.:6.;
  float occ=0.;
  float angle=grainValue*1.36;
  vec2 dir=vec2(cos(angle),sin(angle));
  mat2 spiral=mat2(-.737369,.67549,-.67549,-.737369);
  for(int i=0;i<12;i++){
    if(float(i)>=count)break;
    float f=(float(i)+.5)/count;
    vec2 s=at+pixel*dir*(1.38+projected*f*f);
    dir=spiral*dir;
    vec3 v=neighbor(s)-p;
    float r2=max(dot(v,v),1.e-7);
    float alignment=max(0.,dot(n,v)*inversesqrt(r2)-.106);
    float weight=1.-smoothstep(.01,1.,r2/(radius*radius));
    occ+=alignment*weight;
  }
  return max(.50,1.-occ*(1.54/count)*(1.-smoothstep(31.,61.,-p.z)));
}
`
