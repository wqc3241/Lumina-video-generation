import React, { useRef, useState, useEffect } from 'react';
import { GeneratedAsset, AspectRatio } from '../types';
import { Play, Pause, Download, Volume2, VolumeX } from 'lucide-react';

interface VideoResultProps {
  asset: GeneratedAsset;
  onReset: () => void;
}

const VideoResult: React.FC<VideoResultProps> = ({ asset, onReset }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const togglePlay = () => {
    if (videoRef.current && audioRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        audioRef.current.pause();
      } else {
        videoRef.current.play();
        // Reset audio to start if it finished
        if (audioRef.current.ended) {
            audioRef.current.currentTime = 0;
        }
        audioRef.current.play().catch(e => console.warn("Audio play failed (interaction needed):", e));
      }
      setIsPlaying(!isPlaying);
    }
  };

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  useEffect(() => {
    const vid = videoRef.current;
    const aud = audioRef.current;

    const handleVideoEnd = () => {
       if (vid) vid.play(); 
    };
    
    const handleAudioEnd = () => {
       setIsPlaying(false);
       if (vid) vid.pause();
    };

    if (vid) {
        vid.addEventListener('ended', handleVideoEnd);
    }
    if (aud) {
        aud.addEventListener('ended', handleAudioEnd);
    }

    return () => {
        if (vid) vid.removeEventListener('ended', handleVideoEnd);
        if (aud) aud.removeEventListener('ended', handleAudioEnd);
    };
  }, []);

  if (!asset.videoUrl) return null;

  // Determine aspect ratio class
  let aspectRatioClass = 'aspect-video'; // Default 16:9
  let objectFitClass = 'object-contain';
  
  if (asset.requestedAspectRatio === AspectRatio.PORTRAIT) {
      aspectRatioClass = 'aspect-[9/16] max-w-[400px]';
  } else if (asset.requestedAspectRatio === AspectRatio.SQUARE) {
      aspectRatioClass = 'aspect-square max-w-[500px]';
      // Important: Cover ensures we crop the underlying 9:16 video to 1:1
      objectFitClass = 'object-cover'; 
  }

  return (
    <div className="w-full max-w-5xl mx-auto animate-in fade-in duration-700">
      <div className="bg-zinc-900/50 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col lg:flex-row">
            
            {/* Video Player Area */}
            <div className="lg:flex-1 bg-black flex items-center justify-center p-4">
                <div className={`relative ${aspectRatioClass} w-full group overflow-hidden rounded-xl shadow-xl`}>
                    <video 
                        ref={videoRef}
                        src={asset.videoUrl}
                        className={`h-full w-full ${objectFitClass}`}
                        playsInline
                        loop={true}
                    />
                    {asset.audioUrl && (
                        <audio ref={audioRef} src={asset.audioUrl} />
                    )}
                    
                    {/* Custom Controls Overlay */}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <button 
                            onClick={togglePlay}
                            className="h-16 w-16 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center hover:bg-white/30 transition-all transform hover:scale-105"
                        >
                            {isPlaying ? <Pause className="text-white fill-current" /> : <Play className="text-white fill-current ml-1" />}
                        </button>
                    </div>

                    <div className="absolute bottom-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <button onClick={toggleMute} className="p-2 bg-black/50 rounded-full text-white hover:bg-black/70">
                            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                        </button>
                    </div>
                </div>
            </div>

            {/* Details Panel */}
            <div className="w-full lg:w-96 p-8 flex flex-col border-t lg:border-t-0 lg:border-l border-zinc-800 bg-zinc-900/80 backdrop-blur-xl">
                <h3 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400 mb-4">
                    Production Ready
                </h3>

                <div className="space-y-6 flex-grow">
                    <div>
                        <h4 className="text-xs uppercase tracking-wider text-zinc-500 font-semibold mb-2">Visual Prompt</h4>
                        <p className="text-zinc-300 text-sm leading-relaxed italic border-l-2 border-purple-500 pl-3">
                            "{asset.script.visualPrompt}"
                        </p>
                    </div>
                    
                    <div>
                        <h4 className="text-xs uppercase tracking-wider text-zinc-500 font-semibold mb-2">Voiceover Script</h4>
                        <p className="text-zinc-300 text-sm leading-relaxed border-l-2 border-pink-500 pl-3">
                            "{asset.script.voiceover}"
                        </p>
                    </div>
                </div>

                <div className="mt-8 pt-6 border-t border-zinc-800 flex flex-col gap-3">
                    <a 
                        href={asset.videoUrl} 
                        download="lumina-video.mp4"
                        className="w-full py-3 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl flex items-center justify-center gap-2 text-sm font-medium transition-colors"
                    >
                        <Download size={16} /> Download Video
                    </a>
                    <button 
                        onClick={onReset}
                        className="w-full py-3 text-zinc-400 hover:text-white text-sm font-medium transition-colors"
                    >
                        Create New Video
                    </button>
                </div>
            </div>
      </div>
    </div>
  );
};

export default VideoResult;