// Monta los documentos de consentimiento a partir de los datos del formulario.
// Estructura según la Guía colegial del consentimiento informado (OCV, 2026):
//   1) Anestesia y analgesia  2) Procedimiento  3) Información económica
// Los dos primeros van vinculados por la misma referencia.

import { TEXTOS, pct } from './textos-documento.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const vacio = (s) => (s && String(s).trim() ? esc(s) : '<span class="hueco"></span>');
const eur = (n, t) => (n === '' || n == null || isNaN(n) ? null : Number(n).toLocaleString(t.locale, { style: 'currency', currency: 'EUR' }));

export const IDIOMAS_LOCALES = Object.keys(TEXTOS);

export function nuevaReferencia() {
  const f = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `CI-${f.getFullYear()}${p(f.getMonth() + 1)}${p(f.getDate())}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

function cabecera(c, titulo, ref, extra, t) {
  return `
  <header class="doc-head">
    <div class="doc-clinica">
      ${c.logo ? `<img class="doc-logo" src="${c.logo}" alt="">` : `<div class="doc-logo-vacio">${esc(c.nombre || 'Logo')}</div>`}
      <div class="doc-fiscal">
        <b>${esc(c.razonSocial || c.nombre)}</b>
        ${c.cif ? `<span>CIF ${esc(c.cif)}</span>` : ''}
        ${c.direccion ? `<span>${esc(c.direccion)}</span>` : ''}
        ${[c.telefono, c.email, c.web].filter(Boolean).map(esc).join(' · ') ? `<span>${[c.telefono, c.email, c.web].filter(Boolean).map(esc).join(' · ')}</span>` : ''}
      </div>
    </div>
    <div class="doc-ref"><span>${t.ref}</span><b>${esc(ref)}</b>${extra || ''}</div>
  </header>
  <h1 class="doc-title">${titulo}</h1>`;
}

function bloqueIdentificacion(d, vet, c, t) {
  const sp = d.especie ? t[d.especie] : '';
  const edad = d.edadA || d.edadM ? t.edadTxt(+d.edadA || 0, +d.edadM || 0) : '';
  return `
  <section class="doc-sec doc-grid3">
    <div><h3>${t.titular}</h3>
      <dl><dt>${t.nombre}</dt><dd>${vacio(d.titularNombre)}</dd>
      <dt>${t.dni}</dt><dd>${vacio(d.titularDni)}</dd>
      <dt>${t.direccion}</dt><dd>${vacio(d.titularDireccion)}</dd>
      <dt>${t.contacto}</dt><dd>${vacio([d.titularTelefono, d.titularEmail].filter(Boolean).join(' · '))}</dd>
      <dt>${t.relacion}</dt><dd>${vacio(t.relaciones[d.titularRelacion] || d.titularRelacion)}</dd></dl></div>
    <div><h3>${t.animal}</h3>
      <dl><dt>${t.nombre}</dt><dd>${vacio(d.nombreAnimal)}</dd>
      <dt>${t.especie} · ${t.raza}</dt><dd>${vacio([sp, d.raza].filter(Boolean).join(' · '))}</dd>
      <dt>${t.sexo} · ${t.edad} · ${t.peso}</dt><dd>${vacio([t.sexos[d.sexo] || '', edad, d.peso ? Number(d.peso).toLocaleString(t.locale) + ' kg' : ''].filter(Boolean).join(' · '))}</dd>
      <dt>${t.chip}</dt><dd>${vacio(d.microchip)}</dd></dl></div>
    <div><h3>${t.vet}</h3>
      <dl><dt>${t.nombre}</dt><dd>${vacio(vet?.nombre)}</dd>
      <dt>${t.colegiado}</dt><dd>${vacio([vet?.colegiado, vet?.colegio].filter(Boolean).join(' · '))}</dd>
      <dt>${t.centro}</dt><dd>${vacio(c.nombre)}</dd></dl></div>
  </section>
  ${d.antecedentes || d.medicacion ? `<section class="doc-sec"><h3>${t.clinicos}</h3><p>${esc([d.antecedentes, d.medicacion && `${t.medicacion}: ${d.medicacion}`].filter(Boolean).join('. '))}</p></section>` : ''}`;
}

function bloqueFinal(d, t) {
  const preguntas = (d.preguntas || '').trim();
  return `
  <section class="doc-sec"><h3>${t.preguntas}</h3>
    ${preguntas ? `<p>${esc(preguntas).replace(/\n/g, '<br>')}</p>` : '<div class="lineas"><i></i><i></i><i></i></div>'}
  </section>
  <section class="doc-sec doc-declaracion"><h3>${t.declaracion}</h3><p>${d.programacion === 'urgencia' ? t.declaracionUrgTxt : t.declaracionTxt}</p>
    <p class="doc-entrega">${t.entrega}: <span class="hueco corto"></span></p>
    <div class="firmas">
      <div><span class="firma-linea"></span><small>${t.firmaTitular}</small></div>
      <div><span class="firma-linea"></span><small>${t.firmaVet}</small></div>
      <div><span class="firma-linea"></span><small>${t.fecha}</small></div>
    </div>
  </section>
  <section class="doc-sec doc-revocacion"><h3>${t.revocacion}</h3><p>${t.revocacionTxt}</p>
    <div class="firmas"><div><span class="firma-linea"></span><small>${t.firmaTitular}</small></div><div><span class="firma-linea"></span><small>${t.fecha}</small></div></div>
  </section>`;
}

function pie(c, t, fuentes) {
  return `<footer class="doc-foot">
    ${fuentes?.length ? `<p class="doc-fuentes"><b>${t.fuentes}:</b> ${fuentes.map(esc).join(' ')}</p>` : ''}
    ${c.pieLegal ? `<p>${esc(c.pieLegal)}</p>` : ''}
    ${c.avisoAsistencia ? `<p class="doc-borrador">${t.borrador}</p>` : ''}
  </footer>`;
}

/** @returns {{anestesia:string, procedimiento:string, economico:string}} HTML de cada hoja */
export function montar({ d, riesgo, proc, clinica: c, ia, ref, lang = 'es' }) {
  const t = TEXTOS[lang] || TEXTOS.es;
  const L = t.locale;
  const vet = c.veterinarios.find((v) => v.id === d.vetId);
  const ident = bloqueIdentificacion(d, vet, c, t);
  const extra = (otra) => `<span>${t.asociado}</span><b>${esc(ref)}-${otra}</b>`;
  const particulares = (ia?.riesgos_particulares || []).filter(Boolean);

  // ---------- Anestesia ----------
  let r = '';
  if (riesgo) {
    r = `<section class="doc-sec doc-riesgo" data-nivel="${riesgo.nivel.replace(' ', '-')}">
      <h3>${t.riesgoTitulo}</h3>
      <div class="riesgo-fila"><p>${t.asaTxt(riesgo.asa)}</p><p class="nivel-chip">${t.nivel}: <b>${t.niveles[riesgo.nivel] || riesgo.nivel}</b></p></div>
      <p>${t.refTxt(riesgo, L)}</p>
      ${riesgo.factores.length ? `<p class="sub">${t.factoresTitulo}:</p><ul>${riesgo.factores.map((f) => `<li>${t.factorLinea(t.factores[f.grupo]?.[f.valor] || f.etiqueta, pct(f.pct, L))}</li>`).join('')}</ul>` : ''}
      ${riesgo.protector ? `<p>${t.protector(pct(riesgo.protector.pct, L))}</p>` : ''}
      <p>${t.postop(pct(riesgo.fuente.pct_muertes_postoperatorias, L))}</p>
      <p class="doc-nota">${t.poblacion}</p>
    </section>`;
  }
  const nombrePrueba = (p) => esc(p.nombre || t.pruebasNombres[p.id] || p.id);
  const fechaDoc = (f) => (f ? new Date(f + 'T00:00').toLocaleDateString(L) : '');
  const listaPruebas = d.pruebas || [];
  const rechazadas = listaPruebas.filter((p) => p.estado === 'rechazada');
  const pruebasTabla = listaPruebas.length
    ? `<table class="doc-pruebas"><thead><tr><th>${t.pruebaCol}</th><th>${t.estadoCol}</th><th>${t.fechaCol}</th></tr></thead><tbody>${listaPruebas
        .map((p) => `<tr class="${p.estado}"><td>${nombrePrueba(p)}</td><td>${t.pruebasEstados[p.estado] || ''}</td><td>${fechaDoc(p.fecha)}</td></tr>`)
        .join('')}</tbody></table>`
    : '';
  const pruebas =
    `<section class="doc-sec"><h3>${t.pruebas}</h3>${
      listaPruebas.length
        ? `<p>${t.pruebasIntro}</p>${pruebasTabla}${listaPruebas.some((p) => p.estado === 'pendiente') ? `<p>${t.pruebasPendienteTxt}</p>` : ''}`
        : `<p>${t.pruebasNoIndicadas}</p>`
    }</section>` +
    (rechazadas.length
      ? `<section class="doc-sec doc-aviso"><h3>${t.renuncia}</h3><p>${riesgo?.eval ? t.renunciaTxt(pct(riesgo.eval.pct_procedimientos_cancelados, L), pct(riesgo.eval.pct_cancelaciones_detectadas_solo_con_pruebas, L)) : ''}</p><ul class="checks">${rechazadas.map((p) => `<li class="check on">${nombrePrueba(p)}</li>`).join('')}</ul></section>`
      : '');
  const rcp = `<section class="doc-sec"><h3>${t.rcp}</h3>
    <ul class="checks">${Object.entries(t.rcpOpc).map(([k, v]) => `<li class="check ${d.rcp === k ? 'on' : ''}">${v}</li>`).join('')}</ul>
    ${d.rcp === 'limitada' ? `<p><b>${t.rcpLimites}:</b> ${vacio(d.rcpLimites)}</p>` : ''}</section>`;

  const anestesia = `<article class="hoja">${cabecera(c, t.anestesia, ref + '-A', extra('P'), t)}${ident}
    <section class="doc-sec"><h3>${t.queEs}</h3><p>${t.anestesiaTxt}</p></section>
    ${r}
    ${particulares.length ? `<section class="doc-sec"><h3>${t.particulares}</h3><ul>${particulares.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
    <section class="doc-sec"><h3>${t.complicaciones}</h3><ul>${t.complicacionesLista.map((x) => `<li>${x}</li>`).join('')}</ul></section>
    ${pruebas}${rcp}
    <section class="doc-sec"><h3>${t.alternativasAnest}</h3><p>${t.alternativasAnestTxt}</p></section>
    ${bloqueFinal(d, t)}${pie(c, t, riesgo ? [riesgo.fuente.cita, d.analitica === 'rechazada' ? riesgo.eval.cita : ''].filter(Boolean) : [])}</article>`;

  // ---------- Procedimiento ----------
  const nombreProc = proc?.nombre || d.procNombreLibre || '';
  const lista = (arr) => (arr?.length ? `<ul>${arr.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<div class="lineas"><i></i><i></i></div>');
  const comp = proc?.complicaciones?.length
    ? `<ul class="comp">${proc.complicaciones.map((x) => `<li>${esc(x.texto)}${x.frecuencia_pct != null ? ` <b class="frec-n">${pct(x.frecuencia_pct, L)}</b>` : ''} <span class="frec">(${[x.frecuencia_pct == null && !x.ref ? t.sinDato : '', x.ref ? esc(x.ref) : '', x.contexto ? esc(x.contexto) : ''].filter(Boolean).join('; ')})</span></li>`).join('')}</ul>`
    : '<div class="lineas"><i></i><i></i><i></i></div>';
  const itemsFrec = (arr) => arr.map((x) => `<li>${esc(x.texto)}${x.frecuencia_pct != null ? ` <b class="frec-n">${pct(x.frecuencia_pct, L)}</b>` : ''}${x.ref || x.contexto ? ` <span class="frec">(${[x.ref ? esc(x.ref) : '', x.contexto ? esc(x.contexto) : ''].filter(Boolean).join('; ')})</span>` : ''}</li>`).join('');
  const efic = proc?.eficacia?.length ? `<section class="doc-sec"><h3>${t.eficacia}</h3><ul class="comp">${itemsFrec(proc.eficacia)}</ul></section>` : '';
  const fuentesProc = [...new Set([...(proc?.complicaciones || []), ...(proc?.eficacia || [])].map((x) => x.fuente).filter(Boolean))];
  const total = eur(d.importe, t);
  const techo = eur(d.techo, t);
  const procedimiento = `<article class="hoja">${cabecera(c, t.procedimiento, ref + '-P', extra('A'), t)}${ident}
    <section class="doc-sec"><h3>${t.descripcion}</h3>
      <p class="doc-proc">${vacio(nombreProc)}</p>
      <dl class="doc-dl"><dt>${t.finalidad}</dt><dd>${vacio(proc?.finalidad)}</dd>
      <dt>${t.duracion}</dt><dd>${vacio(proc?.duracion || (d.duracionMin ? d.duracionMin + ' min' : ''))}</dd></dl>
      <p class="sub">${t.preparacion}</p>${lista(proc?.preparacion)}
      <p class="sub">${t.cuidados}</p>${lista(proc?.cuidados)}
    </section>
    <section class="doc-sec"><h3>${t.riesgosProc}</h3>${comp}
      ${proc?.recidiva ? `<p><b>${t.recidiva}:</b> ${esc(proc.recidiva)}</p>` : ''}
      ${proc?.nota_alcance ? `<p class="doc-nota">${esc(proc.nota_alcance)}</p>` : ''}</section>
    ${efic}
${particulares.length ? `<section class="doc-sec"><h3>${t.particulares}</h3><ul>${particulares.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
    ${proc?.compromisos?.length ? `<section class="doc-sec doc-compromisos"><h3>${t.compromisos}</h3><p>${t.compromisosTxt}</p>
      <ul class="checks col">${proc.compromisos.map((x) => `<li class="check">${esc(x)}</li>`).join('')}</ul><p class="doc-nota">${t.compromisosAviso}</p></section>` : ''}
    <section class="doc-sec"><h3>${t.alternativas}</h3>${lista(proc?.alternativas)}
      <p><b>${t.sinTratamiento}:</b> ${vacio(proc?.sin_tratamiento)}</p></section>
    <section class="doc-sec"><h3>${t.hallazgos}</h3><p>${t.hallazgosTxt}</p>
      <ul class="checks">${t.hallazgosOpc.map((o, i) => `<li class="check ${d.hallazgos === String(i) ? 'on' : ''}">${o}</li>`).join('')}</ul></section>
    <section class="doc-sec"><h3>${t.eco}</h3>
      <dl class="doc-dl"><dt>${t.importe}</dt><dd>${total ? `${total} (${d.tipoPresupuesto === 'cerrado' ? t.cerrado : t.estimado})` : vacio('')}</dd>
      <dt>${t.techo}</dt><dd>${techo || vacio('')}</dd></dl><p>${t.ecoTxt}</p><p class="doc-nota">${t.ecoRef}</p></section>
    ${bloqueFinal(d, t)}${pie(c, t, fuentesProc)}</article>`;

  // ---------- Económico ----------
  const conceptos = (d.conceptos || '').split('\n').map((s) => s.trim()).filter(Boolean);
  const economico = `<article class="hoja">${cabecera(c, t.economico, ref + '-E', '', t)}
    <section class="doc-sec"><dl class="doc-dl">
      <dt>${t.animal}</dt><dd>${vacio([d.nombreAnimal, nombreProc].filter(Boolean).join(' · '))}</dd>
      <dt>${t.importe}</dt><dd class="grande">${total || vacio('')}</dd>
      <dt>${t.tipo}</dt><dd>${d.tipoPresupuesto === 'cerrado' ? t.cerrado : t.estimado}</dd>
      <dt>${t.techo}</dt><dd class="grande">${techo || vacio('')}</dd>
      <dt>${t.validez}</dt><dd>${d.validezDias ? `${esc(d.validezDias)} ${t.dias}` : vacio('')}</dd></dl>
      ${conceptos.length ? `<p class="sub">${t.conceptos}</p><ul>${conceptos.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      <p>${t.ecoTxt}</p></section>
    <section class="doc-sec doc-declaracion"><div class="firmas">
      <div><span class="firma-linea"></span><small>${t.firmaTitular}</small></div>
      <div><span class="firma-linea"></span><small>${t.fecha}</small></div></div></section>
    ${pie(c, t, [])}</article>`;

  return { anestesia, procedimiento, economico };
}

const CK = {
  es: { titular: 'Datos del titular', animal: 'Identificación del animal', vet: 'Veterinario responsable', centro: 'Centro', proc: 'Procedimiento', asa: 'Riesgo anestésico (ASA)', pruebas: 'Pruebas preanestésicas', rcp: 'Reanimación (RCP)', eco: 'Información económica', antel: 'Antelación',
    nombre: 'nombre', documento: 'documento', contacto: 'contacto', relacion: 'relación con el animal', especie: 'especie', edad: 'edad', microchip: 'microchip', eligeVet: 'elige un veterinario', colegiado: 'n.º de colegiado', nombreCentro: 'nombre del centro', cif: 'CIF', procedimiento: 'procedimiento', claseAsa: 'clase ASA', fechaPruebas: 'fecha de las pruebas que ya tenía hechas', nombrePrueba: 'nombre de la otra prueba', codigo: 'código acordado', limites: 'límites de la reanimación', importe: 'importe', techo: 'techo de gasto', fecha: 'fecha prevista del procedimiento' },
  en: { titular: 'Owner details', animal: 'Animal identification', vet: 'Responsible veterinarian', centro: 'Practice', proc: 'Procedure', asa: 'Anaesthetic risk (ASA)', pruebas: 'Pre-anaesthetic tests', rcp: 'Resuscitation (CPR)', eco: 'Cost information', antel: 'Advance notice',
    nombre: 'name', documento: 'ID document', contacto: 'contact', relacion: 'relationship to the animal', especie: 'species', edad: 'age', microchip: 'microchip', eligeVet: 'choose a veterinarian', colegiado: 'registration no.', nombreCentro: 'practice name', cif: 'tax ID', procedimiento: 'procedure', claseAsa: 'ASA class', fechaPruebas: 'date of tests already done', nombrePrueba: 'name of the other test', codigo: 'agreed code', limites: 'resuscitation limits', importe: 'amount', techo: 'spending limit', fecha: 'planned date' },
};

/** Lista de comprobación del contenido mínimo de la guía OCV. Devuelve [{titulo, ok, falta}] */
export function comprobar(d, clinica, proc, ui = 'es') {
  const k = CK[ui] || CK.es;
  const vet = clinica.veterinarios.find((v) => v.id === d.vetId);
  const item = (titulo, faltas) => ({ titulo, ok: faltas.length === 0, falta: faltas });
  const f = (cond, txt) => (cond ? [] : [txt]);
  return [
    item(k.titular, [...f(d.titularNombre, k.nombre), ...f(d.titularDni, k.documento), ...f(d.titularTelefono || d.titularEmail, k.contacto), ...f(d.titularRelacion, k.relacion)]),
    item(k.animal, [...f(d.nombreAnimal, k.nombre), ...f(d.especie, k.especie), ...f(d.edadA || d.edadM, k.edad), ...f(d.microchip, k.microchip)]),
    item(k.vet, [...f(vet, k.eligeVet), ...f(vet?.colegiado, k.colegiado)]),
    item(k.centro, [...f(clinica.nombre, k.nombreCentro), ...f(clinica.cif, k.cif)]),
    item(k.proc, [...f(proc || d.procNombreLibre, k.procedimiento)]),
    item(k.asa, [...f(d.asa, k.claseAsa)]),
    item(k.pruebas, [...((d.pruebas || []).some((p) => p.estado === 'previa' && !p.fecha) ? [k.fechaPruebas] : []), ...((d.pruebas || []).some((p) => p.id === 'otra' && !p.nombre) ? [k.nombrePrueba] : [])]),
    item(k.rcp, [...f(d.rcp, k.codigo), ...(d.rcp === 'limitada' && !d.rcpLimites ? [k.limites] : [])]),
    item(k.eco, [...f(d.importe, k.importe), ...f(d.techo, k.techo)]),
    item(k.antel, [...f(d.fechaPrevista, k.fecha)]),
  ];
}
