# Probar Pulso Demo en iPhone con Expo Go

Guía corta para probar Pulso Demo en un iPhone sin instalar el IPA. Es la vía rápida con **Expo Go** y complementa a [outputs/INSTALAR.md](outputs/INSTALAR.md), que describe la vía IPA/Sideloadly; no la sustituye.

## Requisitos

- iPhone con **iOS 17 o posterior**.
- App **Expo Go** instalada en el iPhone.
- PC encendido, con el servidor de Snack vivo durante la prueba.

Si el servidor no responde o el QR no abre el proyecto, reinícialo desde el PC con:

```powershell
work\expo-tools\restart-snack.ps1
```

## Pasos

1. Abre en el PC la imagen [outputs/PulsoDemo-Expo-Go-QR.png](outputs/PulsoDemo-Expo-Go-QR.png).
2. En el iPhone, escanea el QR con la cámara de iOS o desde Expo Go.
3. Abre el enlace de Expo Go que te proponga el escaneo y espera a que cargue Pulso Demo.
4. Cuando Pulso pida permisos de notificaciones, concédelos a **Expo Go** en iOS.
5. Pulsa **Enviar prueba** y espera unos **5 s**.
6. Comprueba que llega la notificación de prueba en el iPhone.

## Limitaciones de esta vía

- En iOS, el remitente real de la notificación será **«Expo Go»**, no Pulso Demo.
- Los **sonidos personalizados no aplican en Expo Go**.
- La **simulación web no envía notificaciones**: para comprobar avisos reales, usa el iPhone vía Expo Go o la vía IPA de [outputs/INSTALAR.md](outputs/INSTALAR.md).

## Checklist completa

Para una comprobación paso a paso en el iPhone, sigue [work/pulso-expo/QA-IPHONE.md](work/pulso-expo/QA-IPHONE.md).
