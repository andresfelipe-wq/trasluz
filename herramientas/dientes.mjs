// Genera modelos/dientes.bin: molar, premolar y canino como campos de distancia pasados a malla.
// Uso: node herramientas/dientes.mjs
import { writeFileSync } from 'node:fs';
const { min, max, hypot, abs, sqrt, sin, cos } = Math;
const mezcla = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4 };
const resta = (a, b, k) => -mezcla(-a, b, k);
const elip = (x, y, z, a, b, c) => { const k = hypot(x / a, y / b, z / c), g = hypot(x / a / a, y / b / b, z / c / c); return g < 1e-6 ? -min(a, b, c) : k * (k - 1) / g };
const superelip = (x, y, z, a, b, c, n) => ((abs(x / a) ** n + abs(y / b) ** n + abs(z / c) ** n) ** (1 / n) - 1) * min(a, b, c);
const capsula = (x, y, z, A, B, r) => { const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], t = max(0, min(1, ((x - A[0]) * dx + (y - A[1]) * dy + (z - A[2]) * dz) / (dx * dx + dy * dy + dz * dz))); return hypot(x - A[0] - dx * t, y - A[1] - dy * t, z - A[2] - dz * t) - r };
// raíz: eje curvo hacia abajo, sección elíptica que se afina
function raiz(x, y, z, x0, z0, sx, sz, largo, rx, rz, curva) {
  const t = max(0, min(1, -y / largo)), cx = x0 + sx * t + curva * t * t * t, cz = z0 + sz * t, f = (1 - .72 * t ** 1.5);
  const a = rx * f, b = rz * f, dy = y > 0 ? y : y < -largo ? y + largo : 0;
  const k = hypot((x - cx) / a, (z - cz) / b, dy / a); return (k - 1) * min(a, b) * .8;
}
const molar = (x, y, z) => {
  let d = superelip(x, y - .5, z, 1.02, .66, .92, 2.9);
  for (const [a, b, h, r] of [[.5, .44, .93, .4], [-.46, .46, .9, .41], [.48, -.45, .99, .37], [-.47, -.44, .95, .38], [-.8, .05, .74, .27]]) d = mezcla(d, elip(x - a, y - h, z - b, r, r * 1.02, r), .2);
  d = resta(d, capsula(x, y, z, [-.62, 1.17, .02], [.62, 1.2, -.02], .1), .22);
  d = resta(d, capsula(x, y, z, [.02, 1.2, -.75], [-.04, 1.18, .8], .085), .2);
  d = resta(d, elip(x, y - 1.2, z, .3, .24, .27), .22);
  d = resta(d, capsula(x, y, z, [-.02, 1.05, 1.02], [-.02, .45, 1.04], .06), .16);
  d = resta(d, capsula(x, y, z, [.02, 1.05, -1.02], [.02, .5, -1.04], .06), .16);
  let r = elip(x, y + .12, z, .82, .5, .72);
  r = mezcla(r, raiz(x, y + .05, z, .44, 0, .2, 0, 1.95, .37, .6, -.42), .2);
  r = mezcla(r, raiz(x, y + .05, z, -.44, 0, -.3, 0, 1.8, .36, .56, -.16), .2);
  return mezcla(d, r, .1);
};
const premolar = (x, y, z) => {
  let d = superelip(x, y - .5, z, .7, .66, .82, 2.6);
  d = mezcla(d, elip(x, y - .97, z - .36, .4, .42, .36), .2);
  d = mezcla(d, elip(x, y - .82, z + .4, .36, .38, .33), .2);
  d = resta(d, capsula(x, y, z, [-.5, 1.16, -.06], [.5, 1.16, -.06], .1), .2);
  return mezcla(d, raiz(x, y, z, 0, 0, .06, 0, 2.15, .5, .62, -.22), .12);
};
const canino = (x, y, z) => {
  let d = elip(x, y - .5, z, .66, 1.12, .62);
  d = mezcla(d, elip(x + .02, y - 1.0, z - .1, .34, .62, .26), .25);
  d = resta(d, elip(x, y - .8, z + .72, .4, .75, .3), .2);
  return mezcla(d, raiz(x, y, z, 0, 0, -.05, -.1, 2.5, .5, .58, .26), .14);
};
// Redes de superficie
function malla(f, [x0, y0, z0], [x1, y1, z1], paso) {
  const n = [x1 - x0, y1 - y0, z1 - z0].map(v => Math.ceil(v / paso) + 1), [nx, ny, nz] = n, id = (i, j, k) => i + nx * (j + ny * k);
  const v = new Float32Array(nx * ny * nz), ref = new Int32Array(nx * ny * nz).fill(-1), P = [], T = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[id(i, j, k)] = f(x0 + i * paso, y0 + j * paso, z0 + k * paso);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let s = [0, 0, 0], c = 0; const e = (a, b) => v[id(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))];
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) {
      const p = e(a), q = e(a | b); if (p < 0 === q < 0) continue; const t = p / (p - q); c++;
      s[0] += (a & 1) + (b === 1 ? t : 0); s[1] += (a >> 1 & 1) + (b === 2 ? t : 0); s[2] += (a >> 2) + (b === 4 ? t : 0);
    }
    if (c) { ref[id(i, j, k)] = P.length; P.push([x0 + (i + s[0] / c) * paso, y0 + (j + s[1] / c) * paso, z0 + (k + s[2] / c) * paso]) }
  }
  const cara = (a, b, c, d, inv) => inv ? T.push(a, c, b, b, c, d) : T.push(a, b, c, b, d, c);
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = v[id(i, j, k)] < 0;
    if (o !== v[id(i + 1, j, k)] < 0) cara(ref[id(i, j - 1, k - 1)], ref[id(i, j, k - 1)], ref[id(i, j - 1, k)], ref[id(i, j, k)], !o);
    if (o !== v[id(i, j + 1, k)] < 0) cara(ref[id(i - 1, j, k - 1)], ref[id(i - 1, j, k)], ref[id(i, j, k - 1)], ref[id(i, j, k)], !o);
    if (o !== v[id(i, j, k + 1)] < 0) cara(ref[id(i - 1, j - 1, k)], ref[id(i, j - 1, k)], ref[id(i - 1, j, k)], ref[id(i, j, k)], !o);
  }
  const h = .012, N = P.map(([x, y, z]) => { const g = [f(x + h, y, z) - f(x - h, y, z), f(x, y + h, z) - f(x, y - h, z), f(x, y, z + h) - f(x, y, z - h)], l = hypot(...g) || 1; return g.map(q => q / l) });
  return { P, N, T };
}
const partes = [malla(molar, [-1.4, -2.3, -1.15], [1.4, 1.6, 1.15], .042), malla(premolar, [-1, -2.4, -1.1], [1, 1.6, 1.1], .046), malla(canino, [-1, -2.75, -1], [1, 1.85, 1], .046)];
// cabecera: por diente [vértices, índices]; vértice = 3×int16 posición (/8192) + 3×int8 normal + relleno (10 bytes)
const cab = new Uint32Array(partes.flatMap(p => [p.P.length, p.T.length])), trozos = [Buffer.from(cab.buffer)];
for (const { P, N, T } of partes) {
  if (P.length > 65535) throw Error('demasiados vértices');
  const b = Buffer.alloc(P.length * 10);
  P.forEach((p, i) => { for (let a = 0; a < 3; a++) { b.writeInt16LE(Math.round(p[a] * 8192), i * 10 + a * 2); b.writeInt8(Math.round(N[i][a] * 127), i * 10 + 6 + a) } });
  trozos.push(b, Buffer.from(new Uint16Array(T).buffer));
}
const todo = Buffer.concat(trozos); writeFileSync(new URL('../modelos/dientes.bin', import.meta.url), todo); console.log([...cab], (todo.length / 1024 | 0) + ' KB');
