import { evaluar, sugerirASA, fmtPct } from './riesgo.js';
import { montar, comprobar, nuevaReferencia, IDIOMAS_LOCALES } from './documento.js';
import { cargarClinica, guardarClinica, leerLogo, nuevoId } from './ajustes.js';
import * as api from './api.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const estado = { R: null, ASA: null, OCV: null, PROCS: [], clinica: cargarClinica(), ref: nuevaReferencia(), doc: 'anestesia', ia: null, html: null };

function toast(msg, tipo = '') {
  const t = $('#toast');
  t.textContent = msg;
  t.className = `toast is-on ${tipo}`;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (t.className = 'toast'), 4200);
}

// ---------------------------------------------------------------- datos
async function cargarDatos() {
  const get = (f) => fetch(`data/${f}`).then((r) => {
    if (!r.ok) throw new Error(f);
    return r.json();
  });
  const [R, ASA, OCV, P] = await Promise.all([get('riesgo-anestesico.json'), get('asa.json'), get('guia-ocv.json'), get('procedimientos.json')]);
  Object.assign(estado, { R, ASA, OCV, PROCS: P.procedimientos });
}

function leerFormulario() {
  const f = $('#form');
  const fd = new FormData(f);
  const d = Object.fromEntries(fd.entries());
  d.pruebasRechazadas = fd.getAll('pruebasRechazadas');
  d.fueraHorario = fd.has('fueraHorario');
  d.locorregional = fd.has('locorregional');
  d.bilingue = fd.has('bilingue');
  const a = parseInt(d.edadAnios || 0, 10), m = parseInt(d.edadMeses || 0, 10);
  d.edadMeses = d.edadAnios || d.edadMeses ? a * 12 + m : null;
  d.edadTexto = d.edadMeses == null ? '' : [a ? `${a} ${a === 1 ? 'año' : 'años'}` : '', m ? `${m} ${m === 1 ? 'mes' : 'meses'}` : ''].filter(Boolean).join(' y ') || '0 meses';
  d.duracionMin = parseInt(d.duracionMin, 10) || null;
  return d;
}

const procActual = (d) => estado.PROCS.find((p) => p.id === d.procId) || null;

// ---------------------------------------------------------------- render estático
function pintarLanding() {
  $('#principios').innerHTML = estado.OCV.principios.map((p) => `<li>${esc(p)}</li>`).join('');
  $('#minimos').innerHTML = estado.OCV.contenido_minimo.map((c) => `<li><h3>${esc(c.titulo)}</h3><p>${c.campos.map(esc).join(', ')}.</p></li>`).join('');
  $('#novale').innerHTML = estado.OCV.no_vale.map((n) => `<div class="nv"><h3>${esc(n.titulo)}</h3><p>${esc(n.detalle)}</p></div>`).join('');
  $('#asa-guia').innerHTML = Object.entries(estado.ASA.clases).map(([k, v]) => `<div class="asa-g"><b>ASA ${k}</b> <span>${esc(v.definicion)}</span><p>${v.ejemplos.map(esc).join(' · ')}</p></div>`).join('') + `<p class="fine">${esc(estado.ASA.sufijo_E)} Fuente: ${esc(estado.ASA.fuente)}</p>`;
}

function pintarProcedimientos() {
  const esp = $('[name=especie]:checked').value;
  const sel = $('#procId');
  const actual = sel.value;
  sel.innerHTML = estado.PROCS.filter((p) => p.especies.includes(esp)).map((p) => `<option value="${p.id}">${esc(p.nombre)}</option>`).join('') + '<option value="otro">Otro procedimiento…</option>';
  if ([...sel.options].some((o) => o.value === actual)) sel.value = actual;
}

function pintarVeterinarios() {
  const sel = $('#vetId');
  const actual = sel.value;
  const vs = estado.clinica.veterinarios;
  sel.innerHTML = vs.length ? vs.map((v) => `<option value="${v.id}">${esc(v.nombre)}${v.colegiado ? ` · n.º ${esc(v.colegiado)}` : ''}</option>`).join('') : '<option value="">Añade veterinarios en «Datos de la clínica»</option>';
  if (vs.some((v) => v.id === actual)) sel.value = actual;
}

// ---------------------------------------------------------------- render dinámico
function actualizar() {
  const d = leerFormulario();
  const proc = procActual(d);

  $('#proc-libre').hidden = d.procId !== 'otro';
  $('#rcp-lim').hidden = d.rcp !== 'limitada';
  $('#pruebas').disabled = d.analitica !== 'rechazada';

  // ASA sugerido
  const sug = sugerirASA({ ...d }, estado.ASA);
  $('#asa-sug').innerHTML = `<span>Clase mínima según lo que has marcado</span><b>ASA ${sug.clase}</b>${sug.motivos.length ? `<small>${sug.motivos.map(esc).join('<br>')}</small>` : '<small>Sin hallazgos que suban la clase. Revisa la exploración y el historial.</small>'}`;
  if (!actualizar._tocadoASA) {
    const r = $(`[name=asa][value="${sug.clase}"]`);
    if (r) { r.checked = true; d.asa = sug.clase; }
  }

  // Riesgo
  const riesgo = evaluar(d, estado.R);
  pintarRiesgo(riesgo, d);

  // Comprobación guía OCV
  const checks = comprobar(d, estado.clinica, proc);
  const dias = d.fechaPrevista ? Math.round((new Date(d.fechaPrevista) - new Date(new Date().toDateString())) / 864e5) : null;
  if (dias != null && dias < (estado.clinica.antelacionDias ?? 2) && d.programacion === 'programada') {
    checks.push({ titulo: 'Antelación', ok: false, falta: [`faltan ${Math.max(dias, 0)} días: envíalo hoy y guarda el justificante`] });
  }
  const ok = checks.filter((c) => c.ok).length;
  $('#checklist').innerHTML = `<div class="ck-head"><b>Guía colegial</b><span>${ok} de ${checks.length} apartados completos</span></div>
    <ul>${checks.map((c) => `<li class="${c.ok ? 'ok' : 'falta'}"><span>${esc(c.titulo)}</span>${c.ok ? '' : `<small>Falta: ${c.falta.map(esc).join(', ')}</small>`}</li>`).join('')}</ul>`;

  // Documento
  const lang = IDIOMAS_LOCALES.includes(d.idioma) ? d.idioma : 'es';
  estado.html = montar({ d, riesgo, proc, clinica: estado.clinica, ia: estado.ia, ref: estado.ref, lang });
  if (d.bilingue && lang !== 'es') {
    const es = montar({ d, riesgo, proc, clinica: estado.clinica, ia: estado.ia, ref: estado.ref, lang: 'es' });
    for (const k of Object.keys(es)) estado.html[k] += es[k];
  }
  const traducido = estado.ia?.html && estado.ia.idioma === d.idioma;
  if (traducido) for (const k of Object.keys(estado.html)) estado.html[k] = estado.ia.html[k] + (d.bilingue ? montar({ d, riesgo, proc, clinica: estado.clinica, ia: estado.ia, ref: estado.ref, lang: 'es' })[k] : '');
  $('#papel').innerHTML = estado.html[estado.doc];
  $('#papel').classList.toggle('ia-pend', !IDIOMAS_LOCALES.includes(d.idioma) && !traducido);
  estado.d = d; estado.riesgo = riesgo; estado.proc = proc;
}

function pintarRiesgo(r, d) {
  const el = $('#riesgo-card');
  if (!r) { el.innerHTML = '<p class="fine">Elige la clase ASA para ver el riesgo anestésico.</p>'; return; }
  el.dataset.nivel = r.nivel.replace(' ', '-');
  el.innerHTML = `
    <div class="rc-main">
      <div class="rc-asa"><span>ASA</span><b>${r.asa}</b></div>
      <div class="rc-num"><b>${fmtPct(r.pct)}</b><span>mortalidad anestésica de referencia · 1 de cada ${r.unoDe.toLocaleString('es-ES')}</span><small>IC 95 % ${fmtPct(r.ic95[0])}–${fmtPct(r.ic95[1])} · ${r.especie === 'perro' ? 'perros' : 'gatos'}, n = ${r.fuente.n.toLocaleString('es-ES')}</small></div>
      <div class="rc-nivel">Riesgo ${r.nivel}</div>
    </div>
    ${r.factores.length ? `<ul class="rc-f">${r.factores.map((f) => `<li><span>${esc(f.etiqueta)}</span><b>${fmtPct(f.pct)}</b></li>`).join('')}</ul><p class="fine">Mortalidad bruta de cada grupo en el estudio (global ${fmtPct(r.global)}). No se suman: el documento las muestra por separado.</p>` : ''}
    ${r.nota ? `<p class="fine aviso">${esc(r.nota)}</p>` : ''}
    ${r.sinAnalitica ? '<p class="fine aviso">Se añade la cláusula de renuncia a pruebas preanestésicas.</p>' : ''}`;
}

// ---------------------------------------------------------------- IA
async function revisarIA() {
  const btn = $('#btn-ia');
  const d = leerFormulario();
  if (!d.historial.trim() && IDIOMAS_LOCALES.includes(d.idioma)) {
    toast('Pega el historial o las analíticas en el paso 7 para que la IA tenga algo que revisar.', 'is-error');
    $('[name=historial]').closest('details').open = true;
    $('[name=historial]').focus();
    return;
  }
  btn.disabled = true;
  btn.textContent = 'Revisando…';
  try {
    const necesitaTraduccion = !IDIOMAS_LOCALES.includes(d.idioma);
    // Los datos del titular no salen del navegador: se sustituyen por marcadores y se reponen al volver.
    const PRIV = ['titularNombre', 'titularDni', 'titularDireccion', 'titularTelefono', 'titularEmail'];
    const dAnon = { ...d, historial: d.historial };
    PRIV.forEach((k, i) => { dAnon[k] = d[k] ? `⟦T${i}⟧` : ''; });
    const html_es = necesitaTraduccion ? montar({ d: dAnon, riesgo: estado.riesgo, proc: estado.proc, clinica: { ...estado.clinica, logo: '' }, ia: null, ref: estado.ref, lang: 'es' }) : null;
    const datosIA = Object.fromEntries(Object.entries(d).filter(([k]) => !PRIV.includes(k)));
    const ia = await api.generarConIA({ datos: datosIA, riesgo: estado.riesgo, procedimiento: estado.proc, referencia: estado.ref, idioma: d.idioma, html_es });
    if (ia.html && estado.clinica.logo) for (const k of Object.keys(ia.html)) ia.html[k] = ia.html[k].replace(/<div class="doc-logo-vacio">[\s\S]*?<\/div>/, `<img class="doc-logo" src="${estado.clinica.logo}" alt="">`);
    estado.ia = ia;
    $('#ia-res').hidden = false;
    $('#ia-res').innerHTML = `
      ${ia.demo ? '<p class="fine aviso">Modo demo: la IA está simulada y no se cobra nada.</p>' : `<p class="fine">Coste: ${(ia.coste_centimos / 100).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}</p>`}
      ${ia.asa_sugerido ? `<p><b>ASA propuesto: ${esc(ia.asa_sugerido)}</b> — ${esc(ia.justificacion_asa)}</p>` : ''}
      ${ia.hallazgos?.length ? `<p class="sub">Hallazgos del historial</p><ul>${ia.hallazgos.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${ia.riesgos_particulares?.length ? `<p class="sub">Riesgos particulares añadidos al documento</p><ul>${ia.riesgos_particulares.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${ia.omisiones?.length ? `<p class="sub">Te falta</p><ul>${ia.omisiones.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`;
    if (ia.html) for (const k of Object.keys(ia.html)) ia.html[k] = PRIV.reduce((h, campo, i) => h.split(`⟦T${i}⟧`).join(esc(d[campo])), ia.html[k]);
    ia.idioma = d.idioma;
    actualizar();
    refrescarSaldo();
  } catch (e) {
    toast(e.message, 'is-error');
    if (e.codigo === 'sin_saldo') location.hash = '#creditos';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Revisar con IA';
  }
}

async function refrescarSaldo() {
  const el = $('#saldo');
  if (api.modo === 'demo') { el.innerHTML = '<span>Modo demo: sin conexión a la plataforma.</span>'; return; }
  try {
    const s = await api.saldo();
    el.innerHTML = `<span>Tu saldo</span><b>${(s.saldo_centimos / 100).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}</b>`;
  } catch (e) {
    el.innerHTML = `<span>${esc(e.message)}</span>`;
  }
}

// ---------------------------------------------------------------- clínica
function abrirClinica() {
  const f = $('#form-clinica');
  const c = estado.clinica;
  for (const k of ['nombre', 'razonSocial', 'cif', 'telefono', 'direccion', 'email', 'web', 'pieLegal', 'antelacionDias']) f.elements[k].value = c[k] ?? '';
  f.elements.avisoAsistencia.checked = !!c.avisoAsistencia;
  estado.borrador = structuredClone(c);
  pintarLogo();
  pintarVets();
  $('#dlg-clinica').showModal();
}
function pintarLogo() {
  const l = estado.borrador.logo;
  $('#logo-prev').innerHTML = l ? `<img src="${l}" alt="Logo">` : 'Sin logo';
}
function pintarVets() {
  $('#vets').innerHTML = estado.borrador.veterinarios.map((v) => `<li><span>${esc(v.nombre)}</span><small>${esc([v.colegiado && 'n.º ' + v.colegiado, v.colegio].filter(Boolean).join(' · '))}</small><button type="button" class="x" data-del="${v.id}" aria-label="Quitar a ${esc(v.nombre)}">Quitar</button></li>`).join('') || '<li class="fine">Todavía no hay veterinarios.</li>';
}

// ---------------------------------------------------------------- imprimir
function imprimir() {
  actualizar();
  const out = $('#imprimir');
  out.innerHTML = estado.html.anestesia + estado.html.procedimiento + estado.html.economico;
  const titulo = document.title;
  const d = estado.d;
  document.title = `${estado.ref} ${d.nombreAnimal || ''}`.trim();
  window.print();
  document.title = titulo;
}

// ---------------------------------------------------------------- eventos
function enlazar() {
  const form = $('#form');
  form.addEventListener('input', (e) => {
    if (e.target.name === 'asa') actualizar._tocadoASA = true;
    if (e.target.name === 'especie') pintarProcedimientos();
    if (e.target.name === 'procId') {
      const p = estado.PROCS.find((x) => x.id === e.target.value);
      if (p) form.elements.categoria.value = p.categoria_anestesica;
    }
    if (e.target.name === 'idioma' || e.target.name === 'historial') estado.ia = null;
    else if (estado.ia?.html) { estado.ia.html = null; toast('Has cambiado datos después de traducir. Vuelve a pulsar «Revisar con IA» para traducir la versión nueva.'); }
    actualizar();
  });

  $$('.doc-tabs .tab').forEach((b) => b.addEventListener('click', () => {
    $$('.doc-tabs .tab').forEach((x) => { x.classList.toggle('is-active', x === b); x.setAttribute('aria-selected', x === b); });
    estado.doc = b.dataset.doc;
    $('#papel').innerHTML = estado.html[estado.doc];
  }));

  $('#btn-ia').addEventListener('click', revisarIA);
  $('#btn-imprimir').addEventListener('click', imprimir);
  $('#btn-nuevo').addEventListener('click', () => {
    if (!confirm('Se borrarán los datos del paciente y del titular. La clínica y los veterinarios se mantienen.')) return;
    $('#form').reset();
    actualizar._tocadoASA = false;
    estado.ref = nuevaReferencia();
    estado.ia = null;
    $('#ia-res').hidden = true;
    pintarProcedimientos();
    actualizar();
  });

  $('#btn-clinica').addEventListener('click', abrirClinica);
  $('#logo-file').addEventListener('change', async (e) => {
    try { estado.borrador.logo = await leerLogo(e.target.files[0]); pintarLogo(); }
    catch (err) { toast(err.message, 'is-error'); }
    e.target.value = '';
  });
  $('#logo-quitar').addEventListener('click', () => { estado.borrador.logo = ''; pintarLogo(); });
  $('#vet-add').addEventListener('click', () => {
    const n = $('#vet-nombre').value.trim();
    if (!n) { toast('Escribe el nombre del veterinario.', 'is-error'); return; }
    estado.borrador.veterinarios.push({ id: nuevoId(), nombre: n, colegiado: $('#vet-col').value.trim(), colegio: $('#vet-colegio').value.trim() });
    $('#vet-nombre').value = $('#vet-col').value = $('#vet-colegio').value = '';
    pintarVets();
  });
  $('#vets').addEventListener('click', (e) => {
    const id = e.target.dataset?.del;
    if (!id) return;
    estado.borrador.veterinarios = estado.borrador.veterinarios.filter((v) => v.id !== id);
    pintarVets();
  });
  $('#dlg-clinica').addEventListener('close', () => {
    if ($('#dlg-clinica').returnValue !== 'ok') return;
    const f = $('#form-clinica');
    const c = estado.borrador;
    for (const k of ['nombre', 'razonSocial', 'cif', 'telefono', 'direccion', 'email', 'web', 'pieLegal']) c[k] = f.elements[k].value.trim();
    c.antelacionDias = parseInt(f.elements.antelacionDias.value, 10) || 0;
    c.avisoAsistencia = f.elements.avisoAsistencia.checked;
    estado.clinica = c;
    const guardado = guardarClinica(c);
    toast(guardado ? 'Datos de la clínica guardados.' : 'No se han podido guardar: el logo es demasiado grande para este navegador.', guardado ? 'is-ok' : 'is-error');
    pintarVeterinarios();
    actualizar();
  });

  $$('[data-recarga]').forEach((b) => b.addEventListener('click', async () => {
    try { await api.recargar(Number(b.dataset.recarga)); } catch (e) { toast(e.message, 'is-error'); }
  }));

  const bar = $('#topbar');
  addEventListener('scroll', () => bar.classList.toggle('is-scrolled', scrollY > 30), { passive: true });
}

// ---------------------------------------------------------------- inicio
(async function iniciar() {
  try {
    await cargarDatos();
  } catch {
    toast('No se han podido cargar los datos. Abre la página con un servidor local (iniciar.bat).', 'is-error');
    return;
  }
  $('#modo').textContent = api.modo === 'demo' ? 'Modo demo · IA simulada' : 'Conectado a Wairua';
  if (new URLSearchParams(location.search).has('ok')) toast('Recarga completada. Tu saldo se actualiza en unos segundos.', 'is-ok');
  pintarLanding();
  pintarProcedimientos();
  pintarVeterinarios();
  const p = estado.PROCS.find((x) => x.id === $('#procId').value);
  if (p) $('#form').elements.categoria.value = p.categoria_anestesica;
  enlazar();
  actualizar();
  refrescarSaldo();
  if (!estado.clinica.nombre) setTimeout(() => toast('Empieza por «Datos de la clínica»: logo, CIF y veterinarios se guardan para los siguientes.'), 1200);
})();
