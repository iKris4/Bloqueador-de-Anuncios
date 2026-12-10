# NullAD Lite — Bloqueador de Publicidad, Streaming y Escudo Web Inteligente (v1.2.0)

**NullAD Lite** es una extensión de navegador ultraligera construida sobre **Manifest V3** que combina filtrado nativo en C++ (`declarativeNetRequest`) con escudos especializados para streaming (Twitch y YouTube), seguridad activa y personalización visual.

## Características principales

### Motor nativo C++ (`declarativeNetRequest`)
- **`rules/ads.json` (45,021 reglas)**: Redes publicitarias, banners, redes de streaming/Amazon Ads y pop-ups.
- **`rules/malware.json` (20,000 reglas)**: Dominios maliciosos, adware, phishing y criptomineros en WebSocket/JS.
- **`rules/trackers.json` (15,000 reglas)**: Analítica invasiva, píxeles de seguimiento y telemetría.
- **`rules/url-cleaner.json` (46 parámetros)**: **Desintoxicador Nativo de URLs** que elimina `utm_*`, `fbclid`, `gclid`, `igshid`, `si`, `mc_eid` y similares directamente en el motor C++ del navegador (0% JavaScript).
- **Sincronización en vivo automática**: Actualiza filtros comunitarios (uBlock Quick Fixes, EasyList Spanish, uBlock Badware, Phishing Army y EasyPrivacy) cada 24 horas mediante `chrome.alarms` o manualmente desde el panel.

### Escudos inteligentes y Streaming
1. **Escudo Streaming (Twitch y YouTube)**:
   - **Twitch (`content/twitch-guard-main.js`)**: Oculta banners display (Amazon AdSystem / AAX) y tarjetas patrocinadas en el directorio, e intercepta playlists HLS (`.m3u8`) y Workers de reproducción para neutralizar anuncios SSAI (`stitched-ad`).
   - **YouTube (`content/youtube-guard-main.js`)**: Poda `adPlacements`, `playerAds` y `adSlots` de las respuestas del reproductor y ejecuta auto-skip de respaldo.
2. **Selector Visual de Elementos (Element Picker)**: Botón *"Ocultar elemento"* en el popup para seleccionar visualmente cualquier bloque no deseado en Shadow DOM, ajustar el nivel padre y guardar la regla CSS permanente por dominio.
3. **Escudo Anti-Molestias**: Oculta banners intrusivos de consentimiento de cookies y avisos anti-bloqueadores mediante CSS estático.
4. **Escudo Anti-ClickFix (Secuestro de Portapapeles)**: Intercepta en `MAIN` world intentos maliciosos de copiar comandos ejecutables (`powershell`, `mshta`, `cmd`, `certutil`, `curl | sh`) al portapapeles.
5. **Detector Visual de Botones Falsos y Capas Invisibles**: Analiza elementos bajo demanda al pasar el cursor (`pointerover`), advirtiendo cuando un botón de *"Descargar"* redirige a un dominio externo sospechoso o existe una capa invisible superpuesta.
6. **Detector Offline de Suplantación (Anti-Phishing)** y **Escudo Anti-Fugas WebRTC** (`chrome.privacy`).
7. **Pausa Aislada por Pestaña y Temporal**: Pausa NullAD Lite durante **15 minutos**, **1 hora**, **solo esta pestaña** (usando `updateSessionRules` con `tabIds`) o **permanente**.

## Instalación en el navegador (Modo Desarrollador)

Compatible con **Google Chrome**, **Microsoft Edge**, **Brave**, **Opera** y navegadores basados en Chromium:

1. Abre `chrome://extensions` (o `edge://extensions` / `brave://extensions`).
2. Activa el **Modo de desarrollador**.
3. Haz clic en **Cargar descomprimida** (*Load unpacked*).
4. Selecciona la carpeta del proyecto (`NullAD Lite` o `AC Block`).
5. Fija el icono de **NullAD Lite** en la barra de herramientas.

## Estructura del proyecto

```text
├── manifest.json                   # Configuración Manifest V3 y rulesets DNR
├── background/
│   └── service-worker.js           # Service Worker, sessionRules, alarmas 24h y live sync
├── content/
│   ├── cosmetic.js                 # Filtro cosmético CSS estático, por sitio y anti-molestias
│   ├── shields.js                  # Alertas ClickFix, phishing, botones falsos y Element Picker
│   ├── clipboard-guard-main.js     # Escudo Anti-ClickFix en MAIN world
│   ├── popunder-guard-main.js      # Escudo Anti-Popunder y proxy first-party en MAIN world
│   ├── twitch-guard-main.js        # Escudo Streaming para Twitch en MAIN world
│   └── youtube-guard-main.js       # Escudo Streaming para YouTube en MAIN world
├── rules/
│   ├── ads.json                    # Reglas de publicidad (45,021)
│   ├── malware.json                # Reglas de malware y criptomineros (20,000)
│   ├── trackers.json               # Reglas anti-rastreo (15,000)
│   ├── url-cleaner.json            # Desintoxicador nativo de parámetros URL
│   ├── cosmetic-sites.json         # Selectores cosméticos por dominio (incluye Twitch y YouTube)
│   └── custom-*.json               # Reglas base personalizadas
├── scripts/
│   ├── build-rules.ps1             # Compilador de listas comunitarias
│   └── validate-extension.ps1      # Validador integral de integridad MV3, DOM, mensajería y JS
├── popup/
│   ├── popup.html / popup.css / popup.js
├── options/
│   ├── options.html / options.css / options.js
└── icons/
    └── icon16.png / icon32.png / icon48.png / icon128.png
```
