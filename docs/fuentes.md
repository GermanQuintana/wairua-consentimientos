# Fuentes de las cifras

Regla del proyecto: **ningún porcentaje entra en un consentimiento si no está en `data/` con su cita**. La IA recibe estas cifras y tiene prohibido añadir otras; además, la Edge Function marca cualquier porcentaje que no aparezca en las fuentes.

## Mortalidad anestésica (`data/riesgo-anestesico.json`)

| Fuente | Qué se usa |
|---|---|
| Redondo JI, Otero PE, Martínez-Taboada F, Doménech L, Hernández-Magaña EZ, Viscasillas J. *Anaesthetic mortality in dogs: a worldwide analysis and risk assessment.* Vet Rec. 2023;e3604. doi:10.1002/vetr.3604 | Mortalidad global (0,69 %), por ASA con IC 95 % (Resultados) y por categoría (Tabla 2) |
| Redondo JI, Martínez-Taboada F, Viscasillas J, et al. *Anaesthetic mortality in cats: a worldwide analysis and risk assessment.* Vet Rec. 2024;e4147. doi:10.1002/vetr.4147 | Igual para gatos (0,63 %) |
| Cañón Pérez A, et al. *Influence of comprehensive pre-anaesthetic assessment on ASA classification and surgical cancellations in dogs and cats.* Vet Sci. 2025;12:612. doi:10.3390/vetsci12070612 | 16,2 % de procedimientos cancelados tras la evaluación; 45,6 % de esos problemas solo vistos en pruebas complementarias (cláusula de renuncia) |

Definición de muerte relacionada con la anestesia en ambos estudios: desde la premedicación hasta 48 h tras la extubación.

### Cómo se usan

- **Cifra principal:** mortalidad por clase ASA de la especie, con su IC 95 %.
- **Factores:** se listan los grupos del paciente (edad, condición corporal, tipo de procedimiento, urgencia, duración, horario) cuya mortalidad **bruta** en la Tabla 2 supera la global de la especie. **No se combinan** entre sí ni con el ASA: son cifras univariables. Los odds ratios ajustados están solo en la Figura 5 de cada artículo (gráfico); si en el futuro se quiere un modelo multivariable, hay que pedir los coeficientes a los autores.
- **Nivel de riesgo** (bajo/moderado/alto/muy alto) depende solo del ASA: I–II bajo, III moderado, IV alto, V muy alto. Urgencia añade la «E».

### Discrepancia detectada

Gatos ASA V: el texto de Resultados da **33,33 %** (IC 21,97–47,03) y la Tabla 2 da 17/64 = **26,56 %**. Se muestra la cifra del texto (la que tiene intervalo) con una nota en la interfaz. Convendría preguntar a los autores (José I. Redondo, UCH-CEU).

## Clasificación ASA (`data/asa.json`)

Ejemplos resumidos de *ASA Physical Status Classification: A guide for veterinary patients* (Zoetis, 2026, ZPC-05360). Las reglas de sugerencia (soplo, hematocrito, deshidratación, braquicefalia, condición corporal, edad < 12 semanas) proponen una **clase mínima**; el veterinario elige la definitiva.

## Guía colegial (`data/guia-ocv.json`)

Contenido mínimo (10 apartados) y principios de la *Guía colegial del consentimiento informado* (OCV, 2026) y del art. 18 del Código Deontológico. La lista «Lo que no te protege» resume criterios del informe jurídico de referencia (en `referencias/`, solo local): conviene verificar cada sentencia citada en ese informe antes de usarla en comunicación pública.

## Procedimientos (`data/procedimientos.json`)

Complicaciones **sin porcentaje** (`frecuencia_pct: null`). Para añadir una cifra:

1. Localiza un estudio publicado (idealmente multicéntrico y reciente).
2. Rellena `frecuencia_pct` y `fuente` (cita completa con DOI).
3. Indica en el commit la página o tabla de donde sale.

Si no hay cifra, el documento dice «sin dato publicado verificado».

## Material en `referencias/` (local, no versionado)

PDF de los estudios, la guía OCV, la guía ASA de Zoetis, el informe jurídico y el audio «Firmas que arruinan a médicos y veterinarios». No se suben al repositorio público por derechos de terceros.
