var e=[{eye:[27,18,45],look:[.5,8.4,0],fov:27,shift:.4},{eye:[20,12.5,34],look:[.5,7.6,1],fov:28,shift:-.38},{eye:[10.5,7.4,24],look:[0,8,2],fov:36,shift:.4}],t=[{eye:[30,24,44],look:[.2,7.4,0],fov:25,shift:0}],n=e=>e*e*e*(e*(6*e-15)+10),r=(e,t,n)=>e+(t-e)*n,i=24;function a(e){let t=new Uint32Array(e,0,1)[0],n=new Int16Array(e,4,t*3),r=new Uint8Array(e,4+t*6,t*16),a=new ArrayBuffer(t*i),o=new Int16Array(a),s=new Uint8Array(a),c=[0,0,0];for(let e=0;e<t;e++){for(let r=0;r<3;r++)o[e*12+r]=c[r]+=n[t*r+e];for(let n=0;n<16;n++)s[e*i+6+n]=r[t*n+e]}return{count:t,data:a}}var o={snow:`#ffffff`,ice:`#a9dcf5`,stone:`#8d99a6`,dirt:`#86705f`,plank:`#b98457`,plankDark:`#8b5a3c`,log:`#6d4d38`,leafA:`#4f8579`,leafB:`#457a6c`,leafC:`#5b8f80`,glow:`#ffd48f`,iron:`#4a5563`,door:`#7a4a2e`,path:`#c9b69c`,carrot:`#ee8a3a`,scarf:`#c8473c`,roof:`#7a5140`,cobble:`#97a1ac`},s=e=>[1,3,5].map(t=>parseInt(e.slice(t,t+2),16)/255),c=`#version 300 es
precision highp float;
uniform float uDusk;
uniform vec2 uSize;
vec3 blend(vec3 day, vec3 warm, vec3 dusk) {
  return uDusk < 0.5 ? mix(day, warm, uDusk * 2.0) : mix(warm, dusk, uDusk * 2.0 - 1.0);
}
vec3 skyAt(vec2 px) {
  float y = px.y / uSize.y;
  vec3 top = blend(vec3(0.60, 0.81, 0.96), vec3(0.56, 0.70, 0.88), vec3(0.10, 0.20, 0.34));
  vec3 mid = blend(vec3(0.80, 0.91, 0.985), vec3(0.93, 0.85, 0.83), vec3(0.29, 0.38, 0.56));
  vec3 low = blend(vec3(0.95, 0.97, 0.985), vec3(1.0, 0.86, 0.70), vec3(0.88, 0.62, 0.50));
  vec3 c = mix(low, mid, smoothstep(0.46, 0.80, y));
  return mix(c, top, smoothstep(0.74, 1.08, y));
}
`,l=`${c}
layout(location=0) in vec3 aAt;
layout(location=1) in uvec4 aInfo;
layout(location=2) in vec3 aL0;
layout(location=3) in vec3 aL1;
layout(location=4) in vec3 aL2;
layout(location=5) in vec3 aL3;
uniform mat4 uView;
uniform vec3 uEye;
uniform vec3 uPaint[18];
out vec3 vUv;
out vec2 vAt;
out float vFar;
flat out vec3 vL0, vL1, vL2, vL3, vPaint;
flat out float vGlow;
const vec3 N[6] = vec3[6](vec3(1,0,0), vec3(-1,0,0), vec3(0,1,0), vec3(0,-1,0), vec3(0,0,1), vec3(0,0,-1));
void main() {
  vec3 p = aAt / 16.0;
  uint f = aInfo.z;
  // Faces turned away are folded to nothing.
  if (dot(uEye - p, N[f]) <= 0.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  vec2 s = vec2(aInfo.xy) / 16.0 * c;
  vec2 uv;
  if (f < 2u) { p.zy += s; uv = p.zy; }
  else if (f < 4u) { p.xz += s; uv = p.xz; }
  else { p.xy += s; uv = p.xy; }
  float k = 255.0 / 240.0;
  vL0 = aL0 * k; vL1 = aL1 * k; vL2 = aL2 * k; vL3 = aL3 * k;
  vAt = c;
  vUv = vec3(uv, float(aInfo.w));
  vPaint = uPaint[aInfo.w];
  vGlow = aInfo.w == 10u ? 1.0 : 0.0;
  vFar = distance(uEye, p);
  gl_Position = uView * vec4(p, 1.0);
}`,u=`${c}
precision highp sampler2DArray;
uniform sampler2DArray uGrain;
uniform float uFlame;
uniform vec2 uFog;
in vec3 vUv;
in vec2 vAt;
in float vFar;
flat in vec3 vL0, vL1, vL2, vL3, vPaint;
flat in float vGlow;
out vec4 colour;
void main() {
  vec3 light = mix(mix(vL0, vL1, vAt.x), mix(vL3, vL2, vAt.x), vAt.y);
  vec3 sun = blend(vec3(0.62, 0.42, 0.22), vec3(0.72, 0.36, 0.10), vec3(0.16, 0.07, 0.05));
  vec3 sky = blend(vec3(0.66, 0.79, 0.92), vec3(0.60, 0.66, 0.82), vec3(0.27, 0.38, 0.58));
  float shade = 0.34 + 0.66 * light.y;
  vec3 lamp = vec3(1.0, 0.62, 0.28) * light.z * mix(0.16, 1.55, uDusk) * uFlame;
  float grain = texture(uGrain, vUv).r + 0.5;
  vec3 c = vPaint * grain * (sky * shade + sun * light.x + lamp);
  vec3 flame = vPaint * grain * mix(1.0, 1.16, uDusk) * uFlame;
  c = mix(c, flame, vGlow);
  // Bright snow rolls off softly instead of clipping.
  c = min(c, 1.0 - 0.06 * exp(-max(c - 0.9, 0.0) * 6.0) * step(0.9, c));
  float fog = smoothstep(uFog.x, uFog.y, vFar);
  colour = vec4(mix(c, skyAt(gl_FragCoord.xy), fog * 0.94), 1.0);
}`,d=`${c}
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0), 0.9999, 1.0); }`,f=`${c}
out vec4 colour;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec3 c = skyAt(gl_FragCoord.xy);
  // Square stars, as the sky darkens.
  float unit = uSize.y / 240.0;
  vec2 cell = floor(gl_FragCoord.xy / unit);
  float star = step(0.9975, hash(cell)) * smoothstep(0.66, 0.95, gl_FragCoord.y / uSize.y) * smoothstep(0.6, 1.0, uDusk);
  colour = vec4(c + star * (0.35 + 0.4 * hash(cell + 7.0)), 1.0);
}`,p=`${c}
layout(location=0) in vec4 aSeed;
uniform mat4 uView;
uniform float uTime;
uniform float uScale;
uniform vec3 uBox;
uniform float uSmoke;
out float vAlpha;
void main() {
  vec3 p;
  float size;
  if (uSmoke > 0.5) {
    float life = fract(aSeed.x + uTime * 0.055);
    p = vec3(-3.35, 15.2, -2.55) + vec3(life * 2.6 + (aSeed.y - 0.5) * 0.7, life * 7.5, life * 1.1 + (aSeed.z - 0.5) * 0.7);
    size = 0.55 + life * 1.5;
    vAlpha = smoothstep(0.0, 0.12, life) * (1.0 - life) * 0.5;
  } else {
    vec3 drift = vec3(0.45, -1.35 - aSeed.w * 0.6, 0.3) * uTime;
    p = fract(aSeed.xyz + drift / uBox) * uBox + vec3(-22.0, 0.0, -14.0);
    p.x += sin(uTime * 0.7 + aSeed.w * 40.0) * 0.35;
    size = 0.085 + aSeed.w * 0.075;
    vAlpha = 0.85;
  }
  gl_Position = uView * vec4(p, 1.0);
  // Flakes right in front of the lens would cover the words.
  if (uSmoke < 0.5) vAlpha *= smoothstep(9.0, 16.0, gl_Position.w);
  gl_PointSize = max(uScale * size / gl_Position.w, 1.0);
}`,m=`${c}
uniform float uSmoke;
in float vAlpha;
out vec4 colour;
void main() {
  vec3 c = uSmoke > 0.5 ? blend(vec3(0.93, 0.95, 0.98), vec3(0.96, 0.90, 0.88), vec3(0.50, 0.54, 0.68)) : blend(vec3(1.0), vec3(1.0), vec3(0.80, 0.87, 0.97));
  colour = vec4(c * vAlpha, vAlpha);
}`;function h(e,t,n){let r=e.createProgram();for(let[i,a]of[[e.VERTEX_SHADER,t],[e.FRAGMENT_SHADER,n]]){let t=e.createShader(i);e.shaderSource(t,a),e.compileShader(t),e.attachShader(r,t)}return e.linkProgram(r),r}function g(a,c,{flakes:g=420,puffs:_=16}={}){let v={world:h(a,l,u),sky:h(a,d,f),flake:h(a,p,m)},y=Object.fromEntries(Object.entries(v).map(([e,t])=>[e,function(e,t){if(!e.getProgramParameter(t,e.LINK_STATUS))throw Error(e.getProgramInfoLog(t)||e.getAttachedShaders(t).map(t=>e.getShaderInfoLog(t)).join(`
`));let n={};for(let r=0;r<e.getProgramParameter(t,e.ACTIVE_UNIFORMS);r++){let{name:i}=e.getActiveUniform(t,r);n[i.replace(`[0]`,``)]=e.getUniformLocation(t,i)}return n}(a,t)])),b=a.createVertexArray();a.bindVertexArray(b),a.bindBuffer(a.ARRAY_BUFFER,a.createBuffer()),a.bufferData(a.ARRAY_BUFFER,c.data,a.STATIC_DRAW),a.vertexAttribPointer(0,3,a.SHORT,!1,i,0),a.vertexAttribIPointer(1,4,a.UNSIGNED_BYTE,i,6);for(let e=0;e<4;e++)a.vertexAttribPointer(2+e,3,a.UNSIGNED_BYTE,!0,i,10+e*3);for(let e=0;e<6;e++)a.enableVertexAttribArray(e),a.vertexAttribDivisor(e,1);let x=new Float32Array((g+_)*4),S=3;for(let e=0;e<x.length;e++)x[e]=(S=S*1664525+0x3c6ef35f>>>0)/4294967296;for(let e=0;e<_;e++)x[(g+e)*4]=e/_;let C=a.createVertexArray();a.bindVertexArray(C),a.bindBuffer(a.ARRAY_BUFFER,a.createBuffer()),a.bufferData(a.ARRAY_BUFFER,x,a.STATIC_DRAW),a.vertexAttribPointer(0,4,a.FLOAT,!1,0,0),a.enableVertexAttribArray(0);let w=a.createVertexArray(),{all:T,count:E}=function(){let e=11,t=()=>(e=e*1664525+0x3c6ef35f>>>0)/4294967296,n=e=>()=>(t()-.5)*e,r=[],i=e=>{let t=new Uint8Array(256);for(let n=0;n<16;n++)for(let r=0;r<16;r++)t[n*16+r]=Math.max(0,Math.min(255,Math.round((.5+e(r,n))*255)));r.push(t)},a=(e,n,r)=>Array.from({length:e*n},()=>(t()-.5)*r),o=(e,t,r)=>{let i=a(16/e,16/e,t),o=n(r);return(t,n)=>i[Math.floor(n/e)*(16/e)+Math.floor(t/e)]+o()},s=e=>{let t=a(1,4,e),r=[3,11,6,14],i=n(.05);return(e,n)=>(n%4==0?-.15:0)+(e===r[n>>2]&&n%4?-.11:0)+t[n>>2]+i()},c=e=>{let t=a(16,1,e),r=n(.07);return(e,n)=>t[(e+ +(n>8&&e%5==0))%16]+r()},l=()=>{let e=Array.from({length:9},(e,n)=>[n%3*5.4+t()*4,Math.floor(n/3)*5.4+t()*4,(t()-.5)*.2]);return(n,r)=>{let i=e.map(([e,t,i])=>{let a=Math.min(Math.abs(n-e),16-Math.abs(n-e)),o=Math.min(Math.abs(r-t),16-Math.abs(r-t));return[a*a+o*o,i]}).sort((e,t)=>e[0]-t[0]);return Math.sqrt(i[1][0])-Math.sqrt(i[0][0])<1?-.17:i[0][1]+(t()-.5)*.05}},u=()=>{let e=n(.2);return(n,r)=>(t()<.16?-.2:0)+e()};i(o(4,.018,.022)),i((e,n)=>((e+n*2)%13<2?.07:0)+(t()-.5)*.03),i(o(2,.12,.08)),i(o(1,.22,.08)),i(s(.09)),i(s(.1)),i(c(.24)),i(u()),i(u()),i(u()),i((e,t)=>.06-Math.hypot(e-7.5,t-7.5)*.014),i(n(.06)),i((e,n)=>(e===0||e===15||n===0||n===15||n===8?-.12:e===8?-.07:0)+(t()-.5)*.05),i(o(2,.12,.12)),i(n(.08)),i((e,n)=>((n>>1)%2?.05:-.05)+(t()-.5)*.05),i(s(.14)),i(l());let d=new Uint8Array(256*r.length);return r.forEach((e,t)=>d.set(e,t*256)),{all:d,count:r.length}}();return a.bindTexture(a.TEXTURE_2D_ARRAY,a.createTexture()),a.pixelStorei(a.UNPACK_ALIGNMENT,1),a.texImage3D(a.TEXTURE_2D_ARRAY,0,a.R8,16,16,E,0,a.RED,a.UNSIGNED_BYTE,T),a.generateMipmap(a.TEXTURE_2D_ARRAY),a.texParameteri(a.TEXTURE_2D_ARRAY,a.TEXTURE_MAG_FILTER,a.NEAREST),a.texParameteri(a.TEXTURE_2D_ARRAY,a.TEXTURE_MIN_FILTER,a.NEAREST_MIPMAP_LINEAR),a.useProgram(v.world),a.uniform3fv(y.world.uPaint,Object.values(o).flatMap(s)),a.uniform1i(y.world.uGrain,0),a.enable(a.DEPTH_TEST),a.depthFunc(a.LEQUAL),a.blendFunc(a.ONE,a.ONE_MINUS_SRC_ALPHA),function(i,o,s=Math.min(1,Math.max(0,(i-.12)/.78)),l){let[u,d]=[a.drawingBufferWidth,a.drawingBufferHeight],f=l??function(i,a){let o=a<1?t:e,s=Math.min(1,Math.max(0,i))*(o.length-1),c=Math.min(o.length-2,Math.floor(s));if(c<0)return o[0];let[l,u]=[o[c],o[c+1]],d=n(s-c),f=(e,t)=>e.map((e,n)=>r(e,t[n],d));return{eye:f(l.eye,u.eye),look:f(l.look,u.look),fov:r(l.fov,u.fov,d),shift:r(l.shift,u.shift,d)}}(i,u/d),{matrix:p,f:m}=function(e,t){let n=(e,t)=>e.map((e,n)=>e-t[n]),r=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],i=e=>e.map(t=>t/Math.hypot(...e)),a=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],o=i(n(e.eye,e.look)),s=i(r([0,1,0],o)),c=r(o,s),l=1/Math.tan(e.fov*Math.PI/360),[u,d]=[1,190],f=t=>[...t,-a(t,e.eye)],[p,m,h]=[f(s),f(c),f(o)],g=new Float32Array(16);for(let n=0;n<4;n++)g[n*4]=l/t*p[n]-e.shift*h[n],g[n*4+1]=l*m[n],g[n*4+2]=(d+u)/(u-d)*h[n]+(n===3?2*d*u/(u-d):0),g[n*4+3]=-h[n];return{matrix:g,right:s,up:c,back:o,f:l}}(f,u/d),h=1+.022*Math.sin(o*2.3)+.016*Math.sin(o*5.1+1),x=Math.hypot(...f.eye.map((e,t)=>e-f.look[t]));a.viewport(0,0,u,d),a.clear(a.DEPTH_BUFFER_BIT);let S=e=>{a.useProgram(v[e]),a.uniform1f(y[e].uDusk,s),y[e].uSize&&a.uniform2f(y[e].uSize,u,d),y[e].uView&&a.uniformMatrix4fv(y[e].uView,!1,p)};S(`world`),a.uniform3fv(y.world.uEye,f.eye),a.uniform1f(y.world.uFlame,h),a.uniform2f(y.world.uFog,x+14,x+78),a.bindVertexArray(b),a.drawArraysInstanced(a.TRIANGLE_STRIP,0,4,c.count),S(`sky`),a.bindVertexArray(w),a.drawArrays(a.TRIANGLES,0,3),S(`flake`),a.enable(a.BLEND),a.depthMask(!1),a.bindVertexArray(C),a.uniform1f(y.flake.uTime,o),a.uniform1f(y.flake.uScale,d*m/2),a.uniform3f(y.flake.uBox,52,24,56),a.uniform1f(y.flake.uSmoke,1),a.drawArrays(a.POINTS,g,_),a.uniform1f(y.flake.uSmoke,0),a.drawArrays(a.POINTS,0,g),a.depthMask(!0),a.disable(a.BLEND)}}export{g as createScene,a as readWorld};