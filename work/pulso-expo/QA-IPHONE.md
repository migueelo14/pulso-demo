# QA en iPhone real — Pulso vía Expo Go (QR)

Checklist paso a paso para probar Pulso en un iPhone real abriendo el proyecto con Expo Go mediante el código QR.

- **Fecha y hora de la prueba:** ____________________
- **Probador/a:** ____________________
- **Modelo de iPhone:** ____________________
- **Versión de iOS:** ____________________
- **Versión de Expo Go:** ____________________
- **Método de conexión:** LAN (mismo Wi-Fi) / Túnel (lo que aplique) — anota cuál usas: ____________________

## Requisitos previos

- [ ] **iPhone con iOS 17+.** Compruébalo en `Ajustes > General > Información > Versión de software`. Anota la versión exacta.
- [ ] **Expo Go instalado y actualizado** desde la App Store en el iPhone. Ábrelo una vez antes de empezar e inicia sesión si lo pide.
- [ ] **Código QR disponible:** `outputs/PulsoDemo-Expo-Go-QR.png` en la raíz del proyecto. Ten la imagen abierta en la pantalla del ordenador (o impresa) para poder escanearla con el iPhone.
- [ ] **Mismo Wi-Fi si aplica.** Si Expo se sirve por red local (LAN), el iPhone y el ordenador deben estar en la misma red Wi-Fi. Si el QR es de tipo túnel, anótalo en la cabecera y este punto no aplica.
- [ ] **Servidor de Expo (Metro) en marcha** en el ordenador y sin errores en la terminal. El iPhone debe poder llegar al ordenador (sin VPN que bloquee la red local, si aparece algún problema).
- [ ] **iPhone listo para observar notificaciones:** desbloqueado, sin «No molestar»/Concentración activados al principio, y con volumen anotado (volumen alto/bajo/silencio) antes de empezar.
- [ ] **Preparado para registrar fallos:** capturas de pantalla y, si puedes, grabación de pantalla; cuaderno o esta misma hoja para anotar hora y mensaje exacto de cada fallo.

> Regla general durante toda la prueba: si algo falla, **no reintentes en bucle**. Anota primero (paso, hora, mensaje exacto y captura) y después decide si reintentas una vez.

## Pasos numerados

### 1. [ ] Escanear el QR

**Haz esto:**

1. Abre `outputs/PulsoDemo-Expo-Go-QR.png` en el ordenador.
2. En el iPhone, abre Expo Go y pulsa «Escanear código QR» (Scan QR Code). Si Expo Go no ofrece esa opción, apunta la cámara de iOS al QR y confirma que se abre en Expo Go.
3. Apunta la cámara al QR procurando buena luz, sin reflejos y con el código completo dentro del marco.

**Debes ver:** Expo Go reconoce el QR y empieza a cargar el proyecto Pulso.

**Si falla, anota:** si la cámara no enfoca/lee el QR, si lo lee pero no abre Expo Go, el mensaje exacto en pantalla, si estás en LAN o túnel, la red Wi-Fi del iPhone y del ordenador, y una captura del error.

### 2. [ ] Abrir la app y esperar la carga completa

**Haz esto:**

1. Espera a que desaparezca la pantalla de carga de Expo Go.
2. Comprueba que se ve la pantalla principal de Pulso (título y controles de la app) y que la interfaz responde al tacto.

**Debes ver:** la app de Pulso abierta y usable, sin pantalla roja de error, sin pantalla negra permanente ni desconexiones de Metro.

**Si falla, anota:** texto exacto del error rojo (copia la primera línea), si aparece «Unable to resolve module», timeout o desconexión, cuánto tiempo esperaste, y una captura de pantalla.

### 3. [ ] Comprobar permisos (notificaciones)

**Haz esto:**

1. La primera vez que Pulso pida enviar o programar una notificación, iOS mostrará el diálogo de permisos: pulsa **Permitir**.
2. Confirma después en `Ajustes > Expo Go > Notificaciones` (o en el ajuste de la app si aparece separada) que las notificaciones están activadas: avisos, pantalla de bloqueo y centro de notificaciones según la configuración de la app.

**Debes ver:** permiso concedido y la app puede enviar notificaciones locales.

**Si falla, anota:** si el diálogo no aparece, si aparece denegado, qué pulsaste, y una captura de `Ajustes > Notificaciones`. Si lo denegaste por error, reactívalo manualmente en Ajustes y anota que tuviste que hacerlo.

### 4. [ ] «Enviar prueba»

**Haz esto:**

1. En Pulso, pulsa el botón **Enviar prueba**.
2. Espera unos segundos sin cerrar la app.

**Debes ver:** confirmación en la propia app de que la prueba se ha enviado o quedado en cola, sin que la app se cierre ni muestre error.

**Si falla, anota:** mensaje exacto que muestra la app, hora exacta del toque, si la app se cierra (crash) y una captura del mensaje o de la pantalla roja si aparece.

### 5. [ ] Mirar el banner y el centro de notificaciones

**Haz esto:**

1. Mantén el iPhone desbloqueado y en otra app (o bloqueado) y observa si aparece el **banner** de la notificación.
2. Desliza desde la parte superior de la pantalla para abrir el **centro de notificaciones** y localiza la notificación de prueba.
3. Pulsa la notificación y comprueba que te lleva de vuelta a Expo Go/Pulso. Si hay foto adjunta, expándela (mantén pulsada o desliza) para verla.

**Debes ver:** banner visible (con el iPhone desbloqueado) o notificación presente en el centro de notificaciones (con el iPhone bloqueado), con título y texto correctos —los textos exactos esperados de Shopify, Stripe, Revolut y Santander se comprueban en el paso 12—, llegando en un tiempo razonable (apunta el retraso en segundos si es perceptible).

**Si falla, anota:** no llega, llega tarde (cuántos segundos), llega sin título o sin texto, solo aparece con la app abierta en primer plano, y capturas del centro de notificaciones con la hora.

### 6. [ ] Programar una sesión corta

**Haz esto:**

1. Crea una sesión de prueba con la duración más corta posible (por ejemplo, 1 minuto o el mínimo que permita la app) y un nombre reconocible, p. ej. «QA iPhone 1 min».
2. Pon la hora de inicio en el próximo minuto libre y pulsa guardar/programar.
3. Comprueba que la sesión aparece en el listado como programada.

**Debes ver:** la sesión corta figura como programada y, al llegar su hora, se recibe la notificación correspondiente.

**Si falla, anota:** duración y hora elegidas, mensaje de error de la app si lo hay, si la sesión no aparece en el listado o aparece con otra hora, y una captura de la pantalla de programación.

### 7. [ ] Cancelar la sesión programada

**Haz esto:**

1. Antes de que dispare, cancela la sesión corta del paso 6 desde su botón/opción de cancelar.
2. Comprueba que desaparece del listado (o queda marcada como cancelada, según el diseño de la app).
3. Espera hasta la hora a la que habría llegado la notificación y comprueba que **no** llega.

**Debes ver:** sesión cancelada correctamente y ninguna notificación a la hora prevista.

**Si falla, anota:** si no se puede cancelar, si sigue en el listado, si la notificación llega igualmente pese a cancelar, la hora prevista y la hora real de llegada, y una captura.

### 8. [ ] Probar con el sonido en off

**Haz esto:**

1. Desactiva el sonido de las notificaciones dentro de Pulso, si la app tiene ese ajuste; anota exactamente qué ajuste cambias y dónde.
2. Baja también el volumen del iPhone a cero (o activa el modo «Silencio» del sistema, pero anota cuál de las dos cosas has hecho) y pulsa **Enviar prueba** de nuevo.
3. Observa si llega el banner sin sonido y si la notificación queda en el centro de notificaciones.
4. Restaura el sonido al terminar el paso.

**Debes ver:** comportamiento coherente con el ajuste: sin sonido (si el sonido está desactivado) pero con la notificación visible en el centro de notificaciones.

> **Sonido por plataforma:** cada plataforma tiene su tono (Shopify, su cha-ching oficial; Santander, su campanita oficial; Stripe y Revolut no tienen sonido propio y usan el predeterminado del teléfono: «Rebound» en iOS y «Argon» en Android). En Expo Go, por limitación de Expo Go, sonará el predeterminado de iOS y no el tono propio de cada plataforma: no lo anotes como fallo en esta prueba. El tono de cada plataforma se oirá en un build propio. Si el interruptor **Sonido del aviso** está apagado en el editor, no debe sonar nada en ningún caso.

**Si falla, anota:** qué ajuste tocaste (app o volumen del sistema), si suena igualmente, si no llega el banner pero sí queda en el centro, o si no llega nada, con captura del ajuste cambiado.

### 9. [ ] Probar en modo silencio / Concentración

**Haz esto:**

1. Activa el interruptor de silencio lateral del iPhone (en los modelos que lo tienen) y/o un modo de Concentración (p. ej. «No molestar») desde el Centro de control, durante unos minutos.
2. Pulsa **Enviar prueba** en Pulso.
3. Revisa el banner, el centro de notificaciones y, al desactivar Concentración, si aparece entonces un resumen o la notificación retenida. Si queda registrada, el título debe seguir siendo el de la plataforma elegida (p. ej. «Nuevo pedido #1042» en Shopify o «Dinero recibido» en Revolut y Santander; ver paso 12).
4. Desactiva el modo silencio/Concentración al terminar y comprueba que el iPhone vuelve a su estado normal antes de seguir.

**Debes ver:** anotado el comportamiento real de iOS: es normal que Concentración suprima el banner y el sonido en el momento, pero la notificación debe quedar registrada en el centro de notificaciones o entregada al salir del modo. Que iOS la suprima en silencio **no** es por sí solo un fallo de Pulso; sí lo es que no quede ningún registro.

**Si falla, anota:** modo exacto activado (silencio lateral, No molestar, otro modo de Concentración), hora de activación y de desactivación, si hubo banner/sonido, si quedó en el centro de notificaciones y si apareció al desactivar Concentración, con capturas.

### 10. [ ] Foto personalizada

**Haz esto:**

1. Elige la opción de foto personalizada en Pulso y selecciona una foto de la galería del iPhone. Si iOS pide permiso de Fotos, concédelo (acceso seleccionado o completo, anota cuál eliges).
2. Confirma que la foto se ve en la vista previa de la app.
3. Envía una prueba (o programa una sesión corta) con esa foto y, al recibir la notificación, expándela en el centro de notificaciones para comprobar si se muestra la imagen adjunta.

**Debes ver:** la foto elegida se guarda y se muestra en la app; en la notificación, la foto aparece como adjunto al expandirla, o al menos la notificación se envía correctamente con la foto asignada según el diseño de la app.

**Si falla, anota:** si el permiso de Fotos no aparece o es denegado, si la foto no carga o se ve recortada/rara en la app, si la notificación llega sin foto, y capturas de la galería, la vista previa y la notificación expandida.

### 11. [ ] Reiniciar la app y comprobar la persistencia

**Haz esto:**

1. Antes de cerrar, anota lo que haya en pantalla: sesiones programadas, foto personalizada, ajuste de sonido, y —si ya las creaste— los nombres de las plantillas guardadas y las entradas visibles en **Historial**.
2. Cierra Expo Go/Pulso por completo desde el selector de apps recientes del iPhone (desliza la tarjeta de la app para cerrarla).
3. Vuelve a abrir Pulso desde Expo Go (proyectos recientes) o escaneando el QR de nuevo.
4. Comprueba qué se ha conservado: la sesión programada que no hayas cancelado, la foto personalizada, el ajuste de sonido, las plantillas guardadas y el historial, sin que nada haya desaparecido ni cambiado de sitio.
5. Pulsa **Enviar prueba** una vez más tras el reinicio para confirmar que los permisos siguen activos.

**Debes ver:** persistencia correcta — lo guardado antes del cierre sigue ahí tras reabrir (sesión, foto, ajuste de sonido y, si existían, plantillas e historial), y las notificaciones siguen funcionando sin volver a pedir permisos. La comprobación completa de plantillas e historial después de crearlos en los pasos 13 a 16 se repite al final, en el paso 18.

**Si falla, anota:** exactamente qué se ha perdido (sesión, foto, ajuste, plantilla o entrada del historial), qué se conserva, si Expo Go pierde el proyecto reciente, si vuelve a pedir permisos, y capturas de antes/después del reinicio con la hora de cierre y reapertura.

### 12. [ ] Título «Nuevo pedido #1042» (Shopify), «Pago recibido» (Stripe) y «Dinero recibido» (Revolut y Santander), subtítulo real y remitente de la plataforma en la vista previa

El aviso se lee como real: el pedido de Shopify lleva su número en el título y el subtítulo manda la tienda; Stripe, Revolut y Santander no añaden pedido y el subtítulo es el concepto (por defecto, `Transferencia recibida` en Revolut y Santander). El remitente de la vista previa y el mosaico de la tarjeta son los de la plataforma (Shopify/Stripe/Revolut/Santander); «Pulso Demo» queda como identidad de la app, no como firma del aviso.

**Haz esto:**

1. En Pulso, pestaña **Inicio**, pon el selector **Plataforma** en **Shopify**.
2. Si en pasos anteriores cambiaste el título o el pedido, abre la plantilla en **Editor avanzado** y déjala con los valores de esta prueba: **Detalle del aviso** = `Nuevo pedido` y **Pedido** = `#1042`. Anota antes cualquier valor distinto que vieras.
3. Sin enviar nada todavía, mira la **Vista previa** en sus tres formatos (selector **Formato**: Banner, Bloqueo y Expandida). Fíjate en la línea superior de la tarjeta de la notificación, junto a la hora («ahora»): ese es el remitente y debe decir la plataforma (**Shopify**, **Stripe**, **Revolut** o **Santander**), con el logo de esa plataforma a su izquierda. Comprueba también el mosaico de la izquierda: debe ser el logo de la plataforma elegida (o la foto que hayas asignado en el paso 10).
4. Pulsa **Enviar prueba** (paso 4) y, cuando llegue, expande la notificación de verdad en el banner o en el centro de notificaciones (mantén pulsada o desliza). Lee el **título**, el **subtítulo** y el **cuerpo completo**.
5. Repite la lectura en la vista previa en formato **Expandida**, donde el cuerpo también se ve completo.
6. Pon **Plataforma** en **Stripe** y repite la lectura de la vista previa: el título debe ser «Pago recibido» y el subtítulo el concepto (`Servicio profesional`).
7. Pon **Plataforma** en **Revolut** y repite la lectura: el título debe ser «Dinero recibido» y el subtítulo «Transferencia recibida». Comprueba que el mosaico es el logo de Revolut y que el título y el concepto siguen siendo editables en **Editor avanzado** (**Detalle del aviso** y **Concepto**).
8. Pon **Plataforma** en **Santander** y repite la lectura: el título debe ser «Dinero recibido» y el subtítulo «Transferencia recibida», sin número de pedido. Comprueba que el mosaico y el adjunto son el logo de Santander y que el título y el concepto siguen siendo editables en **Editor avanzado** (**Detalle del aviso** y **Concepto**).

**Debes ver:**

- **Remitente en la vista previa: la plataforma** («Shopify», «Stripe», «Revolut» o «Santander»), con su logo, en Banner, Bloqueo y Expandida. No debe salir «Pulso Demo» ni la etiqueta «Demo» antigua.
- **Título del aviso de Shopify: «Nuevo pedido #1042»** (Detalle del aviso + el pedido). Si el detalle fuera otro, el título debe ser `<ese detalle> #1042`. Nada de prefijo `DEMO · ` ni textos antiguos como «Prueba · …».
- **Subtítulo: «Tienda Aurora · 2 artículos»** (tienda · artículos); en Stripe, el concepto (`Servicio profesional`); en Revolut y Santander, «Transferencia recibida» (o el concepto que hayas editado).
- **Título de Revolut y Santander: «Dinero recibido»**, sin número de pedido ni `DEMO · `; el **Detalle del aviso** y el **Concepto** se pueden cambiar en el editor y la vista previa refleja el cambio.
- **En Shopify, el pedido «#1042»** aparece en el cuerpo completo del aviso, dentro de la línea de detalles: primero el importe, después «Tienda Aurora · #1042 · 2 artículos» y, si hay descripción, esa descripción debajo. Compruébalo en la notificación expandida y en la vista previa Expandida.
- No exijas ni el título completo ni `#1042` en la línea compacta del formato Banner (importe, artículos y tienda): el resumen corto puede no mostrarlos. Verifícalos expandidos.
- En el banner real de iOS, la app emisora aparecerá como **Expo Go** (porque Pulso se está probando dentro de Expo Go) o como **Pulso Demo** en un build propio: eso no es un fallo. El remitente de la **vista previa de Pulso** sí es la plataforma; anota igualmente qué nombre muestra el sistema.

**Si falla, anota:** en qué formato falla (vista previa Banner/Bloqueo/Expandida o notificación real expandida), el texto exacto visto en título, subtítulo, cuerpo y remitente, los valores que había en Detalle del aviso y Pedido, y capturas de la vista previa y de la notificación expandida.

### 13. [ ] Plantillas: buscar y marcar como favorita

**Haz esto:**

1. Crea una plantilla reconocible para probar: en **Inicio** abre **Editor avanzado**, pon **Nombre de la plantilla** = `QA iPhone plantilla` y pulsa **Guardar como plantilla** al final del editor. Debe salir el mensaje «Plantilla guardada.» y la plantilla debe verse en la lista de la pestaña **Plantillas**. (Alternativa: desde **Plantillas**, el botón **Guardar la plantilla actual** guarda la plantilla en edición con su nombre.)
2. En **Plantillas**, campo **Buscar plantillas**, escribe primero `QA` y observa la lista sin salir de la pantalla. Después escribe `qa iph` en minúsculas y con parte de la palabra.
3. Escribe un texto que no coincida con nada, p. ej. `zzzz-qa`, y después borra el campo por completo.
4. Marca la plantilla `QA iPhone plantilla` como **favorita** con su acción de favorita (estrella o marca equivalente de esa fila). Cambia a otra pestaña (p. ej. **Inicio**) y vuelve a **Plantillas**: la marca de favorita debe seguir puesta. Déjala marcada para el paso 18.

**Debes ver:** la búsqueda filtra la lista al momento (por nombre, sin exigir mayúsculas ni el texto completo) y al borrar el campo vuelve a salir todo; con un texto sin coincidencias se ve «Sin resultados para tu búsqueda.»; la plantilla queda marcada como favorita y conserva la marca al salir y volver a la pestaña. La plantilla guardada en el paso 1 debe seguir siendo visible al limpiar la búsqueda.

**Si falla, anota:** el texto exacto buscado en cada caso, si filtra solo con el nombre completo, si la lista no se actualiza al escribir, si la favorita no se marca, se desmarca sola o pierde la marca al cambiar de pestaña, y capturas de la lista en cada estado.

### 14. [ ] Plantillas: duplicar y editar la copia

**Haz esto:**

1. En **Plantillas**, anota el número de plantillas guardadas y el contenido de `QA iPhone plantilla`.
2. Pulsa la acción de **duplicar** de esa fila. Comprueba que aparece una copia nueva como entrada separada y anota el nombre exacto con el que queda.
3. Abre la **copia** (no la original) con **Usar**, ve a **Editor avanzado** y cambia el **Nombre de la plantilla** a `QA iPhone editada`. Guarda con **Guardar como plantilla**.
4. Vuelve a **Plantillas**, borra cualquier texto del buscador y compara las tres cosas: la plantilla original, la copia duplicada y la versión editada.

**Debes ver:** duplicar crea una entrada nueva sin tocar la original (el contador sube en uno); editar y guardar la copia produce la versión «QA iPhone editada» como copia independiente, y la plantilla original sigue exactamente como estaba (mismo nombre y mismos datos). Si al editar la copia cambiara también la original, es un fallo: apúntalo con capturas del antes y el después.

**Si falla, anota:** nombres exactos y número de plantillas antes y después de duplicar y de editar, qué plantilla se sobrescribió si ocurrió, y capturas de la lista.

### 15. [ ] Plantillas: borrado con confirmación

**Haz esto:**

1. En **Plantillas**, elige para borrar la copia editada del paso 14 (no borres la original `QA iPhone plantilla`, que hace falta en el paso 18). Anota cuántas plantillas hay antes.
2. Pulsa **Eliminar copia** en esa fila.
3. Si aparece la confirmación («Eliminar copia» / «¿Eliminar «<nombre>»?», con **Cancelar** y **Eliminar**), pulsa primero **Cancelar**.
4. Repite **Eliminar copia** y esta vez pulsa **Eliminar**.

**Debes ver:** en el iPhone nunca borra al primer toque: primero pide confirmación con el nombre exacto de la copia; **Cancelar** deja la plantilla intacta; **Eliminar** la quita de la lista (el contador baja en uno) y las demás plantillas quedan como estaban.

**Si falla, anota:** si borra sin pedir confirmación, el texto y los botones exactos del diálogo, si **Cancelar** borra igualmente, si se borra otra plantilla distinta, y capturas del diálogo y de la lista antes y después.

### 16. [ ] Historial: «Actualizar» reconcilia con el sistema y «Limpiar»

**Haz esto:**

1. Asegúrate de que **Historial** no está vacío (los pasos 4 y 12 ya generaron avisos de prueba). Entra en la pestaña **Historial** y anota el número de entradas y el estado de cada una. Ningún título debe empezar por `DEMO · ` (las entradas antiguas se reescriben al cargar).
2. Pulsa **Actualizar** y espera a que termine. Compara la lista con lo que hay de verdad en iOS (avisos pendientes y centro de notificaciones): un aviso que siga pendiente debe continuar como programado; uno que iOS aún tenga en el centro de notificaciones debe pasar a constar como «Visible en el centro de notificaciones»; uno cuya hora ya pasó sin entrega confirmada debe reflejar ese pasado sin verificar. Un aviso futuro que hayas cancelado fuera de Pulso no debe seguir figurando como pendiente.
3. Solo después de lo anterior, pulsa **Limpiar**. Vuelve a leer la lista y, si queda vacía, observa el estado vacío («Sin actividad»).

**Debes ver:** **Actualizar** muestra el mensaje «Historial actualizado con los avisos del sistema.», pone cada entrada en su estado real y **no crea entradas duplicadas** (el número de avisos no crece por actualizar). **Limpiar** muestra «Historial limpio: se conservan los avisos programados.», quita las entradas pasadas o ya entregadas y conserva los avisos que sigan programados para el futuro; si no queda ninguno, se ve el estado vacío. Cuando el historial está vacío, el botón **Limpiar** debe quedar deshabilitado.

**Si falla, anota:** número de entradas y estados antes y después de cada botón, el mensaje exacto de la app, si se duplican entradas, si **Actualizar** no refleja lo que hay en el sistema o si **Limpiar** borra avisos que aún están programados (o no borra nada), y capturas del historial en ambos momentos. Ten en cuenta que **Limpiar** no se puede deshacer dentro de la app: haz la captura del paso 1 antes de pulsarlo.

### 17. [ ] Prueba en web: banner de simulación dentro de Pulso a su hora

Esta prueba es aparte de Expo Go: en el navegador no llegan notificaciones del sistema, Pulso simula el aviso dentro de la propia página.

**Haz esto:**

1. Abre la versión **web** de Pulso en un navegador (Safari en este iPhone o el navegador del ordenador). Anota la dirección usada y el dispositivo/navegador; no uses Expo Go para este paso.
2. En **Inicio**, pon **Plataforma** en **Shopify** y pulsa **Enviar prueba**. Anota la hora exacta del toque y los segundos que la app promete esperar (debe avisar de que es una simulación en el navegador y de que el aviso aparecerá dentro de Pulso).
3. Deja la pestaña de Pulso abierta y en primer plano, sin bloquear el dispositivo ni cambiar de pestaña/app, hasta que pase esa hora más unos segundos de margen.
4. Observa la parte superior de la pantalla de Pulso al llegar la hora.

**Debes ver:** a su hora aparece un **banner dentro de Pulso** (no una notificación del sistema iOS) con la vista previa del aviso: el remitente es la plataforma (Shopify) y sale el importe de la prueba. Que no llegue ningún banner de iOS en esta prueba web es lo esperado, no un fallo. Anota si el banner llega puntual, con retraso (cuántos segundos) o no llega.

**Si falla, anota:** navegador y dispositivo, dirección web usada, hora del toque y segundos prometidos, hora real de aparición del banner dentro de Pulso (o que no apareció), si llegó en cambio una notificación del sistema, y una captura con la hora visible.

### 18. [ ] Reiniciar la app al final: se conservan plantillas e historial

**Haz esto:**

1. Antes de cerrar, anota el estado final que debe sobrevivir: nombres y número de plantillas en **Plantillas** (incluida `QA iPhone plantilla` y si sigue marcada como favorita; la copia borrada en el paso 15 no debe estar), y las entradas que queden en **Historial** tras el paso 16 (con sus estados). Haz capturas de ambas pestañas.
2. Cierra Expo Go/Pulso por completo desde el selector de apps recientes y vuelve a abrirlo (proyectos recientes o QR de nuevo), igual que en el paso 11.
3. Entra en **Plantillas** (con el buscador vacío) y en **Historial** y compara con tus notas.
4. Pulsa **Enviar prueba** una vez más para confirmar que sigue funcionando sin volver a pedir permisos.

**Debes ver:** persistencia completa tras el reinicio: las mismas plantillas con los mismos nombres, la favorita sigue marcada, la copia eliminada en el paso 15 sigue sin aparecer, y el historial conserva las entradas y estados que dejaste (lo que limpiaste en el paso 16 no resucita). Este paso se refiere al almacenamiento de Expo Go en el iPhone; lo visto en la prueba web del paso 17 va en registros aparte.

**Si falla, anota:** exactamente qué plantilla o entrada del historial falta, sobra o cambió (nombre, marca de favorita, estado), comparando tus capturas de antes y después, junto con la hora de cierre y reapertura.

### 19. [ ] Pedido incremental (solo Shopify)

Opción nueva del **Editor avanzado**: interruptor **Pedido incremental**, con la ayuda «Suma 1 al pedido en cada aviso». Solo se muestra cuando la plataforma es **Shopify**; en Stripe, Revolut y Santander no aparece ni cambia nada.

**Haz esto:**

1. En **Inicio**, pon **Plataforma** en **Shopify**, abre **Editor avanzado**, deja **Pedido** = `#1042` y activa **Pedido incremental**. Comprueba que la **Vista previa** sigue diciendo «Nuevo pedido #1042» (no incrementa).
2. Programa una sesión corta de varios avisos (por ejemplo, 3 avisos del mismo Shopify) y pulsa **Empezar sesión**.
3. Mira los títulos en **Historial** y en las notificaciones: deben ser «Nuevo pedido #1042», «Nuevo pedido #1043» y «Nuevo pedido #1044», en ese orden cronológico.
4. Vuelve al **Editor avanzado**: el campo **Pedido** debe mostrar `#1045` (el último usado más uno) y el interruptor debe seguir activo; la vista previa muestra `#1045`.
5. Repite una prueba corta: el siguiente aviso debe salir con `#1045`.

**Debes ver:** la vista previa nunca incrementa; el incremento ocurre solo al enviar o programar; el pedido guardado continúa tras la tanda correcta; si la programación falla, el pedido guardado no avanza; el interruptor se conserva al salir y volver al editor y al reiniciar la app.

**Si falla, anota:** títulos y pedidos vistos en cada aviso y en el historial, pedido que muestra el editor antes y después, si aparece el interruptor en otras plataformas y una captura del editor y del historial.

## Qué anotar cuando algo falla (plantilla rápida)

Copia una fila por cada fallo, en el momento en que ocurre:

| Paso | Hora | Esperado | Obtenido (mensaje exacto) | Captura / vídeo | iOS · Expo Go · LAN/túnel |
|---|---|---|---|---|---|
| Nº | HH:MM:SS | Qué debía pasar | Qué pasó en realidad | Nombre del archivo | Versiones y tipo de conexión |
|  |  |  |  |  |  |

Anota además, si aplica: modelo de iPhone, volumen, si el interruptor de silencio estaba activado, modo de Concentración activo, y si el fallo se repite al reintentar una sola vez.

## Criterio de «aprobado»

La prueba se considera **aprobada** solo si se cumple todo lo siguiente:

- [ ] Los pasos 1 a 3 funcionan sin errores bloqueantes: el QR se escanea, Pulso abre en Expo Go y el permiso de notificaciones queda concedido.
- [ ] «Enviar prueba» (paso 4) muestra confirmación en la app, sin crash ni pantalla roja de error.
- [ ] La notificación de prueba llega y es visible en el banner o en el centro de notificaciones (paso 5), con título y texto correctos y sin retraso anómalo.
- [ ] La sesión corta se programa y notifica a su hora (paso 6) y, al cancelarla, no llega ninguna notificación (paso 7).
- [ ] Con el sonido en off (paso 8) y en modo silencio/Concentración (paso 9) el comportamiento queda documentado, la app no falla y la notificación queda registrada en el centro de notificaciones o se entrega al salir de Concentración. En Expo Go se acepta el sonido predeterminado de iOS en lugar del tono de cada plataforma, por limitación de Expo Go.
- [ ] La foto personalizada (paso 10) se selecciona con el permiso de Fotos correcto, se guarda y se muestra en la app y en la notificación expandida.
- [ ] Tras reiniciar la app (paso 11) la persistencia es correcta: no se pierden sesiones, foto ni ajustes, y «Enviar prueba» sigue funcionando sin reintroducir permisos.
- [ ] En Shopify (paso 12) el título del aviso es «Nuevo pedido #1042», el subtítulo es «Tienda Aurora · 2 artículos», el cuerpo expandido muestra el pedido «#1042» dentro de la línea de detalles, y el remitente de la vista previa es la plataforma (Shopify, Stripe, Revolut o Santander) en Banner, Bloqueo y Expandida; en Stripe el título es «Pago recibido» y el subtítulo el concepto; en Revolut y Santander el título es «Dinero recibido» (sin pedido) y el subtítulo «Transferencia recibida», con título y concepto editables.
- [ ] Plantillas (pasos 13 a 15): «Buscar plantillas» filtra al momento y se recupera al borrar el texto, una plantilla puede marcarse como favorita y conserva la marca, duplicar crea una copia independiente, editar la copia no altera la original, y borrar pide confirmación (Cancelar conserva; Eliminar quita solo esa copia).
- [ ] Historial (paso 16): «Actualizar» reconcilia los estados con el sistema sin duplicar entradas, y «Limpiar» retira las entradas pasadas/entregadas conservando los avisos aún programados (con el botón deshabilitado si el historial está vacío).
- [ ] En web (paso 17), «Enviar prueba» muestra a su hora el banner de simulación dentro de Pulso (sin exigir notificación del sistema), con la hora registrada.
- [ ] Tras el reinicio final (paso 18) se conservan las plantillas (con la favorita marcada y la copia borrada ausente) y el historial tal como se dejó tras el paso 16, sin que lo limpiado reaparezca.
- [ ] Pedido incremental (paso 19, Shopify): la vista previa no incrementa, los avisos se numeran `#1042`, `#1043`, … en orden cronológico, se guarda el pedido siguiente solo si la tanda termina bien y el interruptor solo aparece en Shopify.

- **Aprobado con observaciones:** todo lo anterior se cumple, pero has anotado incidencias menores no bloqueantes (p. ej. retraso leve, comportamiento de iOS en Concentración, foto visible solo al expandir). Enuméralas en la plantilla de fallos.
- **No aprobado:** falla cualquiera de los pasos 1 a 7 u 11 a 18, la app se cierra en mitad de la prueba, o se pierde información guardada al reiniciar. Indica el paso exacto y la captura correspondiente.

Al terminar, guarda esta hoja con la fecha y el resultado (aprobado / aprobado con observaciones / no aprobado) junto al nombre del probador/a.
