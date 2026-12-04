# libros-sitio-web.
Libros KDP de aprendizaje y entrenamiento cognitivo.

El sitio tiene **dos partes**:

| Parte | Dónde vive | Qué hace |
|---|---|---|
| **Sitio público** (pestañas Español, English, 日本語, Français, Deutsch, Italiano) | Cloudflare Pages (gratis), en dos sitios: ver «Dos sitios» — archivos `index.html`, `app.js`, `estilos.css`, `config.js` | Muestra los libros y lleva al Amazon de cada país. Los textos y libros se editan en Google Sheets. |
| **Pedidos Colombia** (pestaña 🇨🇴 Colombia) | Google Apps Script — carpeta `apps-script/` | Formulario, pago Bre-B, comprobantes en Drive y panel con contraseña. |

---


## Dos sitios (desde el 25 de noviembre de 2026)
Del mismo repositorio y de los mismos CSV salen dos sitios (ver `datos/sitios.csv` y `docs/dos_sitios/`):

| Sitio | Dirección | Qué lleva | Cómo se publica |
|---|---|---|---|
| **Completo** | https://ediciones-edwin-zar.pages.dev | Amazon, Hotmart, pedidos de Colombia y «La historia del día» (`/hoy/`) | `python3 herramientas/construir.py --sitio completo --salida ../salida-completo --zip` y se arrastra el zip `sitio-completo-…zip` al proyecto `ediciones-edwin-zar` |
| **Amazon** | https://libros-edwin-zar.pages.dev | Solo los libros de Amazon (sin Hotmart ni pedidos de Colombia, `noindex`). **Es la dirección que se imprime en los productos de Amazon.** | Proyecto `libros-edwin-zar`, conectado a GitHub: se construye solo con `python3 herramientas/construir.py --sitio amazon --salida salida-amazon` al juntar cambios en `main` |

- Tras cada subida, abrir `/version.txt` del sitio: dice qué sitio es, cuándo se construyó y de qué commit.
- **Proyecto `libros-edwin-zar` en Cloudflare** (Settings → Build configuration; comprobado el 27 de noviembre de 2026):
  comando `python3 herramientas/construir.py --sitio amazon --salida salida-amazon`, carpeta de salida `salida-amazon`,
  rama de producción `main` y despliegues automáticos. Para reconstruir sin cambios: Deployments → All deployments →
  **⋯** de la fila `Production` más reciente → **Retry deployment**.
- **QR:** `/qr` del sitio completo lleva al sitio Amazon (lo ya impreso sigue funcionando); los productos nuevos de Amazon
  imprimen el QR del sitio Amazon (`imagenes/qr/qr-libros-edwin-zar.svg` y `-1200.png`, que lleva a `https://libros-edwin-zar.pages.dev/qr`).
  Las ediciones de Hotmart, desde ahora, `https://ediciones-edwin-zar.pages.dev/digital`.
- Comprobación de los dos sitios: `python3 -I herramientas/pruebas/comprobar_sitios.py LINEA_BASE --prueba`.

## Dónde está publicado el sitio
- **Principal (limpia):** https://ediciones-edwin-zar.pages.dev/ — Amazon y Hotmart, sin pestaña Colombia. Páginas por idioma: `/es/`, `/en/`, `/fr/`, `/it/`.
- **Pedidos en Colombia (Bre-B):** https://ediciones-edwin-zar.pages.dev/colombia — solo para clientes en Colombia.
- **Pedidos contra entrega:** https://ediciones-edwin-zar.pages.dev/contraentrega
- **Destino del QR ya impreso:** https://ediciones-edwin-zar.pages.dev/qr → desde los dos sitios, el sitio Amazon (antes, la página principal).
- Se publica en **Cloudflare Pages por subida directa** (proyecto `ediciones-edwin-zar`): no depende de GitHub.


## Cómo actualizar el catálogo (nota corta)
1. **Libros de Amazon:** se agrega o cambia una fila en `datos/catalogo.csv` (título, idioma, ASIN, portada en `portadas/`, descripción).
   Si el libro tiene **tapa dura**, su ASIN va en la columna `ASIN tapa dura` de la misma fila: sale con su propia ficha
   en la sección aparte «En Amazon · tapa dura» (con un botón de acceso arriba), y la ficha de tapa blanda añade el
   botón «También en tapa dura». Los dos llevan a la tienda del país elegido si tiene tapa dura; si no, a Amazon.com.
2. **Productos de Hotmart:** se edita `datos/hotmart.csv`. Mientras **Enlace Hotmart** esté vacío, el producto sale como «Próximamente»; al pegar el enlace aparece el botón «Ver en Hotmart». **Mostrar hasta** (AAAA-MM-DD) lo oculta solo después de esa fecha (el bono de Navidad: 2027-01-06).
3. **Textos del sitio (6 idiomas):** `datos/textos.csv`.
4. Se construye el sitio completo con `python3 herramientas/construir.py --sitio completo --salida <carpeta>` (o lo prepara Claude) y se comprime el **contenido** de esa carpeta en un zip.
   Cloudflare → Workers & Pages → `ediciones-edwin-zar` → **Create deployment** → arrastrar el zip → **Save and deploy**. Publica en 1–2 minutos:
   - `/` , `/internacional.html`, `/contraentrega.html` con el catálogo escrito en el HTML;
   - una página por idioma de los libros: `/es/`, `/en/`, `/fr/`, `/it/` (con `hreflang`, `canonical` y `og:`). Si aparece un libro en un idioma nuevo (por ejemplo `de`), su página `/de/` se crea sola.
5. **Código QR de los libros impresos:** apunta a `https://ediciones-edwin-zar.pages.dev/qr` (archivos en `imagenes/qr/`). El destino se cambia en `datos/sitios.csv` (columna `qr_destino`; `construir.py` escribe el `_redirects`), sin reimprimir. Los productos nuevos de Amazon llevan el QR del sitio Amazon (ver «Dos sitios»).

Prueba sin navegador: `curl -s https://ediciones-edwin-zar.pages.dev/fr/ | grep "Lettres et histoires"` debe mostrar el título.

Con `--salida`, `construir.py` ya no copia lo que no es del sitio (`privado/` nunca; tampoco `herramientas/`, `docs/`, `apps-script/`, `README.md` ni `CLAUDE.md`): se comprime la carpeta de salida tal cual. «La historia del día» (`/hoy/`): ver `CLAUDE.md` y `docs/hoy/`.

## 1. La hoja de Google Sheets del catálogo (pública)

> ⚠️ Usa una hoja **NUEVA y distinta** a la de pedidos. La del catálogo será visible para cualquiera; la de pedidos tiene datos personales de tus clientes y **nunca** debe compartirse.

Crea una hoja con **3 pestañas** con estos nombres exactos (puedes importar los archivos de la carpeta `datos/` con *Archivo → Importar → Subir → "Insertar hojas nuevas"* y luego renombrarlas):

### Cómo funciona el sitio
- **🌐 Idioma del sitio** (arriba): el visitante elige entre los 6 idiomas (Español, English, 日本語, Français, Deutsch, Italiano). Cambia todos los textos. Se detecta solo según el navegador y se recuerda.
- **Las pestañas son el idioma en que está escrito el libro** (Español, English, Français…). Solo aparecen las pestañas de idiomas que ya tienen libros. Un visitante puede leer el sitio en alemán y ver los libros en inglés ("Bücher auf Englisch").
- **El visitante elige desde qué país compra** ("Compro desde: 🇩🇪 Alemania"). El sitio lo adivina por el navegador y lo recuerda. El botón principal lleva a la tienda Amazon de ese país.
- Cada libro tiene además **"Otras tiendas Amazon"**, con las 14 tiendas que muestra KDP en "Ver en Amazon": US, UK, DE, FR, ES, IT, NL, PL, SE, BE, IE, JP, CA, AU.


### Tres versiones del sitio (mismos libros, mismos textos)
- **Principal (con pestaña Colombia):** `https://ediciones-edwin-zar.pages.dev/`
- **Internacional (sin pestaña Colombia):** `https://ediciones-edwin-zar.pages.dev/internacional.html`

Las dos usan los mismos datos y el mismo código: un libro o un texto nuevo aparece en ambas. La única diferencia es la línea `MOSTRAR_COLOMBIA = false` dentro de `internacional.html`.
- **Contra entrega (pestaña Colombia con pago al recibir):** `https://ediciones-edwin-zar.pages.dev/contraentrega.html`
  Abre la app de pedidos con `?pago=ce`: sin datos Bre-B ni comprobante. Pasos: Pedido recibido → Pedido confirmado (confírmalo por WhatsApp antes de comprar en Amazon) → Pedido en Amazon → Recibido de Amazon → Listo para entrega → Entregado y pagado. En el panel, esos pedidos aparecen marcados con "💵 Contra entrega" y el valor a cobrar.

### Pestaña `Idiomas` (una fila por pestaña del sitio)
| Código | Nombre | Mostrar libros de | Activo |
|---|---|---|---|
| es | Español | | sí |
| ja | 日本語 | | sí |

- **Mostrar libros de**: normalmente vacío. Si escribes `en`, esa pestaña también muestra los libros en inglés (con la etiqueta "Edición en inglés").
- **Agregar un idioma nuevo** (ej. portugués): agrega la fila `pt, Português, , sí` y una columna `pt` en la pestaña Textos. No se toca el código.

### Pestaña `Catalogo` (una fila por cada versión/idioma de cada libro)
| Grupo | Idioma | Título | Subtítulo | Autor | Descripción | Portada | ASIN | Tiendas | Etiqueta | Orden | Visible | ID Colombia |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| letras-con-historia | es | Letras con historia | Sopas de letras para adultos… | Edwin Zar | (texto) | (enlace) | B0HN1D6ZG4 | | | 1 | sí | 1 |

- **Grupo**: un nombre corto igual para todas las versiones del mismo libro. Así se vincula "Letras con historia" (es) con su versión en inglés ("También en: English").
- **Idioma**: el código del idioma en que está escrito el libro (`es`, `en`, `ja`, `fr`, `de`, `it`).
- **ASIN**: el código de 10 letras/números del libro (está en el enlace de Amazon después de `/dp/`). También puedes pegar el enlace completo. Con él, el sitio arma solo los enlaces de **todas** las tiendas.
- **Tiendas**: déjalo vacío si el libro está en las 14 tiendas de tapa blanda. Si solo está en algunas, escribe sus códigos separados por coma, ej. `US, UK, DE, JP`.
- **Portada**: enlace a la imagen. Sirve un enlace de Google Drive (compartido como "Cualquier persona con el enlace"), un enlace de imagen de Amazon, o un archivo subido a la carpeta `portadas/` (escribe `portadas/nombre.jpg`).
- **Etiqueta**: opcional, ej. `Nuevo` o `Volumen 2`.
- **Orden**: número para ordenar (1 primero).
- **Visible**: `sí` o `no` (sirve para preparar libros antes de publicarlos).
- **ID Colombia**: normalmente vacío. La pestaña Colombia muestra **solo los libros de la app de pedidos** (los de `apps-script/libros-colombia.csv`; un libro nuevo del catálogo no entra en los pedidos hasta que se añada allí), y el botón "Pedir en Colombia" usa el **ASIN** para preseleccionar el libro en la app de pedidos. Solo llénalo si en la app de pedidos usaste otro ID.
- *(Avanzado, opcional)* Si en alguna tienda el libro tiene un enlace distinto, agrega una columna con el nombre de la tienda (ej. `amazon.co.jp`) y pega allí el enlace: tiene prioridad sobre el armado con el ASIN.

### Pestaña `Textos` (todos los textos del sitio)
| Clave | es | en | ja | fr | de | it |
|---|---|---|---|---|---|---|

Cambia cualquier texto en su celda. `{autor}`, `{tienda}`, `{idioma}` y `{anio}` se reemplazan solos. Si una celda está vacía, se usa el texto en español.

### Hacer pública la hoja
1. En la hoja, botón **Compartir** → Acceso general → **Cualquier persona con el enlace** → **Lector**.
2. Copia el enlace de la hoja y pégalo en `config.js`, en `GOOGLE_SHEET`.

Los cambios en la hoja aparecen en el sitio al recargar la página (a veces tarda 1–5 minutos).

---

## 2. (Histórico) Publicar el sitio público en GitHub Pages
> **Ya no se usa:** el sitio vive en Cloudflare Pages (ver «Dos sitios», arriba). Estos pasos quedan solo como referencia.

1. En GitHub, abre este repositorio → **Settings** → **Pages**.
2. En *Source* elige **Deploy from a branch**, rama `main`, carpeta `/ (root)` → **Save**.
3. Espera 1–2 minutos. La dirección aparece arriba en esa misma página.

> GitHub Pages gratis requiere que el repositorio sea **público**. Es seguro: aquí no hay contraseñas ni datos de clientes (la contraseña real solo se escribe en el editor de Apps Script). Si prefieres un repositorio privado, Cloudflare Pages también es gratis y funciona igual.

---

## 3. Actualizar la app de pedidos de Colombia (Apps Script)
1. Abre tu hoja de **pedidos** → **Extensiones → Apps Script**.
2. Reemplaza todo el contenido de `Código.gs` por el de `apps-script/Codigo.gs`, y el de `index.html` por `apps-script/index.html`.
3. Arriba de `Código.gs`, vuelve a poner tu **CLAVE**, **WHATSAPP**, **BREB** y **ENVIO_MEDELLIN** reales. Opcional: `CORREO_AVISOS` y `URL_SITIO` (la dirección del sitio completo: `https://ediciones-edwin-zar.pages.dev`).
4. Guarda (💾). Elige la función `entrar` en el menú de arriba y pulsa **Ejecutar** una vez: Google te pedirá permiso para **enviar correos** (es nuevo). Acepta. (El error "Contraseña incorrecta" en ese momento es normal.)
5. **Implementar → Gestionar implementaciones → ✏️ (editar) → Versión: Nueva versión → Implementar.** Así la URL `/exec` no cambia.
6. Copia esa URL `/exec` en `config.js` → `URL_COLOMBIA`.

### Lista de libros de la app de pedidos (pestaña `Libros` de tu hoja de PEDIDOS)
El archivo `apps-script/libros-colombia.csv` trae los 6 libros listos, con el **ASIN como ID** (así el sitio y la app se entienden solos), su portada y su enlace. **Revisa los precios** (están en pesos, sin puntos) antes de importarlo:
1. Abre tu hoja de PEDIDOS y ve a la pestaña `Libros`.
2. **Archivo → Importar → Subir** y elige `libros-colombia.csv`.
3. En **Ubicación de importación** elige **Reemplazar hoja actual** → **Importar datos**.

Al agregar un libro nuevo: añade una fila aquí con su ASIN como ID, y otra en la hoja del catálogo.


### Versión 2 de la app de pedidos (carrito, seguimiento, clientes y novedades)
La app ahora tiene **3 archivos** en Apps Script:
- `Config.gs` → **tus datos** (clave, Bre-B, WhatsApp, envíos). Solo lo editas tú y las actualizaciones no lo tocan. No subas tus datos reales a GitHub.
- `Código.gs` → el código (se reemplaza completo en cada actualización).
- `index.html` → las pantallas (se reemplaza completo en cada actualización).

Funciones:
- **Carrito:** varios libros y varios ejemplares en un solo pedido. Envío gratis en Medellín y área metropolitana; $15.000 al resto de Colombia.
- **Estados:** Pago por verificar → Pago verificado → Pedido en Amazon → Recibido de Amazon → Listo para entrega → Entregado (o Cancelado). Cada cambio queda en el historial y avisa al cliente por correo. En el panel también hay un botón para avisar por WhatsApp.
- **Seguimiento:** `URL/exec?seguimiento=1` (el cliente escribe su número de pedido y su cédula).
- **Clientes:** la pestaña `Clientes` se llena sola. Solo reciben novedades quienes marcaron la casilla, y cada correo trae un enlace para darse de baja.
- **Panel:** `URL/exec?admin=1`, con las pestañas Pedidos, Clientes y Enviar novedad.

### Qué mejoró en la app de pedidos
- **Panel más seguro**: la contraseña se envía una sola vez; después se usa una sesión temporal de 6 horas. Tras 5 intentos fallidos se bloquea 15 minutos.
- **Aviso por correo** cuando llega un pedido (y copia opcional al cliente).
- **Control de duplicados**: si la misma cédula pide el mismo libro dentro de 30 minutos, no se crea otro pedido (evita doble clic o reenvíos).
- **Libro preseleccionado** cuando el cliente llega desde el sitio público (`?libro=ID`).
- **Protección**: los textos que escribe el cliente no se pueden convertir en fórmulas en la hoja ni en el CSV.
- Corregido: el panel podía quedar en blanco porque la hoja convierte la fecha en formato fecha.
