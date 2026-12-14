# Instalar Pulso Demo con AltLoad (sin cable, sin PC)

Para un iPhone con **iOS 27 o posterior**. En versiones anteriores AltLoad necesita un *pairing file* creado con un PC, así que no aplica aquí. Gratis, con tu Apple ID gratuito; la app se instala de forma nativa con su propio icono.

## Antes de empezar

- iOS 27+, **Modo de desarrollador** activo (Ajustes → Privacidad y seguridad → Modo de desarrollador, reinicia y confirma).
- Wi‑Fi y una VPN local. **AltLoad pide LocalDevVPN, pero su ficha de App Store devuelve 404 (retirada)**; si ya la tenías instalada, úsala. Si no, la ruta que funciona hoy sin cable es **siboot/SideInstaller con WireGuard**, descrita abajo.
- **AltLoad instalado solo desde fuentes oficiales**: `altload.org` o `github.com/mirazbakis/AltLoad`. Los forks pueden robar tu Apple ID.

## Realidad actual (comprobada el 2026-12-10)

Con una instalación nueva, **AltLoad no se puede arrancar con su ruta «Apple ID Install»** (está desactivada desde que retiraron Open Minis) y **LocalDevVPN ya no está en la App Store**. Por tanto, para iOS 27+ sin cable y sin PC, la vía operativa es **siboot**: instala la app directamente desde el IPA con tu Apple ID y sin certificado compartido. La fuente de Pulso Demo (`source.json`) y el enlace `altload://…` siguen siendo válidos si ya tienes AltLoad funcionando con LocalDevVPN.

### Ruta recomendada hoy: siboot (sin cable, sin PC)

1. Instala desde la App Store **a‑Shell mini** y **WireGuard** (ambas gratis; a‑Shell mini verificada en la App Store).
2. Descarga `Loopback.conf` desde https://sideinstaller.net/loopback , impórtalo en WireGuard (**+ → Crear desde archivo o archivo comprimido**) y activa el túnel *Loopback*.
3. Abre a‑Shell mini y pega exactamente (comprueba que diga `FrizzleM/siboot`):

   ```sh
   curl -fsSL https://raw.githubusercontent.com/FrizzleM/siboot/main/ashell/install.sh | sh
   ```

4. Mantén a‑Shell abierto, pulsa **Start pairing** y ve a **Ajustes → Privacidad y seguridad → Modo de desarrollador → Pair with siboot**; escribe el código de 6 dígitos y tu passcode.
5. Inicia sesión con tu Apple ID gratuito y confía en el perfil en **Ajustes → General → VPN y gestión de dispositivos**.
6. Guarda `MiApp.ipa` en Archivos (descárgalo en Safari desde https://raw.githubusercontent.com/migueelo14/pulso-demo/main/MiApp.ipa ) y en siboot elige **Install → cualquier IPA → desde Archivos → Install**. Se instala como app nativa con su icono.
7. Renovación: 7 días con Apple ID gratuito; siboot (*My apps* o `siboot refresh` desde Atajos) renueva sin borrar la app.

## Si ya tienes AltLoad funcionando

### Opción 1: añadir la fuente (si ya tienes AltLoad)

1. En AltLoad, pestaña **Install** → menú **…** → **Add source**.
2. Pega esta URL:

   ```
   https://raw.githubusercontent.com/migueelo14/pulso-demo/main/source.json
   ```

   O abre directamente este enlace en el iPhone: `altload://source?url=https://raw.githubusercontent.com/migueelo14/pulso-demo/main/source.json`
3. Aparece **Pulso Demo** en la lista. Tócalo y pulsa **Install**.
4. Inicia sesión con tu Apple ID cuando lo pida (la contraseña va solo a Apple), espera a que firme e instale y confía en el perfil en **Ajustes → General → VPN y gestión de dispositivos** si iOS lo solicita.
5. Abre **Pulso Demo** desde la pantalla de inicio y pulsa **Enviar prueba** para conceder permisos de avisos.

### Opción 2: instalar desde el enlace del IPA

Abre en el iPhone: `altload://install?url=https://raw.githubusercontent.com/migueelo14/pulso-demo/main/MiApp.ipa`

O copia la URL del IPA y pégala en AltLoad → **Install** → **IPA from a link**.

## Después: renovar la firma

Con un Apple ID gratuito la firma dura **7 días**. Renueva **sin borrar la app** para conservar tus plantillas e historial; la cuenta gratuita permite 3 apps activas y 10 App IDs por semana. Si instalaste con AltLoad, renueva desde **Your Apps** (o automáticamente con LocalDevVPN conectado); si instalaste con siboot, desde *My apps* o `siboot refresh` en Atajos.

## Verificación del archivo

El IPA publicado (`MiApp.ipa`, versión 1.2.0, 986.173 bytes) tiene SHA-256 `375b3e8d70e29ad36a84c3a353a23bd61a0f81617661be30a1640b2656ca4dbb` y pasó el validador: `Payload/LarpLocal.app`, `com.pulsodemo.local`, iPhoneOS, ARM64, iOS 17.0, sin firma de desarrollador, sin entitlements, solo dependencias del sistema y los tonos `shopify.wav`, `stripe.wav`, `revolut.wav` y `santander.wav` dentro del paquete. Puedes comprobarlo en Windows con:

```powershell
python work\LarpLocal\Scripts\verify_ipa.py .\MiApp.ipa
Get-FileHash .\MiApp.ipa -Algorithm SHA256
```

**No funciona con datos móviles.** Si siboot se detiene en *Connect the VPN* con el mensaje «This iPhone is on mobile data, not Wi‑Fi», conecta el iPhone a una red Wi‑Fi, apaga los datos móviles (Ajustes → Datos móviles), reactiva el túnel *Loopback* en WireGuard y vuelve a pulsar **Start** en a‑Shell (o escribe `siboot` otra vez en la terminal).

**No hemos podido probar la instalación en un iPhone real desde aquí.** Si AltLoad falla, abre Settings → Logs y copia el error; las causas habituales son LocalDevVPN desconectado, Modo de desarrollador apagado o un pairing file caducado. Para un método más contrastado, sigue la sección de Sideloadly en `INSTALAR.md`.
