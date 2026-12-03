import { evaluar, sugerirASA, fmtPct } from './riesgo.js';
import { montar, comprobar, nuevaReferencia, IDIOMAS_LOCALES } from './documento.js';
import { TEXTOS } from './textos-documento.js';
import { cargarClinica, guardarClinica, leerLogo, nuevoId } from './ajustes.js';
import * as api from './api.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const estado = { R: null, ASA: null, OCV: null, PROCS: [], clinica: cargarClinica(), ref: nuevaReferencia(), doc: 'anestesia', ia: null, html: null, idiomaTocado: false };

// ---------------------------------------------------------------- idioma de la interfaz
const ui = () => (document.documentElement.lang === 'en' ? 'en' : 'es');
const tx = (es, en) => (ui() === 'en' ? en : es);
const loc = () => (ui() === 'en' ? 'en-GB' : 'es-ES');
const eur = (c) => (c / 100).toLocaleString(loc(), { style: 'currency', currency: 'EUR' });
const pctUI = (n) => fmtPct(n, ui());

function aplicarIdiomaUI() {
  const en = ui() === 'en';
  $$('[data-en]').forEach((el) => {
    if (el.dataset.es == null) el.dataset.es = el.innerHTML;
    el.innerHTML = en ? el.dataset.en : el.dataset.es;
  });
  $$('[data-en-ph]').forEach((el) => {
    if (el.dataset.esPh == null) el.dataset.esPh = el.placeholder;
    el.placeholder = en ? el.dataset.enPh : el.dataset.esPh;
  });
  $$('[data-en-label]').forEach((el) => {
    if (el.dataset.esLabel == null) el.dataset.esLabel = el.getAttribute('aria-label');
    el.setAttribute('aria-label', en ? el.dataset.enLabel : el.dataset.esLabel);
  });
  document.title = tx('Wairua Consentimiento · Consentimientos informados veterinarios', 'Wairua Consent · Veterinary informed consent');
}

// ---------------------------------------------------------------- tema
function aplicarTema(tema) {
  document.documentElement.dataset.tema = tema;
  $('meta[name=theme-color]').content = tema === 'dia' ? '#ffffff' : '#05090f';
  try { localStorage.setItem('wc.tema', tema); } catch {}
}

function toast(msg, tipo = '') {
  const t = $('#toast');
  t.textContent = msg;
  t.className = `toast is-on ${tipo}`;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (t.className = 'toast'), 4600);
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
  const fd = new FormData($('#form'));
  const d = Object.fromEntries(fd.entries());
  // Pruebas preanestésicas: una fila por prueba con su estado y, si ya está hecha, la fecha.
  d.pruebas = [];
  for (const k of Object.keys(d)) {
    if (!k.startsWith('prueba_')) continue;
    const id = k.slice(7);
    const est = d[k];
    if (est) d.pruebas.push({ id, estado: est, fecha: d[`pruebaFecha_${id}`] || '', nombre: id === 'otra' ? (d.pruebaOtraNombre || '').trim() : '' });
  }
  for (const k of Object.keys(d)) if (k.startsWith('prueba_') || k.startsWith('pruebaFecha_')) delete d[k];
  delete d.pruebaOtraNombre;
  d.pruebasRechazadas = d.pruebas.filter((p) => p.estado === 'rechazada').map((p) => p.id);
  // Resumen global que siguen usando el cálculo de riesgo y la cláusula de renuncia.
  d.analitica = d.pruebasRechazadas.length ? 'rechazada' : d.pruebas.length ? 'hecha' : 'no_indicada';
  d.fueraHorario = fd.has('fueraHorario');
  d.locorregional = fd.has('locorregional');
  d.bilingue = fd.has('bilingue');
  const a = parseInt(d.edadA || 0, 10), m = parseInt(d.edadM || 0, 10);
  d.edadMeses = d.edadA || d.edadM ? a * 12 + m : null;
  d.duracionMin = parseInt(d.duracionMin, 10) || null;
  return d;
}

const procActual = (d) => estado.PROCS.find((p) => p.id === d.procId) || null;

// ---------------------------------------------------------------- render estático
function pintarLanding() {
  const en = ui() === 'en';
  const O = estado.OCV;
  $('#principios').innerHTML = (en ? O.principios_en : O.principios).map((p) => `<li>${esc(p)}</li>`).join('');
  $('#minimos').innerHTML = O.contenido_minimo.map((c) => `<li><h3>${esc(en ? c.titulo_en : c.titulo)}</h3><p>${(en ? c.campos_en : c.campos).map(esc).join(', ')}.</p></li>`).join('');
  $('#novale').innerHTML = O.no_vale.map((n) => `<div class="nv"><h3>${esc(en ? n.titulo_en : n.titulo)}</h3><p>${esc(en ? n.detalle_en : n.detalle)}</p></div>`).join('');
  $('#asa-guia').innerHTML = Object.entries(estado.ASA.clases).map(([k, v]) => `<div class="asa-g"><b>ASA ${k}</b> <span>${esc(en ? v.definicion_en : v.definicion)}</span><p>${(en ? v.ejemplos_en : v.ejemplos).map(esc).join(' · ')}</p></div>`).join('') + `<p class="fine">${esc(en ? estado.ASA.sufijo_E_en : estado.ASA.sufijo_E)} ${tx('Fuente', 'Source')}: ${esc(estado.ASA.fuente)}</p>`;
  pintarBibliografia();
  $('#modo').textContent = api.modo === 'demo' ? tx('Modo demo · IA simulada', 'Demo mode · simulated AI') : tx('Conectado a Wairua', 'Connected to Wairua');
}

function enlaceCita(cita, doi, directo) {
  const d = doi || (cita.match(/doi:\s*(10\.[^\s]+?)\.?$/i) || [])[1];
  const pmid = (cita.match(/PMID\s*(\d+)/) || [])[1];
  const url = directo || (d ? `https://doi.org/${d}` : pmid ? `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` : null);
  const etiqueta = directo ? tx('Abrir el documento', 'Open the document') : d ? 'DOI' : 'PubMed';
  const texto = esc(cita) + (doi && !cita.includes(doi) ? ` doi:${esc(doi)}` : '');
  return url ? `${texto} <a href="${esc(url)}" target="_blank" rel="noopener">${etiqueta}</a>` : texto;
}

function pintarBibliografia() {
  const en = ui() === 'en';
  const R = estado.R;
  const grupos = [
    [tx('Riesgo anestésico', 'Anaesthetic risk'), [[R.fuentes.perro.cita, R.fuentes.perro.doi, tx('Mortalidad por ASA y por factor en perros', 'Mortality by ASA and risk factor in dogs')], [R.fuentes.gato.cita, R.fuentes.gato.doi, tx('Mortalidad por ASA y por factor en gatos', 'Mortality by ASA and risk factor in cats')], [R.evaluacion_preanestesica.cita, R.evaluacion_preanestesica.doi, tx('Cláusula de renuncia a pruebas preanestésicas', 'Clause for declined pre-anaesthetic tests')]]],
    [tx('Clasificación ASA', 'ASA classification'), [[estado.ASA.fuente, null, tx('Ejemplos de cada clase y reglas de sugerencia', 'Examples of each class and suggestion rules')]]],
    [tx('Consentimiento informado: marco profesional', 'Informed consent: professional framework'), [[estado.OCV.fuente, null, tx('Contenido mínimo, principios y errores frecuentes', 'Minimum content, principles and common mistakes'), estado.OCV.url], [estado.OCV.base_legal, null, '']]],
  ];
  const porFuente = new Map();
  for (const p of estado.PROCS) for (const c of [...p.complicaciones, ...(p.eficacia || [])]) if (c.fuente) {
    if (!porFuente.has(c.fuente)) porFuente.set(c.fuente, new Set());
    porFuente.get(c.fuente).add(en ? p.nombre_en : p.nombre);
  }
  grupos.push([tx('Complicaciones de los procedimientos', 'Procedure complications'), [...porFuente].sort((a, b) => a[0].localeCompare(b[0])).map(([c, ps]) => [c, null, [...ps].join(' · ')])]);
  $('#biblio').innerHTML = grupos.map(([titulo, refs]) => `<div class="biblio-g"><h3>${titulo}</h3><ol>${refs.map(([c, doi, uso, url]) => `<li>${enlaceCita(c, doi, url)}${uso ? `<small>${esc(uso)}</small>` : ''}</li>`).join('')}</ol></div>`).join('');
}

// Búsqueda de procedimientos: sin tildes ni mayúsculas, por trozos de palabra y en cualquier orden.
const normal = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const textoBusqueda = (p) => (p._busca ||= normal([p.nombre, p.nombre_en, p.grupo, p.id.replace(/-/g, ' '), ...(p.alias || [])].join(' ')));

/** Devuelve los procedimientos que encajan con la búsqueda, los mejores primero. */
function buscarProcs(procs, consulta) {
  const palabras = normal(consulta).split(/[\s,;/]+/).filter(Boolean);
  if (!palabras.length) return procs;
  const puntuados = procs.map((p) => {
    const h = textoBusqueda(p);
    const nombre = normal(p.nombre);
    let aciertos = 0, extra = 0;
    for (const w of palabras) {
      if (!h.includes(w)) continue;
      aciertos++;
      if (new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(nombre)) extra += 2; // empieza una palabra del nombre
      else if (nombre.includes(w)) extra += 1;
    }
    return { p, aciertos, extra };
  }).filter((x) => x.aciertos);
  const max = Math.max(0, ...puntuados.map((x) => x.aciertos));
  // Si alguno tiene todas las palabras, solo esos; si no, los que más tengan.
  return puntuados.filter((x) => x.aciertos === (max === palabras.length ? palabras.length : max)).sort((a, b) => b.extra - a.extra).map((x) => x.p);
}

function pintarProcedimientos() {
  const esp = $('[name=especie]:checked').value;
  const sel = $('#procId');
  const actual = sel.value;
  const consulta = $('#proc-buscar').value.trim();
  const GRUPOS_EN = { 'Reproducción': 'Reproduction', 'Piel y oído': 'Skin and ear', 'Vías respiratorias': 'Airway', 'Traumatología y ortopedia': 'Orthopaedics', 'Abdomen': 'Abdomen', 'Boca': 'Mouth', 'Oncología y piel': 'Oncology and skin', 'Urología': 'Urology', 'Oído': 'Ear', 'Ojos': 'Eyes', 'Sedación y procedimientos': 'Sedation and procedures', 'Nutrición y digestivo': 'Nutrition and digestive', 'Endoscopia': 'Endoscopy', 'Terapia celular': 'Cell therapy', 'Otros': 'Other' };
  const deEspecie = estado.PROCS.filter((p) => p.especies.includes(esp));
  const hallados = buscarProcs(deEspecie, consulta);
  const n = $('#proc-n');
  n.textContent = consulta ? (hallados.length ? tx(`${hallados.length} de ${deEspecie.length}`, `${hallados.length} of ${deEspecie.length}`) : tx('ninguno', 'none')) : '';
  n.classList.toggle('cero', !!consulta && !hallados.length);
  if (consulta && !hallados.length) return false; // sin resultados: no se toca la lista ni lo elegido
  const op = (p) => `<option value="${p.id}">${esc(ui() === 'en' ? p.nombre_en : p.nombre)}</option>`;
  let html;
  if (consulta) {
    html = `<optgroup label="${esc(tx(`Resultados para «${consulta}»`, `Results for “${consulta}”`))}">${hallados.map(op).join('')}</optgroup>`;
  } else {
    const grupos = {};
    hallados.forEach((p) => (grupos[p.grupo || 'Otros'] ||= []).push(p));
    html = Object.entries(grupos).map(([g, ps]) => `<optgroup label="${esc(ui() === 'en' ? GRUPOS_EN[g] || g : g)}">${ps.map(op).join('')}</optgroup>`).join('');
  }
  sel.innerHTML = html + `<option value="otro">${tx('Otro procedimiento…', 'Other procedure…')}</option>`;
  if ([...sel.options].some((o) => o.value === actual) && (!consulta || hallados.some((p) => p.id === actual))) sel.value = actual;
  else if (hallados.length && consulta) sel.value = hallados[0].id;
  return sel.value !== actual;
}

function pintarVeterinarios() {
  const sel = $('#vetId');
  const actual = sel.value;
  const vs = estado.clinica.veterinarios;
  sel.innerHTML = vs.length ? vs.map((v) => `<option value="${v.id}">${esc(v.nombre)}${v.colegiado ? ` · ${tx('n.º', 'no.')} ${esc(v.colegiado)}` : ''}</option>`).join('') : `<option value="">${tx('Añade veterinarios en «Datos de la clínica»', 'Add veterinarians in “Practice details”')}</option>`;
  if (vs.some((v) => v.id === actual)) sel.value = actual;
}

const MOTIVOS = {
  soplo: (v) => tx(`Soplo grado ${v}/6`, `Grade ${v}/6 murmur`),
  deshidratacion: (v) => tx(`Deshidratación ${v}`, `${{ leve: 'Mild', moderada: 'Moderate', grave: 'Severe' }[v]} dehydration`),
  braquicefalo: () => tx('Raza braquicéfala', 'Brachycephalic breed'),
  condicion: (v) => tx(`Condición corporal: ${v}`, `Body condition: ${{ sobrepeso: 'overweight', obeso: 'obese', caquexico: 'cachectic' }[v] || v}`),
  pediatrico: () => tx('Menor de 12 semanas', 'Under 12 weeks'),
  hto: (v) => tx(`Hematocrito ${v} %`, `PCV ${v}%`),
};

// ---------------------------------------------------------------- render dinámico
function actualizar() {
  const d = leerFormulario();
  const proc = procActual(d);

  $('#proc-libre').hidden = d.procId !== 'otro';
  $('#rcp-lim').hidden = d.rcp !== 'limitada';
  $$('.prueba').forEach((fila) => {
    const est = fila.querySelector('select').value;
    fila.dataset.estado = est;
    fila.querySelector('.prueba-f').hidden = est !== 'hecha' && est !== 'previa';
  });
  const nP = (...es) => d.pruebas.filter((p) => es.includes(p.estado)).length;
  const cuenta = (n, es1, esN, en) => n && tx(`${n} ${n === 1 ? es1 : esN}`, `${n} ${en}`);
  $('#pruebas-resumen').textContent = d.pruebas.length
    ? [cuenta(nP('hecha', 'previa'), 'hecha', 'hechas', 'done'), cuenta(nP('pendiente'), 'pendiente', 'pendientes', 'pending'), cuenta(nP('rechazada'), 'rechazada', 'rechazadas', 'declined') && `${cuenta(nP('rechazada'), 'rechazada', 'rechazadas', 'declined')}: ${tx('se añade la cláusula de renuncia', 'the waiver clause is added')}`].filter(Boolean).join(' · ')
    : tx('Ninguna marcada: el documento dirá que no se consideran necesarias pruebas adicionales.', 'None marked: the document will say no further tests are considered necessary.');

  // ASA sugerido
  const sug = sugerirASA({ ...d }, estado.ASA);
  $('#asa-sug').innerHTML = `<span>${tx('Clase mínima según lo que has marcado', 'Minimum class from what you entered')}</span><b>ASA ${sug.clase}</b>${sug.motivos.length ? `<small>${sug.motivos.map((m) => `${esc(MOTIVOS[m.tipo](m.valor))} → ASA ${m.clase}`).join('<br>')}</small>` : `<small>${tx('Sin hallazgos que suban la clase. Revisa la exploración y el historial.', 'Nothing entered raises the class. Check the examination and history.')}</small>`}`;
  // La casilla sigue a la sugerencia cada vez que esta cambia; el veterinario puede corregirla después.
  if (sug.clase !== estado.ultimaSug) {
    const previa = d.asa;
    const r = $(`[name=asa][value="${sug.clase}"]`);
    if (r) { r.checked = true; d.asa = sug.clase; }
    if (estado.ultimaSug && previa && previa !== sug.clase) toast(tx(`ASA actualizado a ${sug.clase} por el cambio que has hecho. Puedes corregirlo si no estás de acuerdo.`, `ASA updated to ${sug.clase} after your change. You can correct it if you disagree.`));
    estado.ultimaSug = sug.clase;
  }
  const manual = d.asa && d.asa !== sug.clase;
  $('.asa-pick legend').innerHTML = manual
    ? tx(`Clase ASA que asignas <em class="asa-manual">(has elegido ${d.asa}; la sugerida es ${sug.clase})</em>`, `ASA class you assign <em class="asa-manual">(you chose ${d.asa}; suggested ${sug.clase})</em>`)
    : tx('Clase ASA que asignas', 'ASA class you assign');

  // Riesgo
  const riesgo = evaluar(d, estado.R);
  pintarRiesgo(riesgo);

  // Comprobación guía OCV
  const checks = comprobar(d, estado.clinica, proc, ui());
  const dias = d.fechaPrevista ? Math.round((new Date(d.fechaPrevista) - new Date(new Date().toDateString())) / 864e5) : null;
  if (dias != null && dias < (estado.clinica.antelacionDias ?? 2) && d.programacion === 'programada') {
    const n = Math.max(dias, 0);
    checks.push({ titulo: tx('Antelación', 'Advance notice'), ok: false, falta: [tx(`faltan ${n} días: envíalo hoy y guarda el justificante`, `${n} days to go: send it today and keep proof`)] });
  }
  const ok = checks.filter((c) => c.ok).length;
  $('#checklist').innerHTML = `<div class="ck-head"><b><a href="${esc(estado.OCV.url)}" target="_blank" rel="noopener" title="${tx('Abrir la guía colegial (PDF)', 'Open the OCV guide (PDF)')}">${tx('Guía colegial', 'OCV guide')}</a></b><span>${tx(`${ok} de ${checks.length} apartados completos`, `${ok} of ${checks.length} sections complete`)}</span></div>
    <ul>${checks.map((c) => `<li class="${c.ok ? 'ok' : 'falta'}"><span>${esc(c.titulo)}</span>${c.ok ? '' : `<small>${tx('Falta', 'Missing')}: ${c.falta.map(esc).join(', ')}</small>`}</li>`).join('')}</ul>`;

  // Documento
  const lang = IDIOMAS_LOCALES.includes(d.idioma) ? d.idioma : 'es';
  const traducido = !!(estado.ia?.html && estado.ia.idioma === d.idioma);
  const base = montar({ d, riesgo, proc, clinica: estado.clinica, ia: estado.ia, ref: estado.ref, lang });
  const es = d.bilingue && d.idioma !== 'es' ? montar({ d, riesgo, proc, clinica: estado.clinica, ia: estado.ia, ref: estado.ref, lang: 'es' }) : null;
  estado.html = {};
  for (const k of Object.keys(base)) estado.html[k] = (traducido ? estado.ia.html[k] : base[k]) + (es ? es[k] : '');
  $('#papel').innerHTML = estado.html[estado.doc];

  // Aviso de idioma
  const aviso = $('#aviso-idioma');
  if (d.idioma === 'es' || traducido) aviso.hidden = true;
  else {
    aviso.hidden = false;
    aviso.textContent = d.idioma === 'eu'
      ? tx('El euskera lo traduce la IA. Pulsa «Revisar con IA»; mientras tanto ves la versión en español.', 'Basque is translated by the AI. Press “Review with AI”; until then you see the Spanish version.')
      : tx('La plantilla ya está traducida. La ficha del procedimiento y el texto que escribes siguen en español: tradúcelos con «Revisar con IA» o revísalos antes de imprimir.', 'The template is already translated. The procedure sheet and anything you type stay in Spanish: translate them with “Review with AI” or check them before printing.');
  }
  Object.assign(estado, { d, riesgo, proc });
}

function pintarRiesgo(r) {
  const el = $('#riesgo-card');
  if (!r) { el.innerHTML = `<p class="fine">${tx('Elige la clase ASA para ver el riesgo anestésico.', 'Choose the ASA class to see the anaesthetic risk.')}</p>`; return; }
  const T = TEXTOS[ui()];
  el.dataset.nivel = r.nivel.replace(' ', '-');
  const especie = r.especie === 'perro' ? tx('perros', 'dogs') : tx('gatos', 'cats');
  el.innerHTML = `
    <div class="rc-main">
      <div class="rc-asa"><span>ASA</span><b>${r.asa}</b></div>
      <div class="rc-num"><b>${pctUI(r.pct)}</b><span>${tx('mortalidad anestésica de referencia', 'reference anaesthetic mortality')} · ${tx('1 de cada', '1 in')} ${r.unoDe.toLocaleString(loc())}</span><small>${tx('IC 95 %', '95% CI')} ${pctUI(r.ic95[0])}–${pctUI(r.ic95[1])} · ${especie}, n = ${r.fuente.n.toLocaleString(loc())}</small></div>
      <div class="rc-nivel">${tx('Riesgo', 'Risk')} ${T.niveles[r.nivel]}</div>
    </div>
    ${r.factores.length ? `<ul class="rc-f">${r.factores.map((f) => `<li><span>${esc(T.factores[f.grupo]?.[f.valor] || f.etiqueta)}</span><b>${pctUI(f.pct)}</b></li>`).join('')}</ul><p class="fine">${tx(`Mortalidad bruta de cada grupo en el estudio (global ${pctUI(r.global)}). No se suman: el documento las muestra por separado.`, `Crude mortality of each group in the study (overall ${pctUI(r.global)}). They are not added up: the document lists them separately.`)}</p>` : ''}
    ${r.nota ? `<p class="fine aviso">${esc(tx(r.nota, 'The article reports 33.33% in the text and 26.56% in Table 2 for ASA V cats. The text figure is shown because it has a confidence interval.'))}</p>` : ''}
    ${r.sinAnalitica ? `<p class="fine aviso">${tx('Se añade la cláusula de renuncia a pruebas preanestésicas.', 'The clause for declined pre-anaesthetic tests is added.')}</p>` : ''}`;
}

// ---------------------------------------------------------------- IA
const PRIV = ['titularNombre', 'titularDni', 'titularDireccion', 'titularTelefono', 'titularEmail'];

async function revisarIA() {
  const btn = $('#btn-ia');
  const d = leerFormulario();
  const necesitaTraduccion = d.idioma !== 'es';
  if (!d.historial.trim() && !necesitaTraduccion) {
    toast(tx('Pega el historial o las analíticas en el paso 7 para que la IA tenga algo que revisar.', 'Paste the history or lab results in step 7 so the AI has something to review.'), 'is-error');
    $('[name=historial]').closest('details').open = true;
    $('[name=historial]').focus();
    return;
  }
  btn.disabled = true;
  btn.textContent = tx('Revisando…', 'Reviewing…');
  try {
    // Los datos del titular no salen del navegador: se sustituyen por marcadores y se reponen al volver.
    const dAnon = { ...d };
    PRIV.forEach((k, i) => { dAnon[k] = d[k] ? `⟦T${i}⟧` : ''; });
    const html_es = necesitaTraduccion ? montar({ d: dAnon, riesgo: estado.riesgo, proc: estado.proc, clinica: { ...estado.clinica, logo: '' }, ia: null, ref: estado.ref, lang: 'es' }) : null;
    const datosIA = Object.fromEntries(Object.entries(d).filter(([k]) => !PRIV.includes(k)));
    const ia = await api.generarConIA({ datos: datosIA, riesgo: estado.riesgo, procedimiento: estado.proc, referencia: estado.ref, idioma: d.idioma, html_es });
    if (ia.html) {
      for (const k of Object.keys(ia.html)) {
        let h = PRIV.reduce((acc, campo, i) => acc.split(`⟦T${i}⟧`).join(esc(d[campo])), ia.html[k]);
        if (estado.clinica.logo) h = h.replace(/<div class="doc-logo-vacio">[\s\S]*?<\/div>/, `<img class="doc-logo" src="${estado.clinica.logo}" alt="">`);
        ia.html[k] = h;
      }
    }
    ia.idioma = d.idioma;
    estado.ia = ia;
    $('#ia-res').hidden = false;
    $('#ia-res').innerHTML = `
      ${ia.demo ? `<p class="fine aviso">${tx('Modo demo: la IA está simulada y no se cobra nada.', 'Demo mode: the AI is simulated and nothing is charged.')}</p>` : `<p class="fine">${tx('Coste', 'Cost')}: ${eur(ia.coste_centimos)}</p>`}
      ${ia.asa_sugerido ? `<p><b>${tx('ASA propuesto', 'Suggested ASA')}: ${esc(ia.asa_sugerido)}</b> — ${esc(ia.justificacion_asa)}</p>` : ''}
      ${ia.hallazgos?.length ? `<p class="sub">${tx('Hallazgos del historial', 'Findings in the history')}</p><ul>${ia.hallazgos.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${ia.riesgos_particulares?.length ? `<p class="sub">${tx('Riesgos particulares añadidos al documento', 'Particular risks added to the document')}</p><ul>${ia.riesgos_particulares.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${ia.omisiones?.length ? `<p class="sub">${tx('Te falta', 'Still missing')}</p><ul>${ia.omisiones.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`;
    actualizar();
    refrescarSaldo();
  } catch (e) {
    toast(e.message, 'is-error');
    if (e.codigo === 'sin_saldo') location.hash = '#creditos';
  } finally {
    btn.disabled = false;
    btn.textContent = tx('Revisar con IA', 'Review with AI');
  }
}

async function refrescarSaldo() {
  const el = $('#saldo');
  if (api.modo === 'demo') { el.innerHTML = `<span>${tx('Modo demo: sin conexión a la plataforma.', 'Demo mode: not connected to the platform.')}</span>`; return; }
  try {
    const s = await api.saldo();
    el.innerHTML = `<span>${tx('Tu saldo', 'Your balance')}</span><b>${eur(s.saldo_centimos)}</b>`;
  } catch (e) {
    el.innerHTML = `<span>${esc(e.message)}</span>`;
  }
}

// ---------------------------------------------------------------- clínica
const CAMPOS_CLINICA = ['nombre', 'razonSocial', 'cif', 'telefono', 'direccion', 'email', 'web', 'pieLegal', 'antelacionDias'];

function abrirClinica() {
  const f = $('#form-clinica');
  const c = estado.clinica;
  for (const k of CAMPOS_CLINICA) f.elements[k].value = c[k] ?? '';
  f.elements.avisoAsistencia.checked = !!c.avisoAsistencia;
  estado.borrador = structuredClone(c);
  pintarLogo();
  pintarVets();
  $('#dlg-clinica').showModal();
}
function pintarLogo() {
  const l = estado.borrador?.logo;
  $('#logo-prev').innerHTML = l ? `<img src="${l}" alt="Logo">` : tx('Sin logo', 'No logo');
}
function pintarVets() {
  $('#vets').innerHTML = estado.borrador.veterinarios.map((v) => `<li><span>${esc(v.nombre)}</span><small>${esc([v.colegiado && tx('n.º ', 'no. ') + v.colegiado, v.colegio].filter(Boolean).join(' · '))}</small><button type="button" class="x" data-del="${v.id}" aria-label="${tx('Quitar a', 'Remove')} ${esc(v.nombre)}">${tx('Quitar', 'Remove')}</button></li>`).join('') || `<li class="fine">${tx('Todavía no hay veterinarios.', 'No veterinarians yet.')}</li>`;
}

// ---------------------------------------------------------------- imprimir
function imprimir() {
  actualizar();
  $('#imprimir').innerHTML = estado.html.anestesia + estado.html.procedimiento + estado.html.economico;
  const titulo = document.title;
  document.title = `${estado.ref} ${estado.d.nombreAnimal || ''}`.trim();
  window.print();
  document.title = titulo;
}

// ---------------------------------------------------------------- eventos
function cambiarIdiomaUI() {
  const nuevo = ui() === 'en' ? 'es' : 'en';
  document.documentElement.lang = nuevo;
  try { localStorage.setItem('wc.ui', nuevo); } catch {}
  if (!estado.idiomaTocado) $('#idioma').value = nuevo;
  aplicarIdiomaUI();
  pintarLanding();
  pintarProcedimientos();
  pintarVeterinarios();
  if (estado.borrador) { pintarLogo(); pintarVets(); }
  actualizar();
  refrescarSaldo();
}

function enlazar() {
  const form = $('#form');
  form.addEventListener('input', (e) => {
    const n = e.target.name;
    if (n === 'especie') pintarProcedimientos();
    if (n === 'idioma') estado.idiomaTocado = true;
    if (n === 'procId') {
      const p = estado.PROCS.find((x) => x.id === e.target.value);
      if (p) form.elements.categoria.value = p.categoria_anestesica;
    }
    if (n === 'idioma' || n === 'historial') estado.ia = null;
    else if (estado.ia?.html) {
      estado.ia.html = null;
      toast(tx('Has cambiado datos después de traducir. Vuelve a pulsar «Revisar con IA» para traducir la versión nueva.', 'You changed details after translating. Press “Review with AI” again to translate the new version.'));
    }
    actualizar();
  });

  // Buscador de procedimientos: filtra el desplegable y elige el primer resultado.
  const buscar = $('#proc-buscar');
  const elegido = () => $('#procId').dispatchEvent(new Event('input', { bubbles: true }));
  buscar.addEventListener('input', (e) => {
    e.stopPropagation(); // escribir en el buscador no es cambiar datos del consentimiento
    if (pintarProcedimientos()) elegido();
  });
  buscar.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); $('#procId').focus(); }
    if (e.key === 'Escape' && buscar.value) { e.preventDefault(); buscar.value = ''; pintarProcedimientos(); }
  });

  $$('.doc-tabs .tab').forEach((b) => b.addEventListener('click', () => {
    $$('.doc-tabs .tab').forEach((x) => { x.classList.toggle('is-active', x === b); x.setAttribute('aria-selected', x === b); });
    estado.doc = b.dataset.doc;
    $('#papel').innerHTML = estado.html[estado.doc];
  }));

  $('#btn-ia').addEventListener('click', revisarIA);
  $('#btn-imprimir').addEventListener('click', imprimir);
  $('#btn-nuevo').addEventListener('click', () => {
    if (!confirm(tx('Se borrarán los datos del paciente y del titular. La clínica y los veterinarios se mantienen.', 'Patient and owner details will be cleared. Practice and veterinarian details are kept.'))) return;
    $('#form').reset();
    if (!estado.idiomaTocado) $('#idioma').value = ui();
    estado.ultimaSug = null;
    estado.ref = nuevaReferencia();
    estado.ia = null;
    $('#ia-res').hidden = true;
    pintarProcedimientos();
    actualizar();
  });

  $('#btn-tema').addEventListener('click', () => aplicarTema(document.documentElement.dataset.tema === 'dia' ? 'noche' : 'dia'));
  $('#btn-ui').addEventListener('click', cambiarIdiomaUI);

  $('#btn-clinica').addEventListener('click', abrirClinica);
  $('#logo-file').addEventListener('change', async (e) => {
    try { estado.borrador.logo = await leerLogo(e.target.files[0]); pintarLogo(); }
    catch (err) { toast(err.message, 'is-error'); }
    e.target.value = '';
  });
  $('#logo-quitar').addEventListener('click', () => { estado.borrador.logo = ''; pintarLogo(); });
  $('#vet-add').addEventListener('click', () => {
    const n = $('#vet-nombre').value.trim();
    if (!n) { toast(tx('Escribe el nombre del veterinario.', 'Enter the veterinarian’s name.'), 'is-error'); return; }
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
    for (const k of CAMPOS_CLINICA) if (k !== 'antelacionDias') c[k] = f.elements[k].value.trim();
    c.antelacionDias = parseInt(f.elements.antelacionDias.value, 10) || 0;
    c.avisoAsistencia = f.elements.avisoAsistencia.checked;
    estado.clinica = c;
    const guardado = guardarClinica(c);
    toast(guardado ? tx('Datos de la clínica guardados.', 'Practice details saved.') : tx('No se han podido guardar: el logo es demasiado grande para este navegador.', 'Could not save: the logo is too large for this browser.'), guardado ? 'is-ok' : 'is-error');
    pintarVeterinarios();
    actualizar();
  });

  $$('[data-recarga]').forEach((b) => b.addEventListener('click', async () => {
    try { await api.recargar(Number(b.dataset.recarga)); } catch (e) { toast(e.message, 'is-error'); }
  }));

  $$('[data-dialog]').forEach((b) => b.addEventListener('click', () => $(`#${b.dataset.dialog}`).showModal()));
  $$('.dlg-close').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));
  $$('dialog.legal').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));
  try { if (!localStorage.getItem('wc.cookies')) $('#cookie-bar').hidden = false; } catch {}
  $('#cookie-ok').addEventListener('click', () => { $('#cookie-bar').hidden = true; try { localStorage.setItem('wc.cookies', '1'); } catch {} });

  const bar = $('#topbar');
  addEventListener('scroll', () => bar.classList.toggle('is-scrolled', scrollY > 30), { passive: true });
}

// ---------------------------------------------------------------- inicio
// ---------------------------------------------------------------- portada: las hojas siguen al ratón
function hojasVivas() {
  const zona = $('.hero');
  const hojas = $('.hero-sheets');
  if (!zona || !hojas || matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover)').matches) return;
  let pendiente = null;
  zona.addEventListener('pointermove', (e) => {
    if (pendiente) return;
    pendiente = requestAnimationFrame(() => {
      pendiente = null;
      const r = zona.getBoundingClientRect();
      const mx = ((e.clientX - r.left) / r.width - 0.5) * 2; // de -1 a 1
      const my = ((e.clientY - r.top) / r.height - 0.5) * 2;
      $$('.sheet', hojas).forEach((h) => {
        const b = h.getBoundingClientRect();
        h.style.setProperty('--mx', mx.toFixed(3));
        h.style.setProperty('--my', my.toFixed(3));
        h.style.setProperty('--gx', `${(((e.clientX - b.left) / b.width) * 100).toFixed(1)}%`);
        h.style.setProperty('--gy', `${(((e.clientY - b.top) / b.height) * 100).toFixed(1)}%`);
      });
    });
  });
  zona.addEventListener('pointerleave', () => $$('.sheet', hojas).forEach((h) => { h.style.setProperty('--mx', 0); h.style.setProperty('--my', 0); }));
  hojas.addEventListener('pointerenter', () => { hojas.classList.add('activo'); $$('.sheet', hojas).forEach((h) => h.style.setProperty('--sep', 1)); });
  hojas.addEventListener('pointerleave', () => { hojas.classList.remove('activo'); $$('.sheet', hojas).forEach((h) => h.style.setProperty('--sep', 0)); });
}

(async function iniciar() {
  hojasVivas();
  aplicarIdiomaUI();
  aplicarTema(document.documentElement.dataset.tema || 'noche');
  try {
    await cargarDatos();
  } catch {
    toast(tx('No se han podido cargar los datos. Abre la página con un servidor local (iniciar.bat).', 'Could not load the data. Open the page with a local server (iniciar.bat).'), 'is-error');
    return;
  }
  if (new URLSearchParams(location.search).has('ok')) toast(tx('Recarga completada. Tu saldo se actualiza en unos segundos.', 'Top-up complete. Your balance will update in a few seconds.'), 'is-ok');
  $('#idioma').value = ui();
  pintarLanding();
  pintarProcedimientos();
  pintarVeterinarios();
  const p = estado.PROCS.find((x) => x.id === $('#procId').value);
  if (p) $('#form').elements.categoria.value = p.categoria_anestesica;
  enlazar();
  actualizar();
  refrescarSaldo();
  if (!estado.clinica.nombre) setTimeout(() => toast(tx('Empieza por «Datos de la clínica»: logo, CIF y veterinarios se guardan para los siguientes.', 'Start with “Practice details”: logo, tax ID and veterinarians are saved for next time.')), 1200);
})();
