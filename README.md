# Wairua Consentimiento (beta)

Herramienta para veterinarios que prepara, a partir de un solo formulario, los **consentimientos informados de anestesia y de procedimiento** (vinculados por la misma referencia) y la **hoja de información económica**, conforme a la *Guía colegial del consentimiento informado* de la OCV (2026).

- El **riesgo anestésico** se calcula de forma determinista con las tablas de Redondo et al. (Vet Rec 2023, perros, n = 55.022; Vet Rec 2024, gatos, n = 14.962). La IA nunca pone porcentajes.
- Comprueba los **diez apartados mínimos** de la guía y avisa de lo que falta (DNI, microchip, techo de gasto, código de reanimación, antelación…).
- Añade la **cláusula de renuncia a pruebas preanestésicas** cuando el titular las rechaza, con el dato de Cañón Pérez et al. (Vet Sci 2025).
- Guarda **logo, datos fiscales y veterinarios** de la clínica para los siguientes consentimientos.
- Plantilla del documento en **español, inglés, gallego, portugués, francés, alemán, italiano y catalán**, gratis. La traducción completa (fichas de procedimiento y texto libre), el euskera y la **lectura del historial** con IA van por **créditos prepago**.
- Interfaz en **español e inglés**, con **modo día** (blanco y azul, casillas bien visibles) y **modo noche**.
- Imprime o guarda en PDF (A4) las tres hojas.

Prototipo **no validado** clínica ni jurídicamente. El veterinario revisa y firma cada documento.

## Arrancar en local

**Windows:** doble clic en `iniciar.bat`. Crea `config.js` (modo demo), arranca un servidor y abre el navegador.

**Manual:**

```bash
cp config.example.js config.js
python -m http.server 8000
```

Abre http://localhost:8000. Con `file://` no funciona (módulos JS y `fetch` de los datos).

En **modo demo** todo funciona en el navegador: la IA se simula y no se cobra nada.

## Estructura

```
index.html            Página: qué es, qué debe incluir, qué no vale, herramienta, precio, fuentes
style.css             Interfaz (familia visual de Wairua Scribe)
documento.css         La hoja de consentimiento y la impresión A4
js/app.js             Formulario, vista previa, diálogo de la clínica, impresión
js/riesgo.js          Motor de riesgo determinista y sugerencia de ASA
js/documento.js       Montaje de las tres hojas y comprobación de la guía
js/textos-documento.js  Texto fijo del documento en 8 idiomas
js/ajustes.js         Datos de la clínica (localStorage) y logo
js/api.js             Cliente de las Edge Functions (o simulación en modo demo)
data/                 Única fuente de cifras y textos clínicos (ver docs/fuentes.md)
supabase/             Migración SQL (créditos, tarifas, uso) y Edge Functions
docs/                 Fuentes, aspectos legales, despliegue y hoja de ruta
referencias/          PDF y audio de referencia — SOLO en local, no se suben (derechos de terceros)
```

## Documentación

- [docs/fuentes.md](docs/fuentes.md): de dónde sale cada cifra y cómo añadir más.
- [docs/legal.md](docs/legal.md): guía OCV, AI Act, RGPD y puntos a revisar con un abogado.
- [docs/despliegue.md](docs/despliegue.md): Supabase, Stripe y créditos.
- [docs/hoja-de-ruta.md](docs/hoja-de-ruta.md): qué falta.

## Antes de usarlo con clientes

1. Revisar con el equipo veterinario los textos de `data/procedimientos.json` (están marcados como borrador).
2. Revisar con un abogado los textos fijos de `js/documento.js` (declaración, revocación, cláusula de renuncia).
3. Completar en `index.html` los datos de la empresa marcados como `[pendiente]` (CIF, domicilio social y datos registrales) en el aviso legal y la política de privacidad, y que un abogado revise los textos legales y las condiciones de los créditos.
