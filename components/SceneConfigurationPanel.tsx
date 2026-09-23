import React, { useState } from 'react';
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

export interface BodyTypeOption {
  id: string;
  label: string;
  icon: string;
  shortDesc: string;
  instruction: string;
}

export const BODY_TYPE_PRESETS: BodyTypeOption[] = [
  {
    id: 'original',
    label: 'Original',
    icon: '🧍',
    shortDesc: 'Aus dem Foto',
    instruction: ''
  },
  {
    id: 'slim_90_60_90',
    label: 'Schlank (90-60-90)',
    icon: '📏',
    shortDesc: 'Modelmaße & schmale Taille',
    instruction: 'Schlanke, grazile Modelmaße (ca. 90-60-90), schmale Taille, elegante Linienführung.'
  },
  {
    id: 'athletic',
    label: 'Sportlich',
    icon: '🏃‍♀️',
    shortDesc: 'Definiert & straff',
    instruction: 'Sportlich-athletischer Körperbau, definierte Schultern, flacher Bauch und straffe Silhouette.'
  },
  {
    id: 'curvy',
    label: 'Kurvig',
    icon: '⏳',
    shortDesc: 'Weibliche Sanduhr',
    instruction: 'Weibliche Sanduhr-Silhouette, harmonische Kurven, betonte Hüften und weibliche Formen.'
  },
  {
    id: 'muscular',
    label: 'Kräftig',
    icon: '🏋️',
    desc: 'Starke Statur',
    instruction: 'Kräftiger, präsenter Körperbau, breite Schultern und starke Statur.'
  } as any,
  {
    id: 'custom',
    label: 'Individuell',
    icon: '✍️',
    shortDesc: 'Eigene Maße',
    instruction: ''
  }
];

interface SceneConfigurationPanelProps {
  selectedFraming: SceneFraming | null;
  onSelectFraming: (framing: SceneFraming | null) => void;
  selectedBodyType?: string;
  onSelectBodyType?: (bodyType: string) => void;
  customBodyType?: string;
  onChangeCustomBodyType?: (custom: string) => void;
  hasTattoos?: boolean;
  onToggleHasTattoos?: (val: boolean) => void;
  isDarkMode?: boolean;
}

export const SceneConfigurationPanel: React.FC<SceneConfigurationPanelProps> = ({
  selectedFraming,
  onSelectFraming,
  selectedBodyType = 'original',
  onSelectBodyType,
  customBodyType = '',
  onChangeCustomBodyType,
  hasTattoos = false,
  onToggleHasTattoos,
  isDarkMode = true,
}) => {
  const [showBodyPanel, setShowBodyPanel] = useState(false);
  const activeFraming = FRAMING_OPTIONS.find(opt => opt.id === selectedFraming);
  const activeBody = BODY_TYPE_PRESETS.find(b => b.id === selectedBodyType);
  const isFullOrMedium = selectedFraming === 'ganzkoerper' || selectedFraming === 'halbtotale';

  return (
    <div className={`p-4 sm:p-5 rounded-2xl border transition-all space-y-4 ${isDarkMode ? 'bg-black/30 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
      
      {/* 1. Framing / Kamera-Ausschnitt */}
      <div>
        <div className="flex items-center justify-between mb-2">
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

        {/* 3 Framing Buttons */}
        <div className="grid grid-cols-3 gap-2">
          {FRAMING_OPTIONS.map((option) => {
            const isSelected = selectedFraming === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => {
                  onSelectFraming(isSelected ? null : option.id);
                  if (!isSelected && (option.id === 'ganzkoerper' || option.id === 'halbtotale')) {
                    setShowBodyPanel(true);
                  }
                }}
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

        {/* Framing Keyword Indikator */}
        {activeFraming && (
          <div className={`mt-2 p-2 rounded-lg border text-[9px] flex items-start gap-2 ${
            isDarkMode ? 'bg-amber-500/10 border-amber-500/30 text-amber-200' : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}>
            <span className="text-amber-400 font-bold shrink-0">✓ Framing aktiv:</span>
            <span className="leading-tight font-medium">
              <strong className="font-bold">{activeFraming.keywords}</strong>
            </span>
          </div>
        )}
      </div>

      {/* 2. Statur & Körpermaße (Single-Image Modus ohne 2. Bild) */}
      <div className={`p-3 rounded-xl border transition-all ${
        isFullOrMedium || selectedBodyType !== 'original'
          ? (isDarkMode ? 'bg-purple-950/20 border-purple-500/40 ring-1 ring-purple-500/30' : 'bg-purple-50 border-purple-300')
          : (isDarkMode ? 'bg-black/20 border-white/5' : 'bg-white border-gray-200')
      }`}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-base">📏</span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-purple-300">
                  Statur & Körpermaße
                </span>
                {isFullOrMedium && (
                  <span className="text-[8px] font-black px-1.5 py-0.2 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    Empfohlen für {selectedFraming === 'ganzkoerper' ? 'Ganzkörper' : 'Halbtotale'}
                  </span>
                )}
              </div>
              <span className="text-[8px] opacity-60 leading-tight block">
                Definiert Statur per Text ohne fehleranfälliges 2. Bild
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowBodyPanel(!showBodyPanel)}
            className="text-[9px] font-bold text-purple-400 hover:text-purple-200 transition-colors"
          >
            {showBodyPanel ? '▲ Weniger' : '▼ Wählen'}
          </button>
        </div>

        {/* Buttons Grid */}
        <div className={`grid grid-cols-2 sm:grid-cols-3 gap-1.5 ${showBodyPanel || isFullOrMedium || selectedBodyType !== 'original' ? '' : 'hidden'}`}>
          {BODY_TYPE_PRESETS.map((b) => {
            const isSelected = selectedBodyType === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => onSelectBodyType && onSelectBodyType(b.id)}
                className={`p-2 rounded-lg border text-left transition-all flex items-center gap-2 ${
                  isSelected
                    ? 'bg-purple-600/30 border-purple-400 text-white shadow ring-1 ring-purple-400/50'
                    : isDarkMode
                    ? 'bg-gray-900/60 border-white/5 text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-100'
                }`}
              >
                <span className="text-sm">{b.icon}</span>
                <div className="min-w-0">
                  <div className={`text-[10px] font-black truncate ${isSelected ? 'text-purple-200' : ''}`}>{b.label}</div>
                  <div className="text-[7.5px] opacity-60 truncate">{b.shortDesc}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Freitext-Eingabe für eigene Maße */}
        {selectedBodyType === 'custom' && (
          <div className="mt-2.5">
            <label className="text-[9px] font-black uppercase tracking-wider text-purple-300 block mb-1">
              Eigene Maße / Statur beschreiben:
            </label>
            <input
              type="text"
              value={customBodyType}
              onChange={(e) => onChangeCustomBodyType && onChangeCustomBodyType(e.target.value)}
              placeholder="z. B. 175cm, schlank, lange Beine, schmale Taille"
              className="w-full text-xs p-2 rounded-lg bg-black/40 border border-purple-500/40 text-white placeholder-gray-500 focus:outline-none focus:border-purple-400"
            />
          </div>
        )}

        {/* Aktiver Statur-Hinweis */}
        {activeBody && activeBody.id !== 'original' && (
          <div className="mt-2 text-[8.5px] font-medium text-purple-300 bg-purple-500/10 p-1.5 rounded border border-purple-500/20">
            ✓ <strong>Statur aktiv:</strong> {activeBody.id === 'custom' ? (customBodyType || 'Individuelle Maße') : activeBody.instruction}
          </div>
        )}
      </div>

      {/* 3. Tattoo-Schutz (Lena-Fix: Verhindert ungefragte Fake-Tattoos) */}
      <div className={`pt-2 border-t ${isDarkMode ? 'border-white/5' : 'border-gray-200'} flex items-center justify-between`}>
        <div className="flex items-center gap-2">
          <span className="text-base">💉</span>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider block">
              Echte Tattoos auf Haut abbilden
            </span>
            <span className="text-[8px] opacity-60 block">
              {hasTattoos ? 'Echte Tattoos werden detailgetreu gerendert' : 'AUS = Garantiert 100% reine Haut (keine erfundenen Tattoos)'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleHasTattoos && onToggleHasTattoos(!hasTattoos)}
          className={`px-3 py-1.5 rounded-full text-[9px] font-black tracking-wider uppercase border transition-all active:scale-95 ${
            hasTattoos 
              ? 'bg-amber-500/20 border-amber-500 text-amber-300 shadow-md ring-1 ring-amber-500/40' 
              : isDarkMode
              ? 'bg-gray-800 border-gray-700 text-gray-400 hover:text-gray-200'
              : 'bg-gray-100 border-gray-300 text-gray-500'
          }`}
        >
          {hasTattoos ? '✓ Tattoos Aktiv' : '✕ Keine Tattoos'}
        </button>
      </div>

    </div>
  );
};

export default SceneConfigurationPanel;
