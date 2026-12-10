# Pulso Demo — Build iOS real (Expo SDK 58)

Guía breve para generar un build iOS real desde Windows. Proyecto: `work\pulso-expo`
(Expo `~58.1.2`, React Native `0.88.2`). Bundle actual: `com.pulsodemo.local`
(`ios.bundleIdentifier` en `app.json`, alineado con `android.package`) y slug
`pulso-demo-preview`. Todavía no hay `extra.eas.projectId` en `app.json`: se crea
con `eas init` (opción 2).

> Esta guía no se ha ejecutado: no se ha corrido ningún build al prepararla.

## 1. Expo Go / Snack — solo preview, sin build

No generan un `.ipa` ni una app propia: ejecutan el JavaScript dentro de la app
Expo Go (con el bundle y los entitlements de Expo, no los de Pulso Demo). Sirven
para iterar rápido sobre UI/JS, no para validar el comportamiento nativo real.

```powershell
Set-Location "C:\Users\MiguelRedondoOrillan\Documents\Codex\2026-12-09\files-pasted-by-the-user-aqu\work\pulso-expo"
npx expo start
```

En Windows, `expo start --ios` no abre simulador: escaneas el QR con Expo Go.

## 2. EAS Build — la vía real desde Windows (recomendada)

EAS compila en la nube con macOS/Xcode. Necesitas cuenta de Expo; para instalar
en dispositivo físico, TestFlight o App Store necesitas además la membresía
**Apple Developer Program** activa. Para un build de **simulador** no hace falta
cuenta de Apple Developer (solo cuenta de Expo), pero ese binario no se puede
instalar en un iPhone real.

Perfiles ya definidos en `eas.json` (build `>= 12.0.0`):

| Perfil | Qué es |
|---|---|
| `development` | `developmentClient: true`, distribución `internal`. Cliente de desarrollo para depurar con Metro. Requiere `expo-dev-client` compatible con SDK 58 (hoy no aparece en `package.json`). |
| `preview` | Distribución `internal` (iOS por defecto). Para probar en dispositivo/simulador antes de producción; en dispositivo exige el provisionamiento adecuado. |
| `production` | `autoIncrement: true`, iOS en `m1-medium`. El que se sube a TestFlight/App Store. |

Preparación y primer enlace con Expo (una sola vez):

```powershell
Set-Location "C:\Users\MiguelRedondoOrillan\Documents\Codex\2026-12-09\files-pasted-by-the-user-aqu\work\pulso-expo"
npm install
npm install -g eas-cli
eas --version
eas login
eas whoami
eas init
```

`eas init` crea/vincula el proyecto en Expo y escribe `extra.eas.projectId` en
`app.json`. Desde entonces, no cambies `com.pulsodemo.local` sin asumir que hay
que registrar un nuevo App ID y rehacer las credenciales de firma.

Credenciales iOS (certificado + perfil de provisionamiento, y clave APNs si hay
push remoto): en el primer build para dispositivo, el asistente pide iniciar
sesión en Apple (con 2FA) y genera/gestiona las credenciales en EAS. Se guardan
en los servidores de Expo, no en este repo: no subas `.p12`, `.mobileprovision` ni
claves de App Store Connect. Para revisarlas después:

```powershell
eas credentials -p ios
```

Builds:

```powershell
# Dispositivo / TestFlight (requiere Apple Developer)
eas build -p ios --profile production
eas build -p ios --profile preview

# Simulador iOS (sin cuenta de Apple Developer; salida solo para simulador)
eas build -p ios --profile preview --simulator

# Cliente de desarrollo (requiere expo-dev-client)
eas build -p ios --profile development
```

El comando imprime una URL de Expo desde la que descargas el `.ipa` (o el `.app`
del simulador). Subida a TestFlight, opcional tras un build de producción:

```powershell
eas submit -p ios
```

### Qué genera cada plugin en el build real

Durante el prebuild nativo (en EAS), los plugins de `app.json` modifican el
proyecto iOS generado:

- **`expo-notifications`** con `{ "mode": "production" }`: añade el entitlement
  **`aps-environment: production`** en el `.entitlements` de la app (porque
  `enableRemoteNotifications` vale `true` por defecto). Es el permiso que APNs
  exige para push remoto; el entitlement solo no basta, hacen falta las
  credenciales APNs de EAS. La configuración actual **sí** declara el array
  `sounds` (`./assets/sounds/pedido.wav` y `./assets/sounds/pago.wav`), por lo que
  el plugin copia esos wav como recursos de la app en un build real; para que
  suenen por plataforma, al programar hay que usar `'pedido.wav'`/`'pago.wav'`
  como `content.sound` (hoy el código usa `'default'`/`false`, suficiente en Expo Go).
- **`expo-image-picker`**: escribe **`NSPhotoLibraryUsageDescription`** en el
  `Info.plist` con el texto exacto de `photosPermission` («Pulso Demo necesita
  acceso a tus fotos para elegir la imagen del aviso.»). Con
  `cameraPermission: false` y `microphonePermission: false` no añade
  `NSCameraUsageDescription` ni `NSMicrophoneUsageDescription` (y bloquea esos
  permisos en Android).

## 3. Prebuild local — no aplica en este PC

`npx expo prebuild -p ios` + `npx expo run:ios` exigirían macOS con Xcode,
CocoaPods, simulador de iOS y firma local. Este PC es Windows, así que no hay
Xcode ni simulador iOS: la ruta viable desde aquí es EAS Build (opción 2).

## Limitaciones a tener en cuenta

- **Sonidos wav personalizados:** en Expo Go no suenan como en un build real.
  Expo Go usa sus propios recursos nativos, no el bundle/entitlements de Pulso
  Demo, así que un wav propio puede no sonar, sonar el de por defecto o
  comportarse distinto. Valida el audio solo en un build `development`,
  `preview` o `production` instalado, y recuerda que en build real el fichero
  debe estar incluido como recurso (ver nota de `expo-notifications` arriba).
  El modo silencio y los modos de concentración de iOS también pueden silenciar
  el aviso.
- **Expo Go no valida:** `aps-environment`, el texto de permisos de fotos,
  firma/provisionamiento ni TestFlight. Todo eso solo se prueba con EAS Build.
- **Dispositivo ≠ simulador:** el build `--simulator` no necesita cuenta de
  Apple Developer, pero tampoco sirve en un iPhone; push y firma real exigen
  la membresía de pago.

Checklist mínimo: `eas login` → `eas init` (comprobar `projectId`) → build
`preview` (simulador) o `production` (dispositivo/TestFlight) → instalar y
probar notificaciones, permiso de fotos y sonido en el build real.
