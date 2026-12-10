# Instalar Pulso Demo con AltLoad (sin cable, sin PC)

Para un iPhone con **iOS 27 o posterior**. En versiones anteriores AltLoad necesita un *pairing file* creado con un PC, así que no aplica aquí. Gratis, con tu Apple ID gratuito; la app se instala de forma nativa con su propio icono.

## Antes de empezar

- iOS 27+, **Modo de desarrollador** activo (Ajustes → Privacidad y seguridad → Modo de desarrollador, reinicia y confirma).
- Wi‑Fi y **LocalDevVPN** conectado (lo pide AltLoad; si ya no está en la App Store, usa la ruta `siboot`/SideInstaller de `INSTALAR.md`, que usa WireGuard).
- **AltLoad instalado solo desde fuentes oficiales**: `altload.org` o `github.com/mirazbakis/AltLoad`. Los forks pueden robar tu Apple ID.

## Opción 1: añadir la fuente (recomendado)

1. En AltLoad, pestaña **Install** → menú **…** → **Add source**.
2. Pega esta URL:

   ```
   https://raw.githubusercontent.com/migueelo14/pulso-demo/main/source.json
   ```

   O abre directamente este enlace en el iPhone: `altload://source?url=https://raw.githubusercontent.com/migueelo14/pulso-demo/main/source.json`
3. Aparece **Pulso Demo** en la lista. Tócalo y pulsa **Install**.
4. Inicia sesión con tu Apple ID cuando lo pida (la contraseña va solo a Apple), espera a que firme e instale y confía en el perfil en **Ajustes → General → VPN y gestión de dispositivos** si iOS lo solicita.
5. Abre **Pulso Demo** desde la pantalla de inicio y pulsa **Enviar prueba** para conceder permisos de avisos.

## Opción 2: instalar desde el enlace del IPA

Abre en el iPhone: `altload://install?url=https://raw.githubusercontent.com/migueelo14/pulso-demo/main/MiApp.ipa`

O copia la URL del IPA y pégala en AltLoad → **Install** → **IPA from a link**.

## Después: renovar la firma

Con un Apple ID gratuito la firma dura **7 días**. AltLoad renueva automáticamente las apps que caducan pronto (con LocalDevVPN conectado); también puedes forzarlo desde **Your Apps** pulsando el botón de renovación de Pulso Demo. Renueva **sin borrar la app** para conservar tus plantillas e historial. La cuenta gratuita permite 3 apps activas y 10 App IDs por semana.

## Verificación del archivo

El IPA publicado (`MiApp.ipa`, 770.398 bytes) tiene SHA-256 `f6ee6983b55bea71981da45f80b74134e3725b274c9fe7f4cefbcca71fc0c5c6` y pasó el validador: `Payload/LarpLocal.app`, `com.pulsodemo.local`, iPhoneOS, ARM64, iOS 17.0, sin firma de desarrollador, sin entitlements y solo dependencias del sistema. Puedes comprobarlo en Windows con:

```powershell
python work\LarpLocal\Scripts\verify_ipa.py .\MiApp.ipa
Get-FileHash .\MiApp.ipa -Algorithm SHA256
```

**No hemos podido probar la instalación en un iPhone real desde aquí.** Si AltLoad falla, abre Settings → Logs y copia el error; las causas habituales son LocalDevVPN desconectado, Modo de desarrollador apagado o un pairing file caducado. Para un método más contrastado, sigue la sección de Sideloadly en `INSTALAR.md`.
