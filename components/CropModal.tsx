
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
  { label: '9:16', sublabel: 'Ganzkörper (Kopf bis Fuß)', value: 9 / 16, icon: '🧍' },
  { label: '3:4', sublabel: 'Körper / Statur', value: 3 / 4, icon: '🧍‍♂️' },
  { label: '4:5', sublabel: 'Porträt & Mode', value: 4 / 5, icon: '📸' },
  { label: '1:1', sublabel: 'Quadrat (Gesicht)', value: 1 / 1, icon: '👤' },
  { label: 'Frei', sublabel: 'Original-Format', value: undefined, icon: '🔓' },
];

const CropModal: React.FC<CropModalProps> = ({ imageToCrop, onClose, onCropSave }) => {
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [aspect, setAspect] = useState<number | undefined>(9 / 16); // Default to full body
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isSaving, setIsSaving] = useState(false);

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
          {/* Aspect Ratio Buttons Bar */}
          <div>
            <label className="text-[10px] font-black uppercase tracking-wider text-gray-400 mb-1.5 block">
              Seitenverhältnis für den Zuschnitt:
            </label>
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
          <div className="relative w-full h-[40vh] min-h-[220px] max-h-[380px] bg-black/90 rounded-xl overflow-hidden border border-gray-800">
            <Cropper 
              image={imageToCrop.url} 
              crop={crop} 
              zoom={zoom} 
              aspect={aspect}
              minZoom={0.5}
              maxZoom={4}
              zoomWithScroll={true}
              showGrid={true}
              onCropChange={setCrop} 
              onZoomChange={setZoom} 
              onCropComplete={onCropComplete} 
            />
          </div>

          {/* Controls: Zoom & Hint */}
          <div className="space-y-1.5 pb-1">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span className="font-bold text-[11px] sm:text-xs">Zoom (auch mit Mausrad / Pinch)</span>
              <div className="flex items-center gap-2">
                <button 
                  type="button" 
                  onClick={() => setZoom(1)} 
                  className="text-[10px] px-2 py-0.5 rounded bg-gray-800 hover:bg-gray-700 text-gray-300 border border-gray-700"
                >
                  100% Reset
                </button>
                <span className="text-amber-400 font-bold min-w-[40px] text-right">{Math.round(zoom * 100)}%</span>
              </div>
            </div>
            <input 
              type="range" 
              min={0.5} 
              max={3} 
              step={0.05} 
              value={zoom} 
              onChange={(e) => setZoom(Number(e.target.value))} 
              className="w-full h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-amber-500" 
            />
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
