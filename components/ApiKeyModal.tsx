import React, { useEffect, useState } from 'react';
import { Key, ExternalLink, AlertCircle } from 'lucide-react';

interface ApiKeyModalProps {
  onVerified: () => void;
}

const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ onVerified }) => {
  const [isOpen, setIsOpen] = useState(true);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkKey = async () => {
    if (!window.aistudio) return;
    try {
      const hasKey = await window.aistudio.hasSelectedApiKey();
      if (hasKey) {
        setIsOpen(false);
        onVerified();
      }
    } catch (e) {
      console.error("Error checking API key", e);
    }
  };

  useEffect(() => {
    checkKey();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectKey = async () => {
    setError(null);
    setChecking(true);
    try {
      if (window.aistudio) {
        await window.aistudio.openSelectKey();
        // Assuming success if no error thrown, immediately check
        await checkKey();
      } else {
        setError("AI Studio environment not detected.");
      }
    } catch (e: any) {
      if (e.message?.includes("Requested entity was not found")) {
         setError("Key selection failed or expired. Please try again.");
         // Reset key state if needed, though openSelectKey handles UI
      } else {
         setError("An error occurred while selecting the key.");
      }
    } finally {
      setChecking(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-md w-full p-8 shadow-2xl relative overflow-hidden">
        {/* Decorative gradient */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500"></div>
        
        <div className="flex flex-col items-center text-center">
          <div className="h-16 w-16 bg-zinc-800 rounded-full flex items-center justify-center mb-6 text-purple-400">
            <Key size={32} />
          </div>
          
          <h2 className="text-2xl font-bold text-white mb-3">Production Access Required</h2>
          <p className="text-zinc-400 mb-6 text-sm leading-relaxed">
            To generate high-quality video with Google Veo, you must connect a valid API key from a paid Google Cloud Project.
          </p>

          {error && (
            <div className="w-full bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg text-sm mb-6 flex items-center gap-2">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          <button 
            onClick={handleSelectKey}
            disabled={checking}
            className="w-full py-3.5 px-6 bg-white hover:bg-zinc-200 text-black font-semibold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-purple-900/20"
          >
            {checking ? 'Verifying...' : 'Connect API Key'}
          </button>

          <a 
            href="https://ai.google.dev/gemini-api/docs/billing" 
            target="_blank" 
            rel="noreferrer"
            className="mt-6 text-xs text-zinc-500 hover:text-zinc-300 flex items-center gap-1 transition-colors"
          >
            View billing documentation <ExternalLink size={12} />
          </a>
        </div>
      </div>
    </div>
  );
};

export default ApiKeyModal;