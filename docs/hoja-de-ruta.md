# Hoja de ruta

## Hecho (v0.1, 2 dic 2026)

- Página con qué es, qué debe incluir y qué no vale, según la guía OCV.
- Formulario único → consentimiento de anestesia + procedimiento + presupuesto, vinculados.
- Riesgo anestésico determinista (Redondo 2023/2024) y sugerencia de ASA.
- Comprobación de los 10 apartados y aviso de antelación.
- Datos de la clínica, logo y veterinarios guardados en el navegador.
- Documentos en español e inglés; impresión A4 / PDF.
- Los datos del titular no se envían a la IA.
- Plantilla en 8 idiomas (es, en, gl, pt, fr, de, it, ca); interfaz en español e inglés; modo día y noche.
- Backend preparado: créditos, tarifas, Stripe, IA con devolución automática si falla.

## Siguiente

0. **Revisión nativa de las traducciones** de `js/textos-documento.js` (sobre todo los textos legales: declaración, revocación, renuncia).

1. **Probar formatos** con varios casos reales anonimizados y ajustar textos.
2. **Revisión clínica** de `data/procedimientos.json` (22 fichas) y seguir ampliando (luxación de rótula, enucleación, hernia perineal, esplenectomía, CCWO, FHO…), con cifras solo si hay fuente.
2b. **Editor de fichas propias** para que cada clínica añada o adapte procedimientos sin tocar el código.
3. Detectar y avisar si el historial pegado contiene datos del propietario (DNI, teléfono) antes de enviarlo.
4. **Subida de PDF** de analíticas: extraer texto en el navegador (pdf.js) antes de enviarlo.
5. **Integración en la plataforma Wairua**: sesión, sincronizar `clinicas` (tabla ya creada) y logo en Storage.
6. **Envío al cliente días antes**: enlace único, lectura registrada, firma simple con código por SMS o correo, y PDF firmado con sello de tiempo.
7. Modelos de la guía que faltan: hospitalización, alta voluntaria y negativa informada, eutanasia.
8. Revisión legal (ver `docs/legal.md`).
