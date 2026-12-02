# Wairua Consentimiento — notas para trabajar en el repo

- Web estática sin build (HTML + CSS + ES modules). Servir con `python -m http.server 8000`; no funciona con `file://`.
- Estética: la de Wairua Scribe (tinta azul noche, Instrument Serif + Inter, cian `#22c1f1`). La hoja del consentimiento es papel claro (`documento.css`).
- Todo en español de España, en frases claras, sin mayúsculas en etiquetas. Textos de interfaz: atributo `data-en` en el HTML y `tx(es, en)` en `app.js`. Texto del documento: `js/textos-documento.js` (una entrada por idioma, mismas claves).
- Tema: variables CSS; el modo día está en el bloque `[data-tema=dia]` de `style.css`.
- **Regla clínica:** ninguna cifra de riesgo fuera de `data/*.json`, y toda cifra con su cita. No combinar factores de riesgo univariables. Las complicaciones sin fuente van sin porcentaje.
- La IA (Edge Function `generar-consentimiento`) propone; el veterinario decide y firma. El prompt está en `supabase/functions/_shared/prompt.ts`: si cambias el comportamiento, sube `VERSION_PROMPT`.
- Importes siempre en céntimos. El saldo solo se mueve con las funciones SQL `cobrar`, `devolver` y `abonar`.
- `referencias/` (PDF y audio) y `config.js` no se versionan: el repositorio es público.
- Probar la impresión: botón «Imprimir o guardar en PDF» → deben salir las tres hojas en A4.
