
import React, { useState, useCallback } from 'react';
import Cropper from 'react-easy-crop';
import type { Area, Point } from 'react-easy-crop';
import getCroppedImg from '../utils/cropImage';
import { dataUrlToFile } from '../utils/dataUrlToFile';
import Spinner from './Spinner';

interface CropModalProps {
  imageToCrop: {
    url: string;
    index: number;
    fileName: string;
    role?: 'portrait' | 'fullbody' | 'general';
  };
  onClose: () => void;
  onCropSave: (file: File, index: number) => void;
}

type AspectRatioOption = {
  label: string;
  sublabel: string;
  value: number | undefined;
  icon: string;
};

const ASPECT_RATIOS: AspectRatioOption[] = [
  { label: '1:1', sublabel: 'Quadrat (Kopf/Gesicht nah)', value: 1 / 1, icon: '👤' },
  { label: '4:5', sublabel: 'Porträt & Mode', value: 4 / 5, icon: '📸' },
  { label: '3:4', sublabel: 'Körper / Statur', value: 3 / 4, icon: '🧍‍♂️' },
  { label: '9:16', sublabel: 'Ganzkörper (Kopf bis Fuß)', value: 9 / 16, icon: '🧍' },
  { label: 'Frei', sublabel: 'Original-Format', value: undefined, icon: '🔓' },
];

const CropModal: React.FC<CropModalProps> = ({ imageToCrop, onClose, onCropSave }) => {
  const isPortraitRole = imageToCrop.role === 'portrait';
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(isPortraitRole ? 1.6 : 1);
  const [aspect, setAspect] = useState<number | undefined>(isPortraitRole ? 1 / 1 : 9 / 16);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const applyPortraitFocus = () => {
    setAspect(1 / 1);
    setZoom(1.8);
    setCrop({ x: 0, y: 0 });
  };

  const applyHeadlessBodyFocus = () => {
    setAspect(3 / 4);
    setZoom(1.25);
    setCrop({ x: 0, y: 50 });
  };

  const onCropComplete = useCallback((_croppedArea: Area, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleSave = async () => {
    if (!croppedAreaPixels) return;
    setIsSaving(true);
    try {
      const croppedImageUrl = await getCroppedImg(imageToCrop.url, croppedAreaPixels);
      const newFileName = `cropped-${imageToCrop.fileName}`;
      const croppedImageFile = await dataUrlToFile(croppedImageUrl, newFileName, 'image/png');
      onCropSave(croppedImageFile, imageToCrop.index);
    } catch (e) {
      console.error('Cropping failed', e);
    } finally {
      setIsSaving(false);
    }
  };
  
  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-50 p-2 sm:p-4 overflow-y-auto" onClick={onClose}>
      <div className="bg-gray-900 border border-gray-800 text-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[96vh] sm:max-h-[92vh] flex flex-col overflow-hidden my-auto" onClick={(e) => e.stopPropagation()}>
        
        {/* Header - Always Fixed at Top */}
        <div className="flex justify-between items-center px-4 py-3 sm:px-6 sm:py-4 border-b border-gray-800 shrink-0 bg-gray-900">
          <div>
            <h2 className="text-base sm:text-xl font-black text-gray-100 uppercase tracking-wide flex items-center gap-2">
              <span>✂️</span> Bild & Körper zuschneiden
            </h2>
            <p className="text-[11px] sm:text-xs text-gray-400 mt-0.5">
              Wähle das passende Format für Ganzkörper-Statur oder Porträt
            </p>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 rounded-full text-gray-400 hover:bg-gray-800 hover:text-white transition-colors"
            title="Schließen"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Scrollable Content Body - Scrollable if screen height is constrained */}
        <div className="flex-1 overflow-y-auto min-h-0 px-4 py-3 sm:px-6 sm:py-3 space-y-3">
          {/* 1-Klick Smart Focus Leiste (Porträt vs Körper ohne Kopf) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {/* Option A: Porträt-Fokus */}
            <div className="p-2.5 rounded-xl bg-gradient-to-r from-purple-950/60 via-indigo-950/60 to-purple-950/60 border border-purple-500/40 shadow-lg flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-lg">🎯</span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-purple-200 uppercase tracking-wide">Porträt-Fokus</span>
                    <span className="text-[8px] font-bold px-1.5 py-0.2 rounded-full bg-pink-500/20 text-pink-300 border border-pink-500/30">Kopf nah</span>
                  </div>
                  <p className="text-[9px] text-purple-300/80 leading-tight truncate">
                    Gesicht nah heranholen für höchste Identität
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={applyPortraitFocus}
                className="shrink-0 px-3 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-black text-[11px] shadow-md active:scale-95 transition-all flex items-center gap-1 border border-white/20"
              >
                <span>Fokus</span>
                <span>⚡</span>
              </button>
            </div>

            {/* Option B: Statur ohne Kopf (Anti-0%-Ganzkörper-Falle) */}
            <div className="p-2.5 rounded-xl bg-gradient-to-r from-emerald-950/60 via-teal-950/60 to-emerald-950/60 border border-emerald-500/40 shadow-lg flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-lg">🧍</span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-emerald-200 uppercase tracking-wide">Körper / Statur</span>
                    <span className="text-[8px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Ohne Kopf</span>
                  </div>
                  <p className="text-[9px] text-emerald-300/80 leading-tight truncate">
                    Schneidet Kopf ab (kein Gesichtsverlust bei 2 Bildern!)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={applyHeadlessBodyFocus}
                className="shrink-0 px-3 py-1.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 text-white font-black text-[11px] shadow-md active:scale-95 transition-all flex items-center gap-1 border border-white/20"
              >
                <span>Statur</span>
                <span>✂️</span>
              </button>
            </div>
          </div>

          {/* Aspect Ratio Buttons Bar */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider text-gray-400 block">
                Seitenverhältnis für den Zuschnitt:
              </label>
              <span className="text-[9px] text-amber-400 font-medium">
                💡 Je näher das Gesicht, desto besser die Ähnlichkeit
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 sm:gap-2">
              {ASPECT_RATIOS.map((option) => {
                const isSelected = aspect === option.value;
                return (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => {
                      setAspect(option.value);
                      setZoom(1);
                    }}
                    className={`p-2 rounded-xl border text-left transition-all flex flex-col gap-0.5 ${
                      isSelected
                        ? 'bg-amber-500/20 border-amber-500 text-amber-300 ring-1 ring-amber-500/50'
                        : 'bg-gray-800/60 border-gray-700/80 text-gray-400 hover:bg-gray-800 hover:text-gray-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm">{option.icon}</span>
                      <span className="text-xs font-black">{option.label}</span>
                    </div>
                    <span className="text-[9px] opacity-70 leading-tight truncate">{option.sublabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cropper Area */}
          <div className="relative w-full h-[32vh] sm:h-[38vh] min-h-[180px] max-h-[340px] bg-black/90 rounded-xl overflow-hidden border border-gray-800">
            <Cropper 
              image={imageToCrop.url} 
              crop={crop} 
              zoom={zoom} 
              aspect={aspect}
              minZoom={1}
              maxZoom={3}
              zoomWithScroll={true}
              showGrid={true}
              onCropChange={setCrop} 
              onZoomChange={setZoom} 
              onCropComplete={onCropComplete} 
            />
          </div>
        </div>

        {/* Fester Zoom-Balken (100% - 300%) - IMMER SICHTBAR, KANN NICHT WEGGESCROLLT WERDEN */}
        <div className="px-4 py-2.5 sm:px-6 border-t border-gray-800 bg-gray-900/90 shrink-0 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="font-black text-[11px] sm:text-xs text-gray-200 uppercase tracking-wider flex items-center gap-1.5">
                <span>🔍</span> Zoom-Balken:
              </span>
              <span className="text-amber-400 font-black text-xs px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30">
                {Math.round(zoom * 100)}%
              </span>
            </div>
            {/* Schnellauswahl 100% / 150% / 200% / 300% */}
            <div className="flex items-center gap-1">
              {[1, 1.5, 2, 3].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setZoom(val)}
                  className={`text-[10px] font-bold px-2 py-0.5 rounded transition-all border ${
                    Math.abs(zoom - val) < 0.05
                      ? 'bg-amber-500 text-black border-amber-400 font-black'
                      : 'bg-gray-800 hover:bg-gray-700 text-gray-300 border-gray-700'
                  }`}
                >
                  {val * 100}%
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-bold text-gray-400">100%</span>
            <input 
              type="range" 
              min={1} 
              max={3} 
              step={0.05} 
              value={zoom} 
              onChange={(e) => setZoom(Number(e.target.value))} 
              className="flex-1 h-2.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-amber-500 hover:accent-amber-400 transition-all" 
            />
            <span className="text-[10px] font-bold text-gray-400">300%</span>
          </div>
        </div>

        {/* Footer Actions - ALWAYS VISIBLE, NEVER CUT OFF */}
        <div className="px-4 py-3 sm:px-6 sm:py-3.5 border-t border-gray-800 shrink-0 bg-gray-900/95 backdrop-blur flex items-center justify-between gap-3 shadow-lg z-10">
          <p className="text-[10px] text-gray-400 hidden sm:block truncate max-w-[280px]">
            💡 <strong className="text-gray-300">Tipp:</strong> <strong>9:16</strong> oder <strong>3:4</strong> für Ganzkörper.
          </p>
          <div className="flex items-center gap-2 ml-auto">
            <button 
              type="button"
              onClick={onClose} 
              className="px-4 py-2 text-xs font-bold text-gray-300 bg-gray-800 hover:bg-gray-700 rounded-xl transition-colors border border-gray-700 active:scale-95"
            >
              Abbrechen
            </button>
            <button 
              type="button"
              onClick={handleSave} 
              disabled={isSaving} 
              className="px-5 py-2.5 flex items-center justify-center gap-2 text-xs font-black uppercase tracking-wider text-white bg-amber-600 hover:bg-amber-500 disabled:bg-amber-900/50 rounded-xl shadow-lg transition-all active:scale-95"
            >
              {isSaving ? <Spinner/> : '✓ Zuschnitt anwenden'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default CropModal;
