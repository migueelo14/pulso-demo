# Instalar Pulso Demo en tu iPhone desde Windows (0 €)

Esta guía es para instalar la app **independiente** («Pulso Demo», con su propio icono en la pantalla de inicio), sin Expo Go, sin Mac, sin cuenta de Apple Developer de pago y sin publicar en la App Store. La app funciona **sin Internet** una vez instalada: guarda los datos en el propio iPhone y programa avisos locales. Solo necesitas conexión para descargar el IPA, firmarlo y renovar la firma.

## 1. Descargar `MiApp.ipa`

La compilación la hace GitHub Actions en un runner macOS gratuito. Cada subida a `main` genera un artefacto llamado **`PulsoDemo-iPhone-ARM64`** que contiene:

- `MiApp.ipa` — el archivo que vas a firmar e instalar.
- `MiApp-SHA256.txt` — su suma para comprobar la descarga.
- `PulsoDemo-unsigned.ipa` y `SHA256.txt` — el mismo IPA con el nombre antiguo, por compatibilidad.

Descarga el ZIP del artefacto de la ejecución correcta y extrae `MiApp.ipa`:

- **AltLoad en iOS 27+ (sin cable ni PC):** si ya tienes AltLoad funcionando con LocalDevVPN, abre `altload://source?url=https://raw.githubusercontent.com/migueelo14/pulso-demo/main/source.json` y pulsa **Install** en Pulso Demo. Si no tienes AltLoad, sigue la ruta `siboot` de [`ALTLOAD.md`](ALTLOAD.md), que es la que funciona hoy sin cable. Guía completa en [`ALTLOAD.md`](ALTLOAD.md).
- **Enlace directo al artefacto verificado** (contiene `MiApp.ipa`): https://github.com/migueelo14/pulso-demo-ios/actions/runs/48535755400/artifacts/16401580437
- Última ejecución correcta: https://github.com/migueelo14/pulso-demo-ios/actions/workflows/build-ios.yml?query=branch%3Amain+is%3Asuccess
- Histórico de ejecuciones: https://github.com/migueelo14/pulso-demo-ios/actions

También tienes una copia local en la raíz del proyecto: `MiApp.ipa`.

Comprobación opcional de la descarga, en PowerShell y desde la carpeta del proyecto:

```powershell
Get-FileHash .\MiApp.ipa -Algorithm SHA256
Get-Content .\MiApp-SHA256.txt
python work\LarpLocal\Scripts\verify_ipa.py .\MiApp.ipa
```

El verificador confirma: ZIP válido, un solo `Payload/LarpLocal.app`, `Info.plist` de iPhoneOS, ARM64 real, iOS 17.0, sin firma, sin entitlements, sin extensiones ni frameworks embebidos, y solo dependencias del sistema.

## 2. Preparar Windows

1. Instala el instalador de Windows de **Sideloadly** desde su web oficial: https://sideloadly.io/
2. Instala **iTunes e iCloud en versión web de Apple** (no las apps de Microsoft Store; si las tienes, desinstálalas primero y reinicia Windows). Sideloadly las necesita para sus componentes de Apple y para detectar el iPhone.
3. **Única vez que necesitarás el cable:** conecta el iPhone por USB, desbloquéalo y acepta **Confiar en este ordenador**. Apple exige este emparejamiento inicial para cualquier método gratuito de firma; después puedes trabajar solo por Wi‑Fi.
4. Activa la sincronización inalámbrica: con el cable aún puesto, abre iTunes → dispositivo → **Resumen/Opciones → Sincronizar con este iPhone mediante Wi‑Fi → Sincronizar**. Después puedes retirar el cable. En Windows puede hacer falta el servicio Bonjour de Apple y conviene tener iTunes abierto la primera vez que Sideloadly busca el iPhone por red.

## 3. Firmar e instalar con Sideloadly (por Wi‑Fi)

1. Abre Sideloadly con el PC y el iPhone en la **misma red Wi‑Fi** y el iPhone desbloqueado. En **iDevice** debe aparecer tu iPhone (si no, abre iTunes y comprueba el paso 4 anterior). Ya no hace falta el cable.
2. Arrastra **`MiApp.ipa`** a la ventana de Sideloadly o pulsa el icono de IPA para seleccionarlo.
3. Introduce **tu Apple ID gratuito** y usa el modo de instalación con Apple ID. Pulsa **Start**. Completa la verificación en dos pasos que te pida Apple.
4. Marca la opción de **renovación automática (*automatic refresh*)** antes de empezar si quieres que el propio Sideloadly renueve la firma (ver sección 4). No hay que introducir una contraseña específica de app: con una cuenta gratuita Sideloadly no la admite.
5. En el iPhone, si se pide, activa **Ajustes → Privacidad y seguridad → Modo de desarrollador**, reinicia y confirma. La opción puede no aparecer hasta el primer intento de abrir una app firmada de esta forma.
6. Si iOS muestra un desarrollador sin verificar, ve a **Ajustes → General → VPN y gestión de dispositivos** y confía en el perfil de tu cuenta (necesitas Internet para verificarlo la primera vez).
7. Abre **Pulso Demo** y pulsa **Enviar prueba** para conceder permisos de avisos. Si no aparece el icono, reinicia el iPhone y vuelve a abrir la app.

## 4. Renovar la firma gratuita (caduca a los 7 días)

Con un Apple ID gratuito la firma dura **7 días**. Cuando caduca, la app **deja de abrirse**; no se pierden los datos, pero hay que volver a firmar. Para conservar el almacenamiento, **reinstala el mismo IPA encima de la app existente, sin borrarla primero**, con **la misma cuenta de Apple y el mismo identificador** (`com.pulsodemo.local`). Antes de una reinstallación importante puedes exportar una copia de tus plantillas desde Ajustes.

La cuenta gratuita permite **3 apps activas** y **10 App IDs cada 7 días**; no intentes sortear estos límites.

### Renovación automática con Sideloadly (recomendada, con el PC disponible)

1. Al firmar, marca **automatic refresh** en Sideloadly. Eso registra el daemon `sideloadlydaemon.exe` para que arranque con Windows.
2. Activa la sincronización por Wi‑Fi: con el iPhone conectado por USB, abre iTunes → dispositivo → **Opciones → Sincronizar con este iPhone mediante Wi‑Fi → Sincronizar**. Así el daemon puede ver el iPhone sin cable.
3. Deja el iPhone **desbloqueado** y en la misma red cuando toque renovar; comprueba en la bandeja de Sideloadly → *Current Installs* que la app sigue registrada.

Sideloadly **no tiene una CLI oficial**: no hay un comando programable con el Programador de tareas ni una contraseña específica de app válida para cuentas gratuitas. Cualquier script de terceros que prometa lo contrario no es oficial. Si el daemon no renueva, haz la renovación manual del punto siguiente.

### Si quieres prescindir del PC para renovar

**SideStore** permite renovar desde el propio iPhone tras una instalación inicial con Windows (iLoader + iTunes). Necesitas Wi‑Fi, `LocalDevVPN` conectado, confiar en el desarrollador y mantener el pairing file válido (puede caducar si actualizas o restableces el iPhone). Abre *My Apps* y pulsa **Refresh All**; el refresco en segundo plano de iOS **no está garantizado**, así que conviene revisar el contador de días cada semana. Conserva Sideloadly como rescate. Más información: https://docs.sidestore.io/

### Renovación manual (si la automática falla)

Con el iPhone y el PC en la misma Wi‑Fi, arrastra otra vez **el mismo `MiApp.ipa`** a Sideloadly con la misma cuenta y pulsa **Start**. No borres la app antes.

### Sin ordenador ni cable en iOS 27 o superior

Sí es posible: en iOS 27+ el iPhone puede emparejarse consigo mismo. Hay **dos rutas distintas** y no conviene mezclar sus pasos. Ambas son gratis, de código abierto e instalan la app de forma **nativa** con su icono (LiveContainer es una opción, no el destino por defecto). Usa solo fuentes oficiales: `sideinstaller.net`, `github.com/FrizzleM/siboot`, `altload.org`, `github.com/mirazbakis/AltLoad`; los forks pueden robar tu Apple ID.

**Opción A — siboot / SideInstaller** (ruta más reciente; usa WireGuard):

1. Activa **Ajustes → Privacidad y seguridad → Modo de desarrollador** y reinicia. Necesitas Wi‑Fi e iOS 27+.
2. Instala desde la App Store **a‑Shell mini** (o a‑Shell) y **WireGuard**. Descarga `Loopback.conf` desde https://sideinstaller.net/loopback , impórtalo en WireGuard (**+ → Crear desde archivo o archivo comprimido**) y activa el túnel *Loopback*.
3. Abre a‑Shell mini y pega exactamente esta línea (comprueba que diga `FrizzleM/siboot`):

   ```sh
   curl -fsSL https://raw.githubusercontent.com/FrizzleM/siboot/main/ashell/install.sh | sh
   ```

4. Pulsa **Start pairing**, mantén a‑Shell abierto y ve a **Ajustes → Privacidad y seguridad → Modo de desarrollador → Pair with siboot**; introduce el código de 6 dígitos y tu passcode.
5. Inicia sesión con tu Apple ID (el gratuito funciona; la contraseña va solo a Apple) y confía en el perfil en **Ajustes → General → VPN y gestión de dispositivos**. Mantén a‑Shell abierto mientras instala.
6. Guarda `MiApp.ipa` en **Archivos** (descárgalo en Safari desde https://raw.githubusercontent.com/migueelo14/pulso-demo/main/MiApp.ipa ) y en *Install* elige **cualquier IPA → desde Archivos**, selecciónalo y pulsa **Install**.
7. Renovación: con Apple ID gratuito la firma dura 7 días; siboot (*My apps* / `siboot refresh` desde Atajos) renueva desde el propio iPhone.

**Opción B — AltLoad** (también sin cable en iOS 27+, pero **pide LocalDevVPN**, no WireGuard; WireGuard + `Loopback.conf` es exclusivo de SideInstaller v2.5.0). Si LocalDevVPN ya no figura en tu App Store, usa la opción A. Para instalar AltLoad, añade su fuente desde AltStore/SideStore o descarga su IPA de `github.com/mirazbakis/AltLoad/releases` y fírmalo tú; **no uses el `install.sh` de siboot para instalar AltLoad**. Después, *Any IPA* → `MiApp.ipa` y renovación automática antes de los 7 días.

En **iOS 17.4–26** ambas necesitan un *pairing file* creado una vez en un PC (desde 26.4 debe ser remoto); en **iOS 17.3 o anterior** no funcionan. La cuenta gratuita permite **3 apps activas** y **10 App IDs por semana**. Son proyectos nuevos y experimentales (2026): no los hemos probado en un iPhone desde aquí; contrasta siempre la versión y sus notas. Para una instalación con menos novedades, Sideloadly (secciones 2–4) sigue siendo la vía contrastada.

### Métodos gratis frente a esta app

| Método | Gratis | Sin USB | App nativa | Matiz |
| --- | --- | --- | --- | --- |
| Sideloadly (Wi‑Fi) | Sí | Solo tras emparejar por USB una vez | Sí | El más contrastado; PC disponible para renovar. |
| SideStore / iloader | Sí | Renueva sin PC, pero la instalación inicial exige USB | Sí | Necesita VPN local (LocalDevVPN o WireGuard). |
| siboot / SideInstaller | Sí | **Sí, en iOS 27+** | Sí | Ruta actual con WireGuard; experimental. |
| AltLoad | Sí | **Sí, en iOS 27+** | Sí | Experimental; requiere LocalDevVPN y fuentes oficiales. |
| Sideloadly + cable | Sí | No | Sí | Instalación clásica, sin sorpresas. |

## 5. Compilar de nuevo (opcional)

El repositorio `work/LarpLocal` ya trae el workflow `.github/workflows/build-ios.yml`. No hay que pagar nada ni configurar secretos:

- El workflow se dispara automáticamente en cada `push` a `main` y también a mano en **Actions → Compilar IPA de Pulso Demo → Run workflow**.
- Compila en Release con `-sdk iphoneos`, `ARCHS=arm64`, sin firma (`CODE_SIGNING_ALLOWED=NO`, `CODE_SIGNING_REQUIRED=NO`), empaqueta `Payload` y valida el resultado.
- El proyecto no tiene entitlements, extensiones, dependencias de terceros ni servicios de pago; usa solo notificaciones locales y almacenamiento local.
- En un repositorio público los runners macOS son gratuitos. En uno privado con plan gratuito los minutos se multiplican ×10 (2.000 min/mes ≈ 200 min de macOS). Consulta las condiciones vigentes: https://docs.github.com/en/actions/concepts/billing-and-usage

No introduzcas credenciales de Apple en el repositorio ni en el workflow: la firma se hace en tu Windows con Sideloadly.

## 6. Problemas frecuentes

| Síntoma | Qué comprobar |
| --- | --- |
| GitHub no muestra **Run workflow** | El archivo debe estar en `.github/workflows/build-ios.yml` de la rama predeterminada; Actions habilitado y permiso de escritura. |
| GitHub detiene el job por cuota | Revisa la cuota del plan; en repositorio privado los minutos macOS cuestan ×10. |
| Sideloadly no detecta el iPhone por Wi‑Fi | Mismo Wi‑Fi en PC y iPhone, pantalla encendida y desbloqueado, iTunes abierto, Wi‑Fi sync activado con el paso USB inicial y servicio Bonjour instalado. |
| Sideloadly no detecta el iPhone | Desbloquéalo, acepta la confianza, usa cable de datos e instala los componentes de Apple indicados. |
| Error de Anisette o autenticación | Comprueba fecha y hora de Windows, conexión y componentes de Apple; sigue la FAQ oficial: https://sideloadly.io/faq |
| Límite de aplicaciones o App IDs | Revisa otros sideloads de la cuenta; reutiliza siempre el mismo identificador. |
| iOS rechaza la integridad o el desarrollador | Vuelve a firmar con la misma cuenta, revisa modo de desarrollador y confía en el perfil. |
| La app deja de abrirse pasados unos días | Caducó la firma de 7 días: renueva según la sección 4 sin borrar la app. |
| Archivo IPA inválido o sin `Payload` | Usa el `MiApp.ipa` del artefacto, espera a que termine la descarga y compara el SHA-256. |
| La app abre pero el aviso no aparece | Revisa permiso de avisos, hora programada, banners, bloqueo, silencio y Concentración; consulta el Historial dentro de la app. |

Enlaces oficiales: [Sideloadly FAQ](https://sideloadly.io/faq) · [Apple: confiar en un desarrollador](https://support.apple.com/en-us/118254) · [Apple: modo desarrollador](https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device/) · [SideStore](https://docs.sidestore.io/) · [GitHub Actions: uso y facturación](https://docs.github.com/en/actions/concepts/billing-and-usage)
