import React, { useState, useRef } from 'react';
import { VideoGenerationRequest, AspectRatio, VideoStyle } from '../types';
import { Sparkles, Upload, Monitor, Type, Clock, Image as ImageIcon, RectangleHorizontal, RectangleVertical, Square, X } from 'lucide-react';

interface InputFormProps {
  onSubmit: (data: VideoGenerationRequest) => void;
  isLoading: boolean;
}

const InputForm: React.FC<InputFormProps> = ({ onSubmit, isLoading }) => {
  const [goal, setGoal] = useState('');
  const [prompt, setPrompt] = useState('');
  const [website, setWebsite] = useState('');
  const [style, setStyle] = useState<VideoStyle>(VideoStyle.CINEMATIC);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(AspectRatio.LANDSCAPE);
  const [duration, setDuration] = useState<'10s' | '15s'>('10s');
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      const remainingSlots = 3 - imagePreviews.length;
      
      if (remainingSlots <= 0) return;

      const filesToProcess = files.slice(0, remainingSlots);
      
      filesToProcess.forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (reader.result) {
            setImagePreviews(prev => [...prev, reader.result as string]);
          }
        };
        reader.readAsDataURL(file);
      });
      
      // Reset input so same file can be selected again if needed
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const removeImage = (index: number) => {
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      userGoal: goal,
      prompt,
      websiteUrl: website,
      style,
      aspectRatio,
      durationPreference: duration,
      referenceImages: imagePreviews
    });
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Main Input Section */}
      <div className="space-y-6">
        <div>
            <label className="block text-sm font-medium text-zinc-400 mb-2 flex items-center gap-2">
                <Sparkles size={16} className="text-purple-400"/> What is the goal of this video?
            </label>
            <input 
                type="text" 
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="e.g., Promote my new coffee shop opening"
                className="w-full bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-3.5 text-white focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 outline-none transition-all placeholder:text-zinc-600"
                required
            />
        </div>

        <div>
            <label className="block text-sm font-medium text-zinc-400 mb-2 flex items-center gap-2">
                <Type size={16} className="text-blue-400"/> Additional details or visual ideas
            </label>
            <textarea 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe the vibe, specific shots, or script ideas..."
                className="w-full bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-3.5 text-white h-24 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none transition-all placeholder:text-zinc-600 resize-none"
            />
        </div>

        <div>
            <label className="block text-sm font-medium text-zinc-400 mb-2 flex items-center gap-2">
                <Monitor size={16} className="text-emerald-400"/> Website or Product URL (Optional)
            </label>
            <input 
                type="url" 
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://myshop.com"
                className="w-full bg-zinc-900/50 border border-zinc-800 rounded-xl px-4 py-3.5 text-white focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 outline-none transition-all placeholder:text-zinc-600"
            />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
         {/* Media Upload */}
         <div className="bg-zinc-900/30 border border-zinc-800 rounded-2xl p-4 hover:border-zinc-700 transition-colors">
            <div className="flex items-center justify-between mb-3">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-2">
                    <ImageIcon size={14} /> Reference Images ({imagePreviews.length}/3)
                </label>
                {imagePreviews.length > 0 && (
                     <button 
                        type="button" 
                        onClick={() => setImagePreviews([])}
                        className="text-xs text-red-400 hover:text-red-300"
                     >
                        Clear All
                     </button>
                )}
            </div>
            
            {imagePreviews.length < 3 && (
                <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="cursor-pointer h-24 border-2 border-dashed border-zinc-800 hover:border-zinc-600 hover:bg-zinc-800/50 rounded-xl flex flex-col items-center justify-center gap-2 transition-all mb-3"
                >
                    <Upload size={20} className="text-zinc-400" />
                    <span className="text-xs text-zinc-500">Add Images</span>
                    <input 
                        ref={fileInputRef}
                        type="file" 
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={handleImageUpload}
                    />
                </div>
            )}

            {/* Thumbnails Grid */}
            {imagePreviews.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                    {imagePreviews.map((src, index) => (
                        <div key={index} className="relative aspect-square group">
                            <img src={src} alt={`Reference ${index + 1}`} className="w-full h-full object-cover rounded-lg border border-zinc-700" />
                            <button
                                type="button"
                                onClick={() => removeImage(index)}
                                className="absolute -top-1 -right-1 bg-zinc-900 rounded-full p-0.5 border border-zinc-700 text-zinc-400 hover:text-red-400 transition-colors"
                            >
                                <X size={12} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
         </div>

         {/* Settings */}
         <div className="space-y-4">
            <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-2">Aspect Ratio</label>
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={() => setAspectRatio(AspectRatio.LANDSCAPE)}
                        className={`flex-1 py-2 px-2 rounded-lg text-sm font-medium transition-all border flex flex-col items-center gap-1 ${aspectRatio === AspectRatio.LANDSCAPE ? 'bg-white text-black border-white' : 'bg-transparent text-zinc-400 border-zinc-800 hover:border-zinc-600'}`}
                        title="Landscape 16:9"
                    >
                        <RectangleHorizontal size={18} />
                        <span className="text-[10px]">16:9</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setAspectRatio(AspectRatio.PORTRAIT)}
                        className={`flex-1 py-2 px-2 rounded-lg text-sm font-medium transition-all border flex flex-col items-center gap-1 ${aspectRatio === AspectRatio.PORTRAIT ? 'bg-white text-black border-white' : 'bg-transparent text-zinc-400 border-zinc-800 hover:border-zinc-600'}`}
                        title="Portrait 9:16"
                    >
                        <RectangleVertical size={18} />
                        <span className="text-[10px]">9:16</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setAspectRatio(AspectRatio.SQUARE)}
                        className={`flex-1 py-2 px-2 rounded-lg text-sm font-medium transition-all border flex flex-col items-center gap-1 ${aspectRatio === AspectRatio.SQUARE ? 'bg-white text-black border-white' : 'bg-transparent text-zinc-400 border-zinc-800 hover:border-zinc-600'}`}
                        title="Square 1:1"
                    >
                        <Square size={18} />
                        <span className="text-[10px]">1:1</span>
                    </button>
                </div>
            </div>

            <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-2 flex items-center gap-2"><Clock size={12}/> Length</label>
                <div className="flex gap-2">
                     <button
                        type="button"
                        onClick={() => setDuration('10s')}
                        className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all border ${duration === '10s' ? 'bg-white text-black border-white' : 'bg-transparent text-zinc-400 border-zinc-800 hover:border-zinc-600'}`}
                    >
                        10s
                    </button>
                     <button
                        type="button"
                        onClick={() => setDuration('15s')}
                        className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all border ${duration === '15s' ? 'bg-white text-black border-white' : 'bg-transparent text-zinc-400 border-zinc-800 hover:border-zinc-600'}`}
                    >
                        15s
                    </button>
                </div>
            </div>
         </div>
      </div>

      <button
        type="submit"
        disabled={isLoading || !goal}
        className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-3 transition-all transform hover:scale-[1.02] active:scale-[0.98] ${isLoading ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed' : 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-900/20 hover:shadow-purple-700/30'}`}
      >
        {isLoading ? (
            <>
                <div className="h-5 w-5 border-2 border-zinc-500 border-t-transparent rounded-full animate-spin" />
                Producing...
            </>
        ) : (
            <>
                <Sparkles className="fill-current" size={20} /> Generate Video
            </>
        )}
      </button>
    </form>
  );
};

export default InputForm;