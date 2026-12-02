// Cliente del backend (Supabase Edge Functions).
// Modo "demo": no hay backend; la IA se simula y no se cobran créditos.
// Modo "supabase": usa la sesión de la plataforma Wairua (el usuario ya está autenticado).

const CFG = window.WC_CONFIG || { modo: 'demo' };
export const modo = CFG.modo === 'supabase' && CFG.supabaseUrl ? 'supabase' : 'demo';

/** Token de la sesión de la plataforma. La plataforma puede definir window.WC_obtenerToken(). */
async function token() {
  if (typeof window.WC_obtenerToken === 'function') return window.WC_obtenerToken();
  // Sesión estándar de supabase-js v2 guardada en localStorage
  const ref = new URL(CFG.supabaseUrl).hostname.split('.')[0];
  try {
    const s = JSON.parse(localStorage.getItem(`sb-${ref}-auth-token`) || 'null');
    return s?.access_token || null;
  } catch {
    return null;
  }
}

async function llamar(fn, body) {
  const t = await token();
  if (!t) throw new Error('Inicia sesión en la plataforma Wairua para usar las funciones de pago.');
  const res = await fetch(`${CFG.supabaseUrl}/functions/v1/${fn}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}`, apikey: CFG.supabaseAnonKey },
    body: JSON.stringify(body || {}),
  });
  const json = await res.json().catch(() => ({}));
  if (res.status === 402) throw Object.assign(new Error(json.error || 'No tienes créditos suficientes. Recarga para continuar.'), { codigo: 'sin_saldo' });
  if (!res.ok) throw new Error(json.error || `El servidor ha respondido con un error (${res.status}).`);
  return json;
}

export async function saldo() {
  if (modo === 'demo') return { saldo_centimos: 0, demo: true };
  return llamar('saldo');
}

export async function recargar(importeEuros) {
  if (modo === 'demo') throw new Error('Las recargas se activan cuando la herramienta está conectada a la plataforma.');
  const { url } = await llamar('recargar-creditos', { importe_centimos: Math.round(importeEuros * 100) });
  location.href = url; // Stripe Checkout
}

/**
 * Pide a la IA el análisis del historial y los textos adaptados.
 * @param payload { datos, riesgo, procedimiento, historial, idioma }
 * @returns { asa_sugerido, justificacion_asa, hallazgos[], riesgos_particulares[], omisiones[], textos{}, idioma, coste_centimos }
 */
export async function generarConIA(payload) {
  if (modo === 'demo') return simulacion(payload);
  return llamar('generar-consentimiento', payload);
}

function simulacion({ datos, riesgo }) {
  const hallazgos = [];
  if (datos.historial?.trim()) hallazgos.push('Simulación: en el modo demo no se lee el historial. Con la IA activa aquí aparecen los hallazgos relevantes para la anestesia.');
  const omisiones = [];
  if (!datos.titularDni) omisiones.push('Falta el documento identificativo del titular.');
  if (!datos.techo) omisiones.push('No hay techo de gasto pactado.');
  if (datos.analitica === 'rechazada' && !datos.pruebasRechazadas?.length) omisiones.push('Indica qué pruebas preanestésicas ha rechazado el titular.');
  if (!datos.rcp) omisiones.push('Falta el código de reanimación (RCP) acordado.');
  return new Promise((r) =>
    setTimeout(
      () =>
        r({
          demo: true,
          asa_sugerido: riesgo?.asaBase || null,
          justificacion_asa: 'Simulación del modo demo: la IA no se ha ejecutado.',
          hallazgos,
          riesgos_particulares: [],
          omisiones,
          textos: {},
          coste_centimos: 0,
        }),
      600,
    ),
  );
}
