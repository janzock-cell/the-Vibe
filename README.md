# Der Vibe – AI Photo Studio

> **Produktions-URL:** [https://the-vibe-studio.netlify.app](https://the-vibe-studio.netlify.app)  
> **Netlify Admin:** [https://app.netlify.com/projects/the-vibe-studio](https://app.netlify.com/projects/the-vibe-studio)  
> **Status:** Live & einsatzbereit

---

## Übersicht

„Der Vibe“ ist ein professionelles KI-Fotostudio für realistische Porträts, Identitätserhalt und kreative Szenen.

### Features:
- **59 kuratierte Presets:** Neu & Exklusiv, Glamour & Beauty, Business & Bewerbung, Urban & Editorial, Story & Realismus, Abenteuer & Episch, Surreal & Kunst.
- **85mm f/1.4 Tele-Optik:** Verhindert Verzerrungen und garantiert authentische Gesichtszüge.
- **Vorher-Nachher-Slider:** Interaktiver Vergleich direkt im Studio.
- **Serverless Backend (Netlify Functions):**
  - `/api/health`: Status- und Secret-Check.
  - `/api/enhance-prompt`: Automatische Prompt-Veredelung mit Gemini 3.7 Flash.
  - `/api/edit-image`: 2K-Multimodal-Pipeline mit Gemini 2.5/3.1.
  - `/api/generate-video`: Cinematic Motion mit Google Veo 3.1.

---

## Entwicklung

### Lokal starten:
```bash
npm install
npm run dev
```

### Bauen & Bereitstellen auf Netlify:
```bash
npm run build
npx netlify deploy --build --prod
```
