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

const portraitPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\lena_standard_portrait.jpg';
const fullbodyPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\lena_standard_fullbody.jpg';
const outputPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\test_lena_ergebnis.jpg';

async function main() {
  console.log('=== TEST-RENDER: LENA STANDARD TEST FOTOS (MULTI-REFERENCE) ===');

  if (!fs.existsSync(portraitPath) || !fs.existsSync(fullbodyPath)) {
    console.error('Testbilder nicht gefunden!');
    process.exit(1);
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    console.error('Kein API-Key gefunden!');
    process.exit(1);
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'the-vibe-studio-lena-test' } }
  });

  const portraitBase64 = fs.readFileSync(portraitPath).toString('base64');
  const fullbodyBase64 = fs.readFileSync(fullbodyPath).toString('base64');

  console.log('Referenzfotos geladen:');
  console.log(`- Bild 1 (Porträt): ${portraitPath}`);
  console.log(`- Bild 2 (Ganzkörper): ${fullbodyPath}`);

  // Szene: High-End Fashion / Elevator (Klassiker aus der April-Erfolgsserie muse_apr_2211)
  const scenePrompt = "Ganzkörper-High-End-Fashion-Fotografie in einem modernen, minimalistischen Edelstahl-Aufzug mit vertikalen kühlen LED-Lichtleisten. Elegantes Styling in schwarzem tailliertem Designer-Hosenanzug aus feinem Leder, schwarze High Heels mit glitzernden Kristall-Knöchelriemchen. Selbstbewusste, elegante Pose, cooler Blick.";

  const multiReferenceDirective = `MULTI-REFERENZ FÜHRUNG (STRIKTE TRENNUNG):
- BILD 1 IST DAS PORTRÄT (KOPF & GESICHT): Die unverfälschte Gesichtsidentität von Lena, ihre markanten Wangenknochen, Augenform, Augenfarbe, die Form der Nase, die natürlichen Lippen, die blonde Kurzhaarfrisur, der echte Gesichtsausdruck (kein künstliches Grinsen) und die echten Hautporen MÜSSEN zu 100% aus Bild 1 stammen. Auch die feine Halskette und die geometrischen Ohrringe detailgetreu beibehalten.
- BILD 2 IST DIE STATUR- & PROPORTIONS-REFERENZ: Übernimm die schlanke, elegante Statur, den realen Körperbau, die Beinlänge sowie die schwarzen Absatzschuhe mit den funkelnden Kristall-Riemchen aus Bild 2.
- GESAMTERGEBNIS: Ein einzelnes, zusammenhängendes, unkomprimiertes High-End-Mittelformat-Foto (keine Collage, kein doppelter Kopf, keine Comic-Verzerrung).`;

  const identityInstruction = `ABSOLUTE IDENTITÄTS-KONSTANTE & GESICHTSSCHUTZ:
- Das Gesicht aus Bild 1 ist der unantastbare geometrische Anker: Keine Gesichtsverzerrung, kein Weichzeichner, kein künstlicher Airbrush.
- Mund-Lock: Lippen bleiben natürlich geschlossen wie auf der Vorlage.
- Anti-Verdeckungs-Regel: Niemals Sonnenbrillen oder verdunkelte Gläser aufsetzen. Beide Augen müssen vollständig scharf und sichtbar sein.
- Natürliche Mikroporen und authentische Hautstruktur erhalten.`;

  const photorealismDirective = "Gestochen scharfe Mittelformat-Fotografie, unkomprimierte Sensor-Mikroschärfe, natürliche Tiefenschärfe mit Fokus auf Augen und Gesicht. Authentic 35mm photography, natural micro-pores, strict facial geometry preservation, zero beauty filter.";

  const fullPrompt = `Professionelle Fotografie: ${scenePrompt}.

${multiReferenceDirective}

${identityInstruction}

${photorealismDirective}`;

  const parts = [
    {
      inlineData: {
        mimeType: 'image/jpeg',
        data: portraitBase64
      }
    },
    {
      inlineData: {
        mimeType: 'image/jpeg',
        data: fullbodyBase64
      }
    },
    {
      text: fullPrompt
    }
  ];

  console.log('\nStarte Generierung mit gemini-3.1-flash-image (2K native Auflösung)...');
  const startTime = Date.now();

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-image',
      contents: { parts },
      config: {
        safetySettings: SAFETY_SETTINGS,
        imageConfig: { imageSize: "2K" }
      }
    });

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`Antwort erhalten nach ${elapsed}s.`);

    if (response.candidates && response.candidates.length > 0) {
      const candidate = response.candidates[0];
      console.log(`Finish Reason: ${candidate.finishReason}`);

      if (candidate.content && Array.isArray(candidate.content.parts)) {
        for (const part of candidate.content.parts) {
          if (part.inlineData && part.inlineData.data) {
            const outBuffer = Buffer.from(part.inlineData.data, 'base64');
            fs.writeFileSync(outputPath, outBuffer);
            console.log(`\n✅ ERFOLG: Lena-Testbild erfolgreich gespeichert unter:\n${outputPath} (${(outBuffer.length / 1024).toFixed(1)} KB)`);
            return;
          } else if (part.text) {
            console.log('Textausgabe:', part.text);
          }
        }
      }
    }
    console.error('Keine Bilddaten im Kandidaten gefunden.');
  } catch (err: any) {
    console.error('Fehler bei der Generierung:', err?.message || err);
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Fataler Fehler:', err);
  process.exit(1);
});
