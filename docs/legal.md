# Aspectos legales y de responsabilidad

> Notas de trabajo, no asesoramiento jurídico. Revisar con un abogado antes de comercializar.

## Lo que hace y lo que no hace

- **Hace:** prepara un borrador, calcula el riesgo de referencia a partir de estudios publicados, comprueba el contenido mínimo de la guía y avisa de omisiones.
- **No hace:** diagnosticar, asignar el ASA, decidir el procedimiento ni firmar. El veterinario elige el ASA, revisa el texto, informa en persona al titular y firma.

Esto se refleja en la interfaz («Tú decides. La herramienta te recuerda») y en el prompt del modelo. El documento impreso sale limpio, como plantilla de la clínica: una vez revisado y firmado, es del veterinario. Si la clínica quiere indicarlo, puede activar en «Datos de la clínica» un pie opcional («Documento preparado con asistencia informática y revisado por el veterinario responsable»).

## Guía colegial OCV (2026)

- Diez apartados mínimos → comprobados en `js/documento.js › comprobar()`.
- Anestesia y procedimiento en documentos separados y vinculados → referencia común `CI-AAAAMMDD-XXXX` con sufijos `-A`, `-P` y `-E`.
- Antelación adecuada → la clínica fija sus días mínimos; la herramienta avisa si la fecha prevista está más cerca.
- Firma: titular registrado o autorizado por escrito; nunca menores de 18 años.
- Presupuesto con techo de gasto y aviso previo si se supera.
- Sin cláusulas de exoneración (nulas frente a consumidores, art. 86 TRLGDCU).

## Reglamento europeo de IA (AI Act, Reglamento (UE) 2024/1689)

Valoración preliminar:

- La veterinaria no figura entre los usos de alto riesgo del anexo III, y el Reglamento de productos sanitarios (que enlaza con el anexo I) se aplica a medicina humana. Previsiblemente es un **sistema de riesgo mínimo**.
- Aplica la **alfabetización en IA** (art. 4): explicar a los usuarios qué hace y qué no hace la herramienta (sección de responsabilidad de la web y esta documentación).
- **Transparencia** (art. 50): el veterinario sabe en todo momento qué parte propone la IA (se muestra aparte, antes de incorporarse). El aviso en el documento del cliente es opcional, porque el texto lo revisa y firma un profesional.
- Trazabilidad: la tabla `uso_ia` registra modelo, versión del prompt, tokens y resultado, sin datos clínicos.

Conviene contrastarlo con el trabajo de EVGAL sobre clasificación de la IA veterinaria.

## Protección de datos (RGPD)

- **Datos del titular** (nombre, DNI, dirección, teléfono): son datos personales. En modo demo no salen del navegador y no se guardan.
- Con la IA activa, los datos del titular (nombre, DNI, dirección, contacto) **no salen del navegador**: se quitan del formulario y, en las traducciones, se sustituyen por marcadores que se reponen al volver. La Edge Function vuelve a filtrarlos por si acaso. Sí se envía el historial que pegue el veterinario: pedir que no incluya datos del propietario.
- Wairua actúa como **encargado del tratamiento** de la clínica: hace falta contrato de encargo (art. 28 RGPD), registro de actividades y lista de subencargados (Supabase, Anthropic, Stripe) con sus garantías de transferencia internacional.
- Alojamiento de Supabase en región UE.
- No se guardan los consentimientos generados en el servidor.

## Pagos

- Créditos prepago con Stripe Checkout; Wairua no ve ni guarda datos de tarjeta.
- Consultar con el gestor el tratamiento del IVA de las recargas (bono de servicios) y la emisión de facturas (Stripe puede emitirlas: `invoice_creation`).
- Definir en las condiciones de uso: caducidad del saldo (si la hay), devoluciones y qué pasa si un servicio falla (la Edge Function ya devuelve el cargo automáticamente).

## Pendiente de revisar con abogado

1. Textos fijos de `js/documento.js`: declaración, revocación, renuncia a pruebas, hallazgos intraoperatorios, RCP.
2. Validez de la firma electrónica cuando se envíe al cliente días antes (eIDAS: firma simple con OTP y registro de evidencias).
3. Condiciones de uso y política de privacidad de la herramienta.
4. Las sentencias citadas en el informe de `referencias/` (algunas de 2026 deben verificarse en CENDOJ antes de citarlas públicamente).
