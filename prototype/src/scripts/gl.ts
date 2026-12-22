// Every full-screen effect, on one canvas: the curling rip, leaf shadows that harden into a skyline,
// city lights that melt into a planet and get engraved, and the eclipse.
const NOISE = `
float h(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 q){return fract(sin(dot(floor(q),vec2(12.9898,78.233)))*43758.5453);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
float ripX(float y,vec2 R){float s=min(R.x,900.);return R.x*.5+(n1(y*.006+3.)-.5)*s*.13+(n1(y*.03+9.)-.5)*s*.028+(n1(y*.16)-.5)*9.+(n1(y*.55)-.5)*4.;}
float rad(vec2 R){return clamp(R.x*.062,30.,96.);}
float opened(float y,float p,vec2 R){float v=y/R.y,sp=.95;float t=clamp((p*(1.+sp)-v)/sp,0.,1.);return pow(t,1.75)*(R.x*.62+rad(R)*2.4);}
`;
const CURL_V = `#version 300 es
precision highp float;in vec2 a;uniform vec2 R;uniform float p,side;out vec2 q;out float d,th,c;
${NOISE}
void main(){
  float y=a.y*R.y,xr=ripX(y,R),r=rad(R);c=opened(y,p,R);
  float w=side>0.?R.x-xr:xr;d=a.x*w;q=vec2(xr+side*d,y);
  float X=d,Z=0.;th=0.;
  if(d<c){float k=c-d;th=k/r;if(th<3.14159){X=c-r*sin(th);Z=r*(1.-cos(th));}else{X=c+k-3.14159*r;Z=2.*r;th=3.14159;}}
  vec2 s=vec2(xr+side*X,y);s=(s-R*.5)*(1.+Z*.00055)+R*.5;
  gl_Position=vec4(s.x/R.x*2.-1.,1.-s.y/R.y*2.,-Z/400.,1.);
}`;
const CURL_F = `#version 300 es
precision highp float;in vec2 q;in float d,th,c;uniform vec2 R;uniform float side,p;uniform sampler2D tex;out vec4 o;
${NOISE}
void main(){
  float r=rad(R);vec3 t=texture(tex,q/R).rgb;float nz=cos(th);
  float g=h2(q)-.5;
  vec3 back=vec3(.36,.45,.49)+g*.035;
  vec3 col=nz>=0.?t:back;
  float torn=smoothstep(0.,3.,c);
  float fibre=(side>0.?7.:2.5)+n1(q.y*.35+side)*(side>0.?9.:3.);
  col=mix(col,vec3(.90,.86,.76)+g*.07,torn*(1.-smoothstep(fibre-1.5,fibre,d)));
  float lit=nz>=0.?mix(1.,.62,smoothstep(0.,1.5,th)):mix(.6,1.06,smoothstep(1.6,2.7,th))-.1*smoothstep(2.85,3.14,th);
  float flap=max(c-3.14159*r,0.);
  if(d>c){float e=d-c;lit*=1.-.5*torn*(1.-smoothstep(flap*.98,flap+r*.95,e))*smoothstep(0.,r,c);}
  o=vec4(col*lit,1.);
}`;
const FULL_V = `#version 300 es
in vec2 a;uniform vec2 R;out vec2 q;void main(){q=a*R;gl_Position=vec4(a.x*2.-1.,1.-a.y*2.,.99,1.);}`;
const SHADE_F = `#version 300 es
precision highp float;in vec2 q;uniform vec2 R;uniform float p;out vec4 o;
${NOISE}
void main(){float r=rad(R),c=opened(q.y,p,R);float in_=c<r*1.57?c-r*sin(c/r):c-r;float e=in_-abs(q.x-ripX(q.y,R));
  float s=.5*exp(-max(e,0.)/(r*.55))*smoothstep(0.,4.,c);o=vec4(vec3(.12,.07,.03)*s,s);}`;
const CITY_F = `#version 300 es
precision highp float;in vec2 q;uniform vec2 R;uniform float t,night,show,drift;uniform sampler2D leaf,sky,win;out vec4 o;
${NOISE}
vec3 soft(sampler2D s,vec2 uv,float r){
  float l=max(0.,log2(max(r*float(textureSize(s,0).x)/R.x,1.))-1.);vec3 c=textureLod(s,uv,l).rgb*2.;
  for(int i=0;i<12;i++){float a=float(i)*2.39996,k=sqrt((float(i)+.5)/12.)*r;c+=textureLod(s,uv+vec2(cos(a),sin(a))*k/R,l).rgb;}
  return c/14.;}
void main(){
  vec2 uv=q/R;float u=min(R.x,R.y);
  float hard=smoothstep(.42,1.,t);
  float k=smoothstep(.12,.72,t);
  vec3 L=k<1.?soft(leaf,uv+vec2(drift*.05,-t*.10),u*.03):vec3(0.);
  vec3 S=hard>.985?texture(sky,uv).rgb:soft(sky,uv,mix(u*.075,.8,hard));
  vec3 m=mix(L,S,k);
  float w=mix(.5,.07,hard);vec3 a=smoothstep(.5-w,.5+w,m);
  float ghost=mix(.17,1.,smoothstep(.2,.95,t))*show;
  vec3 brown=vec3(.33,.21,.11);
  vec3 far=mix(vec3(.80,.50,.33),vec3(.15,.17,.26),night),mid=mix(vec3(.60,.34,.23),vec3(.10,.12,.19),night),near=mix(vec3(.27,.17,.14),vec3(.045,.06,.10),night);
  float g=(h2(q*1.3)-.5)*.04;
  vec4 c=vec4(0.);
  vec3 lod=hard>0.?soft(sky,uv+vec2(-.006,.010),u*.018):vec3(0.);
  vec2 wt=texelFetch(win,ivec2(uv*vec2(textureSize(win,0))),0).rg;
  vec3 up=texture(sky,uv-vec2(0.,3.2/R.y)).rgb;
  for(int i=0;i<3;i++){
    vec3 base=i==0?far:i==1?mid:near;
    float al=(i==0?a.r:i==1?a.g:a.b)*ghost;
    float over=i==0?max(lod.g,lod.b):i==1?lod.b:0.;
    vec3 col=mix(brown,base+g,k)*(1.-.34*over*hard);
    float edge=(i==0?S.r-up.r:i==1?S.g-up.g:S.b-up.b);
    col=mix(col,mix(vec3(.97,.85,.64),vec3(.42,.44,.55),night),clamp(edge,0.,1.)*hard*.85);
    float ww=i==1?wt.r:i==2?wt.g:0.;
    if(ww>.12){float on=smoothstep(ww*.92,ww*.92+.03,night*1.02);
      col=mix(col,col*.72,hard*.8);col=mix(col,mix(vec3(1.,.72,.34),vec3(1.,.88,.6),h(ww*99.)),on*hard);}
    c.rgb=c.rgb*(1.-al)+col*al;c.a=c.a*(1.-al)+al;
  }
  o=c;
}`;

const DREAM_F = `#version 300 es
precision highp float;in vec2 q;uniform vec2 R,lean;uniform vec4 b1,b2,c1,c2;uniform float gather,back,second,lines;uniform vec4 spot[26];uniform vec3 tint[26];uniform vec2 trail[26];uniform sampler2D p1,p2;out vec4 o;
${NOISE}
vec3 pic(sampler2D s,vec4 b,vec2 x){vec2 uv=(x-b.xy)/b.zw;vec2 e=vec2(1.-smoothstep(.86,1.,uv.x),smoothstep(0.,.1,uv.y));
  return max(texture(s,clamp(uv,0.,1.)).rgb-vec3(.095),0.)*1.1*e.x*e.y;}
void main(){
  float u=min(R.x,R.y);vec3 bg=vec3(.068,.064,.072);
  vec3 col=bg;float a=back;
  vec3 glow=vec3(0.);
  if(gather<1.){ // each light is a disc, stretched along its path while it moves fast
    for(int i=0;i<26;i++){vec4 s=spot[i];vec2 x=q-s.xy,v=trail[i];float l=dot(v,v),d=length(x+v*clamp(l>.01?-dot(x,v)/l:0.,0.,1.));
      if(d<s.z)glow+=(1.-smoothstep(s.z*mix(.94,.1,s.w),s.z,d))*mix(1.+.35*smoothstep(s.z*.6,s.z*.95,d),1.,s.w)*tint[i];}
  }
  vec2 l=lean*u*.018;
  vec3 P=vec3(0.);if(gather>.55)P=(second<1.?second>0.?mix(pic(p1,b1,q-l),pic(p2,b2,q-l),second):pic(p1,b1,q-l):pic(p2,b2,q-l))*smoothstep(.55,1.,gather);
  float g=(h2(q*1.4)-.5);
  col+=P;col*=1.+g*.34;col+=g*.028;
  if(lines>0.){
    vec4 cc=mix(c1,c2,second);vec2 k=(q-l-cc.xy)/cc.z;float raw=dot(P,vec3(.34,.42,.24))*1.25,rr=min(dot(k,k),1.);
    float form=clamp(dot(normalize(vec3(k,sqrt(1.-rr)+.05)),normalize(vec3(.38,-.55,.62))),0.,1.);
    float lum=raw*(.10+.95*form*form)*(.55+1.1*smoothstep(.55,.95,raw));
    float x=clamp(k.x,-.97,.97),bow=sqrt(1.-x*x*.8),n=u/8.5;
    float v1=k.y/bow*n*.62+k.x*2.2,v2=(k.x*.78+k.y*.62)*n*.72+k.y*k.y*5.;
    float t1=abs(fract(v1)-.5)*2.,t2=abs(fract(v2)-.5)*2.,f1=fwidth(v1)*2.,f2=fwidth(v2)*2.;
    float w1=clamp(lum*.78,.05,.74),w2=clamp((lum-.5)*.7,0.,.4);
    float ink=max(1.-smoothstep(w1-f1,w1+f1*.4,t1),(1.-smoothstep(w2-f2,w2+f2*.4,t2))*step(.01,w2))*smoothstep(.07,.13,raw);
    vec3 E=mix(vec3(.082,.078,.055),vec3(.92,.922,.95),ink);
    float edge=lines*(R.x*1.12)-R.x*.06+(n1(q.y*.03)-.5)*26.+(n1(q.y*.3)-.5)*7.;
    float on=1.-smoothstep(-1.,1.,q.x-edge);
    col=mix(col,E,on);col=mix(col,vec3(.92,.922,.95),(1.-smoothstep(1.,2.6,abs(q.x-edge)))*step(lines,.999));
    a=max(a,on);
  }
  o=vec4(col*a+glow,a);
}`;
const ECL_F = `#version 300 es
precision highp float;in vec2 q;uniform vec2 R;uniform vec3 sun;uniform float off,dark,cor,lit,smear;out vec4 o;
${NOISE}
float v2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){
  float r=sun.z;vec2 k=(q-sun.xy)/r;float d=length(k);vec2 n=k/max(d,.001);
  float s=.55*v2(n*2.6+7.)+.3*v2(n*6.+2.)+.15*v2(n*15.+d*.8);
  float reach=mix(1.7,5.2,s*s);
  float c=exp(-(d-1.)*reach)*.95+exp(-(d-1.)*1.05)*.20;c+=exp(-abs(d-1.02)*34.)*.8;c*=smoothstep(.985,1.012,d)*cor;
  vec2 bp=normalize(vec2(-.72,.50));float bead=exp(-length(k-bp)*7.)*smoothstep(0.,.35,cor)*(1.-smoothstep(.35,.95,cor));
  vec3 light=mix(vec3(1.,.80,.46),vec3(1.,.96,.86),clamp(c,0.,1.))*c+vec3(1.,.95,.8)*bead*2.6;
  float aa=1.6/r,moon=0.;int taps=abs(smear)>.004?9:1; // the moon's edge blurs with its speed
  for(int i=0;i<taps;i++)moon+=1.-smoothstep(1.018-aa,1.018+aa,length(k-vec2(.72,-.50)*(off-smear*float(i)/float(taps))));
  moon/=float(taps);
  float g=(h2(q*1.3)-.5)*.03;
  float a=max(dark,moon);vec3 base=vec3(.028,.024,.022)+g*.7;
  o=vec4((base*a+light*(1.-moon))*lit,a);
}`;

export type Paper = ReturnType<typeof createPaper>;

const hash = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const step = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export function createPaper(cv: HTMLCanvasElement) {
  const gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const prog = (v: string, f: string) => {
    const P = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
      const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
      gl.attachShader(P, s);
    }
    gl.bindAttribLocation(P, 0, 'a'); gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P) || 'link');
    const u: Record<string, WebGLUniformLocation> = {};
    for (let i = 0; i < gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(P, i)!.name; u[n] = gl.getUniformLocation(P, n)!; }
    return { P, u };
  };
  const curl = prog(CURL_V, CURL_F), shade = prog(FULL_V, SHADE_F), city = prog(FULL_V, CITY_F), dream = prog(FULL_V, DREAM_F), ecl = prog(FULL_V, ECL_F);

  const NX = 170, NY = 260, v = new Float32Array((NX + 1) * (NY + 1) * 2), ix = new Uint32Array(NX * NY * 6);
  for (let j = 0, k = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { v[k++] = i / NX; v[k++] = j / NY; }
  for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; ix.set([a, b, a + 1, a + 1, b, b + 1], k); k += 6; }
  const vao = (data: Float32Array, idx?: Uint32Array) => {
    const o = gl.createVertexArray(); gl.bindVertexArray(o);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    if (idx) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); }
    return o;
  };
  const grid = vao(v, ix), quad = vao(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));

  const tex: Record<string, WebGLTexture> = {};
  const load = (name: string, unit: number, src: TexImageSource) => {
    tex[name] ??= gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex[name]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL);
  let W = 1, H = 1, worlds = { b1: [0, 0, 1, 1], b2: [0, 0, 1, 1], c1: [0, 0, 1, 0], c2: [0, 0, 1, 0] };
  const clear = () => { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); };
  const set = (o: { P: WebGLProgram; u: Record<string, WebGLUniformLocation> }, vals: Record<string, number>, units: Record<string, number> = {}) => {
    gl.useProgram(o.P); gl.uniform2f(o.u.R, W, H);
    for (const k in vals) gl.uniform1f(o.u[k], vals[k]);
    for (const k in units) gl.uniform1i(o.u[k], units[k]);
  };
  // where the city lights are, once per frame here instead of once per pixel in the shader
  const spot = new Float32Array(26 * 4), tint = new Float32Array(26 * 3), trail = new Float32Array(26 * 2);
  const lights = (blur: number, gather: number, rush: number) => {
    const u = Math.min(W, H), [cx, cy, cr] = worlds.c1, fade = step(0, 0.25, blur) * (1 - step(0.72, 1, gather));
    for (let f = 0; f < 26; f++) {
      const g0 = hash(f + 7), arc = cr * 0.62 * Math.sqrt(hash(f + 3));
      const at = (t: number) => {
        const g = step(g0 * 0.35, 0.62 + g0 * 0.3, t);
        return [mix(((f + hash(f)) / 26) * W, cx + Math.cos(f * 2.4) * arc, g), mix(H * (0.7 + 0.27 * hash(f + 40)), cy + Math.sin(f * 2.4) * arc, g) - Math.sin(g * 3.14) * u * 0.12, g];
      };
      const [x, y, g] = at(gather), [px, py] = rush ? at(gather - rush) : [x, y];
      const r = mix(u * 0.004, u * (0.035 + 0.05 * hash(f + 11)), blur) * mix(1, 3.2, g), len = Math.hypot(x - px, y - py);
      spot.set([x, y, r, g], f * 4); trail.set([x - px, y - py], f * 2);
      const c = step(0, 0.8, g + blur * 0.25 * hash(f + 2)), w = hash(f + 5), k = hash(f + 9), a = (mix(0.42, 0.3, g) * fade) / (1 + (len / r) * 0.45);
      tint.set([mix(1, mix(1, 0.25, k), c) * a, mix(mix(0.62, 0.85, w), mix(0.12, 0.18, k), c) * a, mix(mix(0.24, 0.55, w), mix(0.5, 1, k), c) * a], f * 3);
    }
    gl.uniform4fv(dream.u['spot[0]'], spot); gl.uniform3fv(dream.u['tint[0]'], tint); gl.uniform2fv(dream.u['trail[0]'], trail);
  };
  return {
    size(w: number, h: number, k: number) { W = w; H = h; cv.width = Math.round(w * k); cv.height = Math.round(h * k); gl.viewport(0, 0, cv.width, cv.height); },
    sheet: (c: HTMLCanvasElement) => load('sheet', 0, c),
    city(l: HTMLCanvasElement, s: HTMLCanvasElement, w: HTMLCanvasElement) { load('leaf', 1, l); load('sky', 2, s); load('win', 3, w); },
    planets(a: TexImageSource, b: TexImageSource) { load('p1', 4, a); load('p2', 5, b); },
    worlds(w: typeof worlds) { worlds = w; },
    clear,
    /** City lights lose focus, gather into the planet, and are redrawn as engraved lines. Draws over whatever is there. */
    dream(v: { blur: number; gather: number; back: number; second: number; lines: number }, lean: [number, number], fresh: boolean, rush = 0) {
      if (fresh) clear(); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(quad);
      const { blur, gather, back, second, lines } = v;
      set(dream, { gather, back, second, lines }, { p1: 4, p2: 5 }); if (gather < 1) lights(blur, gather, rush); gl.uniform2f(dream.u.lean, lean[0], lean[1]);
      for (const k of ['b1', 'b2', 'c1', 'c2'] as const) gl.uniform4fv(dream.u[k], worlds[k]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    /** The moon crosses the sun. `lit` takes all the light away at the end, down to plain black. */
    eclipse(x: number, y: number, r: number, off: number, dark: number, cor: number, lit: number, smear = 0) {
      clear(); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(quad);
      set(ecl, { off, dark, cor, lit, smear }); gl.uniform3f(ecl.u.sun, x, y, r); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    rip(p: number) {
      clear(); gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(quad); set(shade, { p }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(grid);
      for (const side of [-1, 1]) { set(curl, { p, side }, { tex: 0 }); gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_INT, 0); }
    },
    skyline(t: number, show: number, night: number, drift: number) {
      clear(); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(quad);
      set(city, { t, show, night, drift }, { leaf: 1, sky: 2, win: 3 }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
