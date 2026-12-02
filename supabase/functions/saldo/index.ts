// POST /functions/v1/saldo → { saldo_centimos, movimientos[] }
import { admin, cors, json, usuario } from '../_shared/comun.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
  const user = await usuario(req);
  if (!user) return json(req, { error: 'Sesión caducada. Vuelve a entrar en la plataforma.' }, 401);
  const db = admin();
  const [{ data: m }, { data: movs }] = await Promise.all([
    db.from('monederos').select('saldo_centimos').eq('user_id', user.id).maybeSingle(),
    db.from('movimientos').select('tipo, importe_centimos, servicio, referencia, creado').eq('user_id', user.id).order('creado', { ascending: false }).limit(20),
  ]);
  return json(req, { saldo_centimos: m?.saldo_centimos ?? 0, movimientos: movs ?? [] });
});
