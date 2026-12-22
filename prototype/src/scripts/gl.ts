// Two paper effects on one canvas: the curling rip, and leaf shadows that harden into a skyline.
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
  vec3 L=soft(leaf,uv+vec2(drift*.05,-t*.10)*vec2(1.,1.),u*.03);
  vec3 S=hard>.985?texture(sky,uv).rgb:soft(sky,uv,mix(u*.075,.8,hard));
  float k=smoothstep(.12,.72,t);vec3 m=mix(L,S,k);
  float w=mix(.5,.07,hard);vec3 a=smoothstep(.5-w,.5+w,m);
  float ghost=mix(.17,1.,smoothstep(.2,.95,t))*show;
  vec3 brown=vec3(.33,.21,.11);
  vec3 far=mix(vec3(.80,.50,.33),vec3(.15,.17,.26),night),mid=mix(vec3(.60,.34,.23),vec3(.10,.12,.19),night),near=mix(vec3(.27,.17,.14),vec3(.045,.06,.10),night);
  float g=(h2(q*1.3)-.5)*.04;
  vec4 c=vec4(0.);
  vec3 lod=soft(sky,uv+vec2(-.006,.010),u*.018);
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

export type Paper = ReturnType<typeof createPaper>;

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
  const curl = prog(CURL_V, CURL_F), shade = prog(FULL_V, SHADE_F), city = prog(FULL_V, CITY_F);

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
  const load = (name: string, unit: number, src: HTMLCanvasElement) => {
    tex[name] ??= gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex[name]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL);
  let W = 1, H = 1;
  const clear = () => { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); };
  const set = (o: { P: WebGLProgram; u: Record<string, WebGLUniformLocation> }, vals: Record<string, number>, units: Record<string, number> = {}) => {
    gl.useProgram(o.P); gl.uniform2f(o.u.R, W, H);
    for (const k in vals) gl.uniform1f(o.u[k], vals[k]);
    for (const k in units) gl.uniform1i(o.u[k], units[k]);
  };
  return {
    size(w: number, h: number, k: number) { W = w; H = h; cv.width = Math.round(w * k); cv.height = Math.round(h * k); gl.viewport(0, 0, cv.width, cv.height); },
    sheet: (c: HTMLCanvasElement) => load('sheet', 0, c),
    city(l: HTMLCanvasElement, s: HTMLCanvasElement, w: HTMLCanvasElement) { load('leaf', 1, l); load('sky', 2, s); load('win', 3, w); },
    clear,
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
