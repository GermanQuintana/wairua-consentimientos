// Webhook de Stripe: abona la recarga cuando el pago se completa.
// Despliega con --no-verify-jwt (Stripe no envía token de Supabase).
import { admin } from '../_shared/comun.ts';

const SECRETO = Deno.env.get('STRIPE_WEBHOOK_SECRET')!;
const TOLERANCIA_S = 300;

async function firmaValida(cuerpo: string, cabecera: string | null) {
  if (!cabecera) return false;
  const partes = Object.fromEntries(cabecera.split(',').map((x) => x.split('=') as [string, string]));
  const t = partes.t;
  const v1 = cabecera.split(',').filter((x) => x.startsWith('v1=')).map((x) => x.slice(3));
  if (!t || !v1.length || Math.abs(Date.now() / 1000 - Number(t)) > TOLERANCIA_S) return false;
  const clave = await crypto.subtle.importKey('raw', new TextEncoder().encode(SECRETO), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const firma = await crypto.subtle.sign('HMAC', clave, new TextEncoder().encode(`${t}.${cuerpo}`));
  const hex = [...new Uint8Array(firma)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return v1.some((s) => s.length === hex.length && s.split('').every((c, i) => c === hex[i]));
}

Deno.serve(async (req) => {
  const cuerpo = await req.text();
  if (!(await firmaValida(cuerpo, req.headers.get('stripe-signature')))) return new Response('firma no válida', { status: 400 });

  const evento = JSON.parse(cuerpo);
  if (evento.type === 'checkout.session.completed' || evento.type === 'checkout.session.async_payment_succeeded') {
    const s = evento.data.object;
    if (s.payment_status !== 'paid') return new Response('pendiente', { status: 200 });
    const user = s.metadata?.user_id || s.client_reference_id;
    const importe = Number(s.metadata?.importe_centimos ?? s.amount_subtotal);
    const { error } = await admin().rpc('abonar', { p_user: user, p_importe: importe, p_stripe_session: s.id });
    if (error) {
      console.error(error);
      return new Response('error', { status: 500 }); // Stripe reintenta
    }
  }
  return new Response('ok', { status: 200 });
});
