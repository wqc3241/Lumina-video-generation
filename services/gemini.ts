import { GoogleGenAI, Type, Modality, GenerateContentResponse, VideoGenerationReferenceType } from "@google/genai";
import { ScriptResponse, VideoGenerationRequest, AspectRatio } from "../types";
import { decodeBase64, pcmToWavBlob } from "./audioUtils";

// Helper to handle 429 errors with exponential backoff
async function retry<T>(fn: () => Promise<T>, retries = 5, delay = 4000): Promise<T> {
  try {
    return await fn();
  } catch (error: any) {
    const msg = error?.message || JSON.stringify(error);
    const isQuotaError = 
      error?.status === 429 || 
      error?.code === 429 || 
      msg.includes('429') || 
      msg.toLowerCase().includes('exhausted') ||
      msg.toLowerCase().includes('quota') ||
      msg.includes('RESOURCE_EXHAUSTED');

    if (isQuotaError && retries > 0) {
      console.warn(`Quota/Rate limit hit. Retrying in ${delay}ms... (${retries} retries left)`);
      await new Promise(resolve => setTimeout(resolve, delay));
      return retry(fn, retries - 1, delay * 1.5);
    }
    throw error;
  }
}

const getClient = () => {
    // Always create a new client to ensure fresh API key if user switched it via window.aistudio
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const generateScript = async (request: VideoGenerationRequest): Promise<ScriptResponse> => {
  const ai = getClient();
  
  const durationText = request.durationPreference === '15s' ? 'approx 15 seconds' : 'approx 10 seconds';
  
  let compositionNote = "";
  
  // Logic for handling aspect ratio mismatches due to model constraints
  const hasMultipleImages = request.referenceImages.length > 1;
  
  if (request.aspectRatio === AspectRatio.SQUARE) {
    compositionNote += "IMPORTANT: Keep the main subject and action centered in the frame to allow for a 1:1 square crop from a video. ";
  }
  
  if (hasMultipleImages && request.aspectRatio !== AspectRatio.LANDSCAPE) {
    // Multiple images force 16:9 generation, so we need to ensure the content is center-safe for cropping
    compositionNote += "IMPORTANT: The video will be generated in 16:9 landscape but cropped to vertical/square. Ensure all key action happens in the absolute center of the frame. ";
  }

  const prompt = `
    You are an expert video producer and director.
    Goal: Create a video production plan based on the user's request.
    User Goal: ${request.userGoal}
    Specific Ideas: ${request.prompt}
    Style: ${request.style}
    Target Website/Brand: ${request.websiteUrl || 'N/A'}
    Duration: ${durationText}
    Input Images: ${request.referenceImages.length} provided.

    Output a JSON object with two fields:
    1. "visualPrompt": A highly detailed, cinematic visual description optimized for a video generation AI (Google Veo). Focus on lighting, camera movement, subject action, and texture. ${compositionNote} Max 300 characters.
    2. "voiceoverText": A compelling voiceover script that matches the visual. Keep it concise to fit the duration (${durationText}).
  `;

  // Updated to use gemini-3-pro-preview for higher quality script generation
  const response = await retry<GenerateContentResponse>(() => ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          visualPrompt: { type: Type.STRING },
          voiceoverText: { type: Type.STRING },
        },
        required: ["visualPrompt", "voiceoverText"],
      },
    },
  }));

  if (response.text) {
    return JSON.parse(response.text) as ScriptResponse;
  }
  throw new Error("Failed to generate script");
};

export const generateVideo = async (
  visualPrompt: string,
  aspectRatio: AspectRatio,
  referenceImagesBase64: string[] = []
): Promise<string> => {
  const ai = getClient();

  let model = 'veo-3.1-fast-generate-preview'; 
  let config: any = {
    numberOfVideos: 1,
    resolution: '1080p',
    aspectRatio: aspectRatio === AspectRatio.SQUARE ? '9:16' : aspectRatio,
  };
  let requestPayload: any = { prompt: visualPrompt };

  // Handle Multiple Images (Requires specific model and config)
  if (referenceImagesBase64.length > 1) {
    model = 'veo-3.1-generate-preview';
    
    // Veo 3.1 Generate Preview strictly requires 16:9 and 720p for multi-image input
    config = {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio: '16:9', 
      referenceImages: referenceImagesBase64.map(b64 => ({
        image: {
           imageBytes: b64.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, ''),
           mimeType: 'image/png', // Assuming png/jpeg compatible
        },
        referenceType: VideoGenerationReferenceType.ASSET,
      }))
    };
    
    requestPayload = {
      model,
      prompt: visualPrompt,
      config
    };

  } else if (referenceImagesBase64.length === 1) {
    // Single Image case (Use Fast model)
    const cleanBase64 = referenceImagesBase64[0].replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, '');
    requestPayload = {
      model,
      prompt: visualPrompt,
      image: {
        imageBytes: cleanBase64,
        mimeType: 'image/png',
      },
      config,
    };
  } else {
    // No Image case
    requestPayload = {
      model,
      prompt: visualPrompt,
      config,
    };
  }

  let operation;

  // Retry the initial generation request
  await retry(async () => {
    operation = await ai.models.generateVideos(requestPayload);
  });

  if (!operation) throw new Error("Failed to start video generation");

  // Polling loop
  while (!operation.done) {
    await new Promise((resolve) => setTimeout(resolve, 10000)); // Poll every 10s
    
    // Retry the status check specifically to avoid 429s during polling
    operation = await retry(() => ai.operations.getVideosOperation({ operation: operation! }));
  }

  if (operation.error) {
    throw new Error(`Video generation failed: ${operation.error.message}`);
  }

  const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!videoUri) throw new Error("No video URI returned");

  // Fetch the actual video bytes
  const fetchResponse = await fetch(`${videoUri}&key=${process.env.API_KEY}`);
  if (!fetchResponse.ok) throw new Error("Failed to download video file");
  
  const videoBlob = await fetchResponse.blob();
  return URL.createObjectURL(videoBlob);
};

export const generateVoiceover = async (text: string): Promise<string> => {
  const ai = getClient();

  const response = await retry<GenerateContentResponse>(() => ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Fenrir' }, // Deep, cinematic voice
        },
      },
    },
  }));

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("No audio generated");

  const pcmData = decodeBase64(base64Audio);
  const wavBlob = await pcmToWavBlob(pcmData, 24000);
  return URL.createObjectURL(wavBlob);
};
