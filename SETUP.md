# SOY GEMA: puesta en marcha

## 1. Firebase (consola.firebase.google.com)
1. Crea el proyecto y registra una **app web** (icono </>). Copia el bloque `firebaseConfig`.
2. **Authentication > Método de acceso**: activa **Correo electrónico/contraseña**.
3. **Firestore Database > Crear base de datos** en modo producción. Luego pestaña **Reglas**: pega `firestore.rules` y publica.
4. **No actives Storage** (no hace falta tarjeta). Los archivos se guardan en Cloudinary (paso 2).
5. **Authentication > Configuración > Dominios autorizados**: agrega el dominio de Netlify (ej. `tusitio.netlify.app`) y tu dominio propio si lo tienes.

## 2. Cloudinary (gratis, sin tarjeta)
1. Crea cuenta en cloudinary.com. En el **Dashboard** copia tu **Cloud name**.
2. **Settings (engranaje) > Upload > Upload presets > Add upload preset**. Pon **Signing mode: Unsigned**, guarda y copia el nombre del preset.
3. **Settings > Security**: activa **Allow delivery of PDF and ZIP files** (si no, los certificados PDF no se abren).

## 3. Pega tu configuración
- `firebase-config.js`: reemplaza los `PEGA_AQUI` con los valores de Firebase.
- `cloudinary-config.js`: pega tu `cloudName` y `uploadPreset`.

## 4. Netlify
Sube la carpeta completa: Netlify > Add new site > Deploy manually (arrastrar y soltar). No necesita build.

## 5. Crear la administradora (una sola vez)
1. Entra al sitio, **Mi espacio > Crear cuenta** con usuario `odalina` y contraseña `1207`.
2. En Firebase: **Authentication > Usuarios**, copia el **UID** de `odalina@users.soygema.app`.
3. En **Firestore**, crea la colección `admins` y un documento cuyo **ID sea ese UID** (con cualquier campo, por ejemplo `rol: "admin"`).
4. Cierra sesión y vuelve a entrar: ya verás Ambientar y el panel de administración.

## Cómo funciona
- El usuario se guarda como `usuario@users.soygema.app` en Authentication. La contraseña de 4 a 6 dígitos se completa internamente con un sufijo porque Firebase exige mínimo 6 caracteres.
- Teléfono, correo y dirección están en la colección `private`: solo los ve cada socia y la administradora.
- Los cupos de cada evento bajan cuando aceptas una reserva (transacción en Firestore).
- Certificados: se buscan por coincidencia exacta de cédula, teléfono o nombre completo; no se puede listar el catálogo.

## 6. Novedades: reservas con lista de espera, Excel y panel nuevo
**IMPORTANTE al actualizar:** pega de nuevo `firestore.rules` en Firebase > Firestore > Reglas y pulsa Publicar. Sin esto las reservas nuevas fallan.

- **Cupos:** se descuentan en cuanto alguien reserva (no esperan aprobación).
- **Lista de espera:** al crear el evento (o luego en Eventos > "Cupos, lista de espera y cuentas bancarias") decides si se permite el excedente. Quien se pase del cupo ve "cupos llenos, eres la número X", sin cuentas bancarias ni campo para adjuntar.
- **Abrir más cupos:** en ese mismo recuadro subes "Cupos totales". Luego, en Reservas, usas **Dar cupo y avisar** persona por persona: se le asigna cupo, se le avisa en el sitio (si es socia) y por el botón **Avisar por WhatsApp**. Con su código ve las cuentas y sube su comprobante, o lo manda por WhatsApp.
- **Eventos que ya tenías** no tienen lista de espera ni cuentas: ábrelos y marca/guarda esos datos.
- **Ajustes:** pon el WhatsApp de la organización (con código de país, solo números) y las cuentas bancarias por defecto.
- **Código único** por reserva (ej. GEM-AB12-001) en la confirmación descargable, que ahora trae gemas y flores.
- **Excel:** en Reservas (respeta el filtro de evento/estado) y en Socias.
- **Mi espacio** ahora es pantalla completa. La administradora alterna entre **Socializar** y **Administración** arriba.

## 7. Diseñador de invitaciones (frente y reverso)
En Administración > Eventos, cada evento (y el formulario de "Nuevo evento") tiene el panel **Diseño de la invitación** con vista previa en vivo:
- **Paleta:** 17 paletas listas + "+" para elegir tus propios colores (principal, acento y fondo oscuro).
- **Flores:** clásica, margaritas, rosas, lirios, solo hojas o sin flores. **Cantidad de decoración:** poca, media o mucha.
- **Gemas:** diamante, esmeralda, redonda, cristal, corazón, perlas o sin gemas; del color de la paleta o multicolor.
- **Forma:** vertical, cuadrada (Instagram), historia (pantalla completa) u horizontal (postal). **Marco** y **tipo de letra** a elegir.
- **Textos:** nombre de la marca, texto pequeño de arriba y frase de abajo. **Logo propio** y **imagen de fondo** (opcionales, se suben a Cloudinary).
- **Reverso:** activable; con patrón de gemas/flores/brillos, título, texto con tus puntos y mensaje final.
- Botón **Guardar diseño** (ese evento) y **Usar como diseño predeterminado** (eventos nuevos y los que no tengan diseño).
- Las descargas (admin y clienta): **PNG del frente, PNG del reverso y PDF** (frente + reverso en dos páginas).
- Nota: los eventos que ya existían usan el diseño predeterminado hasta que les guardes uno propio.

## 8. Publicar o actualizar el sitio
1. Descomprime el zip y arrastra la carpeta `soy-gema` a Netlify > tu sitio > **Deploys**.
2. Recarga el sitio con Ctrl+F5.
3. Las reglas de Firestore no cambian en esta versión: si ya publicaste las anteriores, no hay que repetirlo.
4. Dominio propio (opcional): Netlify > Domain management > Add a domain, y luego agrégalo en Firebase > Authentication > Configuración > Dominios autorizados.

## 9. La app en el teléfono (instalable)
- El sitio ahora se puede **instalar como una app** (ícono propio, sin barra del navegador, pantalla completa).
  - **Android (Chrome):** aparece el aviso "Instala SOY GEMA" → **Instalar**. También en Mi espacio → Más → «Instalar la app».
  - **iPhone (Safari):** botón Compartir ⬆️ → **Añadir a pantalla de inicio**. (El aviso con las instrucciones sale solo.)
- Al abrir la app instalada, si ya iniciaste sesión, entras directo a **Mi espacio**.
- Barra de pestañas abajo (Inicio, Eventos, Voces, Certificados, Mi espacio) y, dentro de Mi espacio, (Inicio, Chat, Reservas, Avisos, Más). La administradora tiene la suya (Resumen, Eventos, Reservas, Socias, Más).
- Acceso en pantalla completa: teclado numérico para la contraseña, ojito para verla, y **Crear cuenta en 2 pasos**. El botón «atrás» del teléfono cierra Mi espacio y vuelve al sitio.
- Archivos nuevos que deben subirse a Netlify (ya vienen en la carpeta): `manifest.webmanifest`, `sw.js` y los íconos `icon-*.png`, `apple-touch-icon.png`, `favicon.png`.
- Requiere **https** (Netlify ya lo da). Para ver cambios nuevos en el teléfono basta con abrir la app con internet; se actualiza sola.

## 10. Actividades por secciones, pago en efectivo, certificados y cursos
**IMPORTANTE al actualizar:** pega de nuevo `firestore.rules` en Firebase > Firestore > Reglas y pulsa Publicar (hay reglas nuevas para el efectivo y los certificados).

**Actividades (Administración > Eventos)**
- «Nueva actividad» se crea como **borrador** (nadie la ve). Completas cada sección y la guardas por separado: Información básica (día, hora, lugar, dirección, link del mapa, precio), Más información (descripción y bloques como «¿Qué incluye?»), Invitados (Invitado 1, 2, 3…), Imagen, Cupos y pagos, y Diseño de la invitación.
- La **dirección** se muestra y el **link del mapa** queda oculto: al tocar la dirección, la gente va a ese enlace.
- Imagen: automática (diamante), tu imagen o **sin imagen**. Puedes quitar todo: fotos, invitados, bloques.
- **Publicar / Pasar a borrador**, **Vista previa**, **Duplicar** y **Eliminar** en cada actividad. Puedes editar todo después de publicar.
- Los borradores se ocultan del sitio, pero no son secretos: no escribas allí datos privados.

**Pago en efectivo**
- Quien tiene cupo ve el botón **«Voy a pagar / ya pagué en efectivo»**: no sube comprobante, solo espera la confirmación. En Reservas aparece la etiqueta «💵 Pagará en efectivo · por confirmar» y el botón **Confirmar pago en efectivo**. Se puede apagar por actividad en «Cupos y pagos».

**Certificados y reconocimientos (Administración > Certificados)**
- **Diseñar y emitir:** eliges el diseño (paletas, flores, gemas, forma, marco, letra, firmas, sello, logo) y respondes los datos (actividad, fecha, lugar, horas, personas con nombre, cédula y teléfono). También puedes traer a las personas aceptadas de una actividad y guardar **plantillas**.
- **Subir un PDF** que ya tengas, y **Emitidos** (buscar, ver, descargar, quitar y Excel).
- En el sitio, cada persona escribe su cédula, teléfono, nombre completo o el código y ve **todos** sus certificados y reconocimientos, con **Abrir** y **Descargar**.

**Cursos (Administración > Cursos)**
- Solo una **simulación marcada como «Pendiente»**: todavía no funciona.

## 11. Novedades: tómbola, reconocimiento automático y Emprendimiento

**Antes de actualizar (2 minutos, por seguridad)**
1. En Administración baja el **Excel de Reservas** y el de **Socias**.
2. En Firebase > Firestore > Reglas, copia las reglas actuales a un bloc de notas (por si quisieras volver atrás).
3. En Netlify, la pestaña **Deploys** guarda cada versión: si algo no te gusta, entras a la versión anterior y pulsas «Publish deploy».

**Cómo actualizar**
1. Firebase > Firestore > **Reglas**: borra todo, pega el contenido de `firestore.rules` de esta carpeta y pulsa **Publicar**.
2. Netlify > tu sitio > **Deploys**: arrastra de nuevo la carpeta completa (no solo un archivo).
3. Abre el sitio y recarga con fuerza (o cierra y abre la app del teléfono).

**Nada de lo que ya tienes se toca.** Reservas, lista de espera, cupos, actividades, certificados y socias quedan igual. Todo lo nuevo empieza apagado o vacío.

**Tómbola** (Administración > Tómbola)
- Elige el evento, si se muestran nombres o códigos, los segundos del giro y qué se gana (opcional).
- Participan las personas **aceptadas** y las que agregaste como asistentes. La **lista de espera nunca participa**. Opcionalmente puedes incluir a quienes tienen el cupo apartado y aún no están aceptadas.
- Nadie gana dos veces (tampoco por nombre). Las ganadoras quedan guardadas; puedes **Anular** a una (vuelve a participar), **Descargar la lista** y **Reiniciar**.

**Reconocimiento automático (en cada evento > «Reconocimiento automático y asistentes»)**
- Activa la casilla, elige el modelo (los que guardaste en Certificados > plantillas) y la fecha desde la cual estará disponible.
- Verás la lista de personas que lo recibirán; desmarca a quien no deba recibirlo y pulsa **Guardar**.
- Cuando llegue la fecha, **se generan solos la próxima vez que abras Administración** (el sitio no tiene servidor propio, por eso necesita que entres). También puedes pulsar **Generar ahora**: si es antes de la fecha, quedan ocultos hasta ese día.
- Las personas los encuentran en **Certificados** con su cédula, teléfono, nombre o código, con **Abrir** y **Descargar**. Los certificados que ya existían siguen igual.
- **Asistentes sin reserva**: en el mismo cuadro agregas a quien llegó sin inscribirse. Cuentan para el reconocimiento y la tómbola, pero **no usan cupos**.

**Emprendimiento**
- Visitantes: sección «Emprendimiento» en el sitio y dentro de **Mi espacio**. Cualquiera agrega su negocio **sin cuenta** (foto, logo, nombre, teléfono, correo, dirección, WhatsApp, Instagram, descripción y categoría; puede escribir una categoría nueva y queda para todas).
- Por seguridad, **los negocios nuevos quedan «por aprobar»** hasta que tú los apruebes. En Administración > Emprendimiento puedes marcar «Publicar al instante» si prefieres que salgan solos.
- **Solo la administración** edita (nombre, fotos, Instagram, categoría…) o borra negocios, y gestiona las categorías agregadas por la gente.

## 12. Novedades: app instalable, avisos, emociones, enlace de negocios y actualización instantánea

**Antes de subir nada:** copia `firestore.rules` en Firebase → Firestore → Reglas → **Publicar** (agrega la emoción en comentarios y la bandeja `vpend`). Luego sube **toda la carpeta** (21 archivos, con sus nombres exactos, sin "(1)").

- **Instalar como app:** en teléfono, 2 segundos después de la presentación aparece una hoja "Lleva SOY GEMA en tu teléfono". Android/Chrome: botón "Instalar ahora". iPhone: pasos de Safari (Compartir → Agregar a inicio). Si lo abren desde WhatsApp/Instagram se les indica abrir en el navegador. Si dicen "Ahora no", queda un botón flotante "📲 Instalar app".
- **Avisos (también con la app cerrada):** al instalar (o desde Mi espacio → Activar avisos) se pide permiso y el teléfono queda registrado. Llegan: actividad nueva publicada, avisos y mensajes a cada socia, y a la administración comentarios, reservas y negocios nuevos. Funciona gracias a la carpeta `netlify/functions` (ya incluida, sin costo y sin tarjeta). **Comprobación:** en Netlify → *Functions* debe aparecer `push`. Si no aparece, avísame y lo resolvemos (alternativa: conectar la carpeta por GitHub). En iPhone los avisos solo funcionan con la app instalada («Agregar a inicio»).
- **Barra inferior:** franja morada animada con mensajes que rotan (próxima actividad, negocios, Voces, instalar). Deja libre la esquina izquierda, donde Netlify coloca su marca. La marca solo se quita pagando el plan de Netlify; esta barra la integra al diseño.
- **Fotos de negocios:** cada negocio incluye **3 fotos**. Para más, la emprendedora marca «pedir más fotos» (se le avisa que puede tener costo) y en Administración → Emprendimiento ves «📸 Pide más fotos»: **Ampliar** (de 3 en 3) o **No ampliar**. Las fotos se comprimen y se sirven livianas.
- **Comentarios con emoción:** quien comenta elige una emoción. Con emoción se publica al instante debajo del formulario (con filtro por emoción). Sin emoción llega a Administración → **Voces** para que decidas dónde publicarlo o descartarlo.
- **Enlace para emprendedoras:** `https://TU-SITIO.netlify.app/#negocio` abre directo el formulario de negocio (también en Administración → Emprendimiento hay una tarjeta para copiarlo/compartirlo).
- **Actualización instantánea:** conexión en tiempo real reforzada para celulares y se refresca al volver a la app; ya no hay que salir y entrar.

**Orden para publicar esta versión:** 1) Firebase → Reglas → pegar `firestore.rules` → Publicar. 2) Netlify → Deploys → arrastrar la carpeta **completa** (debe incluir `netlify/functions/push.mjs`). 3) Abrir el sitio una vez en el teléfono, instalar y aceptar los avisos.

## 13. Publicar en GitHub Pages (sin marca de Netlify)

1. Crea cuenta gratis en github.com → **New repository** → nombre `soygema` → **Public**.
2. **Add file → Upload files**: arrastra el CONTENIDO de la carpeta (no la carpeta misma; que `index.html` quede en la raíz, y también `netlify/` y `.nojekyll`) → **Commit changes**.
3. **Settings → Pages → Source: Deploy from a branch → main / (root) → Save**. En 1–2 minutos queda en `https://TU-USUARIO.github.io/soygema/`.
4. **Firebase → Authentication → Settings → Dominios autorizados → Agregar** `TU-USUARIO.github.io`. Sin esto nadie puede iniciar sesión.
5. **Avisos con la app cerrada:** GitHub Pages no ejecuta funciones. Deja el sitio de Netlify actual (`soygema.netlify.app`) solo como servidor de avisos: nadie lo visita, así que la marca no se ve. No lo borres ni cambies su nombre. Si lo borras, todo funciona igual excepto los avisos con la app cerrada.
6. Para actualizar: en GitHub abre el archivo → lápiz → pegar → Commit; o Upload files sobre el mismo nombre.

Las personas que ya instalaron la app desde Netlify tendrán que instalarla otra vez desde la nueva dirección.

## 14. Opiniones con estrellas, menciones especiales, promociones y lista de dispositivos

**Para publicar esta versión (en este orden):**
1. Firebase → Firestore → Reglas → pegar `firestore.rules` → **Publicar** (agrega `reviews` y `promos`).
2. Netlify (el sitio de avisos): volver a subir la carpeta `soygema-avisos` (trae la función `push` actualizada con la lista de dispositivos). La variable `VAPID_PRIVATE` ya está guardada, no hay que repetirla.
3. GitHub: subir los archivos del parche (reemplazan a los existentes).

**Opiniones:** cada negocio muestra su promedio (★) y, al abrirlo, el desglose, las opiniones y un formulario (1 a 5 estrellas, nombre y comentario opcionales). Un teléfono puede opinar una vez por negocio. La administración puede borrar opiniones desde el negocio o desde Administración → Promos → Opiniones recientes.

**Menciones especiales:** Administración → Promos → «Menciones especiales». Destaca un negocio con tu mensaje; aparece arriba en Emprendimiento con la insignia ⭐. «Destacar y avisar a todas» además envía la notificación.

**Promociones:** Administración → Promos → «Enviar una promoción a todas». Escribes título y mensaje, eliges qué abre al tocarlo y lo envías a todos los dispositivos que activaron los avisos. Queda un historial.

**Dispositivos con avisos:** Administración → Promos → «Dispositivos con avisos activados». Muestra cuántos son, el tipo de aparato, si usan la app instalada o el navegador, desde cuándo, y el nombre si tenían sesión iniciada. Puedes quitar uno. Cada teléfono ya registrado aparece con sus datos la próxima vez que abra el sitio.


## 15. Anuncios (ventana emergente y bandita) y cómo subir todo limpio

**Dónde:** Administración → pestaña **Promos** → tarjeta «🪧 Anuncios en el sitio».

- **Cómo se muestra:** ventana emergente, solo bandita inferior, o ambas.
- **Cuándo:** a los N segundos de abrir el sitio (por defecto 30), cuando la persona toca cualquier botón (con el clic n.º que elijas), o lo que pase primero.
- **Dónde:** todo el sitio o solo Inicio, Eventos, Emprendimiento, Voces, Certificados, Mi espacio. Para las emprendedoras: «Emprendimiento» + «al tocar cualquier botón».
- **Cuántas veces:** una vez por visita, una vez al día, cada vez (máx. 1 cada 5 min) o una sola vez por persona.
- Cierre automático, fechas desde/hasta, foto, texto del botón, pausar/activar, y **Ver cómo se ve** (vista previa).
- Los negocios con ⭐ mención especial salen solos en la bandita; el botón «🪧 Crear anuncio» los convierte en ventana.
- La administradora nunca ve las ventanas. Solo sale una ventana cada 60 s como máximo, y nunca mientras la persona escribe o tiene un formulario abierto.
- Requiere publicar el archivo `firestore.rules` (incluye la regla `ads`).

### Borrar y subir limpio en GitHub
1. Publica primero `firestore.rules` en Firebase (Firestore → Reglas → pegar → Publicar).
2. GitHub → repositorio `gemasoy.github.io` → Settings → bajar al final → Delete this repository.
3. New repository → nombre exacto `gemasoy.github.io` → Public → Create.
4. «uploading an existing file» → abre la carpeta descomprimida, selecciona TODO lo de dentro (no la carpeta) y arrástralo → Commit changes.
5. Settings → Pages → Branch `main` / `/ (root)` → Save. En 1–2 minutos estará en https://gemasoy.github.io
No se pierde nada: los datos están en Firebase y las fotos en Cloudinary.

## 16. Emprendedoras con cuenta, avisos de visitas, ayuda con la clave, correos e Historia

**Qué cambió**
- Para subir un negocio hay que **tener cuenta** (la misma de Mi espacio) e **instalar la app**. Cada negocio queda a nombre de su dueña: solo ella (y tú) lo editan.
- El botón de WhatsApp abre el mensaje: «Hola 👋, quiero más información de tu negocio. Vengo desde la página SOY GEMA 💎».
- Cuando alguien toca WhatsApp, Instagram, llamar o correo (o abre el negocio), a la dueña le llega una **notificación** (máx. 1 cada 10 min por tipo) y en **Mi espacio → Emprendimiento → Mi negocio** ve el conteo de la semana.
- Los negocios que ya estaban: la socia entra a Mi negocio → «Reclámalo» → tú lo apruebas en Administración → Emprendimiento.
- Quien olvida su usuario o clave toca «🆘 Pedir ayuda» en la pantalla de entrar. Te llega un aviso; en Administración → **Promos → Ayuda para entrar** tocas «🔑 Poner clave nueva» y se abre WhatsApp con la clave lista para enviar.
- Administración → **Promos → ✉️ Enviar un correo** (a socias, a quienes activaron avisos y tienen cuenta, a quienes reservaron, a emprendedoras o a todas). La lista de dispositivos muestra el correo de quien tenía sesión.
- Pestaña **📖 Historia** (Administración → Contenido → Historia): escribes una carta larga con negritas, títulos, citas y listas; la ven todas las socias y se puede descargar en PDF (el botón abre la carta lista: elige «Guardar como PDF»).

**Pasos obligatorios**
1. Firebase → Firestore → Reglas → pega `firestore.rules` → Publicar.
2. Netlify → tu sitio `soygema` → Deploys → arrastra de nuevo el ZIP `2-soygema-avisos-NETLIFY.zip` (la función cambió).
3. Sube el sitio a GitHub como siempre.

**Para poner clave nueva a otra persona (una sola vez, gratis, sin tarjeta)**
1. Firebase → ⚙️ Configuración del proyecto → **Cuentas de servicio** → «Generar nueva clave privada» → se descarga un archivo `.json`.
2. Netlify → Site configuration → Environment variables → Add variable: nombre `FIREBASE_SA`, valor = **todo el contenido** del archivo `.json` (ábrelo con el Bloc de notas, copia todo).
3. Deploys → Trigger deploy. **Nunca subas ese archivo a GitHub ni lo compartas.**

**Para enviar correos de verdad (opcional, gratis hasta ~300 al día)**
1. Crea una cuenta en brevo.com (sin tarjeta). Verifica tu correo como remitente: Senders → Add a sender.
2. SMTP & API → API Keys → Generate a new API key.
3. Netlify → Environment variables: `BREVO_KEY` = la clave, `BREVO_FROM` = tu correo verificado. Trigger deploy.
Sin esto, el panel te da la lista de correos para copiarla y enviarla tú desde Gmail con copia oculta.


## 17. Correos automáticos y recuperar clave por correo
Variables en Netlify (Environment variables): `BREVO_KEY`, `BREVO_FROM` y `FIREBASE_SA` (ver PASO-A-PASO, sección 5). Después, Trigger deploy. No hay que tocar código.
Salen solos: bienvenida, reserva aceptada, negocio publicado, recuperar clave por enlace de 1 hora, y clave nueva puesta por la administración.

---
## Novedades (noviembre 2026)
- **Eventos pasados**: al llegar la fecha, el evento pasa solo a «Eventos pasados» (sin reservas). Muestra galería, invitados y botón de certificado.
- **Galerías** (Administración → Galerías): sube fotos y vincúlalas a un evento.
- **Firma de Odalina Mejía · Fundadora**: viene incluida en el código; sale en todos los certificados y reconocimientos.
- **Promos**: cada tema es desplegable.
- **Tómbola**: crea el certificado de premio y se busca por nombre, cédula o teléfono.
- **Tienda de Gemas** (Administración → Tienda y Pedidos): productos, pagos, bancos, comprobante, factura PDF y correo.
- Reglas nuevas en `firestore.rules` (galleries, products, orders): hay que **publicarlas** en Firebase.
- `netlify/functions/push.mjs` ahora envía el correo de compra con la factura (acción «orden»).
