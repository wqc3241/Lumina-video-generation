export enum AspectRatio {
  LANDSCAPE = '16:9',
  PORTRAIT = '9:16',
  SQUARE = '1:1',
}

export enum VideoStyle {
  CINEMATIC = 'Cinematic',
  REALISTIC = 'Realistic',
  ANIMATED = '3D Animation',
  VINTAGE = 'Vintage Film',
  CYBERPUNK = 'Cyberpunk/Neon',
}

export interface VideoGenerationRequest {
  prompt: string;
  userGoal: string;
  aspectRatio: AspectRatio;
  style: VideoStyle;
  referenceImages: string[]; // Array of Base64 strings
  websiteUrl?: string;
  durationPreference: '10s' | '15s';
}

export interface GeneratedAsset {
  videoUrl: string | null;
  audioUrl: string | null;
  script: {
    visualPrompt: string;
    voiceover: string;
  };
  requestedAspectRatio: AspectRatio;
  status: 'idle' | 'scripting' | 'generating_video' | 'generating_audio' | 'completed' | 'error';
  error?: string;
}

export interface ScriptResponse {
  visualPrompt: string;
  voiceoverText: string;
}

// Augment window for Veo API key selection
declare global {
  interface Window {
    webkitAudioContext: typeof AudioContext;
  }
}
