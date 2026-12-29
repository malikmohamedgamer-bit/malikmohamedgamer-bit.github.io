// Renderer, lighting, floor and the finishing passes (soft contact shading, glow, film curve).
import * as THREE from 'three';

// Shadows that are sharp where things touch and soft further away
{ const c = THREE.ShaderChunk, a = c.shadowmap_pars_fragment.indexOf('float getShadow('), b = c.shadowmap_pars_fragment.indexOf('{', a); let d = 0, e = b; do { if (c.shadowmap_pars_fragment[e] === '{') d++; if (c.shadowmap_pars_fragment[e] === '}') d--; e++; } while (d);
  c.shadowmap_pars_fragment = c.shadowmap_pars_fragment.slice(0, b) + `{
    shadowCoord.xyz/=shadowCoord.w; shadowCoord.z+=shadowBias; vec3 q=shadowCoord.xyz; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.) return 1.;
    float spin=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832, z=0., n=0., far=shadowRadius/shadowMapSize.x;
    for(float i=0.;i<SOFT_A;i++){ float r=sqrt((i+.5)/SOFT_A), t=i*2.39996+spin; float s=unpackRGBAToDepth(texture2D(shadowMap,q.xy+vec2(cos(t),sin(t))*r*far)); if(s<q.z-.0006){ z+=s; n++; } }
    if(n<.5) return 1.; float w=clamp((q.z-z/n)*SOFT_K,.9/shadowMapSize.x,far), l=0.;
    for(float i=0.;i<SOFT_B;i++){ float r=sqrt((i+.5)/SOFT_B), t=i*2.39996+spin; l+=step(q.z,unpackRGBAToDepth(texture2D(shadowMap,q.xy+vec2(cos(t),sin(t))*r*w))); }
    return mix(1.,l/SOFT_B,shadowIntensity); }` + c.shadowmap_pars_fragment.slice(e);
}
export const softness = hi => { THREE.ShaderChunk.shadowmap_pars_fragment = `#define SOFT_A ${hi ? '10.' : '6.'}\n#define SOFT_B ${hi ? '20.' : '11.'}\n#define SOFT_K .16\n` + THREE.ShaderChunk.shadowmap_pars_fragment; };

const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
class Pass {
  constructor(frag, uniforms, defines = {}) {
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, defines, depthTest: false, depthWrite: false });
    this.u = uniforms;
  }
}
const tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
const quadMesh = new THREE.Mesh(tri, null); quadMesh.frustumCulled = false; const quadCam = new THREE.Camera();

const AO = `
precision highp float; varying vec2 vUv; uniform sampler2D tDepth; uniform vec2 uPx; uniform mat4 uProjInv; uniform float uScale;
vec3 at(vec2 uv){ float d=texture2D(tDepth,uv).x; vec4 p=uProjInv*vec4(vec3(uv,d)*2.-1.,1.); return p.xyz/p.w; }
float ring(vec3 P, vec3 N, float R, float n, float spin, float turns){
  float px=min(R*uScale/-P.z,.22), s=0.; 
  for(float i=0.;i<n;i++){ float a=(i+.5)/n; float t=spin+a*turns*6.2832; vec2 o=vec2(cos(t),sin(t))*a*px; o.x*=uPx.x/uPx.y; vec3 v=at(vUv+o)-P; float vv=dot(v,v), vn=dot(v,N); float f=max(R*R-vv,0.); s+=f*f*f*max((vn-.0035-.0009*-P.z)/(.0004+vv),0.); }
  return s*5./(pow(R,6.)*n);
}
void main(){
  float d=texture2D(tDepth,vUv).x; if(d>.99999){ gl_FragColor=vec4(1.); return; }
  vec3 P=at(vUv), r=at(vUv+vec2(uPx.x,0.))-P, l=P-at(vUv-vec2(uPx.x,0.)), u=at(vUv+vec2(0.,uPx.y))-P, b=P-at(vUv-vec2(0.,uPx.y));
  vec3 N=normalize(cross(abs(r.z)<abs(l.z)?r:l, abs(u.z)<abs(b.z)?u:b));
  float spin=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;
  float s=ring(P,N,.11,TAPS_A,spin,3.)*.020*.9 + ring(P,N,.62,TAPS_B,spin*1.7,5.)*.115;
  gl_FragColor=vec4(clamp(1.-s,0.,1.), 0.,0.,1.);
}`;
const BLUR = `
precision highp float; varying vec2 vUv; uniform sampler2D tAO, tDepth; uniform vec2 uDir; uniform float uNear, uFar;
float z(vec2 uv){ float d=texture2D(tDepth,uv).x; return uNear*uFar/(uFar-d*(uFar-uNear)); }
void main(){ float c=z(vUv), s=texture2D(tAO,vUv).r*.2, w=.2; for(int i=1;i<=4;i++){ float g=.2-.038*float(i); for(int k=-1;k<=1;k+=2){ vec2 uv=vUv+uDir*float(i*k); float q=g*max(0.,1.-abs(z(uv)-c)*22./c*2.); s+=texture2D(tAO,uv).r*q; w+=q; } } gl_FragColor=vec4(s/w,0.,0.,1.); }`;
const DOWN = `
precision highp float; varying vec2 vUv; uniform sampler2D tIn; uniform vec2 uPx; uniform float uFirst;
vec3 s(vec2 o){ vec3 c=min(texture2D(tIn,vUv+o*uPx).rgb,vec3(30.)); if(uFirst>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.95,2.1,l)/(1.+l*.05); } return c; }
void main(){ vec3 a=s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)); vec3 b=s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)); vec3 d=s(vec2(-2.,-2.))+s(vec2(2.,-2.))+s(vec2(-2.,2.))+s(vec2(2.,2.)); gl_FragColor=vec4(a*.125+s(vec2(0.))*.125+b*.0625+d*.03125,1.); }`;
const UP = `
precision highp float; varying vec2 vUv; uniform sampler2D tIn; uniform vec2 uPx; uniform float uMix;
void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) c+=texture2D(tIn,vUv+vec2(x,y)*uPx).rgb*float((2-abs(x))*(2-abs(y)))/16.; gl_FragColor=vec4(c*uMix,1.); }`;
const FINAL = `
precision highp float; varying vec2 vUv; uniform sampler2D tScene,tAO,tBloom,tDepth; uniform vec2 uHalf; uniform float uNear,uFar,uExp,uBloom,uAO,uTime; uniform vec2 uRes;
float z(vec2 uv){ float d=texture2D(tDepth,uv).x; return uNear*uFar/(uFar-d*(uFar-uNear)); }
vec3 agx(vec3 v){ const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104); const mat3 B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
  v=A*v; v=clamp((log2(max(v,1e-6))+12.47393)/16.5,0.,1.); vec3 x2=v*v,x4=x2*x2; v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;
  v=pow(max(v,0.),vec3(1.22)); v=mix(vec3(dot(v,vec3(.2126,.7152,.0722))),v,1.34); v=B*v; return clamp(v,0.,1.); }
vec3 neutral(vec3 c){ float x=min(c.r,min(c.g,c.b)), o=x<.08?x-6.25*x*x:.04; c-=o; float p=max(c.r,max(c.g,c.b)); const float S=.72, D=.28; if(p<S) return c; float n=1.-D*D/(p+D-S); c*=n/p; float g=1.-1./(.15*(p-n)+1.); return mix(c,vec3(n),g); }
vec3 aces(vec3 c){ const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); c=A*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081); return clamp(B*c,0.,1.); }
vec3 srgb(vec3 c){ return mix(pow(max(c,0.),vec3(.41666))*1.055-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308)))); }
uniform float uTone;
void main(){
  vec3 c=texture2D(tScene,vUv).rgb; float ao=1.;
  #ifdef USE_AO
  { float d0=z(vUv), s=0., w=0.; vec2 q=vUv/uHalf-.5, f=fract(q), b=(floor(q)+.5)*uHalf; for(int i=0;i<4;i++){ vec2 o=vec2(i&1,i>>1), uv=b+o*uHalf; float k=mix(1.-f.x,f.x,o.x)*mix(1.-f.y,f.y,o.y)*(1./(1e-4+abs(z(uv)-d0)*30./d0+.02)); s+=texture2D(tAO,uv).r*k; w+=k; } ao=s/w; }
  float l=max(c.r,max(c.g,c.b)); ao=mix(1.,ao,uAO*(1.-smoothstep(1.2,3.,l)));
  { const float al=.62; float A=2.0404*al-.3324, B=-4.7951*al+.6417, C=2.7552*al+.6903; ao=max(ao,((ao*A+B)*ao+C)*ao); }
  #endif
  c*=mix(vec3(.035,.045,.075),vec3(1.),ao); c+=texture2D(tBloom,vUv).rgb*uBloom; c*=uExp;
  vec2 p=(vUv-.5)*vec2(min(1.,uRes.x/uRes.y),min(1.,uRes.y/uRes.x)); c*=1.-dot(p,p)*.55;
  c=uTone<.5?agx(c):uTone<1.5?srgb(neutral(c)):srgb(aces(c)); float n=fract(sin(dot(gl_FragCoord.xy+uTime,vec2(12.9898,78.233)))*43758.5453)-.5; gl_FragColor=vec4(c+n/200.,1.);
}`;

export function createStudio(canvasEl, { hi = true, dpr = 2 } = {}) {
  softness(hi); const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .3, 160);

  /* room: one shader for the seamless paper backdrop and the floor's pool of light */
  const room = { uTop: { value: new THREE.Color() }, uLow: { value: new THREE.Color() } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: room, vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 vP; uniform vec3 uTop,uLow; void main(){ float h=normalize(vP).y; gl_FragColor=vec4(mix(uLow,uTop,smoothstep(-.02,.55,h)),1.); }' }));
  dome.renderOrder = -10; scene.add(dome);
  /* lights */
  const key = new THREE.DirectionalLight(0xfffcf8, 2); key.position.set(3.4, 7.2, 6.2); key.target.position.set(0, 1.6, 0);   
  key.castShadow = true;
  key.shadow.mapSize.setScalar(hi ? 4096 : 2048); Object.assign(key.shadow.camera, { left: -5.4, right: 5.4, top: 5.4, bottom: -4.6, near: 1, far: 20 }); key.shadow.bias = -.0004; key.shadow.normalBias = .012; key.shadow.radius = hi ? 60 : 30; scene.add(key, key.target);
  /* softboxes, turned into the reflection map */
  const pmrem = new THREE.PMREMGenerator(renderer), box = new THREE.Scene(), panels = [];
  const envDome = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide })); box.add(envDome);
  const soft = (w, h, p, e, tint = 0xffffff) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); q.position.set(...p); q.lookAt(0, 1.2, 0); q.userData = { e, tint: new THREE.Color(tint) }; box.add(q); panels.push(q); };
  soft(8, 5, [0, 9, 1.5], 7); soft(1.6, 7, [-9, 4, 5], 9, 0xfff9f2); soft(1.2, 7, [9.5, 4, 4], 8, 0xf2f6ff); soft(9, 1.4, [0, 5.5, -9], 6); soft(1.2, 6, [-9, 3.5, -4], 6, 0xf0f5ff); soft(3, 1.2, [3, 1, 11], 2);
  let env = null;
  function light({ room: r, dome: d, env: e = 1, key: ki = 2, exposure = 1, spill: sp = 1 }) {
    room.uTop.value.set(r[0]); room.uLow.value.set(r[1]); envDome.material.color.set(d[0]).multiplyScalar(d[1]);
    for (const q of panels) q.material.color.copy(q.userData.tint).multiplyScalar(q.userData.e);
    env?.dispose(); env = pmrem.fromScene(box, .025, .1, 60); scene.environment = env.texture; scene.environmentIntensity = e; key.intensity = ki; final.u.uExp.value = exposure; S.dirty = true;
  }

  /* targets and passes */
  const size = new THREE.Vector2(), hf = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
  const ao = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { ...hf, type: THREE.UnsignedByteType, format: THREE.RedFormat })), mips = Array.from({ length: 6 }, () => new THREE.WebGLRenderTarget(4, 4, hf)), ups = Array.from({ length: 5 }, () => new THREE.WebGLRenderTarget(4, 4, hf));
  const v = x => ({ value: x }), aoP = new Pass(AO, { tDepth: v(main.depthTexture), uPx: v(new THREE.Vector2()), uProjInv: v(new THREE.Matrix4()), uScale: v(1) }, { TAPS_A: hi ? '10.' : '7.', TAPS_B: hi ? '16.' : '10.' });
  const blur = new Pass(BLUR, { tAO: v(null), tDepth: v(main.depthTexture), uDir: v(new THREE.Vector2()), uNear: v(camera.near), uFar: v(camera.far) }), down = new Pass(DOWN, { tIn: v(null), uPx: v(new THREE.Vector2()), uFirst: v(0) }), up = new Pass(UP, { tIn: v(null), uPx: v(new THREE.Vector2()), uMix: v(.7) });
  up.mat.blending = THREE.CustomBlending; up.mat.blendSrc = THREE.OneFactor; up.mat.blendDst = THREE.OneFactor; up.mat.transparent = true;
  const final = new Pass(FINAL, { tScene: v(main.texture), tAO: v(ao[0].texture), tBloom: v(mips[0].texture), tDepth: v(main.depthTexture), uHalf: v(new THREE.Vector2()), uNear: v(camera.near), uFar: v(camera.far), uExp: v(1), uBloom: v(.55), uAO: v(1), uTime: v(0), uRes: v(size), uTone: v(1) }, { USE_AO: 1 });
  const run = (p, target, clear = false) => { quadMesh.material = p.mat; renderer.setRenderTarget(target); renderer.autoClear = clear; renderer.render(quadMesh, quadCam); renderer.autoClear = true; };

  // the lit area grows with the scene: a PC alone, or a whole desk
  const reach = (r, y, x = 0, z = 0) => { const c = key.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = r * 6; key.position.set(3.4, 5.6, 6.2).multiplyScalar(r / 4.2).add(new THREE.Vector3(x, y, z)); key.target.position.set(x, y, z); key.target.updateMatrixWorld(); c.updateProjectionMatrix(); key.shadow.normalBias = .012 * r / 5; S.dirty = true; };
  const S = { reach, renderer, scene, camera, key, final, light, dirty: true, dpr, room, dome };
  S.resize = (w, h, aspect = w / h) => {
    renderer.setPixelRatio(S.dpr); renderer.setSize(w, h, false); renderer.getDrawingBufferSize(size); camera.aspect = aspect; camera.updateProjectionMatrix(); main.setSize(size.x, size.y);
    const hx = Math.max(1, size.x >> 1), hy = Math.max(1, size.y >> 1); ao.forEach(t => t.setSize(hx, hy)); aoP.u.uPx.value.set(1 / size.x, 1 / size.y); final.u.uHalf.value.set(1 / hx, 1 / hy);
    mips.forEach((t, i) => t.setSize(Math.max(1, size.x >> i + 1), Math.max(1, size.y >> i + 1)));
  };
  S.frame = time => {
    dome.position.copy(camera.position);
    if (S.dirty) { renderer.shadowMap.needsUpdate = true; S.dirty = false; }
    renderer.setRenderTarget(main); renderer.render(scene, camera); renderer.info.keep = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
    aoP.u.uProjInv.value.copy(camera.projectionMatrixInverse); aoP.u.uScale.value = .5 * camera.projectionMatrix.elements[5]; run(aoP, ao[0]);
    blur.u.tAO.value = ao[0].texture; blur.u.uDir.value.set(final.u.uHalf.value.x, 0); run(blur, ao[1]); blur.u.tAO.value = ao[1].texture; blur.u.uDir.value.set(0, final.u.uHalf.value.y); run(blur, ao[0]);
    let src = main.texture, w = size.x, h = size.y; mips.forEach((t, i) => { down.u.tIn.value = src; down.u.uPx.value.set(1 / w, 1 / h); down.u.uFirst.value = i ? 0 : 1; run(down, t); src = t.texture; w = t.width; h = t.height; });
    for (let i = mips.length - 1; i > 0; i--) { up.u.tIn.value = mips[i].texture; up.u.uPx.value.set(1 / mips[i].width, 1 / mips[i].height); run(up, mips[i - 1]); }
    final.u.uTime.value = time % 10; run(final, null);
  };
  return S;
}
