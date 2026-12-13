/* =====================================================================
   MI-PLATAFORMA · código común a todas las apps
   (conexión con Supabase, sesión, utilidades)
   ===================================================================== */
var SB_URL = 'https://thwnodheycyttxcxyrir.supabase.co';
var SB_KEY = 'sb_publishable_CjolwuDD1Nym7nFYH_ubmw_6vmoRrUP';
var TZ = 'Europe/Andorra';

/* ---------- Guardado en el móvil ---------- */
var LS = {
  get: function (k, d) { try { var v = localStorage.getItem('mp_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem('mp_' + k, JSON.stringify(v)); } catch (e) {} },
  del: function (k) { try { localStorage.removeItem('mp_' + k); } catch (e) {} }
};
function $(id) { return document.getElementById(id); }
function h(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function uuid() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  var b = new Uint8Array(16); crypto.getRandomValues(b);
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  var x = Array.prototype.map.call(b, function (n) { return (n + 256).toString(16).slice(1); }).join('');
  return x.slice(0, 8) + '-' + x.slice(8, 12) + '-' + x.slice(12, 16) + '-' + x.slice(16, 20) + '-' + x.slice(20);
}

/* ---------- Conexión con Supabase ---------- */
function rpc(fn, args) {
  var ctrl = window.AbortController ? new AbortController() : null;
  var t = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;
  return fetch(SB_URL + '/rest/v1/rpc/' + fn, {
    method: 'POST', cache: 'no-store', signal: ctrl ? ctrl.signal : undefined,
    headers: { 'Content-Type': 'application/json', 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY },
    body: JSON.stringify(args || {})
  }).then(function (res) {
    if (t) clearTimeout(t);
    return res.text().then(function (txt) {
      var body = null; try { body = txt ? JSON.parse(txt) : null; } catch (e) {}
      if (res.ok) return body;
      if (body && body.code === 'P0001') throw { tipo: 'negocio', codigo: body.message };
      if (res.status >= 500 || res.status === 408 || res.status === 429) throw { tipo: 'red' };
      throw { tipo: 'servidor', codigo: (body && body.message) || ('HTTP ' + res.status) };
    });
  }, function () {
    if (t) clearTimeout(t);
    throw { tipo: 'red' };
  });
}

var MENSAJES = {
  sesion_invalida: 'Tu sesión ha caducado. Vuelve a entrar.',
  pin_temporal: 'Antes tienes que elegir tu PIN.',
  pin_incorrecto: 'Usuario o PIN incorrectos.',
  bloqueado: 'Demasiados intentos. Espera 15 minutos.',
  pin_actual_incorrecto: 'El PIN actual no es correcto.',
  pin_formato: 'El PIN debe tener de 4 a 6 números.',
  pin_igual: 'El PIN nuevo tiene que ser distinto.',
  solo_admin: 'Solo un administrador puede hacer esto.',
  usuario_formato: 'Usuario: solo minúsculas, números, punto o guion (2 a 30).',
  usuario_existe: 'Ese usuario ya existe.',
  nombre_obligatorio: 'Falta el nombre.',
  no_quitarte_admin: 'No puedes quitarte a ti mismo el permiso de administrador.',
  no_encontrado: 'No se ha encontrado. Recarga la página.',
  ya_tiene_entrada: 'Ya hay una entrada abierta sin salida.',
  tramo_no_encontrado: 'No se encontró la entrada correspondiente.',
  lugar_no_encontrado: 'Ese lugar ya no existe.',
  salida_antes: 'La salida tiene que ser después de la entrada.',
  demasiado_largo: 'Un tramo no puede durar más de 24 horas.',
  futuro: 'No se puede fichar una hora que aún no ha llegado.',
  solapa: 'Se solapa con otro fichaje de esas horas.',
  hora_invalida: 'Falta la hora de entrada.',
  precio_invalido: 'El precio no es válido.',
  color_invalido: 'El color no es válido.',
  horario_invalido: 'Revisa las horas del horario.',
  rango_grande: 'Periodo demasiado largo.'
};
function textoError(e) {
  if (e && e.tipo === 'red') return 'Sin conexión. Inténtalo de nuevo cuando tengas internet.';
  return (e && MENSAJES[e.codigo]) || 'Error: ' + ((e && e.codigo) || 'desconocido');
}

/* ---------- Sesión compartida entre apps ---------- */
var SESION = LS.get('sesion', null);   // { token, id, usuario, nombre, apps, es_admin, pin_temporal }
function guardarSesion(s) { SESION = s; if (s) LS.set('sesion', s); else LS.del('sesion'); }
function cerrarSesion() {
  var t = SESION && SESION.token;
  guardarSesion(null);
  if (t) rpc('app_logout', { p_token: t }).catch(function () {});
}
// Para las apps: si no hay sesión válida, vuelve al inicio para entrar.
function exigirSesion(app) {
  if (!SESION || !SESION.token || SESION.pin_temporal || (app && (SESION.apps || []).indexOf(app) < 0)) {
    location.replace('index.html' + (app ? '?app=' + encodeURIComponent(app) : ''));
    return false;
  }
  return true;
}
function irAlInicio() { location.href = 'index.html'; }

/* ---------- Fechas (hora de Andorra) ---------- */
var DIAS_C = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
var DIAS_L = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
function fechaDe(ms) { return new Date(ms).toLocaleDateString('en-CA', { timeZone: TZ }); }       // 'AAAA-MM-DD'
function horaDe(ms) { return new Date(ms).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ }); }
function hoy() { return fechaDe(Date.now()); }
function fMas(f, n) { var d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function diaSem(f) { return (new Date(f + 'T12:00:00Z').getUTCDay() + 6) % 7; }                    // 0 = lunes
function lunesDe(f) { return fMas(f, -diaSem(f)); }
function mesDe(f) { return f.slice(0, 7); }
function mesMas(m, n) { var y = +m.slice(0, 4), mo = +m.slice(5, 7) - 1 + n; y += Math.floor(mo / 12); mo = ((mo % 12) + 12) % 12; return y + '-' + String(mo + 1).padStart(2, '0'); }
function diasDelMes(m) { return new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate(); }
function nombreMes(m) { var t = MESES[+m.slice(5, 7) - 1]; return t.charAt(0).toUpperCase() + t.slice(1) + ' ' + m.slice(0, 4); }
function fCorta(f) { return +f.slice(8, 10) + ' ' + MESES[+f.slice(5, 7) - 1].slice(0, 3); }
function fLarga(f) { return DIAS_L[diaSem(f)] + ' ' + +f.slice(8, 10) + ' de ' + MESES[+f.slice(5, 7) - 1]; }
// Instante (ms) de una fecha y hora locales de Andorra
function msLocal(f, hhmm) {
  var p = (hhmm || '00:00').split(':');
  var guess = Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10), +p[0], +p[1]);
  for (var i = 0; i < 2; i++) {
    var d = new Date(guess);
    var parts = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
      .formatToParts(d).reduce(function (o, x) { o[x.type] = x.value; return o; }, {});
    var asUTC = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute);
    guess += Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10), +p[0], +p[1]) - asUTC;
  }
  return guess;
}
function minDe(t) { if (!t) return 0; var p = t.split(':'); return +p[0] * 60 + +p[1]; }
// Duraciones
function hm(min) {                       // 125 → '2 h 05'
  min = Math.round(min || 0);
  var neg = min < 0; if (neg) min = -min;
  return (neg ? '−' : '') + Math.floor(min / 60) + ' h ' + String(min % 60).padStart(2, '0');
}
function hmCorto(min) {                  // 125 → '2:05'
  min = Math.round(min || 0);
  var neg = min < 0; if (neg) min = -min;
  return (neg ? '−' : '') + Math.floor(min / 60) + ':' + String(min % 60).padStart(2, '0');
}
function euros(n) { return (Math.round((n || 0) * 100) / 100).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'; }

/* ---------- Carga de librerías solo cuando hacen falta ---------- */
function cargarScript(url) {
  return new Promise(function (ok, ko) {
    if (document.querySelector('script[src="' + url + '"]')) return ok();
    var s = document.createElement('script'); s.src = url; s.onload = ok; s.onerror = ko; document.head.appendChild(s);
  });
}

/* ---------- Funcionar sin conexión ---------- */
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(function () {});
}
