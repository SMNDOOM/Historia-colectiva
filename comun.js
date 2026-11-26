// Código compartido por el tablero (index.html) y la página de los estudiantes (aporte.html).
// Los aportes viajan por ntfy.sh: un servicio público y gratuito de mensajes, sin cuentas.
// Cada clase usa una "sala" (un nombre aleatorio difícil de adivinar). Los mensajes se borran solos en unas 12 horas.

const CATS = [
  { k: 'esc', name: 'Escenarios', one: 'Escenario', color: 'var(--yel)', hint: 'Un lugar de tu barrio, tu pueblo o tu casa. Ej.: la tienda de la esquina con la radio prendida.' },
  { k: 'per', name: 'Personajes', one: 'Personaje', color: 'var(--pink)', hint: 'Alguien como la gente que conoces. Ej.: una abuela que vende bollos de yuca.' },
  { k: 'sit', name: 'Situaciones', one: 'Situación cotidiana', color: 'var(--cyan)', hint: 'Algo que pasa todos los días donde vives. Ej.: se va la luz justo en la final del partido.' },
  { k: 'mus', name: 'Música', one: 'Música', color: 'var(--red)', hint: 'Artista y canción que te represente. Ej.: ChocQuibTown – De dónde vengo yo.' }
];
const MAX = 5;
const NTFY = 'https://ntfy.sh/';

function salaDeURL() {
  const s = new URLSearchParams(location.search).get('sala');
  return s && /^[A-Za-z0-9_-]{8,64}$/.test(s) ? s : null;
}

function nuevaSala() {
  const abc = 'abcdefghijkmnpqrstuvwxyz23456789';
  let s = 'historia-';
  const r = new Uint32Array(12);
  crypto.getRandomValues(r);
  for (const n of r) s += abc[n % abc.length];
  return s;
}

// Escucha todos los aportes de la sala (los anteriores y los nuevos, en vivo).
function escuchar(sala, onAporte, onEstado) {
  const vistos = new Set();
  const es = new EventSource(NTFY + sala + '/sse?since=all');
  es.onopen = () => onEstado && onEstado(true);
  es.onerror = () => onEstado && onEstado(false);
  es.onmessage = (e) => {
    let d, m;
    try { d = JSON.parse(e.data); } catch (_) { return; }
    if (!d || d.event !== 'message' || vistos.has(d.id)) return;
    vistos.add(d.id);
    try { m = JSON.parse(d.message); } catch (_) { return; }
    if (!m || typeof m.t !== 'string' || !CATS.some(c => c.k === m.k)) return;
    const t = m.t.trim().slice(0, 200);
    if (!t) return;
    onAporte({ id: d.id, time: d.time || 0, k: m.k, n: String(m.n || '').trim().slice(0, 40), t });
  };
  return () => es.close();
}

async function enviar(sala, aporte) {
  const r = await fetch(NTFY + sala, { method: 'POST', body: JSON.stringify(aporte) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
}

// Ordena por llegada y separa los 5 primeros de cada pieza.
function agrupar(aportes, ocultos) {
  const g = { esc: [], per: [], sit: [], mus: [] };
  const lista = aportes.filter(a => !ocultos.has(a.id)).sort((a, b) => a.time - b.time || (a.id < b.id ? -1 : 1));
  for (const a of lista) g[a.k].push(a);
  return g;
}

// Título con letras recortadas, estilo nota de rescate de fanzine.
function recortar(el) {
  const txt = el.textContent;
  el.setAttribute('aria-label', txt);
  el.textContent = '';
  let i = 0;
  for (const palabra of txt.split(' ')) {
    const w = document.createElement('span');
    w.className = 'palabra';
    w.setAttribute('aria-hidden', 'true');
    for (const ch of palabra) {
      const s = document.createElement('span');
      s.className = 'r r' + (i * 7 % 5);
      s.style.setProperty('--rot', ((i * 37 % 11) - 5) * 1.1 + 'deg');
      s.textContent = ch;
      w.append(s);
      i++;
    }
    el.append(w, ' ');
  }
}

function el(tag, cls, txt) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt != null) e.textContent = txt;
  return e;
}

// Botón de modo baja visión: queda guardado en el dispositivo de quien lo activa.
function modoBajaVision() {
  const KEY = 'historia-baja-vision';
  let on = false;
  try { on = localStorage.getItem(KEY) === '1'; } catch (_) {}
  const bar = document.createElement('div');
  bar.className = 'bv-bar';
  const b = document.createElement('button');
  b.type = 'button';
  const snd = document.createElement('button');
  snd.type = 'button';
  const sndTxt = () => { snd.textContent = Sfx.on ? 'Sonido: activado' : 'Sonido: apagado'; snd.setAttribute('aria-pressed', String(Sfx.on)); };
  snd.onclick = () => { Sfx.set(!Sfx.on); sndTxt(); Sfx.play('tic'); };
  sndTxt();
  bar.append(snd, b);
  document.body.prepend(bar);
  const aplicar = () => {
    document.documentElement.classList.toggle('bv', on);
    b.setAttribute('aria-pressed', String(on));
    b.textContent = on ? 'Modo baja visión: activado' : 'Activar modo baja visión';
  };
  b.onclick = () => { on = !on; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (_) {} aplicar(); };
  aplicar();
}
