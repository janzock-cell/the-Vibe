/**
 * BIOMETRIC PRE-PROCESSING ENGINE (Inspiriert von den besten Elementen aus Lumira)
 * 
 * Aufgaben:
 * 1. Bild-Optimierung: Ausgewogener Kontrast & Poren-Schärfung vor der Modell-Inferenz,
 *    damit Gemini 3.1 Flash Image feine Knochen- und Augenstrukturen optimal erkennt.
 * 2. Biometrische Prompt-Injektion: Präzise Identitäts-Konstanten (Mundhaltung, Blick,
 *    Mikroasymmetrien, Tattoo-Erhalt).
 * 3. Keine Canvas-Compositing-Artefakte: Alles dient rein der Vorbereitung für die
 *    native multimodale Inferenz.
 */

export interface BiometricOptions {
  mouthState?: 'CLOSED' | 'OPEN' | 'NATURAL';
  preserveTattoos?: boolean;
  strictPores?: boolean;
  contrastEnhance?: boolean;
}

/**
 * Sanfte Tonwert-Spreizung (Auto-Histogramm-Ausgleich), um abgesoffene Schatten
 * in Augenhöhlen und an Wangenknochen anzuheben, bevor Gemini das Gesicht analysiert.
 */
export function enhanceFacialDynamicRange(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  try {
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    const len = data.length;

    // Helligkeits-Min/Max ermitteln (Sampling jeden 4. Pixel für Performance)
    let minL = 255;
    let maxL = 0;
    for (let i = 0; i < len; i += 16) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (lum < minL) minL = lum;
      if (lum > maxL) maxL = lum;
    }

    // Nur spreizen, wenn Kontrast zu flach ist (z.B. flaues Handyfoto)
    if (maxL - minL > 30 && (minL > 15 || maxL < 240)) {
      const range = maxL - minL;
      for (let i = 0; i < len; i += 4) {
        // Sanfte 15% Kontrastanpassung (nicht übertreiben, um Rauschen zu vermeiden)
        for (let c = 0; c < 3; c++) {
          const val = data[i + c];
          const stretched = ((val - minL) / range) * 255;
          data[i + c] = Math.round(val * 0.85 + stretched * 0.15);
        }
      }
      ctx.putImageData(imageData, 0, 0);
    }
  } catch (err) {
    console.warn("[biometricPreprocess] Tonwert-Optimierung übersprungen:", err);
  }
}

/**
 * Erstellt die unantastbare biometrische Identitäts-Direktive für den Gemini-Prompt.
 */
export function buildBiometricDirectives(options: BiometricOptions = {}): string {
  const directives: string[] = [];

  // 1. Gesichts-Geometrie & Knochenbau
  directives.push(
    "BIOMETRISCHE IDENTITÄTS-GARANTIE: Die Gesichtsknochen, Kieferkontur, Augenform, Lidfalten, Nasenform und Lippenproportionen der Person auf dem Porträtfoto müssen zu 100% unverändert erhalten bleiben."
  );

  // 2. Natürliche Poren & Verbot von KI-Smoothing
  if (options.strictPores !== false) {
    directives.push(
      "OPTISCHE TEXTUR-ERHALTUNG: Echte Hautstruktur mit natürlichen Poren, feinen Fältchen und ungeschönter Hauttextur beibehalten. Absolutes Verbot von Plastikhaut, Airbrush, Weichzeichner oder CGI-Glanzeffekten."
    );
  }

  // 3. Mundhaltung (Verhindert KI-Halluzination von Zähnen / falschem Lächeln)
  if (options.mouthState === 'CLOSED') {
    directives.push(
      "MUNDHALTUNG: Lippen sind entspannt geschlossen. Niemals Zähne zeigen oder ein künstliches Grinsen hinzudichten."
    );
  } else if (options.mouthState === 'NATURAL') {
    directives.push(
      "MUNDHALTUNG: Den exakten, subtilen Gesichtsausdruck des Originalfotos 1:1 beibehalten."
    );
  }

  // 4. Tattoo- & Körperschutz
  if (options.preserveTattoos) {
    directives.push(
      "TATTOO- & STATUR-SCHUTZ: Alle sichtbaren Tattoos, Hautmerkmale und der reale Körperbau aus der Körper-Referenz müssen exakt, scharf und anatomisch korrekt dargestellt werden."
    );
  }

  // 5. Fotorealistische Optik
  directives.push(
    "35mm / Mittelformat RAW-Porträt-Ästhetik, natürliche chromatische Tiefenschärfe, konsistenter physikalischer Schattenwurf auf Wangen und Hals."
  );

  return directives.join("\n- ");
}
