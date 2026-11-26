import React, { useState } from 'react';

interface OnboardingTourProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode?: boolean;
}

interface TourStep {
  badge: string;
  icon: string;
  title: string;
  description: string;
  bullets: string[];
  tip: string;
  highlightAction?: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    badge: 'Schritt 1 von 5',
    icon: '📸',
    title: 'Fotos auswählen & hochladen',
    description: 'The Vibe arbeitet mit 1 oder 2 Referenzbildern für maximale kreative Freiheit.',
    bullets: [
      'Einzelfoto: Perfekt für Studio-Porträts und Stylings.',
      'Zwei Fotos: Kombiniert ein Porträt (Kopf) mit einem Körperbild (Pose, Outfit, Statur).'
    ],
    tip: '💡 Tipp: Ein klares, scharfes Foto mit frontalem Blickkontakt erzielt die höchste Ähnlichkeit.'
  },
  {
    badge: 'Schritt 2 von 5',
    icon: '👤+🧍',
    title: 'Rollen zuweisen (Kopf vs. Statur)',
    description: 'Bestimme genau, welcher Kopf auf welchen Körper übertragen wird.',
    bullets: [
      '[ 👤 Kopf ]: Markiert die Master-Identität (Augen, Nase, Mund, Mimik).',
      '[ 🧍 Körper ]: Markiert die Körperpose und Statur (z. B. am Motorrad oder im Anzug).',
      '[ ⇄ Rollen tauschen ]: Vertauscht Kopf und Körper mit einem Klick.'
    ],
    tip: '💡 Tipp: Im Modus [ 👤+🧍 FUSION ] verschmilzt die KI den echten Kopf mit der Körper-Referenz.'
  },
  {
    badge: 'Schritt 3 von 5',
    icon: '✂️',
    title: 'Zuschnitt & 100%–300% Zoom',
    description: 'Mit dem interaktiven Cropper bringst du deine Bilder in das optimale Format.',
    bullets: [
      '1:1 Quadrat: Ideal für Gesichtsporträts.',
      '3:4 & 9:16: Perfekt für Ganzkörper- und Modeaufnahmen.',
      'Fester Zoom-Balken: Wähle 100%, 150%, 200% oder 300% für millimetergenauen Fokus.'
    ],
    tip: '💡 Tipp: Schneide dein Gesichtsporträt eng zu – je weniger ablenkender Hintergrund, desto besser die KI-Erkennung.'
  },
  {
    badge: 'Schritt 4 von 5',
    icon: '🎨',
    title: 'Style & Vision festlegen',
    description: 'Wähle aus über 50 kuratierten Studio-Presets oder formuliere deine eigene Vision.',
    bullets: [
      'Arbeits-Modus & Outfit: Wähle KOPF-LOCK, FREIE POSE & SZENE oder NUR HINTERGRUND sowie SZENE-OUTFIT vs. ORIGINAL-KLEIDUNG.',
      'Top-Presets: Blut an der Braut, Urban Courtyard, Orient-Teppich Mercedes u.v.m.',
      'Eigener Prompt: Beschreibe das Motiv in 1–2 einfachen Sätzen.',
      '✨ Verbessere Prompt: Optimiert deinen Text automatisch ohne überladene Keyword-Listen.'
    ],
    tip: '💡 Tipp: Vermeide lange Romane oder Kameradaten. Kurze, präzise Sätze zum Motiv liefern die beste Bildschärfe.'
  },
  {
    badge: 'Schritt 5 von 5',
    icon: '🚀',
    title: 'Produktion & Qualitätsprüfung',
    description: 'Klicke auf START PRODUCTION und erlebe High-End-Porträt-Qualität.',
    bullets: [
      '50mm Normalbrennweite (Sicht des menschlichen Auges): Natürliche Proportionen ohne Weitwinkel-Verzerrung.',
      'Vorher-Nachher-Slider: Schiebe den Regler für den direkten Qualitätsvergleich.',
      '🔍 Lupe: Zoome tief in Augen, Lippenkonturen, Lachfalten und echte Poren hinein.'
    ],
    tip: '💡 Tipp: Mit [Variante erstellen] kannst du sofort weitere Aufnahmen im selben Style erzeugen!'
  }
];

export const OnboardingTour: React.FC<OnboardingTourProps> = ({
  isOpen,
  onClose,
  isDarkMode = true,
}) => {
  const [currentStep, setCurrentStep] = useState(0);

  if (!isOpen) return null;

  const step = TOUR_STEPS[currentStep];
  const isFirst = currentStep === 0;
  const isLast = currentStep === TOUR_STEPS.length - 1;

  const handleNext = () => {
    if (isLast) {
      localStorage.setItem('the_vibe_tour_seen', 'true');
      onClose();
    } else {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (!isFirst) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleSkip = () => {
    localStorage.setItem('the_vibe_tour_seen', 'true');
    onClose();
  };

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-fadeIn"
      onClick={handleSkip}
    >
      <div 
        className={`w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden transition-all my-auto ${
          isDarkMode 
            ? 'bg-gray-950 border-amber-500/30 text-white shadow-amber-500/10' 
            : 'bg-white border-amber-300 text-gray-900 shadow-xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header mit Badge & Close */}
        <div className={`px-5 py-4 border-b flex items-center justify-between ${
          isDarkMode ? 'border-gray-800 bg-gray-900/70' : 'border-gray-100 bg-amber-50/50'
        }`}>
          <div className="flex items-center gap-2">
            <span className="text-xl sm:text-2xl">{step.icon}</span>
            <div>
              <span className="text-[10px] font-black tracking-widest uppercase text-amber-500 block">
                {step.badge}
              </span>
              <h2 className="text-base sm:text-lg font-black tracking-tight uppercase">
                {step.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSkip}
            className="p-1.5 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
            title="Tour schließen"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 space-y-4">
          <p className="text-xs sm:text-sm font-medium leading-relaxed opacity-90">
            {step.description}
          </p>

          <div className={`p-3.5 rounded-xl border space-y-2 ${
            isDarkMode ? 'bg-gray-900/60 border-gray-800' : 'bg-gray-50 border-gray-200'
          }`}>
            {step.bullets.map((b, i) => (
              <div key={i} className="flex items-start gap-2 text-xs leading-snug">
                <span className="text-amber-500 font-bold mt-0.5">•</span>
                <span className="opacity-80">{b}</span>
              </div>
            ))}
          </div>

          <div className={`p-3 rounded-xl border text-[11px] sm:text-xs leading-relaxed ${
            isDarkMode 
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-200' 
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}>
            {step.tip}
          </div>
        </div>

        {/* Footer Navigation */}
        <div className={`px-5 py-3.5 border-t flex items-center justify-between gap-3 ${
          isDarkMode ? 'border-gray-800 bg-gray-900/50' : 'border-gray-100 bg-gray-50'
        }`}>
          {/* Progress Dots */}
          <div className="flex items-center gap-1.5">
            {TOUR_STEPS.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentStep(idx)}
                title={`Zu Schritt ${idx + 1}`}
                className={`h-2 rounded-full transition-all ${
                  idx === currentStep 
                    ? 'w-6 bg-amber-500' 
                    : 'w-2 bg-gray-600 hover:bg-gray-500'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={handlePrev}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                  isDarkMode 
                    ? 'border-gray-700 bg-gray-800 text-gray-300 hover:bg-gray-700' 
                    : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-100'
                }`}
              >
                Zurück
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider bg-gradient-to-r from-amber-500 to-amber-600 text-black shadow-lg hover:from-amber-400 hover:to-amber-500 transition-all active:scale-95"
            >
              {isLast ? '✓ Alles klar, loslegen!' : 'Weiter →'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OnboardingTour;
