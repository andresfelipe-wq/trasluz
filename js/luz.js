// Dientes a contraluz en WebGL2, sin librerías.
// Mide el grosor real de cada diente (caras traseras menos delanteras) y atenúa la luz según lo que atraviesa.
const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n;
uniform mat4 VP; uniform mat3 R; uniform vec3 T; uniform float S;
out vec3 W,N,O;
void main(){ O=p*4.; vec3 w=R*(O*S)+T; W=w; N=R*n; gl_Position=VP*vec4(w,1.); }`;
const FS_GROSOR = `#version 300 es
precision highp float; in vec3 W; uniform vec3 C; out vec4 o;
void main(){ float d=distance(W,C); o=vec4(gl_FrontFacing?-d:d,0.,0.,1.); }`;
const FS_DIENTE = `#version 300 es
precision highp float; in vec3 W,N,O; out vec4 o;
uniform vec3 C,L; uniform sampler2D G; uniform vec2 res; uniform mat3 R; uniform vec3 T; uniform float S,modo,fuerza,exten,dens;
float h(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
float ruido(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
float grieta(vec3 q){ return .2+.16*(ruido(vec3(q.y*2.2,q.z*1.5,1.))-.5)+.05*(ruido(vec3(q.y*9.,q.z*6.,4.))-.5)-.16*(q.y-.5); }
void main(){
  vec3 n=normalize(N), v=normalize(C-W); float g=max(texture(G,gl_FragCoord.xy/res).r,0.)/S;
  vec3 m=W-v*g*S*.5, om=(transpose(R)*(m-T))/S, ol=(transpose(R)*(L-T))/S;
  float d=distance(om,ol);
  // la raíz es dentina: más opaca y más cálida que el esmalte de la corona
  float corona=smoothstep(-.25,.35,O.y);
  vec3 sig=mix(vec3(.62,1.35,3.1),vec3(.34,.78,1.9),corona);
  // cámara pulpar: sombra tenue en el centro
  float pulpa=exp(-pow(length(om*vec3(1.6,1.15,1.6)-vec3(0.,.25,0.)),2.)*2.2)*.5;
  float paso=1./(1.+d*d*exten);
  if(modo>.5&&modo<1.5){
    vec3 q=mix(om,O,.93); float c=grieta(O), lado=sign(ol.x-c), cruz=smoothstep(-.035,.035,(c-q.x)*lado), alto=smoothstep(-.75,.3,q.y);
    paso*=mix(1.,.10,cruz*alto);
  }
  vec3 t=exp(-sig*dens*(g*.62+pulpa))*paso;
  if(modo>1.5){
    vec3 k=vec3(-.72,.62,.12); vec3 vo=normalize(transpose(R)*v); vec3 pk=k-O; float lejos=length(pk-vo*dot(pk,vo));
    float mancha=smoothstep(.5,.06,lejos+.16*(ruido(O*5.)-.5)); t*=mix(vec3(1.),vec3(.13,.05,.02),mancha);
  }
  vec3 col=t*vec3(2.5,2.0,1.6)*fuerza;
  // contraluz en el borde y brillo húmedo del esmalte
  vec3 l=normalize(L-W); float nv=max(dot(n,v),0.);
  // relieve: las caras que miran a la luz reciben más
  col*=.42+.95*pow(max(dot(n,l)*.5+.5,0.),1.5);
  float borde=pow(1.-nv,3.2)*smoothstep(-.35,.8,dot(n,l));
  float cerca=1./(1.+dot(L-W,L-W)*.05);
  col+=vec3(1.,.55,.2)*borde*1.25*cerca*fuerza;
  float br=pow(max(dot(reflect(-v,n),normalize(l+vec3(0.,.5,.25))),0.),42.); col+=vec3(1.,.74,.42)*br*.8*cerca*fuerza*mix(.35,1.,corona);
  float br2=pow(max(dot(reflect(-v,n),normalize(vec3(-.5,.75,.45))),0.),90.); col+=vec3(1.,.8,.6)*br2*.12*corona;
  if(modo>.5&&modo<1.5){ float x=abs(O.x-grieta(O)); col*=1.-.85*smoothstep(.022,.004,x)*smoothstep(-.1,.25,O.y); }
  col*=.94+.12*ruido(O*vec3(3.,26.,3.));
  col+=vec3(.016,.006,.002);
  col=1.-exp(-col*1.35);
  o=vec4(col,1.);
}`;
const VQ = `#version 300 es
out vec2 u; void main(){ u=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(u*2.-1.,0.,1.); }`;
const FS_FONDO = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform vec2 L; uniform float asp,fuerza,foco;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
void main(){ vec2 d=(u-L)*vec2(asp,1.); float r=length(d);
  float a=exp(-r*r*2.1)*.62+exp(-r*1.5)*.3; vec3 c=mix(vec3(.030,.011,.004),vec3(.60,.30,.095),a*fuerza);
  c+=foco*vec3(1.,.62,.26)*(exp(-r*r*70.)*.75+exp(-r*9.)*.3);
  c+=(h(gl_FragCoord.xy)-.5)/110.; o=vec4(c,1.); }`;
const FS_BLUR = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D X; uniform vec2 dir;
void main(){ vec4 s=vec4(0.); float w=0.; for(int i=-10;i<=10;i++){ float f=float(i)/10., k=exp(-f*f*2.2); s+=texture(X,u+dir*f)*k; w+=k; } o=s/w; }`;
const FS_COPIA = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D X; void main(){ o=texture(X,u); }`;

let datos;
const cargar = () => datos ??= fetch('modelos/dientes.bin').then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer() });

export async function escena(lienzo, { dientes, luz, foco = 0, exten = .16, dens = 1, cam = 11, cuadro }) {
  const gl = lienzo.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  const bin = await cargar();
  const prog = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)) }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a) } return { p, u };
  };
  const pG = prog(VS, FS_GROSOR), pD = prog(VS, FS_DIENTE), pF = prog(VQ, FS_FONDO), pB = prog(VQ, FS_BLUR), pC = prog(VQ, FS_COPIA);
  const cab = new Uint32Array(bin, 0, 6), vacio = gl.createVertexArray(), mallas = []; let pos = 24;
  for (let i = 0; i < 3; i++) {
    const nv = cab[i * 2], ni = cab[i * 2 + 1], vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(bin, pos, nv * 10), gl.STATIC_DRAW); pos += nv * 10;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, true, 10, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 10, 6);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(bin, pos, ni * 2), gl.STATIC_DRAW); pos += ni * 2; mallas.push({ vao, ni });
  }
  const destino = (w, h, float, prof) => {
    const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, float ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, float ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); let r;
    if (prof) { r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r) }
    return { t, f, w, h, libre() { gl.deleteTexture(t); gl.deleteFramebuffer(f); r && gl.deleteRenderbuffer(r) } };
  };
  let W = 0, H = 0, asp = 1, D = [], calidad = Math.min(devicePixelRatio || 1, 1.75);
  function medir() {
    const w = Math.max(2, Math.round(lienzo.clientWidth * calidad)), h = Math.max(2, Math.round(lienzo.clientHeight * calidad)); if (w === W && h === H) return;
    lienzo.width = W = w; lienzo.height = H = h; asp = w / h; D.forEach(d => d.libre());
    const a = Math.max(2, w >> 2), b = Math.max(2, h >> 2); D = [destino(w, h, true), destino(a, b, true), destino(a, b, false, true), destino(a, b, false)];
  }
  const rot = ([x, y, z]) => { const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z); return new Float32Array([c * e, a * f + b * d * e, b * f - a * d * e, -c * f, a * e - b * d * f, b * e + a * d * f, d, -b * c, a * c]) };
  const tan = Math.tan(.3), C = [0, 0, cam];
  const vp = () => { const f = 1 / tan, n = 1, l = 60, k = (l + n) / (n - l), m = 2 * l * n / (n - l); return new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, k, -1, 0, 0, -k * cam + m, cam]) };
  const est = { luz: [...luz], modo: 0, fuerza: 1, zoom: 1, mover: dientes.map(() => [0, 0, 0]), girar: dientes.map(() => [0, 0, 0]), get asp() { return asp }, tan, cam };
  const usar = (pr, V, d, i) => { const u = pr.u, t = est.mover[i], r = est.girar[i]; gl.uniformMatrix4fv(u.VP, false, V); gl.uniformMatrix3fv(u.R, false, rot(d.r.map((v, k) => v + r[k]))); const z = est.zoom; gl.uniform3f(u.T, d.p[0] * z + t[0], d.p[1] * z + t[1], d.p[2] * z + t[2]); gl.uniform1f(u.S, d.s * z); u.C && gl.uniform3fv(u.C, C) };
  function capa(nivel, grosor, final) {
    const V = vp(), lista = dientes.map((d, i) => [d, i]).filter(([d]) => (d.capa ?? 0) === nivel); if (!lista.length) return false;
    gl.bindFramebuffer(gl.FRAMEBUFFER, grosor.f); gl.viewport(0, 0, grosor.w, grosor.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(pG.p);
    for (const [d, i] of lista) { usar(pG, V, d, i); gl.bindVertexArray(mallas[d.m].vao); gl.drawElements(gl.TRIANGLES, mallas[d.m].ni, gl.UNSIGNED_SHORT, 0) }
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, final?.f ?? null); const w = final?.w ?? W, h = final?.h ?? H; gl.viewport(0, 0, w, h);
    if (final) gl.clear(gl.COLOR_BUFFER_BIT); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    gl.useProgram(pD.p); const u = pD.u; gl.bindTexture(gl.TEXTURE_2D, grosor.t); gl.uniform2f(u.res, w, h); gl.uniform3fv(u.L, est.luz); gl.uniform1f(u.modo, est.modo); gl.uniform1f(u.fuerza, est.fuerza); gl.uniform1f(u.exten, exten); gl.uniform1f(u.dens, dens);
    for (const [d, i] of lista) { usar(pD, V, d, i); gl.bindVertexArray(mallas[d.m].vao); gl.drawElements(gl.TRIANGLES, mallas[d.m].ni, gl.UNSIGNED_SHORT, 0) }
    gl.disable(gl.DEPTH_TEST); return true;
  }
  const pleno = () => { gl.bindVertexArray(vacio); gl.drawArrays(gl.TRIANGLES, 0, 3) };
  function desenfocada(nivel, radio) {
    if (!capa(nivel, D[1], D[2])) return; gl.useProgram(pB.p);
    for (const [de, a, x, y] of [[D[2], D[3], radio / asp, 0], [D[3], D[2], 0, radio]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.viewport(0, 0, a.w, a.h); gl.bindTexture(gl.TEXTURE_2D, de.t); gl.uniform2f(pB.u.dir, x, y); pleno() }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(pC.p); gl.bindTexture(gl.TEXTURE_2D, D[2].t); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); pleno(); gl.disable(gl.BLEND);
  }
  function pintar() {
    medir(); const L = est.luz, z = (cam - L[2]) * tan;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.useProgram(pF.p); gl.uniform2f(pF.u.L, .5 + L[0] / z / asp / 2, .5 + L[1] / z / 2); gl.uniform1f(pF.u.asp, asp); gl.uniform1f(pF.u.fuerza, est.fuerza); gl.uniform1f(pF.u.foco, foco); pleno();
    desenfocada(-1, .02); capa(0, D[0], null); desenfocada(1, .035);
  }
  const quieto = matchMedia('(prefers-reduced-motion: reduce)'); let visible = false, pedido = 0, antes = 0, lento = 0, perdido = false;
  function paso(t) {
    pedido = 0; if (perdido) return; const dt = Math.min(t - antes, 100); antes = t; const sigue = cuadro(est, t / 1000, dt / 1000, quieto.matches); pintar();
    lento = dt > 34 && dt < 100 ? lento + 1 : Math.max(0, lento - 1); if (lento > 24 && calidad > .7) { calidad *= .78; lento = 0 }
    if (visible && (sigue || !quieto.matches)) pedido = requestAnimationFrame(paso);
  }
  const pedir = () => { if (!pedido && visible) pedido = requestAnimationFrame(paso) };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; pedir() }).observe(lienzo); new ResizeObserver(pedir).observe(lienzo);
  lienzo.addEventListener('webglcontextlost', () => { perdido = true; lienzo.classList.remove('lista'); lienzo.parentElement.classList.add('sin3d') });
  lienzo.classList.add('lista'); return { est, pedir };
}
