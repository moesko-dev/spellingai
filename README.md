# Grammar Assistant (Chrome Extension, Manifest V3)

Privacy-first grammar/spelling assistant voor `textarea`, `input[type=text]` en `contenteditable` velden.

## Features
- Realtime checks met debounce (700ms) + achtergrond rate limit (max 1 check / 2s per veld).
- Issue model met categorie: grammar, spelling, punctuation, style.
- Popover acties: **Apply**, **Ignore**, **Add to dictionary**.
- Popup met:
  - enable/disable op huidige site
  - **Check now**
  - **Fix all**
  - issue count status
- Options pagina:
  - taal/dialect (`en-US`, `en-GB`, `nl-NL`)
  - checker mode: `mock` (offline) of `LanguageTool endpoint`
  - endpoint URL configuratie
  - privacy toggle voor remote checks
  - disabled domains lijst
- Badge op extension-icoon met aantal issues.

## Installatie (Load unpacked)
1. Open Chrome en ga naar `chrome://extensions`.
2. Zet **Developer mode** aan.
3. Klik **Load unpacked**.
4. Selecteer deze map (`/workspace/spellingai`).

## Endpoint instellen (LanguageTool)
1. Open de extension opties.
2. Zet **Checker mode** op `LanguageTool endpoint`.
3. Vul je eigen server URL in (bijv. `https://<jouw-host>`).
4. Zet **Sta remote checks toe** aan.

> De extensie gebruikt geen QuillBot endpoints en logt geen tekst.

## Privacy gedrag
- Standaard draait de checker in **Local/mock mode** zonder netwerk.
- Alleen bij expliciete endpoint-configuratie + remote toestemming worden requests verstuurd.
- Geen data logging in extensiecode.

## Bekende beperkingen
- Inline underlines zijn volledig voor `contenteditable`.
- Voor `textarea`/`input` worden issues via indicator/popover toegepast (geen exacte inline range overlay).
- Rich editors (zoals Google Docs) zijn best-effort door complexe DOM/range mapping.

## Structuur
- `manifest.json`
- `background.js`
- `content.js`
- `checker/*`
- `ui/*`
- `lib/*`
- `popup.html`, `popup.js`
- `options.html`, `options.js`
- `styles.css`
