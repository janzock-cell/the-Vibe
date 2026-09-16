
export type GeminiResult = 
  | { type: 'text'; content: string }
  | { type: 'image'; content: string }
  | { type: 'video'; content: string }; // Neu: Video-Typ für die Ergebnisse

export type SceneFraming = 'nahaufnahme' | 'halbtotale' | 'ganzkoerper';

export interface GenerationVersion {
  result: GeminiResult | null;
  error: string | null;
  timestamp: number;
  feedback?: 'up' | 'down' | null;
}

export interface BatchResult {
  originalUrl: string;
  originalFileName: string;
  versions: GenerationVersion[];
  currentVersionIndex: number;
}