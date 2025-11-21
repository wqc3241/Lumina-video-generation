import React, { useState, useCallback } from 'react';
import { VideoGenerationRequest, GeneratedAsset } from './types';
import { generateScript, generateVideo, generateVoiceover } from './services/gemini';
import InputForm from './components/InputForm';
import VideoResult from './components/VideoResult';
import ApiKeyModal from './components/ApiKeyModal';
import { Clapperboard, AlertTriangle } from 'lucide-react';

const App: React.FC = () => {
  const [hasKey, setHasKey] = useState(false);
  const [loadingStep, setLoadingStep] = useState<string | null>(null);
  const [result, setResult] = useState<GeneratedAsset | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleKeyVerified = useCallback(() => {
    setHasKey(true);
  }, []);

  const handleGenerate = async (request: VideoGenerationRequest) => {
    setLoadingStep('Scripting the narrative...');
    setResult(null);
    setError(null);

    try {
      // 1. Generate Script
      const script = await generateScript(request);
      
      setLoadingStep('Filming scenes with Veo (this takes a moment)...');
      
      // 2. Generate Video (Visuals)
      // Pass the array of reference images
      const videoUrl = await generateVideo(
        script.visualPrompt, 
        request.aspectRatio, 
        request.referenceImages
      );

      setLoadingStep('Recording voiceover...');
      
      // 3. Generate Voiceover (Audio)
      const audioUrl = await generateVoiceover(script.voiceoverText);

      setResult({
        videoUrl,
        audioUrl,
        script: {
          visualPrompt: script.visualPrompt,
          voiceover: script.voiceoverText,
        },
        requestedAspectRatio: request.aspectRatio,
        status: 'completed'
      });

    } catch (err: any) {
      console.error("App Error:", err);
      
      let msg = "An unexpected error occurred.";
      const rawMsg = err?.message || (typeof err === 'string' ? err : JSON.stringify(err));

      if (rawMsg.includes("429") || rawMsg.toLowerCase().includes("exhausted") || rawMsg.toLowerCase().includes("quota")) {
        msg = "Service is busy (Quota Exceeded). Please wait a minute and try again.";
      } else if (rawMsg.length > 0 && rawMsg.length < 200) {
        msg = rawMsg;
      }
      
      setError(msg);
    } finally {
      setLoadingStep(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-200 selection:bg-purple-500/30">
      {!hasKey && <ApiKeyModal onVerified={handleKeyVerified} />}
      
      <div className="max-w-7xl mx-auto px-4 py-12 md:py-20 relative">
        
        {/* Header */}
        <div className="text-center mb-16 space-y-4">
           <div className="inline-flex items-center justify-center p-3 bg-zinc-900 rounded-2xl border border-zinc-800 shadow-2xl mb-4">
              <Clapperboard className="text-purple-500 h-8 w-8" />
           </div>
           <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-white to-zinc-500">
             Lumina
           </h1>
           <p className="text-zinc-400 text-lg md:text-xl max-w-2xl mx-auto">
             Describe your vision. We'll write the script, film the scenes, and record the voiceover using next-gen AI.
           </p>
        </div>

        {/* Content Area */}
        <div className="relative z-10">
          {error && (
             <div className="max-w-2xl mx-auto mb-8 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-200 flex items-center justify-center gap-2 animate-in slide-in-from-top-2">
                <AlertTriangle size={20} />
                <span className="font-medium">{error}</span>
             </div>
          )}

          {loadingStep ? (
             <div className="flex flex-col items-center justify-center py-24 animate-in fade-in duration-700">
                <div className="relative w-24 h-24 mb-8">
                    <div className="absolute inset-0 rounded-full border-4 border-zinc-800"></div>
                    <div className="absolute inset-0 rounded-full border-4 border-purple-500 border-t-transparent animate-spin"></div>
                    <div className="absolute inset-0 rounded-full border-4 border-pink-500 border-t-transparent animate-spin" style={{ animationDirection: 'reverse', animationDuration: '3s' }}></div>
                </div>
                <h3 className="text-2xl font-light text-white mb-2">{loadingStep}</h3>
                <p className="text-zinc-500 text-sm">AI is dreaming up your video...</p>
             </div>
          ) : result ? (
            <VideoResult asset={result} onReset={() => setResult(null)} />
          ) : (
            <InputForm onSubmit={handleGenerate} isLoading={!!loadingStep} />
          )}
        </div>

        {/* Footer */}
        <footer className="mt-32 text-center text-zinc-600 text-sm">
          <p>Powered by Google Gemini 3.0 & Veo. Built for the future of content creation.</p>
        </footer>
      </div>
    </div>
  );
};

export default App;