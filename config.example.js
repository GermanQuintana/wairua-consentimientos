// Copia este archivo como config.js (config.js no se sube al repositorio).
// modo: 'demo' → todo funciona en el navegador, la IA se simula y no hay cobros.
// modo: 'supabase' → usa la sesión de la plataforma Wairua y las Edge Functions.
window.WC_CONFIG = {
  modo: 'demo',
  supabaseUrl: 'https://TU-PROYECTO.supabase.co',
  supabaseAnonKey: 'TU-CLAVE-PUBLICA-ANON',
};

// Si la plataforma gestiona la sesión de otra forma, define cómo obtener el token:
// window.WC_obtenerToken = async () => (await supabase.auth.getSession()).data.session?.access_token;
