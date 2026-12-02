// POST /functions/v1/generar-consentimiento
// Cobra créditos, llama al modelo y devuelve la revisión. Si el modelo falla, devuelve el cargo.
import { admin, cors, json, usuario } from '../_shared/comun.ts';
import { SISTEMA, VERSION_PROMPT } from '../_shared/prompt.ts';

const MODELO = Deno.env.get('ANTHROPIC_MODEL') ?? 'claude-sonnet-5-5';
const IDIOMAS_LOCALES = ['es']; // la plantilla existe en más idiomas, pero las fichas de procedimiento solo en español
const MAX_HISTORIAL = 60_000; // caracteres

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
  if (req.method !== 'POST') return json(req, { error: 'Método no permitido.' }, 405);

  const user = await usuario(req);
  if (!user) return json(req, { error: 'Sesión caducada. Vuelve a entrar en la plataforma.' }, 401);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json(req, { error: 'Petición mal formada.' }, 400);
  }
  const datos = (body.datos ?? {}) as Record<string, unknown>;
  const idioma = String(body.idioma ?? datos.idioma ?? 'es');
  const traducir = !IDIOMAS_LOCALES.includes(idioma) && body.html_es;
  const historial = String(datos.historial ?? '').slice(0, MAX_HISTORIAL);

  const servicios = ['revision_ia', ...(traducir ? ['traduccion'] : [])];
  const db = admin();

  // 1) Cobrar
  const { data: cargo, error: errCargo } = await db.rpc('cobrar', { p_user: user.id, p_servicios: servicios, p_referencia: String(body.referencia ?? '') }).single();
  if (errCargo) {
    if (errCargo.message?.includes('saldo_insuficiente')) return json(req, { error: 'No tienes créditos suficientes. Recarga para continuar.' }, 402);
    console.error(errCargo);
    return json(req, { error: 'No se ha podido cobrar el servicio. Inténtalo de nuevo.' }, 500);
  }

  // 2) Llamar al modelo
  const entrada = {
    // Defensa adicional: el cliente ya no envía estos campos
    datos: Object.fromEntries(Object.entries(datos).filter(([k]) => !['historial', 'titularNombre', 'titularDni', 'titularDireccion', 'titularTelefono', 'titularEmail'].includes(k))),
    riesgo: body.riesgo ?? null,
    procedimiento: body.procedimiento ?? null,
    historial,
    idioma,
    html_es: traducir ? body.html_es : null,
  };

  let uso = { input_tokens: 0, output_tokens: 0 };
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': Deno.env.get('ANTHROPIC_API_KEY')!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODELO,
        max_tokens: traducir ? 16000 : 2000,
        system: SISTEMA,
        messages: [{ role: 'user', content: JSON.stringify(entrada) }],
      }),
    });
    if (!res.ok) throw new Error(`Modelo ${res.status}: ${await res.text()}`);
    const r = await res.json();
    uso = r.usage ?? uso;
    const texto = (r.content ?? []).filter((c: { type: string }) => c.type === 'text').map((c: { text: string }) => c.text).join('');
    const limpio = texto.replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
    const salida = JSON.parse(limpio);

    // Comprobación de seguridad: ningún porcentaje fuera de las fuentes
    const permitidos = new Set(JSON.stringify([entrada.riesgo, entrada.procedimiento, entrada.datos, historial]).match(/\d+(?:[.,]\d+)?/g)?.map((n) => n.replace(',', '.')) ?? []);
    const revisables = JSON.stringify([salida.riesgos_particulares, salida.justificacion_asa]);
    const sospechosos = (revisables.match(/(\d+(?:[.,]\d+)?)\s?%/g) ?? []).filter((p) => !permitidos.has(p.replace(/\s?%/, '').replace(',', '.')));
    if (sospechosos.length) salida.omisiones = [...(salida.omisiones ?? []), `Revisa estas cifras: la IA las ha escrito y no están en las fuentes (${sospechosos.join(', ')}).`];

    await db.from('uso_ia').insert({ user_id: user.id, referencia: body.referencia, modelo: `${MODELO}@${VERSION_PROMPT}`, tokens_entrada: uso.input_tokens, tokens_salida: uso.output_tokens, idioma, ok: true });
    return json(req, { ...salida, html: traducir ? salida.html : null, coste_centimos: cargo.cobrado_centimos, saldo_centimos: cargo.saldo_centimos });
  } catch (e) {
    console.error(e);
    await db.rpc('devolver', { p_movimiento: cargo.movimiento_id });
    await db.from('uso_ia').insert({ user_id: user.id, referencia: body.referencia, modelo: MODELO, tokens_entrada: uso.input_tokens, tokens_salida: uso.output_tokens, idioma, ok: false, error: String(e).slice(0, 500) });
    return json(req, { error: 'La revisión con IA ha fallado. No se te ha cobrado. Inténtalo de nuevo en unos minutos.' }, 502);
  }
});
