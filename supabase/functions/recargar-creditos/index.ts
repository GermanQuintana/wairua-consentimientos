// POST /functions/v1/recargar-creditos { importe_centimos } → { url } de Stripe Checkout
import { cors, json, usuario } from '../_shared/comun.ts';

const MINIMO = Number(Deno.env.get('RECARGA_MINIMA_CENTIMOS') ?? 1000);
const MAXIMO = 20000;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
  const user = await usuario(req);
  if (!user) return json(req, { error: 'Sesión caducada. Vuelve a entrar en la plataforma.' }, 401);

  const { importe_centimos } = await req.json().catch(() => ({}));
  const importe = Math.round(Number(importe_centimos));
  if (!Number.isFinite(importe) || importe < MINIMO || importe > MAXIMO) {
    return json(req, { error: `La recarga tiene que estar entre ${MINIMO / 100} € y ${MAXIMO / 100} €.` }, 400);
  }

  const vuelta = Deno.env.get('URL_APP') ?? 'http://localhost:8000/';
  const p = new URLSearchParams({
    mode: 'payment',
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'eur',
    'line_items[0][price_data][unit_amount]': String(importe),
    'line_items[0][price_data][product_data][name]': 'Créditos Wairua',
    'line_items[0][price_data][product_data][description]': 'Saldo prepago para las funciones con IA',
    customer_email: user.email ?? '',
    client_reference_id: user.id,
    'metadata[user_id]': user.id,
    'metadata[importe_centimos]': String(importe),
    'invoice_creation[enabled]': 'true',
    'tax_id_collection[enabled]': 'true',
    success_url: `${vuelta}?ok=1#creditos`,
    cancel_url: `${vuelta}#creditos`,
  });
  // Si tienes Stripe Tax activado, descomenta para que calcule el IVA:
  // p.set('automatic_tax[enabled]', 'true');

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${Deno.env.get('STRIPE_SECRET_KEY')}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: p,
  });
  const s = await res.json();
  if (!res.ok) {
    console.error(s);
    return json(req, { error: 'No se ha podido abrir el pago. Inténtalo de nuevo.' }, 502);
  }
  return json(req, { url: s.url });
});
