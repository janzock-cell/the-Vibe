import React from 'react';
import type { SceneFraming } from '../types';

export interface FramingOption {
  id: SceneFraming;
  label: string;
  badge: string;
  icon: string;
  shortDesc: string;
  keywords: string;
}

export const FRAMING_OPTIONS: FramingOption[] = [
  {
    id: 'nahaufnahme',
    label: 'Nahaufnahme',
    badge: 'Close-Up',
    icon: '🔍',
    shortDesc: 'Kopf, Gesicht, Augen & Mimik formatfüllend',
    keywords: 'Nahaufnahme (Close-up Porträt): Maximaler Fokus auf Gesicht, Augen und Mimik, Schultern und Kopf formatfüllend im Bild'
  },
  {
    id: 'halbtotale',
    label: 'Halbtotale',
    badge: 'Medium Shot',
    icon: '👤',
    shortDesc: 'Hüfte aufwärts bis Kopf, Gestik & Oberkörper',
    keywords: 'Halbtotale (Medium Shot): Person von der Hüfte aufwärts bis zum Kopf sichtbar, Oberkörper, Gestik und Kleidung im Fokus'
  },
  {
    id: 'ganzkoerper',
    label: 'Ganzkörper',
    badge: 'Full Body',
    icon: '🧍',
    shortDesc: 'Kopf bis Fuß vollständig inklusive Schuhe',
    keywords: 'Ganzkörper-Aufnahme (Full Body Shot): Die gesamte Person ist von Kopf bis Fuß vollständig im Bild sichtbar inklusive Schuhe und Bodenkontakt'
  }
];

interface SceneConfigurationPanelProps {
  selectedFraming: SceneFraming | null;
  onSelectFraming: (framing: SceneFraming | null) => void;
  isDarkMode?: boolean;
}

export const SceneConfigurationPanel: React.FC<SceneConfigurationPanelProps> = ({
  selectedFraming,
  onSelectFraming,
  isDarkMode = true,
}) => {
  const activeOption = FRAMING_OPTIONS.find(opt => opt.id === selectedFraming);

  return (
    <div className={`p-4 sm:p-4 rounded-2xl border transition-all ${isDarkMode ? 'bg-black/30 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2">
          <span className="text-base">🎬</span>
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest opacity-90 block text-amber-400">
              Kamera-Ausschnitt & Format
            </span>
            <span className="text-[8px] font-bold opacity-60 uppercase tracking-wider block">
              Nahaufnahme (Porträt), Halbtotale oder Ganzkörper
            </span>
          </div>
        </div>

        {selectedFraming && (
          <button
            type="button"
            onClick={() => onSelectFraming(null)}
            className="text-[9px] font-bold text-gray-400 hover:text-white px-2 py-0.5 rounded border border-white/10 transition-all hover:bg-white/5"
            title="Szenen-Vorgabe zurücksetzen"
          >
            ✕ Zurücksetzen
          </button>
        )}
      </div>

      {/* 3 Framing Buttons: Nahaufnahme, Halbtotale, Ganzkörper */}
      <div className="grid grid-cols-3 gap-2">
        {FRAMING_OPTIONS.map((option) => {
          const isSelected = selectedFraming === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onSelectFraming(isSelected ? null : option.id)}
              className={`p-2.5 rounded-xl border text-left transition-all relative flex flex-col justify-between gap-1 active:scale-95 ${
                isSelected
                  ? 'bg-amber-500/20 border-amber-500 text-white shadow-lg ring-2 ring-amber-500/40'
                  : isDarkMode
                  ? 'bg-gray-900/60 border-white/5 text-gray-400 hover:bg-gray-900 hover:text-gray-200 hover:border-white/15'
                  : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <span className="text-base">{option.icon}</span>
                <span className={`text-[7px] font-black uppercase px-1.5 py-0.5 rounded-full ${
                  isSelected ? 'bg-amber-500 text-black' : isDarkMode ? 'bg-white/10 text-gray-400' : 'bg-gray-200 text-gray-600'
                }`}>
                  {option.badge}
                </span>
              </div>
              <div>
                <div className={`text-[11px] font-black tracking-tight ${isSelected ? 'text-amber-300' : ''}`}>
                  {option.label}
                </div>
                <div className="text-[8px] opacity-70 leading-tight mt-0.5 line-clamp-2">
                  {option.shortDesc}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Dynamic indicator of currently injected keywords */}
      {activeOption ? (
        <div className={`mt-2.5 p-2 rounded-lg border text-[9px] flex items-start gap-2 ${
          isDarkMode ? 'bg-amber-500/10 border-amber-500/30 text-amber-200' : 'bg-amber-50 border-amber-200 text-amber-900'
        }`}>
          <span className="text-amber-400 font-bold shrink-0">✓ Aktiv:</span>
          <span className="leading-tight font-medium">
            Automatisch im Prompt: <strong className="font-bold">{activeOption.keywords}</strong>
          </span>
        </div>
      ) : (
        <div className={`mt-2 px-1 text-[8px] opacity-40 uppercase tracking-wider italic ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
          Kein Bildausschnitt fixiert (KI wählt basierend auf Referenzbild)
        </div>
      )}
    </div>
  );
};

export default SceneConfigurationPanel;
