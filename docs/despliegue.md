# Despliegue: Supabase, Stripe y créditos

La web es estática (GitHub Pages, Netlify o el VPS). El backend son Edge Functions de Supabase en el **mismo proyecto que la plataforma Wairua**, para reutilizar la sesión de los usuarios.

## Cómo funcionan los créditos

```
Usuario ──► recargar-creditos ──► Stripe Checkout ──► stripe-webhook ──► abonar() ──► monederos
Usuario ──► generar-consentimiento ──► cobrar() ──► Anthropic ──┬─► OK: respuesta
                                                                 └─► fallo: devolver()
```

- Importes en **céntimos** (enteros).
- `cobrar()` es atómica: descuenta solo si hay saldo (`saldo >= precio`) y escribe el movimiento.
- `abonar()` es idempotente por `stripe_session_id` (Stripe reintenta webhooks).
- Precios en la tabla `tarifas` (`revision_ia` 10 cts, `traduccion` 5 cts): se cambian sin desplegar.
- Recarga mínima 10 € (configurable): con cobros de céntimos, la comisión fija de la tarjeta haría inviable el pago por uso.

## Pasos

```bash
supabase link --project-ref TU_PROYECTO
supabase db push                                  # aplica supabase/migrations
cp .env.example .env                              # rellena claves
supabase secrets set --env-file .env
supabase functions deploy generar-consentimiento
supabase functions deploy saldo
supabase functions deploy recargar-creditos
supabase functions deploy stripe-webhook --no-verify-jwt
```

En Stripe: **Developers → Webhooks → Add endpoint** con
`https://TU_PROYECTO.supabase.co/functions/v1/stripe-webhook` y los eventos
`checkout.session.completed` y `checkout.session.async_payment_succeeded`. Copia el *signing secret* en `STRIPE_WEBHOOK_SECRET`.

En la web, `config.js`:

```js
window.WC_CONFIG = { modo: 'supabase', supabaseUrl: 'https://TU_PROYECTO.supabase.co', supabaseAnonKey: '…' };
```

Si la plataforma no guarda la sesión con la clave estándar de supabase-js, define `window.WC_obtenerToken`.

## Pruebas

- Stripe en modo test con la tarjeta `4242 4242 4242 4242`.
- `supabase functions serve` + `stripe listen --forward-to localhost:54321/functions/v1/stripe-webhook`.
- Comprueba que un fallo del modelo devuelve el cargo (movimiento `devolucion`).
