# Arquitectura, límites y comprobación

## Elección de tecnología

| Alternativa | Evaluación para este proyecto |
| --- | --- |
| Swift y SwiftUI en GitHub Actions | Acceso directo a UserNotifications, AVFoundation y PhotosUI. Xcode construye el proyecto existente sin generación previa, paquetes externos ni CocoaPods. |
| React Native con Expo Prebuild | Puede generar un proyecto nativo para el runner. Hace falta mantener Node, dependencias, la configuración de Prebuild y los módulos nativos para procesamiento de audio e imágenes. El IPA seguiría necesitando firma. |
| React Native nativo | Permite integración nativa. Añade el runtime de JavaScript y la cadena de dependencias de React Native, que no aportan ventajas a esta app para un solo sistema. |
| GitHub Actions | Ejecuta Xcode en macOS 15 y separa compilación de firma. La app resultante funciona en el iPhone. El runner de macOS se utiliza solo al fabricar el binario. |

El workflow selecciona Xcode 16.4 y construye `Release`, SDK `iphoneos`, destino `generic/platform=iOS`, arquitectura `arm64` y firma desactivada. `ditto` copia el bundle a `Payload`, el workflow crea el IPA y verifica el ejecutable con `lipo` y `vtool`. El verificador Python inspecciona el ZIP, el `Info.plist` integrado, los recursos, la ausencia de perfil y las load commands de Mach-O. La firma de desarrollo de Sideloadly se añade por separado. [Software del runner macOS 15 ARM64](https://github.com/actions/runner-images/blob/main/images/macos/macos-15-arm64-Readme.md)

## Estructura

- `App` conecta el ciclo de vida de SwiftUI, la apariencia y el delegado de UserNotifications.
- `Models` define plantillas, importes, estado de sesión e historial. `Core` define conversión monetaria, el incremento de pedidos (`nextOrder` y `IncrementalOrder`) y planificación determinista con un generador inyectable.
- `ViewModels/AppModel` serializa las mutaciones con aislamiento en MainActor. `Views` y `Components` editan borradores y muestran previsualizaciones.
- `Services` programa y cancela avisos, lee el centro de notificaciones, procesa medios y guarda el estado. `Tests` y `UITests` se ejecutan desde el esquema compartido.
- `Resources`, `Assets.xcassets` y `Sounds` contienen ilustraciones y tonos originales. Cada plataforma tiene su tono por defecto (`shopify.wav`, `stripe.wav`, `revolut.wav`, `santander.wav`, vía `SoundKind.platformKind(for:)`); los antiguos `pedido.wav`/`pago.wav` (`.order`/`.payment`) se conservan para compatibilidad Codable y se migran al leer a los kinds de plataforma. El sistema usa el icono de Pulso Demo como emisor. Los avisos anexan una ilustración elegible —por defecto el logo de la plataforma, incluidos `RevolutLogo` y `SantanderLogo`— y se leen como textos reales: el pedido de Shopify lleva su número en el título y el subtítulo manda la tienda o los artículos. Stripe, Revolut y Santander omiten el pedido en el título y usan el concepto como subtítulo —`Transferencia recibida` por defecto en Revolut y Santander, con el campo «Subtítulo» solo de rescate—; el cuerpo muestra importe, concepto y descripción.

## Programación y consistencia

- El plan genera identificadores únicos, importes en unidades enteras y horas antes de registrar solicitudes. Los intervalos aleatorios se acotan para que la cantidad solicitada quepa dentro de la duración. Las cuatro plataformas se alternan en modo combinado.
- El pedido incremental es exclusivo de Shopify y opcional (`incrementalOrder`, por defecto `false`; los JSON antiguos se leen con `decodeIfPresent`). La vista previa muestra siempre el pedido actual. En una prueba, el aviso enviado usa el pedido guardado y solo tras la aceptación de iOS se persiste su siguiente valor. En una sesión, las entradas Shopify reciben pedidos consecutivos en orden cronológico —el primero es el guardado— y tras aceptar todas las solicitudes se guarda el siguiente al último usado; un fallo no avanza el contador. `nextOrder` conserva prefijo y ceros (`PED-0042` → `PED-0043`) y deja intacto el texto sin dígitos finales.
- El límite conservador es de 60 solicitudes pendientes, incluyendo las que iOS ya conoce para la app. Cada sesión se registra en disco antes de añadir sus solicitudes. Un fallo intenta cancelar todo el grupo y una sesión interrumpida en plena creación se limpia al siguiente arranque. Una cancelación no puede retirar un aviso que iOS ya haya presentado.
- Las sesiones tienen un margen inicial de programación de tres segundos, además del retraso elegido. La app consulta iOS al volver al primer plano y mientras se mira la sesión activa. iOS se encarga de los avisos ya registrados aunque la app esté cerrada o el teléfono esté sin red. [Programación local de Apple](https://developer.apple.com/documentation/usernotifications/scheduling-a-notification-locally-from-your-app)
- El historial guarda hasta 600 entradas. La confirmación del sistema al registrar una solicitud indica aceptación. La observación de un aviso en el Centro de notificaciones es evidencia de presentación en ese centro. Si ya no es visible, la app conserva la última verificación disponible. Los avisos borrados por el usuario antes de que Pulso Demo consulte iOS pueden quedar sin verificar.
- Las imágenes se reducen y convierten antes de almacenarlas. Cada solicitud recibe su propia copia de un adjunto. Los sonidos importados se decodifican a PCM en CAF y deben durar menos de 30 segundos. iOS decide qué sonido reproduce según permisos, silencio, volumen y Concentración. Para probar el predeterminado se programa un aviso de prueba. [Adjuntos de iOS](https://developer.apple.com/documentation/usernotifications/unnotificationattachment) · [Sonidos de iOS](https://developer.apple.com/documentation/usernotifications/unnotificationsound)
- El JSON de configuración lleva plantillas y sus medios. Importar crea copias y conserva las plantillas existentes. En una copia global se incluyen los parámetros de programación y se remapean los identificadores. Historial, sesiones activas y preferencias de interfaz pertenecen al dispositivo. Al leer un estado guardado antes de Revolut o Santander se añaden sus plantillas base sin descartar las plantillas del usuario. Al leer, `migrateLegacyTexts` mapea los sonidos antiguos `.order` → `.shopify` y `.payment` → `platformKind(for:)` según la plataforma de la plantilla; los sonidos importados, del sistema y silenciosos no se tocan. Usa Archivos para elegir el destino de exportación.

## Comparativa con LARP

La ficha española anuncia notificaciones de Shopify, Stripe y Stan Store, personalización de logotipo y texto, vista previa en vivo, tonos inspirados en aplicaciones comerciales, un aviso inmediato, sesiones de diez minutos, cadencia lineal o variable y ajuste de densidad. La ficha describe una interfaz oscura y cancelación al volver a abrir la app. Los recorridos internos, las transiciones, el código y la planificación exacta no se verificaron. [Ficha pública de LARP](https://apps.apple.com/es/app/larp-fake-dashboards-notifs/id6771514590)

| Función | LARP en la ficha | Pulso Demo |
| --- | --- | --- |
| Plataformas | Shopify, Stripe y Stan Store | Shopify, Stripe, Revolut y Santander, logos oficiales de las categorías y contenido legible como real |
| Editor | Nombre o logotipo, cabecera, cuerpo y sonido | Campos de pedido, pago y transferencia, moneda, símbolo, decimales, rangos, adjunto recortable y sonido local |
| Vista previa | En vivo, con referencia a bloqueo | Banner, bloqueo y expandida, con fondo configurable |
| Sesiones | Aviso inmediato y sesión de diez minutos | Prueba inmediata, aviso retrasado o por fecha, sesión de duración configurable |
| Ritmo | Lineal o variable, densidad ajustable | Intervalos fijo o aleatorio acotado y combinación de plantillas |
| Experiencia | Interfaz oscura descrita en la ficha | Tema oscuro predeterminado, modo claro y navegación nativa en español |

## Verificación en iPhone

GitHub Actions compiló y empaquetó el IPA sin firma con Xcode 16.4. Pasaron seis pruebas unitarias y dos de interfaz en el simulador iPhone 16 con iOS 18.5. Tras añadir Revolut y Santander el conjunto eran nueve pruebas unitarias y dos de interfaz: las nuevas comprobaban «Dinero recibido» y «Transferencia recibida» en ambas plataformas, la rotación de cuatro plataformas y la migración de estados guardados. Con el pedido incremental son catorce pruebas unitarias y dos de interfaz: las cinco nuevas cubren `nextOrder`, el valor por defecto y la compatibilidad con JSON antiguo, el avance en una prueba y los títulos consecutivos con persistencia del pedido final en una sesión; quedan por ejecutar en el próximo CI. En Windows se verificaron la estructura del IPA, el ejecutable ARM64 de iPhone, la versión mínima iOS 17.0, los recursos y el SHA-256. Queda por hacer la firma, instalación y validación en un iPhone físico. [Compilación y pruebas verificadas](https://github.com/migueelo14/pulso-demo-ios/actions/runs/48498431846)

En un iPhone físico, instala con Sideloadly y completa esta matriz. Los resultados pueden variar con los ajustes de entrega de iOS.

| Caso | Resultado esperado |
| --- | --- |
| Permiso concedido o denegado | Con permiso, el aviso de prueba llega según los ajustes de iOS. Si se deniega, la app ofrece acceso a Ajustes. |
| Cuenta atrás y calendario | Aparece un aviso en cada prueba, en torno a la hora indicada. |
| Sesión combinada con importes aleatorios | Las plantillas se alternan y los importes se mantienen en el rango elegido. |
| Imagen y sonido importados | Se muestra el recorte al expandir y el tono se reproduce cuando iOS permite sonido. |
| Segundo plano, cerrada, bloqueo y modo avión | Los avisos registrados siguen a cargo del sistema. Pruébalos tras programarlos en primer plano. |
| Cancelación y reinicio | Los pendientes de la sesión cancelada desaparecen. Las plantillas y preferencias guardadas se conservan al relanzar. |
| iPhone compacto y con Dynamic Island | Revisa retrato, paisaje, modo claro, VoiceOver y tamaño de texto de accesibilidad. |
| Recursos | Con Instruments, perfila una sesión de 60 avisos con imágenes y prueba una importación de audio. Revisa memoria, energía y estabilidad. |

Para cambios futuros, mantén el bundle ID durante la renovación, incrementa `CURRENT_PROJECT_VERSION` para identificar las compilaciones y conserva las pruebas activadas al generar el primer IPA de cada versión.

## La preview Expo (work/pulso-expo)

`work/pulso-expo` es una preview desechable para ver la interfaz en Expo Go o Snack, no una segunda app ni una vía de publicación. La fuente de verdad sigue siendo la app nativa en Swift de este proyecto: todo cambio funcional se hace primero allí y luego se refleja en la preview solo para comprobación visual.

El contrato visible está alineado con la nativa: título sin marca demo (`Nuevo pedido #1042`, `Pago recibido`, `Dinero recibido`), subtítulo con tienda/artículos o concepto, orden `#1042`, logos de Shopify, Stripe, Revolut y Santander en 512 px como adjunto por defecto, assets propios de 512 px, marca `PulsoMark` y sonidos `.wav` copiados desde la app; en Expo Go, sin build propio, iOS reproduce el sonido de sistema en lugar del tono personalizado. Se publica con `work/expo-tools/share-preview.cjs` (prepara/comparte el preview) y `work/expo-tools/restart-snack.ps1` (reinicia Snack). La preview Expo también incluye Revolut y Santander con el mismo contrato —cuatro plataformas en total—; la fuente de verdad del producto sigue siendo la app nativa. Limitación vigente: sin build propio todavía; ver `../../IOS-BUILD.md`.
