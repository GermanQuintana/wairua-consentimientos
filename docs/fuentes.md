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

22 procedimientos, agrupados (reproducción, piel y oído, vías respiratorias, traumatología, abdomen, boca, oncología, otros). Cada uno incluye finalidad, preparación, complicaciones, cuidados, **compromisos del titular** (lo que se compromete a hacer en casa), alternativas y qué pasa si no se hace.

Las cifras salen de los **resúmenes en PubMed** (búsqueda del 2 de diciembre de 2026). Antes de usarlas con clientes, conviene comprobarlas en el texto completo. Cada complicación con cifra lleva la etiqueta corta del estudio y el contexto (tamaño de la serie, condiciones) para que el titular entienda de dónde sale. Sin fuente revisada, `frecuencia_pct` es `null` y el documento dice «sin dato publicado verificado».

Fuentes usadas:

- Bergh MS, Peirone B. Complications of tibial plateau levelling osteotomy in dogs. Vet Comp Orthop Traumatol. 2012;25(5):349-58. doi:10.3415/VCOT-11-09-0122 — *Rotura de ligamento cruzado: TPLO*
- Casale SA, McCarthy RJ. Complications associated with lateral fabellotibial suture surgery for cranial cruciate ligament injury in dogs: 363 cases (1997-2005). J Am Vet Med Assoc. 2009;234(2):229-35. doi:10.2460/javma.234.2.229 — *Rotura de ligamento cruzado: sutura extracapsular lateral*
- Costa M, Craig D, Cambridge T, et al. Major complications of tibial tuberosity advancement in 1613 dogs. Vet Surg. 2017;46(4):494-500. doi:10.1111/vsu.12649 — *Rotura de ligamento cruzado: TTA*
- Evans BJ, Holt DE, Stefanovski D, Sorenmo KU. Factors influencing complications following mastectomy procedures in dogs with mammary gland tumors: 140 cases (2009-2015). J Am Vet Med Assoc. 2021;258(3):295-302. doi:10.2460/javma.258.3.295 — *Mastectomía (parcial, regional o de cadena)*
- Fitzpatrick N, Solano MA. Predictive variables for complications after TPLO with stifle inspection by arthrotomy in 1000 consecutive dogs. Vet Surg. 2010;39(4):460-74. doi:10.1111/j.1532-950X.2010.00663.x — *Rotura de ligamento cruzado: TPLO*
- Grant DC, Harper TAM, Werre SR. Frequency of incomplete urolith removal, complications, and diagnostic imaging following cystotomy for removal of uroliths from the lower urinary tract in dogs: 128 cases (1994-2006). J Am Vet Med Assoc. 2010;236(7):763-6. doi:10.2460/javma.236.7.763 — *Cálculos urinarios: cistotomía*
- Hamilton KH, Henderson ER, Toscano M, Chanoit GP. Comparison of postoperative complications in healthy dogs undergoing open and closed orchidectomy. J Small Anim Pract. 2014;55(10):521-6. doi:10.1111/jsap.12266 — *Orquiectomía (castración del perro)*
- Itoh T, Kojimoto A, Kojima K, Mikawa K, Shii H. Surgical creation of multiple drainage holes versus local injection of corticosteroids for treatment of aural hematomas in dogs: 51 dogs with 71 aural hematomas (2000-2017). J Am Vet Med Assoc. 2021;260(S1):S15-S23. doi:10.2460/javma.20.12.0672 — *Otohematoma: técnica de punch (orificios de drenaje)*
- Jitpean S, Ambrosen A, Emanuelson U, Hagman R. Closed cervix is associated with more severe illness in dogs with pyometra. BMC Vet Res. 2017;13:11. doi:10.1186/s12917-016-0924-0 — *Piómetra: ovariohisterectomía de urgencia (perra)*
- Jitpean S, Ström-Holst B, Emanuelson U, et al. Outcome of pyometra in female dogs and predictors of peritonitis and prolonged postoperative hospitalization in surgically treated cases. BMC Vet Res. 2014;10:6. doi:10.1186/1746-6148-10-6 — *Piómetra: ovariohisterectomía de urgencia (perra)*
- Jones SA, Kennedy SC. Comparison of mortality of brachycephalic dogs undergoing partial staphylectomy using conventional incisional, carbon dioxide laser, or bipolar vessel sealing device. Vet Surg. 2024;53(1):122-130. doi:10.1111/vsu.14002 — *Síndrome braquicefálico: paladar blando (estafilectomía) y narinas*
- Kishi EN, Hulse D. Owner evaluation of a CORA-based leveling osteotomy for treatment of cranial cruciate ligament injury in dogs. Vet Surg. 2016;45(4):507-14. doi:10.1111/vsu.12472 — *Rotura de ligamento cruzado: osteotomía basada en el CORA (CBLO)*
- LeFloch MD, Coronado GS. Outcome of coxofemoral luxation treated with closed reduction in 51 cats. J Feline Med Surg. 2022;24(8):709-714. doi:10.1177/1098612X211041535 — *Luxación de cadera: reducción cerrada y vendaje (Ehmer)*
- Lindsay B, Cook D, Wetzel JM, Siess S, Moses P. Brachycephalic airway syndrome: management of post-operative respiratory complications in 248 dogs. Aust Vet J. 2020;98(5):173-180. doi:10.1111/avj.12926 — *Síndrome braquicefálico: paladar blando (estafilectomía) y narinas*
- Mackenzie G, Barnhart M, Kennedy S, DeHoff W, Schertel E. A retrospective study of factors influencing survival following surgery for gastric dilatation-volvulus syndrome in 306 dogs. J Am Anim Hosp Assoc. 2010;46(2):97-102. doi:10.5326/0460097 — *Dilatación-torsión gástrica: cirugía de urgencia y gastropexia*
- Mathews ME, Barnhart MD. Risk factors for reluxation after toggle rod stabilization for treatment of coxofemoral luxation in 128 dogs. Vet Surg. 2021;50(1):142-149. doi:10.1111/vsu.13498 — *Luxación de cadera: reducción abierta con toggle*
- Moon PF, Erb HN, Ludders JW, Gleed RD, Pascoe PJ. Perioperative management and mortality rates of dogs undergoing cesarean section in the United States and Canada. J Am Vet Med Assoc. 1998;213(3):365-9. PMID 9702224. — *Cesárea*
- Muraro L, White RS. Complications of ovariohysterectomy procedures performed in 1880 dogs. Tierarztl Prax Ausg K Kleintiere Heimtiere. 2014;42(5):297-302. PMID 25323211. — *Ovariohisterectomía / ovariectomía (perra)*
- Schlag AN, Hayes GM, Taylor AQ, et al. Analysis of outcomes following treatment of craniodorsal hip luxation with closed reduction and Ehmer sling application in dogs. J Am Vet Med Assoc. 2019;254(12):1436-1440. doi:10.2460/javma.254.12.1436 — *Luxación de cadera: reducción cerrada y vendaje (Ehmer)*
- Schmidt K, Feng C, Wu T, Duke-Novakovski T. Influence of maternal, anesthetic, and surgical factors on neonatal survival after emergency cesarean section in 78 dogs. Can Vet J. 2021;62(9):961-968. PMID 34475581. — *Cesárea*
- Spåre P, Ljungvall I, Ljungvall K, Bergström A. Evaluation of post-operative complications after mastectomy performed without perioperative antimicrobial prophylaxis in dogs. Acta Vet Scand. 2021;63:35. doi:10.1186/s13028-021-00600-3 — *Mastectomía (parcial, regional o de cadena)*
- Strelchik A, Coleman MC, Scharf VF, et al. Intestinal incisional dehiscence rate following enterotomy for foreign body removal in 247 dogs. J Am Vet Med Assoc. 2019;255(6):695-699. doi:10.2460/javma.255.6.695 — *Cuerpo extraño intestinal: enterotomía*
- Trostel CT, Fox DB. Coxofemoral joint luxation in dogs treated with toggle rod stabilization: a multi-institutional retrospective review with client survey. J Am Anim Hosp Assoc. 2020;56(2):83-91. doi:10.5326/JAAHA-MS-6937 — *Luxación de cadera: reducción abierta con toggle*

Notas:
- **LigaSure:** es un sellador de vasos, no una técnica de ligamento cruzado. El único dato encontrado es en estafilectomía: el sellador bipolar se asoció a más mortalidad que el bisturí o el láser (Jones y Kennedy, 2024). Está en la ficha del síndrome braquicefálico.
- **CBLO / CCWO:** se ha incluido la CBLO (osteotomía basada en el CORA). Si en la clínica se usa la CCWO (osteotomía en cuña craneal), falta añadirla con su fuente.
- **Otohematoma con almohadilla/capitoné:** sin estudio reciente con porcentajes; la ficha lo dice.
- **Cesárea en gatas:** las cifras son de perras.

Para añadir una cifra: rellena `frecuencia_pct`, `fuente` (cita con DOI o PMID), `ref` (autor y año) y, si hace falta, `contexto`.

## Material en `referencias/` (local, no versionado)

PDF de los estudios, la guía OCV, la guía ASA de Zoetis, el informe jurídico y el audio «Firmas que arruinan a médicos y veterinarios». No se suben al repositorio público por derechos de terceros.
