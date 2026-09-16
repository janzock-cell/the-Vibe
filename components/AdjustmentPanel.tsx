
import React from 'react';

export interface Adjustments {
  brightness: number;
  contrast: number;
  saturation: number;
  vibrance: number;
  structure: number;
  faceLight: number;
  dodge: number;
  burn: number;
}

interface AdjustmentPanelProps {
  values: Adjustments;
  onChange: (key: keyof Adjustments, value: number) => void;
  onReset: () => void;
  disabled?: boolean;
  isDarkMode?: boolean;
}

const AdjustmentPanel: React.FC<AdjustmentPanelProps> = ({ values, onChange, onReset, disabled, isDarkMode = true }) => {
  const sliders: { key: keyof Adjustments; label: string; min: number; max: number }[] = [
    { key: 'brightness', label: 'Helligkeit', min: -50, max: 50 },
    { key: 'saturation', label: 'Sättigung', min: -50, max: 50 },
    { key: 'contrast', label: 'Kontrast', min: -50, max: 50 },
    { key: 'burn', label: 'Tiefen / Schatten', min: -50, max: 50 },
    { key: 'dodge', label: 'Lichter (Highlights)', min: -50, max: 50 },
    { key: 'faceLight', label: 'Gesichts-Aufhellung', min: -50, max: 50 },
    { key: 'structure', label: 'Detail-Struktur', min: -50, max: 50 },
  ];

  const containerClass = isDarkMode ? 'bg-black/20 border-white/5' : 'bg-gray-100/50 border-gray-200';
  const labelColor = isDarkMode ? 'text-gray-400' : 'text-gray-500';

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3">
        {sliders.map(({ key, label, min, max }) => (
          <div key={key} className={`p-3 rounded-xl border ${containerClass}`}>
            <div className="flex justify-between text-[10px] font-bold uppercase mb-2 tracking-widest opacity-60">
              <span>{label}</span>
              <span>{values[key]}</span>
            </div>
            <input
              type="range" min={min} max={max} value={values[key]}
              onChange={(e) => onChange(key, parseInt(e.target.value, 10))}
              disabled={disabled}
              className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-white"
            />
          </div>
        ))}
      </div>
      <button onClick={onReset} className="text-[10px] font-black uppercase tracking-widest opacity-30 hover:opacity-100 transition-opacity">Regler zurücksetzen</button>
    </div>
  );
};

export default AdjustmentPanel;
