// Monta los documentos de consentimiento a partir de los datos del formulario.
// Estructura según la Guía colegial del consentimiento informado (OCV, 2026):
//   1) Anestesia y analgesia  2) Procedimiento  3) Información económica
// Los dos primeros van vinculados por la misma referencia.

import { fmtPct } from './riesgo.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const vacio = (s) => (s && String(s).trim() ? esc(s) : '<span class="hueco"></span>');
const eur = (n, lang) => (n === '' || n == null || isNaN(n) ? null : Number(n).toLocaleString(lang === 'es' ? 'es-ES' : 'en-GB', { style: 'currency', currency: 'EUR' }));

const T = {
  es: {
    anestesia: 'Consentimiento informado de anestesia y analgesia',
    procedimiento: 'Consentimiento informado del procedimiento',
    economico: 'Información económica y presupuesto',
    ref: 'Referencia', asociado: 'Consentimiento vinculado',
    titular: 'Titular o responsable legal', nombre: 'Nombre y apellidos', dni: 'Documento identificativo', direccion: 'Dirección', contacto: 'Teléfono y correo', relacion: 'Relación con el animal',
    animal: 'Animal', especie: 'Especie', raza: 'Raza', sexo: 'Sexo', edad: 'Edad', peso: 'Peso', chip: 'Microchip', clinicos: 'Datos clínicos relevantes',
    vet: 'Veterinario responsable', colegiado: 'N.º de colegiado', centro: 'Centro',
    perro: 'Perro', gato: 'Gato',
    queEs: 'En qué consiste',
    anestesiaTxt: 'La anestesia permite hacer el procedimiento sin dolor ni estrés. Incluye la premedicación, la inducción, el mantenimiento y la recuperación, con analgesia antes, durante y después. Durante todo el proceso se vigilan las constantes vitales del animal.',
    riesgoTitulo: 'Riesgo anestésico de este paciente',
    asaTxt: (asa) => `Estado físico según la clasificación ASA: <b>${asa}</b>.`,
    refTxt: (r, lang) => `En el mayor estudio internacional reciente (${r.fuente.n.toLocaleString('es-ES')} ${r.especie === 'perro' ? 'perros' : 'gatos'} anestesiados en ${r.fuente.centros} centros), la mortalidad relacionada con la anestesia en pacientes ASA ${r.asaBase} fue del <b>${fmtPct(r.pct, lang)}</b> (intervalo de confianza del 95 %: ${fmtPct(r.ic95[0], lang)}–${fmtPct(r.ic95[1], lang)}), es decir, alrededor de 1 de cada ${r.unoDe.toLocaleString('es-ES')} anestesias. La mortalidad global de la especie fue del ${fmtPct(r.global, lang)}.`,
    nivel: 'Nivel de riesgo',
    poblacion: 'Estas cifras describen lo que ocurrió en una población de pacientes; no son una predicción exacta para su animal. El veterinario las adapta a la situación concreta.',
    factoresTitulo: 'Circunstancias de su animal que en ese estudio se asociaron a más mortalidad',
    factorLinea: (f, lang) => `${f.etiqueta}: ${fmtPct(f.pct, lang)} de mortalidad en ese grupo`,
    protector: (p, lang) => `${p.etiqueta}: en el estudio, los pacientes con técnica locorregional tuvieron menos mortalidad (${fmtPct(p.pct, lang)}).`,
    postop: (r) => `La mayoría de los fallecimientos (${String(r.fuente.pct_muertes_postoperatorias).replace('.', ',')} %) se produjeron después de la cirugía, en las primeras 48 horas. Por eso es importante seguir las indicaciones de vigilancia tras el alta.`,
    complicaciones: 'Complicaciones posibles de la anestesia',
    complicacionesLista: ['Vómito o regurgitación y, con menos frecuencia, aspiración', 'Bajada de la tensión arterial, de la temperatura o de la frecuencia cardiaca', 'Arritmias o depresión respiratoria', 'Reacciones a los fármacos', 'Recuperación lenta, desorientación o agitación al despertar', 'Parada cardiorrespiratoria, que puede ser mortal'],
    pruebas: 'Pruebas preanestésicas',
    pruebasHechas: 'Se han realizado las pruebas preanestésicas indicadas por el veterinario.',
    pruebasNoIndicadas: 'El veterinario no considera necesarias pruebas preanestésicas adicionales para este paciente.',
    renuncia: 'Renuncia a pruebas preanestésicas',
    renunciaTxt: (e) => `El veterinario ha recomendado las pruebas marcadas y el titular ha decidido no hacerlas. Se le ha explicado que, en un estudio en un hospital veterinario español, la evaluación preanestésica completa obligó a aplazar o cancelar el ${String(e.pct_procedimientos_cancelados).replace('.', ',')} % de los procedimientos programados, y que casi la mitad de esos problemas (${String(e.pct_cancelaciones_detectadas_solo_con_pruebas).replace('.', ',')} %) solo se detectaron con las pruebas complementarias. Sin ellas pueden pasar inadvertidas alteraciones que aumenten el riesgo.`,
    rcp: 'Reanimación en caso de parada cardiorrespiratoria',
    rcpOpc: { completa: 'Reanimación completa', limitada: 'Reanimación limitada a lo indicado', dnr: 'No reanimar' },
    rcpLimites: 'Límites acordados',
    alternativasAnest: 'Alternativas',
    alternativasAnestTxt: 'Según el caso: sedación profunda o anestesia locorregional cuando el procedimiento lo permita, aplazar el procedimiento para estabilizar al paciente o derivarlo a un centro con más medios.',
    descripcion: 'Descripción del procedimiento', finalidad: 'Finalidad', duracion: 'Duración aproximada', preparacion: 'Preparación previa', cuidados: 'Cuidados posteriores',
    riesgosProc: 'Riesgos y complicaciones del procedimiento', sinDato: 'sin dato publicado verificado', recidiva: 'Recidiva o repetición',
    particulares: 'Riesgos por las condiciones particulares del animal',
    alternativas: 'Alternativas', sinTratamiento: 'Si no se hace',
    hallazgos: 'Hallazgos intraoperatorios',
    hallazgosTxt: 'Si durante la intervención aparece algo que aconseje ampliar o cambiar el procedimiento:',
    hallazgosOpc: ['Llamarme antes de hacer nada distinto', 'Autorizo lo necesario dentro del techo de gasto'],
    eco: 'Información económica', importe: 'Importe', tipo: 'Tipo', cerrado: 'Cerrado', estimado: 'Estimado', techo: 'Techo de gasto autorizado', validez: 'Validez', dias: 'días', conceptos: 'Incluye',
    ecoTxt: 'Si durante el ingreso el coste previsto va a superar el techo de gasto, el centro lo comunicará antes al titular y anotará la autorización (fecha, hora e interlocutor) en la historia clínica.',
    ecoRef: 'Ver el presupuesto detallado en el documento de información económica con la misma referencia.',
    preguntas: 'Preguntas del titular y respuestas',
    declaracion: 'Declaración',
    declaracionTxt: 'Declaro que he recibido esta información con antelación, que la he leído y entendido, que he podido hacer preguntas y que se me han respondido. Sé que puedo retirar este consentimiento en cualquier momento antes del procedimiento. Autorizo lo descrito en este documento.',
    firmaTitular: 'Firma del titular', firmaVet: 'Firma y sello del veterinario', fecha: 'Fecha y hora', entrega: 'Documento entregado el',
    revocacion: 'Revocación',
    revocacionTxt: 'Retiro el consentimiento otorgado en este documento.',
    borrador: 'Documento preparado con asistencia informática y revisado por el veterinario responsable.',
    fuentes: 'Fuentes',
  },
  en: {
    anestesia: 'Informed consent for anaesthesia and analgesia',
    procedimiento: 'Informed consent for the procedure',
    economico: 'Cost information and estimate',
    ref: 'Reference', asociado: 'Linked consent',
    titular: 'Owner or legal guardian', nombre: 'Full name', dni: 'ID document', direccion: 'Address', contacto: 'Phone and email', relacion: 'Relationship to the animal',
    animal: 'Animal', especie: 'Species', raza: 'Breed', sexo: 'Sex', edad: 'Age', peso: 'Weight', chip: 'Microchip', clinicos: 'Relevant clinical information',
    vet: 'Responsible veterinarian', colegiado: 'Registration no.', centro: 'Practice',
    perro: 'Dog', gato: 'Cat',
    queEs: 'What it involves',
    anestesiaTxt: 'Anaesthesia allows the procedure to be done without pain or stress. It includes premedication, induction, maintenance and recovery, with pain relief before, during and after. Vital signs are monitored throughout.',
    riesgoTitulo: 'Anaesthetic risk for this patient',
    asaTxt: (asa) => `Physical status (ASA classification): <b>${asa}</b>.`,
    refTxt: (r, lang) => `In the largest recent international study (${r.fuente.n.toLocaleString('en-GB')} anaesthetised ${r.especie === 'perro' ? 'dogs' : 'cats'} in ${r.fuente.centros} practices), anaesthesia-related mortality in ASA ${r.asaBase} patients was <b>${fmtPct(r.pct, lang)}</b> (95% confidence interval ${fmtPct(r.ic95[0], lang)}–${fmtPct(r.ic95[1], lang)}), about 1 in ${r.unoDe.toLocaleString('en-GB')} anaesthetics. Overall mortality for the species was ${fmtPct(r.global, lang)}.`,
    nivel: 'Risk level',
    poblacion: 'These figures describe what happened in a population of patients; they are not an exact prediction for your animal. Your veterinarian interprets them for this case.',
    factoresTitulo: 'Circumstances of your animal that were linked to higher mortality in that study',
    factorLinea: (f, lang) => `${f.etiqueta}: ${fmtPct(f.pct, lang)} mortality in that group`,
    protector: (p, lang) => `${p.etiqueta}: in the study, patients receiving locoregional techniques had lower mortality (${fmtPct(p.pct, lang)}).`,
    postop: (r) => `Most deaths (${r.fuente.pct_muertes_postoperatorias}%) happened after surgery, within the first 48 hours. Please follow the monitoring advice after discharge.`,
    complicaciones: 'Possible complications of anaesthesia',
    complicacionesLista: ['Vomiting or regurgitation and, less often, aspiration', 'Low blood pressure, temperature or heart rate', 'Arrhythmias or breathing depression', 'Drug reactions', 'Slow recovery, disorientation or agitation on waking', 'Cardiopulmonary arrest, which can be fatal'],
    pruebas: 'Pre-anaesthetic tests',
    pruebasHechas: 'The pre-anaesthetic tests recommended by the veterinarian have been done.',
    pruebasNoIndicadas: 'The veterinarian does not consider further pre-anaesthetic tests necessary for this patient.',
    renuncia: 'Declining pre-anaesthetic tests',
    renunciaTxt: (e) => `The veterinarian recommended the tests ticked below and the owner has chosen not to have them done. It has been explained that, in a study at a Spanish veterinary hospital, a full pre-anaesthetic assessment led to ${e.pct_procedimientos_cancelados}% of planned procedures being postponed or cancelled, and almost half of those problems (${e.pct_cancelaciones_detectadas_solo_con_pruebas}%) were only found through the tests. Without them, conditions that increase risk may go unnoticed.`,
    rcp: 'Resuscitation in case of cardiopulmonary arrest',
    rcpOpc: { completa: 'Full resuscitation', limitada: 'Resuscitation limited as agreed', dnr: 'Do not resuscitate' },
    rcpLimites: 'Agreed limits',
    alternativasAnest: 'Alternatives',
    alternativasAnestTxt: 'Depending on the case: deep sedation or locoregional anaesthesia where possible, postponing to stabilise the patient, or referral to a practice with more resources.',
    descripcion: 'Description of the procedure', finalidad: 'Purpose', duracion: 'Approximate duration', preparacion: 'Preparation', cuidados: 'Aftercare',
    riesgosProc: 'Risks and complications of the procedure', sinDato: 'no verified published figure', recidiva: 'Recurrence or repeat procedure',
    particulares: 'Risks related to this animal’s condition',
    alternativas: 'Alternatives', sinTratamiento: 'If it is not done',
    hallazgos: 'Unexpected findings during surgery',
    hallazgosTxt: 'If something is found during the procedure that makes it advisable to extend or change it:',
    hallazgosOpc: ['Call me before doing anything different', 'I authorise what is necessary within the spending limit'],
    eco: 'Cost information', importe: 'Amount', tipo: 'Type', cerrado: 'Fixed', estimado: 'Estimate', techo: 'Authorised spending limit', validez: 'Valid for', dias: 'days', conceptos: 'Includes',
    ecoTxt: 'If the expected cost is going to exceed the spending limit, the practice will tell the owner beforehand and record the authorisation (date, time and person) in the clinical record.',
    ecoRef: 'See the detailed estimate in the cost information document with the same reference.',
    preguntas: 'Owner’s questions and answers',
    declaracion: 'Declaration',
    declaracionTxt: 'I declare that I received this information in advance, that I have read and understood it, that I was able to ask questions and they were answered. I know I can withdraw this consent at any time before the procedure. I authorise what is described in this document.',
    firmaTitular: 'Owner’s signature', firmaVet: 'Veterinarian’s signature and stamp', fecha: 'Date and time', entrega: 'Document given on',
    revocacion: 'Withdrawal',
    revocacionTxt: 'I withdraw the consent given in this document.',
    borrador: 'Document prepared with computer assistance and reviewed by the responsible veterinarian.',
    fuentes: 'Sources',
  },
};

export const IDIOMAS_LOCALES = Object.keys(T);

export function nuevaReferencia() {
  const f = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `CI-${f.getFullYear()}${p(f.getMonth() + 1)}${p(f.getDate())}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

function cabecera(c, titulo, ref, extra, t) {
  return `
  <header class="doc-head">
    <div class="doc-clinica">
      ${c.logo ? `<img class="doc-logo" src="${c.logo}" alt="">` : `<div class="doc-logo-vacio">${esc(c.nombre || 'Logo de la clínica')}</div>`}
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
  return `
  <section class="doc-sec doc-grid3">
    <div><h3>${t.titular}</h3>
      <dl><dt>${t.nombre}</dt><dd>${vacio(d.titularNombre)}</dd>
      <dt>${t.dni}</dt><dd>${vacio(d.titularDni)}</dd>
      <dt>${t.direccion}</dt><dd>${vacio(d.titularDireccion)}</dd>
      <dt>${t.contacto}</dt><dd>${vacio([d.titularTelefono, d.titularEmail].filter(Boolean).join(' · '))}</dd>
      <dt>${t.relacion}</dt><dd>${vacio(d.titularRelacion)}</dd></dl></div>
    <div><h3>${t.animal}</h3>
      <dl><dt>${t.nombre}</dt><dd>${vacio(d.nombreAnimal)}</dd>
      <dt>${t.especie} · ${t.raza}</dt><dd>${vacio([sp, d.raza].filter(Boolean).join(' · '))}</dd>
      <dt>${t.sexo} · ${t.edad} · ${t.peso}</dt><dd>${vacio([d.sexo, d.edadTexto, d.peso ? d.peso + ' kg' : ''].filter(Boolean).join(' · '))}</dd>
      <dt>${t.chip}</dt><dd>${vacio(d.microchip)}</dd></dl></div>
    <div><h3>${t.vet}</h3>
      <dl><dt>${t.nombre}</dt><dd>${vacio(vet?.nombre)}</dd>
      <dt>${t.colegiado}</dt><dd>${vacio([vet?.colegiado, vet?.colegio].filter(Boolean).join(' · '))}</dd>
      <dt>${t.centro}</dt><dd>${vacio(c.nombre)}</dd></dl></div>
  </section>
  ${d.antecedentes || d.medicacion ? `<section class="doc-sec"><h3>${t.clinicos}</h3><p>${esc([d.antecedentes, d.medicacion && 'Medicación: ' + d.medicacion].filter(Boolean).join('. '))}</p></section>` : ''}`;
}

function bloqueFinal(d, t) {
  const preguntas = (d.preguntas || '').trim();
  return `
  <section class="doc-sec"><h3>${t.preguntas}</h3>
    ${preguntas ? `<p>${esc(preguntas).replace(/\n/g, '<br>')}</p>` : '<div class="lineas"><i></i><i></i><i></i></div>'}
  </section>
  <section class="doc-sec doc-declaracion"><h3>${t.declaracion}</h3><p>${t.declaracionTxt}</p>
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
  const t = T[lang] || T.es;
  const vet = c.veterinarios.find((v) => v.id === d.vetId);
  const ident = bloqueIdentificacion(d, vet, c, t);
  const extra = (otra) => `<span>${t.asociado}</span><b>${esc(ref)}-${otra}</b>`;
  const particulares = (ia?.riesgos_particulares || []).filter(Boolean);

  // ---------- Anestesia ----------
  let r = '';
  if (riesgo) {
    r = `<section class="doc-sec doc-riesgo" data-nivel="${riesgo.nivel.replace(' ', '-')}">
      <h3>${t.riesgoTitulo}</h3>
      <div class="riesgo-fila"><p>${t.asaTxt(riesgo.asa)}</p><p class="nivel-chip">${t.nivel}: <b>${riesgo.nivel}</b></p></div>
      <p>${t.refTxt(riesgo, lang)}</p>
      ${riesgo.factores.length ? `<p class="sub">${t.factoresTitulo}:</p><ul>${riesgo.factores.map((f) => `<li>${t.factorLinea(f, lang)}</li>`).join('')}</ul>` : ''}
      ${riesgo.protector ? `<p>${t.protector(riesgo.protector, lang)}</p>` : ''}
      <p>${t.postop(riesgo)}</p>
      <p class="doc-nota">${t.poblacion}</p>
    </section>`;
  }
  const pruebasLista = (d.pruebasRechazadas || []).map((p) => `<li class="check on">${esc(p)}</li>`).join('');
  const pruebas =
    d.analitica === 'rechazada'
      ? `<section class="doc-sec doc-aviso"><h3>${t.renuncia}</h3><p>${t.renunciaTxt(riesgo?.eval || {})}</p>${pruebasLista ? `<ul class="checks">${pruebasLista}</ul>` : ''}</section>`
      : `<section class="doc-sec"><h3>${t.pruebas}</h3><p>${d.analitica === 'no_indicada' ? t.pruebasNoIndicadas : t.pruebasHechas}</p></section>`;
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
    ? `<ul>${proc.complicaciones.map((x) => `<li>${esc(x.texto)} <span class="frec">(${x.frecuencia_pct != null ? fmtPct(x.frecuencia_pct, lang) : t.sinDato})</span></li>`).join('')}</ul>`
    : '<div class="lineas"><i></i><i></i><i></i></div>';
  const fuentesProc = (proc?.complicaciones || []).map((x) => x.fuente).filter(Boolean);
  const total = eur(d.importe, lang);
  const techo = eur(d.techo, lang);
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
    ${particulares.length ? `<section class="doc-sec"><h3>${t.particulares}</h3><ul>${particulares.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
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

/** Lista de comprobación del contenido mínimo de la guía OCV. Devuelve [{titulo, ok, falta}] */
export function comprobar(d, clinica, proc) {
  const vet = clinica.veterinarios.find((v) => v.id === d.vetId);
  const item = (titulo, faltas) => ({ titulo, ok: faltas.length === 0, falta: faltas });
  const f = (cond, txt) => (cond ? [] : [txt]);
  return [
    item('Datos del titular', [...f(d.titularNombre, 'nombre'), ...f(d.titularDni, 'documento'), ...f(d.titularTelefono || d.titularEmail, 'contacto'), ...f(d.titularRelacion, 'relación con el animal')]),
    item('Identificación del animal', [...f(d.nombreAnimal, 'nombre'), ...f(d.especie, 'especie'), ...f(d.edadTexto, 'edad'), ...f(d.microchip, 'microchip')]),
    item('Veterinario responsable', [...f(vet, 'elige un veterinario'), ...f(vet?.colegiado, 'n.º de colegiado')]),
    item('Centro', [...f(clinica.nombre, 'nombre del centro'), ...f(clinica.cif, 'CIF')]),
    item('Procedimiento', [...f(proc || d.procNombreLibre, 'procedimiento')]),
    item('Riesgo anestésico (ASA)', [...f(d.asa, 'clase ASA')]),
    item('Pruebas preanestésicas', [...f(d.analitica, 'indica si se han hecho'), ...(d.analitica === 'rechazada' && !(d.pruebasRechazadas || []).length ? ['qué pruebas se rechazan'] : [])]),
    item('Reanimación (RCP)', [...f(d.rcp, 'código acordado'), ...(d.rcp === 'limitada' && !d.rcpLimites ? ['límites de la reanimación'] : [])]),
    item('Información económica', [...f(d.importe, 'importe'), ...f(d.techo, 'techo de gasto')]),
    item('Antelación', [...f(d.fechaPrevista, 'fecha prevista del procedimiento')]),
  ];
}
