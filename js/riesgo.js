// Motor de riesgo anestésico determinista.
// Las cifras salen SOLO de data/riesgo-anestesico.json (Redondo 2023/2024).
// No se combinan factores entre sí: se muestra la mortalidad de referencia por ASA
// y, aparte, los factores presentes que en el estudio tuvieron una mortalidad
// bruta superior a la global de la especie.

const ORDEN_ASA = ['I', 'II', 'III', 'IV', 'V'];
const max = (a, b) => (ORDEN_ASA.indexOf(a) >= ORDEN_ASA.indexOf(b) ? a : b);

export function edadCategoria(edadMeses) {
  if (edadMeses == null || isNaN(edadMeses)) return null;
  if (edadMeses < 3) return 'pediatrico';
  if (edadMeses <= 12) return 'joven';
  if (edadMeses <= 60) return 'adulto';
  if (edadMeses <= 144) return 'senior';
  return 'geriatrico';
}

export function duracionCategoria(minutos) {
  if (!minutos) return null;
  if (minutos < 15) return 'corta';
  if (minutos <= 60) return 'media';
  return 'larga';
}

/** Propone una clase ASA mínima a partir del formulario. Devuelve {clase, motivos[]}. */
export function sugerirASA(d, asa) {
  const r = asa.reglas_sugerencia;
  let clase = 'I';
  const motivos = [];
  // motivos: [{ tipo, valor, clase }] — la interfaz los traduce
  const sube = (nueva, tipo, valor) => {
    if (ORDEN_ASA.indexOf(nueva) > ORDEN_ASA.indexOf('I')) motivos.push({ tipo, valor, clase: nueva });
    clase = max(clase, nueva);
  };
  if (d.soplo && d.soplo !== '0') sube(r.soplo[d.soplo], 'soplo', d.soplo);
  if (d.deshidratacion && d.deshidratacion !== 'no') sube(r.deshidratacion[d.deshidratacion], 'deshidratacion', d.deshidratacion);
  if (d.braquicefalo && d.braquicefalo !== 'no') sube(r.braquicefalo[d.braquicefalo], 'braquicefalo', d.braquicefalo);
  if (d.condicion && r.condicion[d.condicion] !== 'I') sube(r.condicion[d.condicion], 'condicion', d.condicion);
  if (d.edadMeses != null && d.edadMeses < 3) sube(r.edad_pediatrica_menor_12_semanas, 'pediatrico', d.edadMeses);
  const hto = parseFloat(d.hto);
  if (!isNaN(hto) && d.especie) {
    const tramo = r.hto[d.especie].find(([lim]) => hto >= lim);
    if (tramo && tramo[1] !== 'I') sube(tramo[1], 'hto', hto);
  }
  return { clase, motivos };
}

const ETIQUETAS = {
  edad: { pediatrico: 'Edad pediátrica (< 3 meses)', geriatrico: 'Edad geriátrica (> 12 años)', senior: 'Edad senior (5–12 años)' },
  condicion: { caquexico: 'Caquexia', delgado: 'Condición corporal delgada', obeso: 'Obesidad', sobrepeso: 'Sobrepeso' },
  procedimiento: { abdominal: 'Cirugía abdominal', toracico: 'Cirugía torácica', ortopedico: 'Ortopedia o neurocirugía', diagnostico: 'Procedimiento diagnóstico' },
  programacion: { no_programada: 'Anestesia no programada', urgencia: 'Urgencia' },
  duracion: { corta: 'Procedimiento muy corto (< 15 min)', larga: 'Procedimiento largo (> 60 min)' },
  horario: { fuera_de_horario: 'Fuera del horario habitual' },
};

export function nivelDesdeASA(clase) {
  return { I: 'bajo', II: 'bajo', III: 'moderado', IV: 'alto', V: 'muy alto' }[clase] || 'sin clasificar';
}

/**
 * @param d datos del formulario (especie, asa, edadMeses, condicion, categoria, programacion, duracionMin, fueraHorario, analitica)
 * @param R contenido de data/riesgo-anestesico.json
 */
export function evaluar(d, R) {
  const esp = d.especie;
  if (!esp || !R.asa[esp] || !d.asa) return null;
  const ref = R.asa[esp][d.asa];
  const global = R.fuentes[esp].mortalidad_global.pct;
  const F = R.factores[esp];

  const presentes = {
    edad: edadCategoria(d.edadMeses),
    condicion: d.condicion || null,
    procedimiento: d.categoria || null,
    programacion: d.programacion || null,
    duracion: duracionCategoria(d.duracionMin),
    horario: d.fueraHorario ? 'fuera_de_horario' : null,
  };

  const factores = [];
  for (const [grupo, valor] of Object.entries(presentes)) {
    if (!valor || !F[grupo] || F[grupo][valor] == null) continue;
    const pct = F[grupo][valor];
    if (pct > global && ETIQUETAS[grupo]?.[valor]) {
      factores.push({ grupo, valor, etiqueta: ETIQUETAS[grupo][valor], pct });
    }
  }
  factores.sort((a, b) => b.pct - a.pct);

  const protector = d.locorregional && F.locorregional ? { etiqueta: 'Anestesia locorregional prevista', pct: F.locorregional.si } : null;

  const urgente = d.programacion === 'urgencia';
  return {
    especie: esp,
    asa: d.asa + (urgente ? 'E' : ''),
    asaBase: d.asa,
    pct: ref.pct,
    ic95: ref.ic95,
    unoDe: ref.pct > 0 ? Math.round(100 / ref.pct) : null,
    nota: ref.nota || null,
    global,
    nivel: nivelDesdeASA(d.asa),
    factores,
    protector,
    sinAnalitica: d.analitica === 'rechazada',
    eval: R.evaluacion_preanestesica,
    fuente: R.fuentes[esp],
  };
}

export const fmtPct = (n, lang = 'es') =>
  (n < 10 ? n.toFixed(2) : n.toFixed(1)).replace('.', lang === 'en' ? '.' : ',') + (lang === 'en' ? '%' : ' %');
