import { escena } from './luz.js';

// Datos del negocio. WhatsApp: indicativo y número, sin espacios (ej. 57300…). Vacío: WhatsApp deja elegir el contacto.
const NEGOCIO = { whatsapp: '', semana: [8, 18], sabado: [8, 13], festivos: ['01-01', '05-01', '07-20', '08-07', '12-08', '12-25'] };

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
if (/\.(netlify\.app|trescuadras\.com)$/.test(location.hostname)) document.documentElement.classList.add('sello');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/* Letras que se levantan */
for (const el of $$('[data-pliegue]')) {
  let n = 0; const texto = el.textContent.replace(/\s+/g, ' ').trim();
  const partir = nodo => { for (const h of [...nodo.childNodes]) {
    if (h.nodeType !== 3) { partir(h); continue }
    const f = document.createDocumentFragment();
    for (const p of h.data.split(/(\s+)/)) {
      if (!p.trim()) { p && f.append(' '); continue }
      const s = document.createElement('span'); s.className = 'pal';
      for (const l of p) { const i = document.createElement('i'); i.textContent = l; i.style.setProperty('--n', n++); s.append(i) }
      f.append(s);
    }
    h.replaceWith(f);
  } };
  const capa = document.createElement('span'); capa.setAttribute('aria-hidden', 'true'); capa.append(...el.childNodes); partir(capa);
  const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = texto; el.append(sr, capa);
  if (quieto) continue;
  el.classList.add('espera');
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { el.classList.replace('espera', 'sube'); o.disconnect() } }, { rootMargin: '0px 0px -12% 0px' }).observe(el);
}

/* Portada: arcada a contraluz; la luz sigue al cursor */
const angosta = () => innerWidth < 860, raton = { x: 0, y: 0 };
addEventListener('pointermove', e => { raton.x = e.clientX / innerWidth * 2 - 1; raton.y = 1 - e.clientY / innerHeight * 2 }, { passive: true });
const ARCADA = [
  { m: 0, p: [1.05, 1.0, 0], r: [.42, -.5, .16], s: 1.3 },
  { m: 1, p: [-1.62, .92, -.9], r: [.34, .5, -.1], s: 1.2 },
  { m: 0, p: [4.0, .62, -1.1], r: [.3, .75, -.24], s: 1.28 },
  { m: 2, p: [-4.1, 1.25, -4.6], r: [.2, .3, .16], s: 1.35, capa: -1 },
  { m: 0, p: [-7.4, .7, -6], r: [.4, .9, .24], s: 1.45, capa: -1 },
  { m: 1, p: [7.8, 2.1, -5], r: [.1, -.4, -.35], s: 1.4, capa: -1 },
  { m: 0, p: [-4.2, -.3, 4.1], r: [.25, .4, .5], s: 1.0, capa: 1 },
];
// Sin WebGL quedan imágenes fijas de la misma escena
const caida = (fn, s) => fn.catch(e => { console.warn('Escena 3D no disponible:', e); return null }).then(r => { if (!r) $(s).classList.add('sin3d'); return r });
caida(escena($('#escena'), { dientes: ARCADA, luz: [1.2, 1.6, -3.4], exten: .075, dens: 2.3, cam: 11.5, cuadro(e, t, dt, q) {
  const a = angosta(); e.zoom = a ? .6 : 1; const k = q ? 1 : 1 - Math.exp(-dt * 3.5), mx = q ? 0 : raton.x, my = q ? 0 : raton.y, sube = scrollY / innerHeight;
  const meta = a ? [q ? 0 : Math.sin(t * .35) * .9, 1.9, -2.6] : [1 + mx * 3.8 + (q ? 0 : Math.sin(t * .3) * .5), 1.5 + my * 1.5, -3.2];
  for (let i = 0; i < 3; i++) e.luz[i] += (meta[i] - e.luz[i]) * k;
  ARCADA.forEach((d, i) => {
    const prof = 1 + (d.capa ?? 0) * .7; const m = e.mover[i], g = e.girar[i];
    m[0] = (a ? -.45 : 0) - mx * .16 * prof; m[1] = (a ? .95 : 0) + sube * 2.6 * prof + (q ? 0 : Math.sin(t * .5 + i * 1.7) * .07);
    g[0] = sube * .35; g[1] = q ? 0 : Math.sin(t * .22 + i) * .1 + mx * .1; g[2] = q ? 0 : Math.sin(t * .31 + i * 2) * .025;
  });
  return !q;
} }), '.portada');

/* Laboratorio */
const LECTURA = ['La luz lo atraviesa de lado a lado. No hay cortes ni sombras: no hay nada que tratar.', 'La luz llega hasta la fisura y ahí se detiene. Un lado brilla y el otro queda a oscuras. En una radiografía suele pasar desapercibida.', 'La mancha oscura es una caries entre dos dientes, donde el espejo no llega. A tiempo, puede bastar con una resina.'];
const lab = $('.laboratorio'), mando = $('#lampara'), foco = { x: -.55, y: .12 }; let modo = 0, molar;
$$('[name=modo]').forEach(i => i.addEventListener('change', () => { modo = +i.value; lab.dataset.modo = modo; $('.lectura').textContent = LECTURA[modo]; if (modo) { foco.x = modo === 1 ? .62 : -.6; mando.value = foco.x * 100 } molar?.pedir() }));
$('.lectura').textContent = LECTURA[0]; $('[name=modo][value="0"]').checked = true;
mando.addEventListener('input', () => { foco.x = mando.value / 100; foco.y = .1; molar?.pedir() });
lab.addEventListener('pointermove', e => {
  if (e.target.closest('.lab-texto')) return; const r = lab.getBoundingClientRect(), a = angosta();
  const cx = a ? .5 : .7, cy = a ? .24 : .48, u = r.width * (a ? .4 : .27);
  foco.x = lim((e.clientX - r.left - r.width * cx) / u, -1, 1); foco.y = lim((r.height * cy - (e.clientY - r.top)) / (r.height * .4), -1, 1); mando.value = foco.x * 100; molar?.pedir();
});
const UNO = [{ m: 0, p: [0, 0, 0], r: [.3, -.38, 0], s: 1.5 }];
caida(escena($('#molar'), { dientes: UNO, luz: [-2, .5, -.6], foco: 1, exten: .24, dens: 1.15, cam: 11, cuadro(e, t, dt, q) {
  const a = angosta(), k = q ? 1 : 1 - Math.exp(-dt * 7), ancho = e.cam * e.tan * e.asp;
  const X = a ? 0 : ancho * .4, Y = a ? e.cam * e.tan * .62 : .3; e.zoom = a ? .47 : 1; e.mover[0][0] = X; e.mover[0][1] = Y; e.girar[0][1] = q ? 0 : Math.sin(t * .4) * .1;
  const meta = [X + foco.x * 2.75 * e.zoom, Y + (.45 + foco.y * 2) * e.zoom, -.9 * e.zoom];
  for (let i = 0; i < 3; i++) e.luz[i] += (meta[i] - e.luz[i]) * k; e.modo = modo; e.fuerza = 1.5; return !q;
} }), '.laboratorio').then(m => { molar = m; if (!m) mando.closest('.mando').hidden = true });

/* La lámpara se enciende al bajar */
const enc = $('.encender'), gig = $('.gigante');
function lamparaEnFoto() { // posición del bombillo en la foto (62 %, 47 %) tras recortarla con object-fit
  const w = innerWidth, h = $('.fijo').clientHeight, f = 1.5, iw = Math.max(w, h * f), ih = iw / f;
  enc.style.setProperty('--lx', (w - iw) * .62 + iw * .62 + 'px'); enc.style.setProperty('--ly', (h - ih) * .5 + ih * .47 + 'px');
}
function alBajar() {
  const r = enc.getBoundingClientRect(), p = lim((-r.top - innerHeight * .12) / (r.height - innerHeight * 1.45)); enc.style.setProperty('--p', quieto ? 1 : (p * p * (3 - 2 * p)).toFixed(4));
  let actual; for (const a of $$('.barra a')) { const s = $(a.hash).getBoundingClientRect(); if (s.top < innerHeight * .5 && s.bottom > innerHeight * .5) actual = a }
  $$('.barra a').forEach(a => a === actual ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
}
let marco = 0; addEventListener('scroll', () => { marco ||= requestAnimationFrame(() => { marco = 0; alBajar() }) }, { passive: true });
addEventListener('resize', () => { lamparaEnFoto(); alBajar() }); lamparaEnFoto(); alBajar();
$('footer').addEventListener('pointermove', e => gig.style.setProperty('--gx', e.clientX / innerWidth * 100 + '%'));

/* Primera visita */
const PASOS = [
  ['0', 'Conversamos', 'Qué te molesta, qué te da miedo y cuándo fue tu última cita. Todavía no hay instrumentos.', 'charla', '70% 50%', 'Odontóloga y paciente conversan sonrientes en el consultorio'],
  ['10', 'Radiografía, si hace falta', 'Solo la pedimos cuando la luz y el examen no alcanzan. Si traes una reciente, usamos esa.', 'radiografia', '22% 50%', 'Odontólogo acomoda el equipo de rayos X'],
  ['20', 'Diente por diente, a contraluz', 'Revisamos la boca completa y te mostramos en pantalla lo mismo que vemos nosotros.', 'espejo', '78% 50%', 'Odontóloga sostiene un espejo dental'],
  ['35', 'Sales con un plan', 'Qué es urgente, qué puede esperar y cuánto cuesta cada cosa. Te lo llevas por escrito.', 'paciente', '62% 50%', 'Paciente sonríe en el sillón dental'],
];
$('.pasos').innerHTML = PASOS.map(([m, t, d, f, o, alt]) => `<li><img src="img/${f}-900.webp" alt="${alt}" style="--o:${o}" loading="lazy"><time>${m}<small>min</small></time><h3>${t}</h3><p>${d}</p></li>`).join('');
$('.marcos').innerHTML = PASOS.map(([, , , f, o]) => `<img src="img/${f}.webp" alt="" style="--o:${o}" loading="lazy">`).join('');
const pasos = $$('.pasos li'), marcos = $$('.marcos img');
const verPaso = n => { pasos.forEach((p, i) => p.classList.toggle('ve', i === n)); marcos.forEach((m, i) => m.classList.toggle('ve', i <= n)) }; verPaso(0);
pasos.forEach((p, i) => new IntersectionObserver(([e]) => e.isIntersecting && verPaso(i), { rootMargin: '-48% 0px -48% 0px' }).observe(p));

/* Precios */
const TRATOS = [
  ['Limpieza', '45 minutos', '$120.000', 'Quitamos el sarro con ultrasonido y agua, pulimos y revisamos las encías. Recomendable cada seis meses.', 'agua', '50%', 'Boquilla de agua y aire del equipo dental'],
  ['Resina', '40 minutos por diente', 'desde $140.000', 'Retiramos la caries y reconstruimos el diente con resina de su mismo color.', 'revision', '40% 40%', 'Odontóloga con tapabocas atiende a un paciente'],
  ['Blanqueamiento', 'Una sesión de 60 minutos', '$480.000', 'Primero comprobamos que no haya caries ni fisuras. Si las hay, eso va antes.', 'paciente', '60% 40%', 'Paciente sonríe durante su cita'],
  ['Corona', 'Dos visitas', 'desde $900.000', 'Cubrimos un diente débil con cerámica hecha sobre un modelo de tu mordida.', 'modelo-manos', '50% 60%', 'Manos muestran un modelo dental de yeso'],
  ['Ortodoncia', 'De 12 a 24 meses', 'desde $190.000 al mes', 'Brackets o alineadores, con control mensual incluido en la cuota.', 'modelo', '60% 50%', 'Modelo de una dentadura sobre la mano'],
  ['Urgencia', 'El mismo día, en horario de atención', '$80.000', 'Dolor fuerte, un golpe o un diente roto. Escríbenos y te abrimos espacio.', 'panel', '60% 50%', 'Odontólogo prepara el equipo desde el panel de control'],
];
$('.lista').innerHTML = TRATOS.map(([n, t, c, d, f, o, alt], i) => `<article class="trato"><h3><button aria-expanded="false" aria-controls="hoja${i}"><span class="n">${n}</span><span class="t">${t}</span><span class="c">${c}</span><span class="m" aria-hidden="true"></span></button></h3><div class="hoja" id="hoja${i}"><div><div class="hoja-in"><img src="img/${f}.webp" srcset="img/${f}-900.webp 900w, img/${f}.webp 1800w" sizes="(max-width:860px) 92vw, 56vw" alt="${alt}" style="--o:${o}" loading="lazy"><div><p>${d}</p><a class="agendar" href="#cita" data-motivo="${n}">Pedir cita</a></div></div></div></div></article>`).join('');
const abrir = n => $$('.trato').forEach((a, i) => { const b = $('button', a), si = i === n && b.getAttribute('aria-expanded') === 'false'; b.setAttribute('aria-expanded', si); $('.hoja', a).classList.toggle('abre', si) });
$$('.trato button').forEach((b, i) => b.addEventListener('click', () => abrir(i))); abrir(0);

/* Horario y citas, siempre en hora de Colombia */
const bogota = () => new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Bogota' }));
const jornada = d => NEGOCIO.festivos.includes(`${String(d.getMonth() + 1).padStart(2, 0)}-${String(d.getDate()).padStart(2, 0)}`) || !d.getDay() ? null : d.getDay() === 6 ? NEGOCIO.sabado : NEGOCIO.semana;
const hora = h => `${h > 12 ? h - 12 : h}${h === 12 ? '\u00a0m.' : h < 12 ? '\u00a0a.\u00a0m.' : '\u00a0p.\u00a0m.'}`;
const DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const hoy = bogota(), mas = n => new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + n);
const libres = d => { const j = jornada(d); if (!j) return []; const mismo = d.toDateString() === hoy.toDateString(); return Array.from({ length: j[1] - j[0] }, (_, i) => j[0] + i).filter(h => h !== 12 && (!mismo || h > hoy.getHours() + 1)) };
{ const j = jornada(hoy), h = hoy.getHours(); $('.estado').textContent = j && h >= j[0] && h < j[1] ? `Abierto hasta ${j[1] === 13 ? 'la' : 'las'} ${hora(j[1])}` : (() => { let n = j && h < j[0] ? 0 : 1; while (!jornada(mas(n))) n++; return `Abrimos ${n === 0 ? 'hoy' : n === 1 ? 'mañana' : 'el ' + DIA[mas(n).getDay()]} a las 8 a. m.` })() }
const dias = []; for (let i = 0; dias.length < 6; i++) if (libres(mas(i)).length) dias.push(mas(i));
const op = (g, v, html, si) => `<label class="op"><input type="radio" name="${g}" value="${v}" ${si ? 'checked' : ''}><span>${html}</span></label>`;
$('#motivos').innerHTML = ['Primera visita', ...TRATOS.map(t => t[0])].map((m, i) => op('motivo', m, m, !i)).join('');
$('#dias').innerHTML = dias.map((d, i) => op('dia', i, `${DIA[d.getDay()].slice(0, 3)}<b>${d.getDate()}</b>${MES[d.getMonth()].slice(0, 3)}`, !i)).join('');
const form = $('.cita form'), val = n => form.elements[n].value;
function pintarHoras() { const antes = form.elements.hora ? val('hora') : '', l = libres(dias[+val('dia')]), s = l.includes(+antes) ? +antes : l[0]; $('#horas').innerHTML = l.map(h => op('hora', h, hora(h), h === s)).join('') }
const cuando = () => { const d = dias[+val('dia')]; return `el ${DIA[d.getDay()]} ${d.getDate()} de ${MES[d.getMonth()]} a ${+val('hora') === 13 ? 'la' : 'las'} ${hora(+val('hora'))}` };
const resumir = () => { $('.resumen-texto').textContent = `${val('motivo')}, ${cuando()}` };
pintarHoras(); resumir();
form.addEventListener('change', e => { if (e.target.name === 'dia') pintarHoras(); resumir() });
form.addEventListener('submit', e => { e.preventDefault(); const n = val('nombre').trim(); if (!n) return $('#nombre').focus(); window.open(`https://wa.me/${NEGOCIO.whatsapp}?text=${encodeURIComponent(`Hola, soy ${n}. Quiero una cita en Trasluz: ${val('motivo').toLowerCase()}, ${cuando()}`)}`, '_blank', 'noopener') });
$('.lista').addEventListener('click', e => { const a = e.target.closest('.agendar'); if (!a) return; $$('[name=motivo]').find(i => i.value === a.dataset.motivo).checked = true; resumir() });
