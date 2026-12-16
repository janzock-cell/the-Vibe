# Active Memory – „The Vibe“ (AI Photo Studio)

> **Letztes Update:** 2026-12-16  
> **Verbindliche Basis:** [GEMINI.md](../GEMINI.md) (System-Verfassung Regeln 1–17)

---

## 1. Aktueller Projekt- & Produktionsstatus

- **Produktions-URL:** https://the-vibe-studio.netlify.app
- **Aktiver Live-Deploy:** `6b21eefe54611cec6b03be51` (`https://6b21eefe54611cec6b03be51--the-vibe-studio.netlify.app`)
- **Netlify Site-ID:** `8533b38c-bcb5-4d6a-8817-6cb890a34ed5` (`the-vibe-studio`), lokal fest verknüpft in `.netlify/state.json` (Schutz gegen Fehl-Auflösung auf die übergeordnete `C:\Users\janzo\.netlify\state.json`, welche auf `sabo-bewerbung` zeigt).
- **Aktiver KI-Stack (ohne Fal.ai, ohne externe GPU-Abhängigkeiten):**
  - Bildgenerierung / -bearbeitung (strikte 1-Call-Garantie, `2K`): `gemini-3.1-flash-image` (`Banana 2`, Standard) sowie umschaltbar auf `gemini-nano-banana-3` (`Banana 3 Minimal` mit `ThinkingLevel.MINIMAL`) in [App.tsx](../App.tsx), [services/geminiService.ts](../services/geminiService.ts), [netlify/functions/edit-image.ts](../netlify/functions/edit-image.ts) und [server.ts](../server.ts)
  - Prompt-Optimierung: `gemini-3.7-flash` in [netlify/functions/enhance-prompt.ts](../netlify/functions/enhance-prompt.ts) und [server.ts](../server.ts)
  - Video-Generierung: `veo-3.1-lite-generate-preview` in [netlify/functions/generate-video.ts](../netlify/functions/generate-video.ts)
- **Live-Health geprüft:** `GET /api/health` → HTTP 200, `{"status":"ok","hasApiKey":true}`

---

## 2. Umgesetzte Architektur-, Identitäts- & UX-Regeln

1. **Entfernte Altlasten & Fake-Metriken:**
   - Hartcodierte „Lena-Schablone“ (*schmale Nase / feine Lippen*) vollständig aus [services/cleanPipelineEngine.ts](../services/cleanPipelineEngine.ts), [netlify/functions/edit-image.ts](../netlify/functions/edit-image.ts) und [server.ts](../server.ts) entfernt.
   - Fake-Booleans (`isEyesClosed: false`, `isMouthClosed: true`) und ungenutzten PNG-Export in [services/cleanPipelineEngine.ts](../services/cleanPipelineEngine.ts) entfernt.
   - Unbelegte `"98% GARANTIE"` / `"98% Identität"` / `"~90%+"`-Badges im UI ([App.tsx](../App.tsx), [ImageUploader.tsx](../components/ImageUploader.tsx), [CropModal.tsx](../components/CropModal.tsx)) entfernt.
   - Sichtbare `MOUTH_LOCK`-, `IDENTITY_SHIELD`- und `NEGATIVE PROMPT`-Header sowie Midjourney-CLI-Flags (`--ar`, `--v`, `--stylize`, `--q`) aus dem sichtbaren Nutzer-Textfeld ([App.tsx](../App.tsx), [enhance-prompt.ts](../netlify/functions/enhance-prompt.ts)) ausgelagert und im Backend bereinigt.

2. **3 Arbeits-Modi ([App.tsx](../App.tsx), [services/geminiService.ts](../services/geminiService.ts), [edit-image.ts](../netlify/functions/edit-image.ts), [server.ts](../server.ts)):**
   - `head_lock` (**🔒 KOPF-LOCK**, Standard): Natürlich aufrechte, frontale Kopfhaltung passend zu Hals und Schultern (kein Übertragen einer schiefen Selfie-Kopfneigung als Schiefhals auf stehende/sitzende Körper!), direkter Blickkontakt.
   - `free_pose` (**🎬 FREIE POSE & SZENE**): Nur Körperhaltung, Sitz-/Stehposition, Gestik und Szene variabel – das Gesicht bleibt frontal, natürlich aufrecht und unberührt.
   - `background_only` (**🖼️ NUR HINTERGRUND**): Ausschließlich Austausch des Hintergrunds über Gemini unter Beibehaltung von Person, Kopf, Pose, Original-Kleidung und Original-Seitenverhältnis.

3. **Prominente Outfit-Auswahl oben ([App.tsx](../App.tsx)):**
   - `✨ SZENE-OUTFIT NUTZEN` (`keepClothing = false`, Standard bei aktiven Style-Presets).
   - `👗 ORIGINAL-KLEIDUNG` (`keepClothing = true`) mit striktem Vorrang vor abweichender Preset-Kleidung (behebt den früheren 50:50-Widerspruch).

4. **Goldene Gesichts- & Optik-Regeln im Biometrie-Kern:**
   - **„DO NOT TOUCH THE FACE“:** Kopfform, Knochenbau, Augenform, Lidkontur, Nase, Kinnlinie unverändert 1:1.
   - **„Mund zu bleibt Mund zu“:** Geschlossener Mund im Original bleibt zu 100 % geschlossen (kein Öffnen, keine erfundenen Zähne, kein fremdes breites Grinsen).
   - **Anti-Nasenpiercing:** Das Wort „Piercings“ wurde aus den Referenz-/Biometrie-Direktiven gestrichen; explizites Verbot, aus kleinen Haut-Lichtreflexen Nasenstecker oder Ohrringe zu erfinden.
   - **1:1 Haarfarbe, Frisur & Hautton:** Kurzhaar bleibt Kurzhaar; keine Umfärbung, kein Ausbleichen zu Alabaster/Porzellan (`Auto voller Blumen`, `Schmetterlings-Metamorphose`, `Gothic Horror Bride`, `Schatten & Minimalismus Sony A7III`, `Nordische Fjorde Abenteuer`, `Schwarzer Hengst im Schnee` entsprechend bereinigt).
   - **50mm-Normalbrennweite (Sicht des menschlichen Auges):** `photorealismDirective` und `sanitizePrompt` wandeln `24mm`/`28mm`/`35mm`/`wide-angle`/`weite Schärfentiefe` automatisch auf `50mm` um, um Smartphone-Weitwinkelverzerrung an Nase und Augen zu verhindern.
   - **Aufnahme 2 (Halbtotale) = Aufnahme 1 (Close-Up):** Einheitliche Vorgabe für aufrechte Kopfhaltung, frontalen Blickkontakt und 50mm-Optik im `DUO-PORTRÄT`-Modus.

5. **Behobene App-Bugs ([App.tsx](../App.tsx), [services/geminiService.ts](../services/geminiService.ts)):**
   - `onCropSave` behält die zugewiesene Bild-Rolle (`portrait` / `fullbody`) und gibt alte Object-URLs frei.
   - `handleCreateVariation` nutzt bei Einzelbildern wieder das echte Originalfoto (`images[0]`) statt der bereits generierten KI-Kopie.
   - `imageConfig.aspectRatio` (`3:4` bzw. `9:16` bei Ganzkörper) wird neben `imageSize: "2K"` explizit an `gemini-3.1-flash-image` übergeben.

---

## 3. Bekannte Grenzen & Historische Lektionen (Tabus)

- **Kein Canvas-Gesichts-Compositing bei neuen Posen/Outfits:** Nachträgliches Ausschneiden und Drüberkleben des Gesichts über eine KI-Szene (wie früher in Lumira/museApp) verursacht Kinn-Hals-Ghosting, Doppelkanten und Haarmasken-Artefakte und bleibt strikt ausgeschlossen.
- **Unterschied `Nur Hintergrund` (Gemini vs. Fal.ai):** Aktuell läuft auch `background_only` ohne Fal.ai über Gemini 2K (kein Ghosting, <15 s, jedoch leichte KI-Neudekodierung der Pixel und Skalierung auf 2048px statt voller `6000×4000` Kamera-Auflösung).
- **Wichtige Referenz-Ordner (Korrektur 26.11.2026):**
  - **Echte Kamera-Originale (Nikon D7200, `6000×4000` / `4000×6000` Pixel, ~11–12 MB):** `E:\DCIM\920D7200\aussuchen`
  - **Bereinigte Studio-Vorlagen (~2K, mit „The Vibe“ erstellt, KEIN Photoshop):** `C:\Users\janzo\Dropbox\Marina Sedcard` (zeigt, dass „The Vibe“ beim reinen Hintergrund-Aufräumen Falten, Zehen, Tattoos und Gesicht extrem nah bewahrt, aber aktuell auf max. `2048px` herunterskaliert).
  - **Eingabebilder-Regel:** Für maximale Detailschärfe immer von den unskalierten Kamera-Originalen (`E:\DCIM\920D7200\aussuchen`) ausgehen, nicht von bereits mehrfach mit neuen Szenen generierten `edited-...`-Dateien.

---

## 4. Geprüfte KI-Grenzen beim Composing (Nüchternes Fazit – Regeln 1, 9, 12 & 16)

> **Korrektur vom 26.11.2026:** Der zuvor hier notierte 4-Stufen-Plan („vollautomatisches 100%-Identitäts-Composing nach Fotografen-Workflow“) war **ungeprüft** (0 % im Projekt getestet) und wurde nach technischer Realitätsprüfung gestrichen. Keine ungeprüften Konzepte dürfen als „fest eingeplant“ oder „machbar“ notiert werden.

1. **Keine heutige KI erreicht vollautomatisch manuelles `6000×4000` Photoshop-Composing:**
   - **Horizont & Fluchtpunkt:** Studio-Hohlkehlen liefern keine Fluchtlinien; 2D-Diffusionsmodelle (`Flux Pro Fill`, `Gemini`) besitzen keine echte 3D-Kamera-Matrix. Architektonische Fluchtlinien driften im Diffusionsraum ab.
   - **Freistellung & Masken (`BiRefNet` etc.):** KI kann **nicht** wie ein Profi in Photoshop maskieren. Bei feinem/blondem Haar vor andersfarbiger Hohlkehle entstehen ohne manuelle Farbdekontamination sichtbare Farbsäume (Color Spill / Halos). Selektive Teilmasken (z. B. gezielte Stiefel-Anpassung) und echte Kontaktschatten am Boden fehlen nach automatischer Freistellung („Schweben“).
   - **Vordergrund-Tiefenebenen mit Bokeh:** Vollautomatisches Erfinden, Maskieren und optisch korrektes Weichzeichnen separater Vordergrund-Objekte (Vasen, Blumen, Pflanzen, Autos) vor der Person ist als KI-Automatik nicht praxistauglich (hohe Ausschussquote / Collage-Ränder).
2. **Physikalisches Entweder-Oder bei Licht- & Farbharmonisierung:**
   - **KI-Relighting (`IC-Light v2`):** Passt Licht gut an, jagt das Bild aber durch einen KI-Decoder → die `6000×4000` Originalpixel bleiben **nicht** zu 100 % unberührt (leichter Detail-/Gesichtsdrift + Begrenzung auf ~1–2 MP).
   - **Reine mathematische Farb-/Tonwertkorrektur:** Erhält 100,0 % echte Kamera-Pixel, kann aber physikalisch **keine Lichtrichtung** ändern.
3. **Reale Aufgabe & Grenze von „The Vibe“:**
   - Verlässliche, stimmige **2K-Szenen und Studio-Hintergrundbereinigungen** über `gemini-3.1-flash-image` aus einem Guss – ehrlich abgegrenzt als **2K-KI-Render**, niemals als Ersatz für manuelles `6000×4000` High-End-Photoshop-Composing.
4. **Zwingende Kosten- & Prüfpflicht (Regel 12 & 16):**
   - Vor jeder Untersuchung externer APIs oder `6000×4000` (24 MP) Workflows müssen zwingend zuerst die technische Machbarkeit bewiesen und die konkreten Kosten pro Bild exakt berechnet, offengelegt und von Markus freigegeben werden.

---

## 5. Betriebsnotizen & Nächste Schritte

- **Paket-Manager:** Veraltete `bun.lock` entfernt (Backup gesichert); `npm` mit [package-lock.json](../package-lock.json) ist alleiniger Paket-Manager.
- **Hinweis zu `HTTP 402 (RESOURCE_EXHAUSTED)` bei Google AI Studio:** Bedeutet aufgebrauchtes Prepaid-Guthaben unter `https://ai.studio/projects`. In [netlify/functions/edit-image.ts](../netlify/functions/edit-image.ts) und [server.ts](../server.ts) wird `HTTP 402` / `RESOURCE_EXHAUSTED` nun direkt abgefangen, bricht Fallbacks/Retries ab und liefert HTTP `402` mit eindeutigem Auflade-Hinweis ans UI.
- **Aktueller Stand (16.12.2026):**
  - Live-Stand `6b21eefe54611cec6b03be51` ist auf `https://the-vibe-studio.netlify.app` aktiv.
  - Presets in [App.tsx](../App.tsx) bereinigt (11 Alt-Presets entfernt; neue Presets inkl. `Telekinetic Card Master (Männer)`, alle 16 getesteten Favoriten, `Studio-Shooting-Kleid`, `Yellow Portrait`, `Rotes-Kleid-High-Fashion`, `Stay Original`, `Hosenanzug Weiß`, `Studio-Sexy-Dark` sowie neue Kategorie `Frisur & Kontrollierte Edits` mit klickbaren Frisur-Tags eingebaut).
  - `wantsHairChange` in [netlify/functions/edit-image.ts](../netlify/functions/edit-image.ts) und [server.ts](../server.ts) für reine Frisur-/Schnitt-Änderungen erweitert, ohne Schutz-Presets zu beeinflussen.
  - `TECHNIK`-Panel auf echte CSS/Canvas-Live-Vorschau (`Helligkeit`, `Kontrast`, `Sättigung`) in [AdjustmentPanel.tsx](../components/AdjustmentPanel.tsx), [BeforeAfterSlider.tsx](../components/BeforeAfterSlider.tsx), [ResultDisplay.tsx](../components/ResultDisplay.tsx), [ZoomModal.tsx](../components/ZoomModal.tsx) und [SaveOptionsModal.tsx](../components/SaveOptionsModal.tsx) umgestellt; tote Regler und Prompt-Injektion entfernt.
- **Vorheriger Stand (10.12.2026):**
  - Live-Stand `6b1acb35d9f741642b06834d` (`c3fe597`): Modell-Umschalter `KI-Modell (2K)` (`Banana 2` = `gemini-3.1-flash-image` vs. `Banana 3 Minimal` = `gemini-nano-banana-3` mit `ThinkingLevel.MINIMAL`) umgesetzt und lokal verifiziert (`banana2`: HTTP 200 in `15938 ms`; `banana3`: HTTP 200 in `10744 ms`).
- **Vorheriger Stand (26.11.2026):**
  - Strikte 1-Call-Garantie ohne stille Retries/Fallbacks sowie Entfernung von `duo_portrait` (`7fc9fca`); `.vscode/` in `.gitignore` (`8047930`).
  - PC-Ansicht (`xl:max-w-[1720px]`): 3-Spalten-Studio-Layout mit `sticky` Ergebnis-Spalte in [App.tsx](../App.tsx), umgebrochenen Kategorie-Chips auf Desktop, kontraststärkerer `8px`-`.custom-scrollbar` in [index.html](../index.html) und entferntem `Motion-Effekte (Video)`-UI-Block.
  - [OnboardingTour.tsx](../components/OnboardingTour.tsx) auf `FUSION`, die 3 Arbeits-Modi/Outfit-Wahl und `50mm`-Normalbrennweite aktualisiert.
