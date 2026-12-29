// Live light for any build: lamps that follow fans, strips and screens, plus shade inside the case.
import * as THREE from 'three';
export const MAX_LAMPS = 14;
export const rgb = { uPal: { value: Array.from({ length: 5 }, () => new THREE.Color(1, 1, 1)) }, uFlow: { value: 0 }, uGain: { value: 1 }, uSpread: { value: 1 } };   // uSpread 0 puts every light on the same colour at the same time
export const lamps = {
  uLampN: { value: 0 }, uLampAt: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector4()) },   // xyz, power
  uLampCol: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector4(1, 1, 1, 0)) },             // colour now, and how much of it leaves the PC case
  uLampExt: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector2()) },   // half length of strips, across and up
  uPcInv: { value: new THREE.Matrix4() }, uPcBox: { value: new THREE.Vector4(4, 4, 3, 0) }, uPcOpen: { value: new THREE.Vector4(1, 1, .95, 0) },
};
export const FLOW = `
uniform vec3 uPal[5]; uniform float uFlow, uGain, uSpread;
vec3 rgbFlow(vec3 p){ float t=fract(dot(p,vec3(.13,.2,.09))*uSpread-uFlow)*5.; int i=int(t)%5; float f=fract(t); f=f*f*(3.-2.*f); return mix(uPal[i],uPal[(i+1)%5],f); }`;
const PARS = `
uniform int uLampN; uniform vec4 uLampAt[${MAX_LAMPS}]; uniform vec4 uLampCol[${MAX_LAMPS}]; uniform vec2 uLampExt[${MAX_LAMPS}]; uniform mat4 uPcInv; uniform vec4 uPcBox,uPcOpen; varying vec3 vWorld;`;
const MAIN = `
{ vec3 wn=inverseTransformDirection(normal,viewMatrix), wr=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix), q=(uPcInv*vec4(vWorld,1.)).xyz, bx=uPcBox.xyz;
  float in_=uPcBox.w*step(.045,q.x)*step(q.x,bx.x-.05)*step(.24,q.y)*step(q.y,bx.y-.08)*step(.02,q.z)*step(q.z,bx.z-.05);
  float dist=min(mix(9.,bx.z-q.z,uPcOpen.x),mix(9.,bx.x-q.x,uPcOpen.y)), occ=.24+.76*exp(-max(dist,0.)*.8); if(q.z<uPcOpen.z-.02) occ=mix(.22,.8,uPcOpen.w); occ=mix(1.,occ,in_);
  reflectedLight.indirectDiffuse*=occ; reflectedLight.indirectSpecular*=mix(1.,occ,.75);
  vec3 D=vec3(0.),R=vec3(0.);
  for(int i=0;i<uLampN;i++){ vec4 A=uLampAt[i], C=uLampCol[i]; vec3 l=A.xyz-vWorld; l.xy-=clamp(l.xy,-uLampExt[i],uLampExt[i]); float d2=dot(l,l), w=A.w/(d2+.32)*exp(-d2*.07); vec3 n=l/sqrt(d2+1e-4), c=C.rgb*mix(C.w,1.,in_); D+=c*w*(.16+.84*max(0.,dot(wn,n))); R+=c*w*pow(max(0.,dot(wr,n)),14.); }
  reflectedLight.indirectDiffuse+=D*material.diffuseColor; reflectedLight.indirectSpecular+=R*EnvironmentBRDF(normal,geometryViewDir,material.specularColor,material.specularF90,material.roughness)*2.; }`;
// pal: this material's own five colours, in place of the ones everything shares
export function lit(mat, glow = 0, pal = null) {
  if (glow) mat.userData.glow = true; mat.customProgramCacheKey = () => 'lit' + glow;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, rgb, lamps, pal ? { uPal: pal } : null);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWorld; ${glow ? 'attribute float aGlow; varying float vGlow;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvWorld=(modelMatrix*vec4(position,1.)).xyz; ${glow ? 'vGlow=aGlow;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FLOW + PARS + (glow ? '\nvarying float vGlow;' : '')).replace('#include <aomap_fragment>', MAIN);
    if (glow) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 c=rgbFlow(vWorld); float k=max(vGlow,0.)*uGain; totalEmissiveRadiance+=c*k+vec3(dot(c,vec3(.3,.5,.2)))*k*k*.10; }`);
  };
  return mat;
}

// the same wave the shader uses, for lamp colours
const P0 = new THREE.Color(), fr = v => v - Math.floor(v);
export function flow(p, out = P0, pal = rgb.uPal.value) { const t = fr((p.x * .13 + p.y * .2 + p.z * .09) * rgb.uSpread.value - rgb.uFlow.value) * 5, i = Math.floor(t) % 5; let f = t - Math.floor(t); f = f * f * (3 - 2 * f); return out.copy(pal[i]).lerp(pal[(i + 1) % 5], f); }
export const palette = { now: ['#ff2fa8', '#d93bff', '#7a45ff', '#3a6bff', '#a040ff'] };   // the colours pictures are painted with
