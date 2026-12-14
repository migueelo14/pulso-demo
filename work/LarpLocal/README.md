# Pulso Demo

Pulso Demo crea avisos locales para iPhone que se leen como avisos reales de **Shopify** (pedidos), **Stripe** (pagos), **Revolut** (dinero recibido) y **Santander** (dinero recibido). El pedido de Shopify lleva su número en el título y la tienda y los artículos en el subtítulo. Stripe, Revolut y Santander usan el título sin número de pedido y el concepto como subtítulo —`Transferencia recibida` por defecto en Revolut y Santander—; el cuerpo muestra importe, concepto y descripción. La identidad de demostración vive en la app —el nombre que muestra iOS como emisor es **Pulso Demo**—, no en el contenido de los avisos. Cada plataforma usa por defecto su propio tono: Shopify → `shopify.wav`, Stripe → `stripe.wav`, Revolut → `revolut.wav` y Santander → `santander.wav` (`pedido.wav`/`pago.wav` se conservan para los sonidos antiguos).

## Instalar en iPhone desde Windows

El proyecto está preparado para que GitHub Actions genere `PulsoDemo-unsigned.ipa` para **iPhone ARM64 con iOS 17 o posterior**. Firma e instala el IPA con tu cuenta gratuita de Apple en Sideloadly. La guía incluye el primer build, la descarga y la renovación de siete días. [Guía de instalación](INSTALAR.md)

## Uso

- **Inicio.** Elige Shopify, Stripe, Revolut o Santander. La vista previa muestra el banner, la pantalla de bloqueo o el aviso expandido sobre fondo claro u oscuro. Edita el título e importe en Edición rápida y usa **Enviar prueba** para enviar una solicitud real a iOS.
- **Programar.** Configura un aviso único o una sesión. El aviso único admite cuenta atrás o fecha y hora. La sesión puede alternar las cuatro plataformas con intervalo fijo o aleatorio. La pantalla activa muestra las horas previstas y permite cancelar los pendientes.
- **Editor avanzado.** Ajusta el contenido, la moneda, el importe, la imagen adjunta y el sonido. El adjunto por defecto es el logo de la plataforma (`ShopifyLogo`, `StripeLogo`, `RevolutLogo` o `SantanderLogo`); una foto o PNG/JPEG importado se puede recortar y guardar en tres resoluciones. Un importe aleatorio se muestra en la vista previa con un valor del centro del rango. Cada solicitud usa su propio valor. En Shopify, **Pedido incremental** («Suma 1 al pedido en cada aviso») avanza el número al enviar la prueba o programar una sesión: el primer aviso usa el pedido actual, los siguientes son consecutivos y la plantilla guarda el último. La vista previa nunca incrementa; las demás plataformas no tienen esta opción.
- **Plantillas.** Crea, edita y busca plantillas. Mantén pulsada una fila para duplicarla, marcarla como favorita o exportarla en JSON con sus archivos adjuntos. Las cuatro plantillas base se restauran desde el editor.
- **Historial.** Registra solicitudes y horas previstas. Indica si iOS aún conserva una solicitud pendiente o si el aviso se encontró en el Centro de notificaciones. Una hora vencida por sí sola deja la entrega sin verificar.
- **Ajustes.** Cambia la apariencia, habilita avisos, prueba sonidos (incluidos los tonos por plataforma: Shopify, Stripe, Revolut y Santander), importa o exporta las plantillas y restablece los datos.

## Proyecto

`LarpLocal.xcodeproj` y el esquema compartido `LarpLocal` incluyen la app, las pruebas unitarias y las pruebas de interfaz. Se usa Swift 6, SwiftUI, UserNotifications, AVFoundation, PhotosUI y almacenamiento local con Codable y AppStorage. El proyecto no exige Expo, CocoaPods ni paquetes externos.

Para mantener el código en Windows, ejecuta el workflow manual **Compilar IPA de Pulso Demo** con **Ejecutar pruebas** activado. El runner usa Xcode 16.4 y genera un IPA de dispositivo. El simulador de iPhone 16 con iOS 18.5 se usa únicamente para las pruebas.

```powershell
python Scripts/verify_ipa.py .\PulsoDemo-unsigned.ipa
```

[Documentación técnica, comparación con LARP y validación](TECNICA.md)
