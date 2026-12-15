# «La historia del día» · registro de cambios

Cada etapa: qué se hizo, qué se comprobó y **qué no cubren las comprobaciones**.

## Etapas 0, 1 y 1b · 22 de noviembre de 2026

### Etapa 0 · Preparar

- **Línea base** del sitio construida con el código de `main` antes de tocar nada (`/`, `/es/`, `/en/`, `/fr/`, `/it/`,
  `/colombia`, `/contraentrega`, `/internacional` y `_redirects` con `/qr`). Dos construcciones seguidas salen idénticas
  byte a byte, así que la comparación es fiable.
- Copiados del paquete, sin reemplazar nada: `CLAUDE.md`, `docs/hoy/`, `herramientas/hoy/` (validador), `hoy/fuentes/`
  (Lora y Work Sans con su licencia OFL) y `datos/hoy_enlaces.csv`, `datos/hoy_formulario.html`, `datos/LEEME_HOY.md`.
- `privado/` copiado al repositorio local y añadido a `.gitignore`. Comprobado con `git check-ignore`:
  `privado/x`, el JSON de diciembre, el motor y `privado/referencia/…` quedan fuera; las fuentes, el validador y los
  datos públicos sí se suben. `git status` no muestra nada de `privado/`.
- También ignorados: lo que el paso `hoy` escribe si se construye dentro del repositorio (`hoy/index.html`,
  `hoy/feed.xml`, `hoy/d/`) y `herramientas/pruebas/node_modules/`.
- **Herramientas de prueba** en `herramientas/pruebas/` (ver su `LEEME.md`):
  - `comparar_sitio.py` (Python): el resto del sitio, antes y después, byte a byte. Con `--prueba` planta 3 defectos
    (una letra en `/colombia`, la línea de `/qr` en `_redirects`, `/contraentrega` borrada): 3/3 detectados.
  - `capturas.js` (Playwright + axe-core por npm, fuera de la construcción): capturas a 390, 820 y 1280 px, axe WCAG A/AA
    y peticiones a terceros. Con `--prueba` planta 4 defectos (imagen sin alt, botón sin nombre, poco contraste,
    petición a un tercero): 4/4 detectados.
  - `probar_hoy.py` (Python): las pruebas de la etapa 1 (abajo).

### Etapa 1 · Validador y construcción

- **Validador** (`herramientas/hoy/validar_hoy.py`, sin tocar; es idéntico al `verificar_diciembre.py` del motor):
  - `python3 -I herramientas/hoy/validar_hoy.py privado/hoy/hoy_2026-12.json` → 31 historias, **0 fallos**;
  - con `--prueba`: **9/9 defectos plantados detectados**, cada uno por su propia regla.
- **`construir.py`, paso `hoy`** (sigue solo con la biblioteca estándar):
  - llama al validador para cada `privado/hoy/hoy_AAAA-MM.json`; si alguno falla (o una fecha está en dos meses), no
    publica nada de `/hoy/`, construye el resto del sitio y sale con código 1;
  - publica `hoy/d/AAAA-MM-DD.json` (el objeto de la historia tal cual, sin cambiar nada) de los 7 días anteriores, el
    de hoy y los próximos N (`--hoy-dias`, por defecto 40);
  - escribe `hoy/index.html` con la historia del día de la construcción escrita dentro, **sin el final ni las fuentes**
    (que lo destriparían); si hoy no hay, la última publicada con una nota amable; antes del lanzamiento, solo un aviso
    («La primera historia del día llega el martes 1 de diciembre de 2026…»);
  - escribe `hoy/feed.xml` (RSS) con los días publicados hasta hoy, con el relato y sin el final;
  - si no existe `privado/hoy/`, se salta con un aviso y el resto del sitio se construye igual (código 0);
  - opciones nuevas: `--hoy-fecha AAAA-MM-DD` (fecha simulada, solo para este paso), `--hoy-dias N`,
    `--hoy-datos CARPETA` (otra carpeta de meses, para las pruebas).
- **Seguridad (regla 1):** con el código anterior, `--salida` copiaba todo el repositorio, así que **`privado/` se habría
  colado en la carpeta para subir** (comprobado). Ahora `--salida` no copia `privado/` (nunca), `herramientas/`, `docs/`,
  `apps-script/`, `README.md` ni `CLAUDE.md`. Ya no hace falta borrar nada a mano antes de comprimir.
- **Regla 7:** las sustituciones de `pagina()` ahora fallan si no encuentran su cadena. Antes pasaban en silencio:
  construir dos veces dentro del repositorio generaba páginas equivocadas sin avisar; ahora se detiene con un mensaje.
- **La página de esta etapa** (`hoy/index.html`): marca de los libros (Lora y Work Sans incrustadas, colores de
  `CLAUDE.md`), antetítulo, título con filete doble, relato, la frase con sus letras a la vista y la figura de su
  recorrido (recortada a su caja), la cuadrícula, la lista, las ranuras del final y «Cómo se juega» en el orden aprobado.
  El juego interactivo llega en la etapa 2.

**Comprobado** (`python3 -I herramientas/pruebas/probar_hoy.py BASE_ANTES`):

| Fecha simulada | JSON publicados | Feed | Portada | Resto del sitio |
|---|---|---|---|---|
| 1 dic. (N = 40) | 31 (1–31 dic.) | 1 día | 1 dic. | idéntico |
| 15 dic. (N = 40) | 24 (8–31 dic.) | 8 días | 15 dic. | idéntico |
| 31 dic. (N = 40) | 8 (24–31 dic.) | 8 días | 31 dic. | idéntico |
| 30 nov. (N = 40) | 31 (1–31 dic.) | 0 días | aviso amable | idéntico |
| 1 dic. (N = 8) | 9 (1–9 dic.) | 1 día | 1 dic. | idéntico |

- Mes con una letra cambiada → código 1, `/hoy/` no publicado, resto del sitio construido.
- Sin `privado/hoy/` → aviso, código 0, `/hoy/` no publicado, resto idéntico.
- Defectos plantados en una construcción buena (15 dic.): un JSON más allá de N días, un JSON que falta, el final
  metido en la portada, un título futuro en el feed y `privado/` en la salida → **5/5 detectados**.
- En cada caso, los JSON publicados son idénticos a los del mes; ni la portada ni el feed llevan ningún final, ni
  títulos de días futuros.
- `feed.xml` es XML bien formado (15 dic.: 8 días; 30 nov.: 0).
- Capturas de `/hoy/` (1 dic.) a 390, 820 y 1280 px: axe sin infracciones, sin peticiones a terceros. Casillas medidas
  en el navegador: 40 × 40 px en 9 × 9 y 36 × 36 px en 10 × 10 a 390 px; sin desborde horizontal.
- Construir dentro del repositorio (como el proyecto antiguo de Cloudflare, sin `privado/`): aviso, código 0; con
  `privado/`, lo generado queda ignorado por git.

### Etapa 1b · Catálogo completo en español

**Pendiente de la confirmación del autor.** No se ha cambiado ningún dato del catálogo. La lista propuesta y las
preguntas están en la conversación del 22 de noviembre. El código ya admite fichas sin enlace de compra
(«Próximamente», sin botón ni precio) y tarjetas tipográficas cuando falta la portada.

### Lo que estas comprobaciones NO cubren

- **La verdad de las historias:** el validador comprueba la forma, la cuadrícula, la frase, el final, las vetadas y las
  repeticiones **dentro del mes**. No comprueba los datos, las fechas ni las fuentes, ni repeticiones entre meses o con
  los libros (vol. 1 y 2, «Navidad con historia», el planificador): eso lo garantiza la conversación del motor.
- **El cambio de día en el dispositivo:** aún no hay JavaScript (etapa 2). La página enseña la historia del día de la
  construcción; si se subiera así una vez al mes, se quedaría en ese día. **No se lanza sin la etapa 2.**
  *(Resuelto en la etapa 2: `hoy/juego.js` pasa a la historia del día del dispositivo.)*
- **Lo publicado por adelantado es legible:** los JSON de los próximos N días y el de hoy (con su final y sus fuentes)
  se pueden leer adivinando la dirección. Es lo previsto en la especificación (como Wordle); con `--hoy-dias 8` se reduce.
- **Cloudflare Pages sin `404.html`:** para una dirección que no existe (por ejemplo, el JSON de un día no publicado),
  Cloudflare devuelve la página principal con código 200, no un 404. El servidor de pruebas sí da 404. El JavaScript
  de la etapa 2 tendrá que comprobar que lo que recibe es un JSON de historia. *(Resuelto en la etapa 2: el juego lo
  comprueba, y el servidor de `probar_juego.js` imita a Cloudflare.)*
- **La construcción real en Cloudflare** (proyecto antiguo, conectado a GitHub) no se ha probado allí; solo aquí, con
  Python 3.13 (el script también se analiza sin errores con Python 3.8 y 3.11).
- **El zip que sube el autor:** se comprueba que la carpeta de salida no lleva `privado/`; no que el autor comprima esa
  carpeta y no la del repositorio.
- **Accesibilidad:** axe automatiza una parte de WCAG; no se ha probado con un lector de pantalla real. La frase y las
  ranuras se dibujan para la vista; para los lectores de pantalla hay una línea con las letras a la vista.
- **Rendimiento:** las fuentes van en TTF (unos 150–190 KB cada una; la página carga 3 o 4). No se ha medido el tiempo
  de carga en un móvil real.
- **El feed** está bien formado, pero no se ha pasado por un validador de RSS ni se ha probado con el servicio de correo.
- **El color del antetítulo:** el ámbar `#b8781f` sobre el fondo no llega al contraste AA para texto, así que el
  antetítulo usa el ámbar oscuro `#8a4f0f`; el ámbar claro queda para filetes y bordes.

### Cómo repetir las comprobaciones

```
python3 -I herramientas/hoy/validar_hoy.py privado/hoy/hoy_2026-12.json --prueba
git worktree add /tmp/base origin/main && python3 -I /tmp/base/herramientas/construir.py --salida /tmp/antes
python3 -I herramientas/pruebas/probar_hoy.py /tmp/antes
python3 -I herramientas/construir.py --salida /tmp/despues --hoy-fecha 2026-12-01
python3 -I herramientas/pruebas/comparar_sitio.py /tmp/antes /tmp/despues --prueba
node herramientas/pruebas/capturas.js /tmp/despues /hoy/
```

## Etapa 2 · La página y el juego · 22 de noviembre de 2026

### Lo que se sacó de la edición interactiva del vol. 1 (y lo que no)

- **Origen:** `privado/referencia/letras_con_historia_interactiva.html` (fuera de git). Sus datos van en dos líneas (los
  56 retos y el final del libro); todo lo demás es código.
- **A `hoy/juego.js`, solo el código del juego, adaptado al JSON diario:**
  - la selección por toques: letra a letra, o la primera y la última de una palabra de la lista;
  - la frase, que se escribe sola en sus huecos al recorrerla desde el principio («Vas bien con la frase: 5 de 24 letras.»);
  - el final: con todo encontrado, las letras que sobran laten y, al tocarlas, caen en su hueco; «Completar el final»
    las pone todas; al completarlo, el final aparece en limpio;
  - el guardado en el navegador.
- **A `hoy/juego.css`, sus estilos,** con la marca de los libros y las fuentes de `hoy/fuentes/` (ya no Google Fonts),
  y con la letra a 18 px o más (el vol. 1 usaba 12–17 px en muchos sitios).
- **Lo que no se trajo:** los 56 retos, el final del libro, las partes, la portada y el índice del libro, los glifos de la
  lista cifrada y las pistas de nivel 3 (no hay en las historias diarias) y «Ver solución» (con pistas sin límite no
  hace falta, y enseñaría el final de golpe).
- **Revisado** con `revisar_juego.py`: ni `juego.js`, ni `juego.css`, ni la página construida llevan nada del vol. 1
  (4519 trozos de 5 palabras de sus textos, 1654 filas y columnas de sus cuadrículas, 56 frases con huecos y 56 listas
  de palabras). 6/6 defectos plantados detectados. De paso: las 31 historias de diciembre no comparten ningún trozo de
  texto, fila de cuadrícula ni lista de palabras con el vol. 1.

### La página

- Arriba, «← Libros de Edwin Zar»; antetítulo «LA HISTORIA DEL DÍA · 4 DE DICIEMBRE»; título con filete doble; la fecha
  del hecho; el nivel («Nivel 1» o «Nivel 2», con su marca de cuadros), tomado de `tipo` sin recalcularlo.
- El relato; la frase con las letras de `pagina.frase_visible` (tal cual) y la figura de su recorrido; un campo para
  escribir la frase completa («Todavía no. Relee el relato: la frase está ahí, tal cual.», sin regañar).
- «Cómo se juega» (desplegable, el texto aprobado) entre la frase y la cuadrícula.
- La cuadrícula, con la cuenta («2 de 5 palabras · la frase: pendiente»), los botones «Pista», «Quitar selección» y
  «Empezar de nuevo» (se confirma en la propia página: el primer toque pregunta y el segundo borra), las
  `indicaciones` del JSON y la lista de palabras.
- **Colores:** como dice «Cómo se juega», un color para las palabras (verde claro) y otro para la frase (ámbar claro).
  La frase, además, va en negrita y con la línea de su recorrido encima; las que sobran llevan un aro; en la lista, las
  encontradas se tachan y llevan ✓. Nada depende solo del color.
- **Al resolver:** el final en limpio, «Resuelta con N pistas» (o «sin pistas») y las fuentes en un desplegable (solo
  entonces: destripan el final). «Compartir», el correo y el botón al libro llegan en la etapa 3.
- **Días anteriores:** los 7 anteriores que estén publicados, con «✓ Resuelta» en los resueltos, y «Esta semana: N de 7».
- En el ordenador (desde 980 px), dos columnas: el texto a la izquierda y la cuadrícula a la derecha.

### El día, el guardado y la semana

- **El día lo decide la fecha del dispositivo** (su hora local). `#AAAA-MM-DD` en la dirección abre uno de los 7 días
  anteriores; una fecha futura o más antigua no se enseña: sale la de hoy, con la nota «Esa historia no está
  disponible. Esta es la de hoy.».
- **Si falta la de hoy,** la última publicada con la nota amable de la etapa 1. **Antes del lanzamiento,** el aviso.
- **Lo que llega se comprueba** antes de usarlo: que sea un JSON, de esa fecha, con la cuadrícula, las palabras, la frase
  y las letras del final que cuadran. Así, la página HTML que da Cloudflare cuando falta un archivo se rechaza.
- **Guardado** en `localStorage`, clave `lch-hoy-v1`, por fecha: palabras encontradas, frase encontrada o escrita,
  letras del final puestas, pistas pedidas y si está resuelta. «Empezar de nuevo» borra lo encontrado, pero no la
  cuenta de pistas ni que ya se resolvió (para la semana).
- **«Esta semana: N de 7»:** las historias resueltas de lunes a domingo; el lunes vuelve a empezar. Nada de rachas.
  La semana del lanzamiento cuenta 6 (el lunes 30 de noviembre no hay historia).

### Pistas

Sin límite y escalonadas, como dice la especificación: la primera pulsación hace parpadear la primera letra de la
primera palabra de la lista que falte; la segunda, la palabra entera; si se está recorriendo la frase, la casilla
siguiente; con todas las palabras encontradas, la primera casilla de la frase. Se cuentan y se guardan (para
compartir en la etapa 3); no se cobran.

### Accesibilidad

- Letra de 18 px o más en todo el texto (medida elemento por elemento en las pruebas).
- Botones, campos y enlaces sueltos de 44 px o más en 390 px. Las casillas, de 36 a 40 px en 390 px (40 en 9 × 9, 36 en
  10 × 10) y de 44 px en tableta y ordenador. Ver «Decisiones», punto 2.
- Contraste AA (axe sin infracciones); sin cronómetro; respeta «reducir movimiento» del sistema (sin latidos ni saltos).
- Con el teclado: la cuadrícula es una sola parada del tabulador; las flechas mueven; Intro o espacio tocan la letra.
- Con lector de pantalla: cada casilla dice su letra, su fila, su columna y su estado; la frase y el final tienen su
  versión en texto; los avisos se leen solos.

### Cambios en `construir.py`

- La página enlaza `hoy/juego.css` y `hoy/juego.js` (el CSS de la etapa 1 pasó de `construir.py` a `hoy/juego.css`).
- Lleva `#hoy-config`, **solo con fechas:** los días publicados, el primero de todos y, en una prueba, la fecha fijada.
- La historia escrita dentro sigue igual (para buscadores y sin JavaScript), sin el final.
- **`--hoy-prueba`:** la página queda fijada en `--hoy-fecha`, con el aviso «Versión de prueba… No es para publicar.» y
  `noindex`. Sirve para que el autor juegue antes de tiempo; esa carpeta **no se sube como sitio definitivo**.

### Comprobado

| Prueba | Resultado |
|---|---|
| `probar_juego.js`: el 1 (nivel 1, 9 × 9), el 3 y el 4 de diciembre (nivel 2, 10 × 10), en 390, 820 y 1280 px | 9 de 9 resueltas tocando la pantalla (palabras por su primera y su última letra, y letra a letra; la frase antes y después de las palabras; las que sobran en desorden y con «Completar el final»); el final exacto, letra a letra y en limpio; al encontrar cada palabra y la frase, todas sus letras quedan pintadas, también las compartidas |
| Medidas en esas 9 | casillas de 40 px (9 × 9) y 36 px (10 × 10) en 390 px, de 44 px en 820 y 1280; botones y enlaces de 44 px o más; ningún texto de menos de 18 px; sin desborde |
| axe, red y errores, antes y después de resolver | sin infracciones; ninguna petición a terceros; ningún error de JavaScript |
| Guardado | al recargar, sigue resuelta |
| Comportamiento (30 comprobaciones) | semana (1 de 6 el 4 de diciembre; 0 de 7 el lunes 7), días anteriores, pistas escalonadas y contadas, la frase escrita, toques sueltos, «Empezar de nuevo» en dos toques, el 1 de enero sin enero, la página de Cloudflare cuando falta un archivo, el JSON de otro día, fechas en la dirección, Madrid y Bogotá en el mismo instante, el 30 de noviembre y sin JavaScript: todo bien |
| Defectos plantados (`--prueba`) | 22/22 detectados: 11 en la página y 11 en copias de `juego.js` con un fallo a propósito (entre ellos, el de las letras compartidas del 24 de noviembre) |
| `revisar_juego.py` | nada del vol. 1; 6/6 defectos plantados |
| `probar_hoy.py` (etapa 1, otra vez, con la página nueva) | todo bien; 7/7 defectos plantados (2 nuevos: una fecha de más en `#hoy-config` y una construcción de prueba subida); escenario nuevo con `--hoy-prueba` |
| El resto del sitio | idéntico byte a byte en todos los escenarios |

Las capturas (antes y después de resolver, en los tres anchos) se revisaron a ojo.

### Decisiones que tomé (y preguntas para el autor)

1. **Arrastrar el dedo.** La especificación dice que el vol. 1 se juega «arrastrando, o tocando la primera y la última
   letra», pero el código del vol. 1 no tiene arrastre: se toca letra a letra, o la primera y la última de una palabra.
   He dejado exactamente eso (lo probado con los 56 retos). Añadir el arrastre sería un cambio.
   En un móvil, arrastrar sobre una cuadrícula que ocupa todo el ancho choca con desplazar la página.
   **Decidido por el autor el 24 de noviembre: sin arrastre.**
2. **44 px y las casillas.** `CLAUDE.md` pide «casillas y botones de 44 px o más en un móvil de 390 px», y `ESPEC.md`,
   casillas de 36 a 40 px en 390 px. En 390 px no caben 10 casillas de 44 px (440 px). He aplicado 44 px a botones,
   campos y enlaces, y de 36 a 40 px a las casillas, como dice `ESPEC.md`.
3. **Las fuentes, al resolver.** No están en la lista de §2 de la especificación, pero el tono de la casa es riguroso y
   las historias llegan con dos fuentes. Van en un desplegable, solo al resolver.
   **Decidido por el autor el 24 de noviembre: se quedan.**
4. **Sin «Ver solución»**, por lo dicho arriba. «Empezar de nuevo» se confirma en la propia página, en dos toques
   (24 de noviembre): las ventanas de confirmación del navegador no funcionan en algunos navegadores que van dentro
   de otras aplicaciones, como el de WhatsApp, ni en la página de prueba de Claude.

### Correcciones tras la primera prueba del autor · 24 de noviembre

El autor jugó en su móvil y avisó: «No funcionan siempre a la primera. Tuve que seleccionar las palabras varias veces.
El mensaje final no se deja resolver».

- **El fallo (mío):** en 28 de los 31 días hay letras compartidas (28 entre dos palabras que se cruzan y 41 entre una
  palabra y la frase). El juego pintaba cada letra compartida para una sola de sus palabras, así que al encontrar la
  otra parecía que le faltaba una letra y que la selección no había funcionado. El vol. 1 sí las pintaba bien; el fallo
  entró al adaptarlo. **Corregido:** se pintan para todas sus palabras; si es de una palabra y de la frase, lleva los dos
  colores, partida en diagonal. Lo vigila una comprobación nueva en cada una de las 9 partidas, con su defecto plantado.
- **Selección más tolerante:** si un toque no encaja con lo elegido (no hay palabra ni frase que lleve todas esas
  letras), se empieza de nuevo desde esa letra: un toque suelto ya no estropea la palabra siguiente, y la primera y la
  última letra funcionan aunque antes se haya tocado otra. Con 3 letras o más ya elegidas (por ejemplo, a media frase),
  el toque que no encaja se ignora, con un aviso, para no perder lo recorrido. Tocar otra vez la última letra elegida la
  quita. Es una pequeña ayuda (al empezar de nuevo se sabe que esas letras no van juntas); con pistas sin límite, no
  cambia nada.
- **El final, explicado:** mientras falte algo por encontrar, bajo los huecos del final se lee «Cuando encuentres en la
  cuadrícula las N palabras y la frase, las letras que sobran latirán: tócalas y caerán aquí»; si la frase solo se ha
  escrito, se avisa de que falta encontrarla en la cuadrícula.
- **Pendiente en la conversación del motor (contenido, regla 2):** el autor pide finales un poco más cortos y unas tres
  palabras más en la lista. Propuesta enviada al autor para el motor: final de 15 a 25 letras (unas 3 a 5 palabras),
  lista de 7 a 9 palabras, cuadrícula de 9 × 9 o 10 × 10 como ahora (más grande no cabe en un móvil con casillas de
  36 px). **Ojo:** el validador de aquí exige listas de 4 a 6 palabras; con el mes nuevo tiene que llegar también el
  verificador nuevo del motor (`validar_hoy.py`), o el paso `hoy` no publicará nada. Mientras tanto, diciembre tal como
  está funciona con el juego corregido.

### Lo que estas comprobaciones NO cubren

- **Dispositivos de verdad:** todo se probó en Chromium (Playwright) imitando 390, 820 y 1280 px. No en un iPhone ni un
  iPad de verdad (Safari), ni en Android. Por eso el autor juega en su móvil y su tableta (etapa 4).
- **Navegadores antiguos:** el juego usa JavaScript de 2017 en adelante. En uno más viejo no se carga y se queda la
  página escrita (se puede resolver en papel); no se ha probado en ninguno.
- **Un lector de pantalla de verdad:** axe y las etiquetas se comprueban; no se ha usado VoiceOver ni TalkBack.
- **El reloj del dispositivo:** si está mal, la persona ve otro día. Es lo que pide la especificación.
- **Navegadores que bloquean `localStorage`:** se juega igual, pero no se guarda nada.
- **Los días de más de una semana:** la página solo enlaza los 7 anteriores, pero con una subida al mes los JSON de los
  días más antiguos de esa ventana siguen en el servidor hasta la siguiente subida (con `--hoy-dias 8` y una subida
  por semana, apenas).
- **Cloudflare de verdad:** el servidor de las pruebas imita sus reglas (direcciones sin `.html` y la página principal
  cuando falta un archivo), pero no se ha probado allí.
- **Rendimiento:** no se ha medido el tiempo de carga en un móvil real (las fuentes van en TTF).
- **`revisar_juego.py` en textos largos:** la regla de «3 palabras de una misma lista» puede dar falsos avisos con
  palabras corrientes. Pasado sobre este mismo `CAMBIOS.md`, avisa de ANCHO, COLOR y ESPACIO (están en una lista del
  vol. 1 y aquí en frases normales). En `juego.js` y `juego.css`, que es lo que se revisa, no hay ninguna.

### Cómo repetir las comprobaciones

```
python3 -I herramientas/construir.py --salida /tmp/hoy4 --hoy-fecha 2026-12-04
node herramientas/pruebas/probar_juego.js /tmp/hoy4 privado/hoy/hoy_2026-12.json --salida /tmp/capturas --prueba
python3 -I herramientas/pruebas/revisar_juego.py privado/referencia/letras_con_historia_interactiva.html --prueba
git worktree add /tmp/base origin/main && python3 -I /tmp/base/herramientas/construir.py --salida /tmp/antes
python3 -I herramientas/pruebas/probar_hoy.py /tmp/antes
```

Para jugar antes de tiempo (carpeta de prueba, fijada en el lunes 7 de diciembre, con los días 1 a 7). El 24 de
noviembre se puso también, para el autor, en una página privada de Claude, que solo se abre con su cuenta: la misma construcción,
con el estilo, el código y las fuentes dentro de la página y los 7 días aparte. Se probó antes en local con una
política de seguridad parecida y dentro de un marco aislado (allí no se puede guardar, pero se juega igual).

```
python3 herramientas/construir.py --salida /tmp/prueba-hoy --hoy-fecha 2026-12-07 --hoy-dias 0 --hoy-prueba
```

## Etapa 3 · Compartir, correo, privacidad, el libro y la cabecera · 26 de noviembre de 2026

### Compartir

- **Al resolver**, un botón «Compartir». En el móvil abre su menú de compartir (WhatsApp…); en el ordenador, copia el
  texto («Copiado. Pégalo donde quieras.»). Si no se puede copiar, el texto aparece a la vista, ya seleccionado.
- **El texto**, sin una sola letra de la cuadrícula:

  ```
  La historia del día · 1 ene. 2027
  «Título de la historia»
  Resuelta con 1 pista
  🟧⬜⬜⬜⬜🟧
  🟧⬜⬜⬜⬜🟧
  🟧🟧🟧🟧🟧🟧
  ediciones-edwin-zar.pages.dev/hoy
  ```

  (Ejemplo inventado, con el formato de la especificación: aquí no se pone ninguna historia que no haya llegado.)

  La figura es el recorrido de la frase, recortado a su caja y reducido a 6 × 6 como mucho. La dirección sale del
  `canonical` de la página: es la del sitio, también en una prueba.
- **Prueba:** el texto se lee línea a línea; fuera del título, la fecha y la dirección no puede haber ninguna letra, y la
  figura tiene que ser la del recorrido (calculada aparte en la prueba). En el móvil (390 px, con el menú de compartir
  simulado) y en el ordenador (1280 px, leyendo el portapapeles). **Defecto plantado:** una letra de la cuadrícula metida
  en el texto → detectado.

### «Más historias como esta»

- Al resolver: «Hay más historias como esta en «Letras con historia», de Edwin Zar.» y el botón **«Más historias como
  esta»**, que lleva a la ficha del libro en el catálogo: `../es/#es/letras-con-historia` (abre `/es/` en esa ficha; el
  ejemplo de la especificación, `/es/#letras-con-historia`, no funciona con las direcciones del catálogo).
- Si `datos/hoy_enlaces.csv` trae un enlace de Amazon Attribution para el libro, el botón lleva ahí (se abre aparte). Un
  enlace que no sea de Amazon detiene la construcción.
- El título y el autor salen del catálogo. **Pruebas:** el botón lleva a la ficha y la ficha existe; defectos plantados:
  el botón a otra parte (en la página y en `juego.js`) → detectados.

### El correo y la privacidad

- **El formulario** sale de `datos/hoy_formulario.html` (ahora vacío: no aparece). Cuando tenga algo, se enseña al resolver,
  con el título «Recibe cada domingo las historias de la semana», la nota de la doble confirmación y de la baja, y el
  enlace «Cómo tratamos tus datos» a `/privacidad/`.
- **Solo HTML:** si el formulario lleva scripts, imágenes, estilos, `src=`, `on…=` o `javascript:`, no se publica (la
  página no puede llamar a terceros hasta que se envía). Tiene que ser un `<form method="post" action="https://…">`.
  Al servicio de correo hay que pedirle la versión «HTML» de su formulario.
- **La página `/privacidad/`** sale de `datos/hoy_privacidad.md`: **un borrador para que lo revise el autor** (no es
  asesoría legal). Dice quién recoge los datos, cuáles y para qué, con qué servicio, la doble confirmación, cómo darse de
  baja, los derechos (Ley 1581 de Colombia y RGPD) y que no hay anuncios ni rastreadores.
  - Le faltan datos: el correo de contacto, el servicio de correo y el enlace a su política, y la fecha (van entre
    `[[ ]]`). Mientras empiece por «BORRADOR» o tenga algo entre `[[ ]]`, **el formulario no se publica** y la
    construcción sale con un error (y sin zip).
  - Ni el borrador ni `datos/sitios.csv` se copian al sitio.
- **Pruebas** (`probar_hoy.py`): formulario y privacidad revisada → se publican los dos; formulario con un script → no;
  formulario con la privacidad en borrador → no. En el navegador (`probar_juego.js`): el formulario está escondido hasta
  resolver, aparece dentro del final y no llama a nadie. Defecto plantado: el formulario que no aparece → detectado.

### `_redirects` y la cabecera del catálogo

- `/historia-del-dia` → `/hoy/` (301), en los sitios con `/hoy/` (hoy, el completo).
- **Enlace en la cabecera del catálogo** (texto `enlace_hoy` de `datos/textos.csv`, en los seis idiomas): «📖 La historia
  del día · una historia real y una sopa de letras cada día» (en `/en/`, `/fr/` e `/it/`, en su idioma, avisando de que
  la historia está en español). Una píldora clara de 44 px sobre el azul.
  - Solo en `/` y en las páginas de idioma: **las de pedidos (`/colombia`, `/contraentrega`) y `/internacional` no
    cambian.**
  - Solo en los sitios que llevan `/hoy/`: el sitio Amazon no lo tiene, ni el texto en su `textos.csv`.
- **Prueba:** el resto del sitio solo cambia, respecto a la línea base de antes de `/hoy/`, en ese enlace (una línea en
  cada página), su estilo (4 líneas de `estilos.css`) y su texto (una fila de `textos.csv`); cualquier otra diferencia
  es un fallo. Defectos plantados: sin el enlace en la principal, el enlace metido en `/colombia` → detectados.

### Comprobado

| Prueba | Resultado |
|---|---|
| `probar_hoy.py` | todos los escenarios bien; los 3 casos del formulario bien; 10/10 defectos plantados |
| `probar_juego.js` | las 9 partidas y 34 comprobaciones de comportamiento (4 nuevas: compartir en el móvil y en el ordenador, el botón del libro y el formulario); defectos plantados: ver el registro de la ejecución con `--prueba` |
| `comprobar_sitios.py` | el sitio Amazon sigue sin nada de Hotmart ni de los pedidos de Colombia, y sin el enlace a /hoy/; 11/11 defectos |
| `revisar_juego.py` | nada del vol. 1 |
| Construcción con Python 3.11 | idéntica a la de Python 3.13 (salvo `version.txt`) |

### Lo que estas comprobaciones NO cubren (etapa 3)

- **WhatsApp de verdad:** el menú de compartir se ha simulado; no se ha compartido desde un móvil real. Cómo se ve el
  texto (los cuadrados de colores) depende del teléfono.
- **El formulario real:** no hay formulario todavía; se probó con uno de ejemplo. Cuando el autor elija el servicio
  (Kit o Brevo), hay que probar el alta y la doble confirmación de verdad.
- **El texto de privacidad** es un borrador: no es asesoría legal.
- **Si el validador falla** (un mes con un error), el enlace de la cabecera sigue apuntando a `/hoy/`, que no se publica;
  la construcción sale con error y sin zip, así que no se sube.

## Etapa 4 · Ensayo general · 27 de noviembre de 2026

- **La construcción de lanzamiento:** `python3 herramientas/construir.py --sitio completo --salida … --zip`, desde el
  commit `fb0793c` (el mismo que está en `main`), el 27 de noviembre. Publica las 31 historias de diciembre; la portada
  escrita enseña el aviso (la primera historia llega el 1 de diciembre) y el feed aún está vacío. El juego pasa solo al
  día del dispositivo, así que esta misma carpeta sirve para todo diciembre.
- **`herramientas/pruebas/ensayo.js`, sobre esa carpeta exacta**, con la fecha del dispositivo:

  | Día | Sale |
  |---|---|
  | 30 de noviembre | solo el aviso, sin cuadrícula |
  | 1, 15 y 31 de diciembre | la historia de ese día |
  | 1 de enero, sin el archivo de enero | la del 31 de diciembre, con la nota amable |

  En todos, ninguna petición a terceros y ningún error. La cabecera del catálogo lleva a `/hoy/`; `_redirects` (`/qr` al
  sitio Amazon, `/digital`, `/historia-del-dia`) y `version.txt` («sitio: completo»), bien. 2/2 defectos plantados (el
  archivo del 15 que falta y una petición a un tercero).
- **Capturas y axe** del catálogo y de `/hoy/` (390, 820 y 1280 px): `/hoy/` sin infracciones; el enlace nuevo de la
  cabecera, bien. **En el catálogo del sitio completo, axe señala el contraste de los botones naranjas de Hotmart**
  (texto blanco sobre `#f04e23`): es de antes (no lo ha traído este trabajo) y no se ha cambiado sin preguntar al autor.
- **El autor ya jugó** en su móvil (página privada de prueba en Claude) y sus avisos se corrigieron (letras compartidas,
  toques sueltos).

### Lanzamiento (30 de noviembre): pasos del autor

1. Subir `sitio-completo-2026-11-27.zip` a `ediciones-edwin-zar` (Create deployment). **No antes del 30**: el zip lleva
   ya las historias de diciembre.
2. Abrir `https://ediciones-edwin-zar.pages.dev/version.txt`: tiene que decir `sitio: completo`.
3. Activar **Web Analytics** en el panel de Cloudflare (sin cookies).
4. Probar en el móvil `ediciones-edwin-zar.pages.dev/hoy/` (el 30, el aviso; el 1, la primera historia) y `/qr` (tiene que
   acabar en el sitio Amazon).

**Antes del 15 de diciembre:** el mes de enero en `privado/hoy/` y una subida nueva (si no, desde el 1 de enero se ve la del
31 de diciembre con la nota amable).

## Etapa 1b · Los libros nuevos de Amazon · 3 y 4 de diciembre de 2026

El autor mandó las cubiertas de KDP (PDF) y las capturas de su estantería de KDP.

- **En `datos/catalogo.csv`** (español):
  - «Navidad con historia», tapa blanda `B0HTDY2QF2`;
  - «Planear y recordar», tapa blanda `B0HT6YG1V1` y tapa dura `B0HT4T5G9T`.
- **Descripciones:** el texto de sus contracubiertas, sin inventar nada; en «Planear y recordar», sin la etiqueta «Hábito
  mental» (regla 3: se queda «un hábito de lectura, atención y concentración»).
- **Orden:** los libros de Edwin Zar primero (Letras con historia 1, Navidad 2, Planear 3) y el cuaderno de Memini Zar
  después (de 2 a 4).
- **Portadas** (`portadas/navidad-con-historia-es.jpg` y `planear-y-recordar-es.jpg`, 600 × 900):
  - la cubierta delantera recortada del PDF, sin el sangrado;
  - la de Navidad es de 8,5 × 11 pulgadas: se completa arriba y abajo con su mismo color de fondo para llegar a 2:3
    (si no, `object-fit: cover` le cortaba los lados).
- **Tapa dura:**
  - columna nueva `ASIN tapa dura` y botón «También en tapa dura» en la ficha (`app.js` y `construir.py`), en los 6
    idiomas (`tapa_dura` en `textos.csv`);
  - lleva a la tienda del país elegido si está en `TAPA_DURA` (US, GB, DE, FR, ES, IT, CA, AU); si no, a Amazon.com;
  - Japón no tiene tapa dura de KDP; NL, PL, SE, BE e IE no están confirmadas.
- **Fila de portadas de la cabecera** (fallo de antes, que los libros nuevos empeoraban):
  - con `justify-content: center`, si no cabían, las primeras quedaban escondidas a la izquierda sin poder deslizar
    hasta ellas (a 820 px, la primera empezaba a −48 px con 8 portadas y a −160 px con 10);
  - ahora se centra con márgenes automáticos: a 820 px empieza en la primera; a 1280 px, centrada como antes.

### Comprobado (4 de diciembre)

- `comprobar_sitios.py --prueba`: 11/11 defectos plantados; el sitio Amazon (24 archivos), sin nada de Hotmart ni de los
  pedidos de Colombia. La línea base es la construcción nueva: el sitio completo cambia a propósito.
- Diferencia del HTML antes y después:
  - `/`, `/es/`, `/colombia`, `/contraentrega` e `/internacional`: las dos fichas nuevas y las dos portadas de la
    cabecera; las demás páginas de idioma, solo las portadas;
  - `_redirects` (`/qr`), igual.
- En Chromium (prueba de un solo uso, fuera del repositorio):
  - con el país guardado ES, US, FR, GB, NL, JP y CO, el botón de tapa dura lleva a amazon.es, .com, .fr, .co.uk, .com,
    .com y .com; al cambiar de país en el selector, cambia;
  - mide 47 px a 390 px;
  - con España quitada de `TAPA_DURA` (defecto plantado), salta;
  - la fila de portadas, con `justify-content: center` de vuelta (defecto plantado), vuelve a esconder la primera.
- `capturas.js` (390, 820 y 1280 px):
  - sitio Amazon, `/` y `/es/`: sin infracciones de axe y sin terceros;
  - sitio completo: las mismas dos de antes (botón naranja de Hotmart `.a-hot` y botón verde de WhatsApp `.wa` en
    `/colombia`), sin cambios.

### Publicado en el sitio Amazon (4 de diciembre)

- PR 16 unido a `main` (`647b4f2`), con el visto bueno del autor. Unos 30 segundos después, `version.txt` decía
  `sitio: amazon · construido: 2026-12-04 04:32 · commit: 647b4f2`.
- Los 22 archivos que se sirven son idénticos, byte a byte, a los de una construcción local limpia del mismo contenido
  (sin contar `version.txt`; `_redirects` no se sirve). Al comparar, las páginas se piden con barra (`/es/`):
  `/es/index.html` da un 308 a `/es/`.
- En Chromium, sobre la red (`/es/` a 390 px):
  - con el país ES, US, GB y CO, el botón de tapa dura lleva a amazon.es, .com, .co.uk y .com; mide 47 px;
  - las portadas nuevas cargan;
  - sin errores de JavaScript, sin peticiones a otros dominios y sin desborde;
  - defecto plantado (España fuera de `TAPA_DURA`): detectado.
- `/qr` → 302 → `/`, como antes.

### Lo que respondió el autor (4 de diciembre) y lo que cambió

- **«No vamos a modificar nada referente a pedidos Colombia»:**
  - la pestaña Colombia (en `/colombia` y `/contraentrega`) enseñaba todos los libros del catálogo, así que con los nuevos
    habría cambiado;
  - ahora enseña solo los de la app de pedidos (`apps-script/libros-colombia.csv`): los mismos 8 de antes;
  - `construir.py` escribe sus ID en `LIBROS_COLOMBIA` y falla si alguno no es un libro visible del catálogo;
  - el sitio Amazon no lleva nada de esto (el código va entre marcas `@colombia`).
- **El subtítulo de Navidad no tiene errores:** lo confirma el autor.
- **La tapa dura, en un sitio aparte:**
  - sección «En Amazon · tapa dura», con una ficha propia de «Planear y recordar»;
  - la portada es la misma: la cubierta delantera del PDF de tapa dura tiene el mismo diseño;
  - se compra en la tienda del país elegido si está en `TAPA_DURA`; si no, en Amazon.com;
  - la ficha no dice «Aún no está en…», porque las tiendas de Europa sin confirmar podrían tenerla;
  - arriba, botones de acceso a las secciones: «📦 Amazon · tapa blanda», «📕 Amazon · tapa dura» y, en el sitio completo,
    el de Hotmart. Antes solo salían en el completo; ahora salen en cualquier página con más de una sección;
  - la ficha de tapa blanda conserva su botón «También en tapa dura»;
  - al pulsar un botón de acceso en el móvil, la barra de idiomas (fija arriba) tapaba el título de la sección. Pasaba
    ya con el de Hotmart. Ahora `.seccion` lleva `scroll-margin-top: 70px`, como las fichas.
- **Hotmart, en el sitio completo** («estos libros deben estar … para Hotmart y Amazon también»):
  - «Navidad con historia», con su portada;
  - «Planificador» pasa a «Planear y recordar» (el título del plan, etapa 1b), con autor y portada;
  - siguen en «Próximamente»: no hay enlaces de Hotmart.

#### Comprobado

- Diferencia del HTML (antes = la construcción de `main`):
  - sitio Amazon: solo `/` y `/es/` (botones de acceso y sección de tapa dura);
  - sitio completo:
    - `/`, `/es/` e `/internacional`: lo mismo;
    - todas las páginas con Hotmart: las dos fichas de Hotmart;
    - `/colombia` y `/contraentrega`: además, la línea `LIBROS_COLOMBIA`;
    - `_redirects`, igual.
- `comprobar_sitios.py --prueba`: 11/11. La primera vez saltó con razón: el comentario nuevo de `estilos.css`, fuera de
  las marcas, decía «Hotmart». Se cambió el comentario.
- En Chromium (prueba de un solo uso, fuera del repositorio), con 4 defectos plantados y los 4 detectados (pestaña
  Colombia sin filtro, sección de tapa dura quitada, España fuera de `TAPA_DURA`, `.seccion` sin su margen):
  - sitio Amazon, `/es/`:
    - con el país ES, US, GB, JP y CO, la ficha de tapa dura compra en amazon.es, .com, .co.uk, .com y .com, sin nota;
    - tras pulsar su botón de acceso (390 px), el título de la sección queda a 70 px, debajo de la barra de idiomas
      (55 px), sin cambiar de página;
    - `/en/`, sin botones ni sección (como antes);
  - sitio completo:
    - `/`, `/es/` e `/internacional`, con la sección y sus botones;
    - Hotmart, con las tres portadas;
    - `/colombia` y `/contraentrega#colombia`: los mismos 8 libros de la app de pedidos.
- `capturas.js` (390, 820 y 1280 px):
  - sitio Amazon: sin infracciones de axe y sin terceros;
  - sitio completo: las dos de antes (`.a-hot` y `.wa`).

#### Publicado en el sitio Amazon (4 de diciembre)

- PR 17 unido a `main` (`bd5bdf0`), con el visto bueno del autor. Unos 30 segundos después, `version.txt` decía
  `sitio: amazon · construido: 2026-12-04 05:20 · commit: bd5bdf0`.
- Los 22 archivos que se sirven son idénticos, byte a byte, a los de la construcción comprobada. `/qr` → 302 → `/`.
- En Chromium, sobre la red (`/es/` a 390 px):
  - con el país ES, US, GB, JP y CO, la ficha de tapa dura compra en amazon.es, .com, .co.uk, .com y .com, sin nota;
  - tras pulsar «📕 Amazon · tapa dura», el título de la sección queda a 70 px, debajo de la barra (55 px);
  - `/en/`, como antes;
  - defecto plantado (sección quitada): detectado.

### Zip del sitio completo, sin `/hoy/` (14 de diciembre)

El autor pidió el sitio internacional con Amazon y Hotmart sin esperar a «La historia del día».

- **Construcción:** `construir.py --sitio completo --zip`, en una copia limpia de `main` (`bd5bdf0`):
  `sitio-completo-2026-12-14.zip`, 36 archivos. `version.txt` dice
  `sitio: completo · construido: 2026-12-14 23:41 · commit: bd5bdf0`. Este contenedor no tiene `privado/hoy/`, así que
  el zip sale sin `/hoy/` y sin el enlace de la cabecera.
- **No quita nada de lo que hay en línea:** `ediciones-edwin-zar.pages.dev` sigue siendo la versión del 10 de noviembre
  (sin `version.txt`; `/hoy/` cae en la portada).
- **Comprobado sobre el zip descomprimido:**
  - `comprobar_sitios.py --hoy-fecha 2026-12-14 --prueba`: todo bien, con 11/11 defectos plantados detectados;
  - `probar_secciones.js`, junto con el sitio Amazon: todo bien, con 4/4 defectos detectados;
  - pestaña Colombia (`/colombia`, `/contraentrega`), en línea frente al zip:
    - idénticos los textos, los 3 botones y los mismos 8 libros con sus enlaces de pedido;
    - un libro de más plantado en la lista se detecta;
  - portada, en línea frente al zip:
    - las pestañas son las mismas;
    - cambian solo los libros nuevos y la sección de tapa dura;
    - en Hotmart, «Planificador» pasa a «Planear y recordar», y las fichas llevan portada;
    - en línea tampoco había enlaces de Hotmart;
  - `_redirects`: `/qr` lleva al sitio Amazon (302) y `/digital` a `/` (302);
  - capturas a 390, 820 y 1280 px:
    - ninguna petición a terceros;
    - axe solo señala los contrastes de antes (`.a-hot`, `.wa`).
- **Falta:** `/hoy/`, que llegará en un zip posterior, cuando lleguen `hoy_2026-12.json` y el de enero.

#### Subido al sitio completo (14 de diciembre)

- El archivo no le llegó al autor por el chat. Se le dio un enlace de descarga a un commit de esta rama (`0ede39c`);
  el commit siguiente lo quita de la rama.
- El autor lo subió a `ediciones-edwin-zar` («Create deployment» → «Success»). `version.txt` dice
  `sitio: completo · construido: 2026-12-14 23:41 · commit: bd5bdf0`.
- Los 35 archivos que se sirven son idénticos, byte a byte, a los del zip. Una letra cambiada en `app.js` se detecta.
- `/qr` y `/qr/` → 302 → `https://libros-edwin-zar.pages.dev/` (200). `/digital` y `/digital/` → 302 → `/`.
- En Chromium, sobre la red:
  - la portada (pestañas, botones, secciones, fichas y portadas) es igual que en el zip;
  - la pestaña Colombia (`/colombia`, `/contraentrega`) también;
  - no hay errores de JavaScript.

### «La historia del día»: zip con diciembre (15 de diciembre)

- **De dónde salen las historias:** el `privado/` de la sesión no pasó al contenedor nuevo (3 de diciembre), y el
  paquete del 22 de noviembre no apareció. El autor subió `sitio-completo-2026-11-27.zip`, que traía los 31 días de
  diciembre en `hoy/d/`.
  - `privado/hoy/hoy_2026-12.json` se rearmó con esos 31 archivos, copiados tal cual (`mes`, `autor` e `historias`;
    el `titulo` del mes no venía en el zip y no se ha puesto).
  - Cada historia, vuelta a escribir como la escribe `construir.py`, sale idéntica byte a byte al archivo del zip.
  - Los días 1 a 7 son idénticos, byte a byte, a los de la página privada de prueba del 26 de noviembre, que es una
    copia independiente.
  - `validar_hoy.py`: 31 historias, 0 fallos; con `--prueba`, 9/9 defectos plantados detectados.
  - `git status` no muestra nada de `privado/`.
- **Construcción:** desde una copia limpia de `main` (`bd5bdf0`), con `--hoy-fecha 2026-12-14` (la fecha del autor en
  Colombia): `sitio-completo-2026-12-15.zip`, 75 archivos.
  - Publica 25 días (del 7 al 31 de diciembre); portada: el 14; feed: 8 días; sin formulario de correo.
  - El zip no lleva `privado/`, ni archivos de mes, ni el motor.
- **Frente a lo que está en línea (el zip del 14 de diciembre):**
  - 39 archivos nuevos, todos en `hoy/`;
  - cambian solo el enlace de la cabecera a `/hoy/` (`/`, `/es/`, `/en/`, `/fr/` y `/it/`), la línea
    `/historia-del-dia` de `_redirects` y `version.txt`;
  - `/colombia`, `/contraentrega`, `/internacional`, `app.js`, `estilos.css` y `datos/`, idénticos.
- **Comprobado:**
  - `hoy/` (el juego) y `herramientas/hoy/` no han cambiado desde el 27 de noviembre (`fb0793c`), cuando se probó el
    juego;
  - ensayo general con una copia de `ensayo.js` con las fechas de esta subida (7, 14, 15, 24 y 31 de diciembre y 1 de
    enero):
    - sale la historia de cada día; el 1 de enero, la del 31 con la nota amable;
    - sin terceros ni errores; cabecera, `_redirects` y `version.txt` bien;
    - 2/2 defectos plantados detectados;
  - `comprobar_sitios.py --hoy-fecha 2026-12-14 --prueba`, con `privado/hoy/` presente: todo bien, 11/11;
  - `capturas.js` (390, 820 y 1280 px):
    - `/hoy/`, sin infracciones de axe y sin terceros;
    - en el catálogo, solo el contraste de `.a-hot`, que ya estaba;
    - 4/4 defectos plantados detectados.
- **Entrega:** por el chat, no por GitHub, porque el zip lleva historias de días que aún no han llegado.

#### Subido al sitio completo (14 de diciembre, hora de Colombia)

- `version.txt` en línea: `sitio: completo · construido: 2026-12-15 03:28 · commit: bd5bdf0`.
- Los 74 archivos que se sirven son idénticos, byte a byte, a los de la construcción. Una letra cambiada en un día de
  `hoy/d/` se detecta.
- `/qr` → 302 → sitio Amazon; `/digital` → 302 → `/`; `/historia-del-dia` → 301 → `/hoy/`.
- El ensayo general, sobre la red (la misma copia de `ensayo.js`, con la dirección en línea):
  - sale la historia de cada día (7, 14, 15, 24 y 31 de diciembre); el 1 de enero, la del 31 con la nota amable;
  - sin terceros ni errores de JavaScript; el enlace de la cabecera lleva a `/hoy/`;
  - 2/2 defectos plantados detectados.
- Web Analytics de Cloudflare sigue sin activar (no hay ninguna petición a terceros).
- **Falta:** enero (`hoy_2027-01.json`), antes del 1 de enero.

### Lo que no cubre (y lo que falta)

- **`/hoy/`:**
  - en este contenedor, `privado/hoy/hoy_2026-12.json` está rearmado desde el zip del 27 de noviembre (ver arriba);
    enero no está;
  - con el zip del 15 de diciembre en línea, el sitio completo ya tiene `/hoy/`. No puede volver a subirse sin los
    archivos de mes en `privado/hoy/`: se quedaría sin `/hoy/`;
  - sin `hoy_2027-01.json`, desde el 1 de enero la página enseña la historia del 31 de diciembre con la nota amable.
- **Hasta el 14 de diciembre, `ediciones-edwin-zar.pages.dev` fue el sitio antiguo** (sin `version.txt` y sin `/hoy/`).
  El zip del 27 de noviembre no se llegó a subir, y ya no conviene subirlo: no tiene los libros nuevos.
- **Amazon:**
  - no se ha podido abrir desde aquí; las páginas de los tres ASIN se comprueban al publicar;
  - las dos tapas de «Planear y recordar» son dos registros de KDP. Amazon une sus páginas solo si el título y el autor
    coinciden exactamente (puede tardar hasta una semana); vincularlas en la biblioteca de KDP solo las agrupa allí.
- **La portada de «Planear y recordar» dice «Ejercita tu mente»:** es la cubierta del libro y no se toca; los textos
  del sitio no lo repiten (regla 3).
- **Hotmart:** las tres ediciones digitales siguen en «Próximamente» hasta que el autor dé sus enlaces.
- **Los cambios del sitio completo** (Hotmart, sección de tapa dura, pestaña Colombia) están en línea desde el 14 de
  diciembre.
- La fila de portadas se ha medido en Chromium; Safari no se ha probado.
