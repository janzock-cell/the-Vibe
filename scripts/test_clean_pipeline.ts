import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import { GoogleGenAI, HarmCategory, HarmBlockThreshold } from '@google/genai';

const SAFETY_SETTINGS = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
];

const inputPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\original Foto.jpg';
const outputPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\test_phase1_2_ergebnis.jpg';

async function main() {
  console.log('=== TEST-RENDER SAUBERE PIPELINE (PHASE 1 & 2) ===');
  
  if (!fs.existsSync(inputPath)) {
    console.error(`Eingabebild nicht gefunden: ${inputPath}`);
    process.exit(1);
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    console.error('Kein API-Key in .env gefunden!');
    process.exit(1);
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'the-vibe-studio-test' }
    }
  });

  const imgBuffer = fs.readFileSync(inputPath);
  const base64Data = imgBuffer.toString('base64');
  console.log(`Referenzbild geladen: ${inputPath} (${(imgBuffer.length / 1024).toFixed(1)} KB)`);

  const userScenePrompt = "Elegantes Business-Porträt in dunkelblauem Maßanzug, dezenter moderner Studio-Hintergrund, warme professionelle Porträtbeleuchtung";

  const identityInstruction = `ABSOLUTE IDENTITÄTS-KONSTANTE & GESICHTSSCHUTZ (MAXIMALE DETAILTREUE):
- Die Person auf dem Referenzfoto ist eine reale menschliche Identität. Das Gesicht ist der unantastbare geometrische Anker: Augenform, Lidfalten, Irisreflexion, Blick, Augenbrauen, Nasenrücken, Lippenkontur, Wangenknochen und Kinnlinie müssen 1:1 originalgetreu erhalten bleiben.
- Strengstes Verbot von Gesichts-Morphing, AI-Smoothing oder Neuzeichnung: Verändere die Knochenstruktur und Gesichtsgeometrie nicht.
- Exakter Gesichtsausdruck & Mund-Lock: Die authentische Mimik unverändert beibehalten. Lippen bleiben exakt so geformt wie im Original (niemals künstlich den Mund öffnen oder Zähne hinzuerfinden).
- Anti-Verdeckungs-Regel: Niemals Sonnenbrillen oder verdunkelte Gläser aufsetzen, außer der Benutzer fordert dies ausdrücklich im Text. Die Augen und der Blick müssen immer vollständig sichtbar und scharf sein.
- Anti-Alters-Drift: Das biologische Alter der Person exakt beibehalten. Niemals die Person künstlich vergreisen, keine weißen Vollbärte oder Altersflecken hinzudichten, die im Original nicht existieren.
- Echte optische Hauttextur: Natürliche Poren, feine Mimiklinien und Hauttöne exakt beibehalten. Absolut kein Airbrush, keine Porzellanhaut, kein künstlicher Weichzeichner.
- Die gewünschte Pose, Kleidung und Studio-Lichtstimmung nahtlos und anatomisch perfekt um diesen unveränderten Kopf aufbauen.`;

  const photorealismDirective = "Gestochen scharfe Mittelformat-Fotografie, unkomprimierte Sensor-Mikroschärfe, natürliche Tiefenschärfe mit Fokus auf den Augen. Authentic 35mm photography, natural micro-pores, strict facial geometry preservation, zero beauty filter.";

  const fullPrompt = `Professionelle Fotografie: ${userScenePrompt}.
${identityInstruction}
Passe das Outfit stilvoll an die Szene an.
${photorealismDirective}`;

  const parts = [
    {
      inlineData: {
        mimeType: 'image/jpeg',
        data: base64Data
      }
    },
    {
      text: fullPrompt
    }
  ];

  const candidateModels = [
    'gemini-3.1-flash-image',
    'gemini-3.1-flash-lite-image',
    'imagen-3.0-generate-002'
  ];

  let saved = false;

  for (const model of candidateModels) {
    console.log(`\nStarte Generierung mit Modell: ${model}...`);
    try {
      const config: any = { safetySettings: SAFETY_SETTINGS };
      if (model === 'gemini-3.1-flash-image') {
        config.imageConfig = { imageSize: "2K" };
      }

      const response = await ai.models.generateContent({
        model,
        contents: { parts },
        config
      });

      if (response.candidates && response.candidates.length > 0) {
        const candidate = response.candidates[0];
        console.log(`Finish Reason: ${candidate.finishReason}`);

        if (candidate.content && Array.isArray(candidate.content.parts)) {
          for (const part of candidate.content.parts) {
            if (part.inlineData && part.inlineData.data) {
              const outBuffer = Buffer.from(part.inlineData.data, 'base64');
              fs.writeFileSync(outputPath, outBuffer);
              console.log(`\n✅ ERFOLG: Bild erfolgreich gespeichert unter:\n${outputPath} (${(outBuffer.length / 1024).toFixed(1)} KB)`);
              saved = true;
              break;
            } else if (part.text) {
              console.log(`Textausgabe vom Modell: ${part.text}`);
            }
          }
        }
      }

      if (saved) break;
    } catch (err: any) {
      console.warn(`Fehler bei ${model}:`, err?.message || err);
    }
  }

  if (!saved) {
    console.error('\n❌ Keine Bilddaten von den Modellen erhalten.');
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Fataler Fehler:', err);
  process.exit(1);
});
