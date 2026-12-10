# Pulso Demo

Pulso Demo crea avisos locales para iPhone que se leen como avisos reales de **Shopify** (pedidos) y **Stripe** (pagos): número de pedido, tienda, artículos e importe. La identidad de demostración vive en la app —el nombre que muestra iOS como emisor es **Pulso Demo**—, no en el contenido de los avisos.

## Instalar en iPhone desde Windows

El proyecto está preparado para que GitHub Actions genere `PulsoDemo-unsigned.ipa` para **iPhone ARM64 con iOS 17 o posterior**. Firma e instala el IPA con tu cuenta gratuita de Apple en Sideloadly. La guía incluye el primer build, la descarga y la renovación de siete días. [Guía de instalación](INSTALAR.md)

## Uso

- **Inicio.** Elige Shopify o Stripe. La vista previa muestra el banner, la pantalla de bloqueo o el aviso expandido sobre fondo claro u oscuro. Edita el título e importe en Edición rápida y usa **Enviar prueba** para enviar una solicitud real a iOS.
- **Programar.** Configura un aviso único o una sesión. El aviso único admite cuenta atrás o fecha y hora. La sesión puede alternar Shopify y Stripe con intervalo fijo o aleatorio. La pantalla activa muestra las horas previstas y permite cancelar los pendientes.
- **Editor avanzado.** Ajusta el contenido, la moneda, el importe, la imagen adjunta y el sonido. El adjunto por defecto es el logo de la plataforma; una foto o PNG/JPEG importado se puede recortar y guardar en tres resoluciones. Un importe aleatorio se muestra en la vista previa con un valor del centro del rango. Cada solicitud usa su propio valor.
- **Plantillas.** Crea, edita y busca plantillas. Mantén pulsada una fila para duplicarla, marcarla como favorita o exportarla en JSON con sus archivos adjuntos. Las dos plantillas base se restauran desde el editor.
- **Historial.** Registra solicitudes y horas previstas. Indica si iOS aún conserva una solicitud pendiente o si el aviso se encontró en el Centro de notificaciones. Una hora vencida por sí sola deja la entrega sin verificar.
- **Ajustes.** Cambia la apariencia, habilita avisos, prueba sonidos, importa o exporta las plantillas y restablece los datos.

## Proyecto

`LarpLocal.xcodeproj` y el esquema compartido `LarpLocal` incluyen la app, las pruebas unitarias y las pruebas de interfaz. Se usa Swift 6, SwiftUI, UserNotifications, AVFoundation, PhotosUI y almacenamiento local con Codable y AppStorage. El proyecto no exige Expo, CocoaPods ni paquetes externos.

Para mantener el código en Windows, ejecuta el workflow manual **Compilar IPA de Pulso Demo** con **Ejecutar pruebas** activado. El runner usa Xcode 16.4 y genera un IPA de dispositivo. El simulador de iPhone 16 con iOS 18.5 se usa únicamente para las pruebas.

```powershell
python Scripts/verify_ipa.py .\PulsoDemo-unsigned.ipa
```

[Documentación técnica, comparación con LARP y validación](TECNICA.md)
