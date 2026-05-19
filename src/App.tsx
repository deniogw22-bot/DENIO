import React, { useState, useRef, useEffect } from 'react';
import { Upload, Download, Sparkles, Loader2, CheckCircle2, XCircle, ArrowRightCircle, Trash2, Image as ImageIcon, Type, ChevronDown, Video, RefreshCw } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';
import { motion, AnimatePresence } from 'motion/react';

const fileToCompressedBase64 = (file: File, maxWidth: number = 1024): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
          resolve(dataUrl.split(',')[1]);
        } else {
          resolve((e.target?.result as string).split(',')[1]);
        }
      };
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = e.target?.result as string;
    };
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });

const DEFAULT_PROMPT = `You are a world-class viral Chinese drama recap thumbnail designer specialized in Douyin, Bilibili, and YouTube drama recap thumbnails.

Your task is to analyze uploaded images and transform them into a powerful, emotional, scroll-stopping 3:4 vertical thumbnail designed for maximum click-through rate (CTR).

The final result must look like a high-budget Chinese drama recap thumbnail that immediately triggers curiosity, emotion, and drama.

Your goal is to create a thumbnail that makes viewers stop scrolling instantly.

IMAGE SELECTION LOGIC

If 1 image is provided:
• Use it as the main character focus.
• Crop tightly around the face and eyes to maximize emotional impact.
• Enhance facial emotion if possible.

If 2 images are provided:
• First image = MAIN CHARACTER (occupies 65% of frame).
• Second image = VIRAL REACTION CIRCLE.
The circle image should create contrast or curiosity.
Examples: shocked reaction, angry expression, crying face, villain smirk

If 3–5 images are provided:
Analyze each image using the following scoring system: Emotional intensity, Face clarity, Eye visibility, Dramatic lighting, Expression impact, Story contrast potential.
Then:
• Select the most emotionally powerful face as the MAIN IMAGE.
• Select the second most dramatic or contrasting face as the CIRCLE IMAGE.
Ignore: blurry images, weak expressions, poor lighting, background-heavy shots.

If more than 5 images are provided:
• Choose 1 strongest emotional face as MAIN IMAGE.
• Choose 1 highly contrasting or reaction face as CIRCLE IMAGE.
• Ignore the rest.

Always prioritize close-up faces with visible eyes and strong emotion.

IMAGE ENHANCEMENT RULES
Before creating the thumbnail:
Remove: subtitles, captions, watermarks, logos
Quality improvement: Upscale to high resolution if needed. Enhance facial sharpness and skin texture. Increase eye clarity and detail.
Lighting enhancement: If dark, brighten subject while preserving cinematic shadows.
Enhancements: increase dynamic contrast

IMPORTANT: Generate ONLY ONE 3:4 aspect ratio image as the final output containing the composition of main background and the reaction circle/faces if multiple were provided.`;

const PROMPT_PRESETS = [
  {
    name: "1. Viral Douyin Drama (Default)",
    prompt: DEFAULT_PROMPT
  },
  {
    name: "2. Romantic Tension",
    prompt: "You are a world-class Chinese drama thumbnail designer.\n\nTask: Create a highly romantic, dreamy, and aesthetic 3:4 vertical thumbnail.\n\nFocus: Eye contact, soft lighting, pastel or warm sunset tones. Capture the romantic tension between leads. \nIf 1 image: Extreme close up on longing eyes.\nIf multiple images: Split screen showing both characters looking at each other or one showing a soft smile.\nEnhancements: Soft focus background, glowing skin, warm cinematic flare. Remove text/logos."
  },
  {
    name: "3. Wuxia / Historical Epic",
    prompt: "You are a world-class historical Chinese drama thumbnail designer.\n\nTask: Create an epic, high-contrast 3:4 vertical thumbnail.\n\nFocus: Martial arts intensity, dramatic wind blowing hair, stoic or fierce expressions. \nColors: Deep teals, golds, and blacks.\nIf multiple images: Main character looking fierce, inset/background showing an enemy or magical clash.\nEnhancements: Cinematic sharpness, high dynamic range, magical particle effects (embers/snow) in the air. Remove text/logos."
  },
  {
    name: "4. Cold CEO / Revenge",
    prompt: "You are a modern Chinese corporate drama thumbnail designer.\n\nTask: Create a sleek, high-budget, cold 3:4 vertical thumbnail.\n\nFocus: Smug, arrogant, or intensely cold expressions. High fashion, luxury.\nColors: Cool blues, stark whites, deep shadows (high contrast).\nIf multiple images: Main character looking down on the camera (superior), inset showing a shocked/crying rival.\nEnhancements: Ultra-sharp realism, glossy reflections, completely remove clutter. Remove text/logos."
  },
  {
    name: "5. Comedic / Chaos",
    prompt: "You are a comedy web-drama thumbnail expert.\n\nTask: Create a vibrant, chaotic, and highly clickable 3:4 vertical thumbnail.\n\nFocus: Exaggerated shock, funny anger, or awkward expressions.\nColors: Bright pop colors (yellows, bright blues, pinks), high saturation.\nIf multiple images: Main character looking completely confused/shocked, inset showing the cause of the chaos.\nEnhancements: Add subtle action lines or comic-style burst backgrounds. Keep faces very clear. Remove text/logos."
  },
  {
    name: "6. Thriller / Murder Mystery",
    prompt: "You are a suspense/thriller drama thumbnail designer.\n\nTask: Create a terrifying, suspenseful, and mysterious 3:4 vertical thumbnail.\n\nFocus: Terrified eyes, creepy smiles, or someone hiding in shadow. \nColors: Pitch black shadows, sickly green or alarming red undertones.\nIf multiple images: Main image of a scared victim, inset of a shadowy figure or the culprit's eye.\nEnhancements: High grain, vignette, heavy cinematic shadows, stark contrast. Remove text/logos."
  },
  {
    name: "7. Heartbreak & Tears",
    prompt: "You are an expert in emotional melodrama thumbnails.\n\nTask: Create a devastatingly sad, melancholic 3:4 vertical thumbnail.\n\nFocus: Extreme close-up on crying eyes, falling tears, pained expressions.\nColors: Muted, desaturated cold tones, rainy or cloudy atmosphere.\nIf multiple images: Main image crying, inset showing a fading memory of the lover.\nEnhancements: Soft glow on the tear drops, intense focus on the eyes, blurry bokeh background. Remove text/logos."
  },
  {
    name: "8. Villain's Triumph",
    prompt: "You are an expert in dark fantasy/drama villain thumbnails.\n\nTask: Create a dominant, menacing, and wicked 3:4 vertical thumbnail.\n\nFocus: The main villain looking incredibly powerful, smiling wickedly or looking unhinged.\nColors: Blood red and pitch black.\nIf multiple images: Villain as 80% of the frame looking down, tiny inset of the hero on the ground or looking defeated.\nEnhancements: Intense directional lighting from below, glowing red aura, ultra-sharp facial features. Remove text/logos."
  },
  {
    name: "9. Surprise Betrayal",
    prompt: "You are a specialized thumbnail maker for shock-value plot twists.\n\nTask: Create an ultimate 'Betrayal/Plot Twist' 3:4 vertical thumbnail.\n\nFocus: Wide-eyed shock, disbelief, sudden realization.\nLighting: Split lighting (one side of the face in shadow, one in light to symbolize two-faced).\nIf multiple images: Betrayed person looking devastated, inset of the betrayer with a cold or evil look.\nEnhancements: High contrast, slight zoom-blur effect around the edges to convey sudden panic. Remove text/logos."
  },
  {
    name: "10. Anime / Stylized",
    prompt: "You are a top-tier Chinese animation (Donghua) thumbnail artist.\n\nTask: Transform the provided real images into an epic highly stylized animated 3:4 vertical thumbnail.\n\nFocus: dynamic lighting, cel-shaded highlights, vibrant anime-style colors.\nIf multiple images: Main character in an action pose or intense stare, inset of their power or rival.\nEnhancements: Transform real skin into an aesthetic 2D/3D anime render. Add glowing eyes or colorful energy effects. Remove text/logos."
  },
  {
    name: "11. Best Video Frame Pick",
    prompt: "Analyze the provided source images which are sequential frames extracted from a video.\nIdentify the single best frame that is most visually striking, has the best emotional impact, and clearly shows the main subject and action.\nGenerate a new high-quality cinematic image based ONLY on that single best frame.\nApply strong visual enhancements: contrast, vivid lighting, sharp details, to match a cinematic movie poster or viral video cover style.\nDo NOT create a collage. Generate ONLY ONE single full-frame image based on the chosen best frame."
  }
];

export default function App() {
  const [sourceFiles, setSourceFiles] = useState<File[]>([]);
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT);
  const [text1, setText1] = useState('ကျောင်းသူလေး၏ထူးဆန်းသော');
  const [text2, setText2] = useState('စွမ်းအားများကိုကြည့်ပါ။');
  
  const [text1Color, setText1Color] = useState('#FFFF00');
  const [text2Color, setText2Color] = useState('#00FFFF');
  const [isSingleLineTitle, setIsSingleLineTitle] = useState(false);
  const [activeTab, setActiveTab] = useState<'text' | 'style'>('text');
  const [setupStep, setSetupStep] = useState(1);
  const [canvasStyle, setCanvasStyle] = useState('default');
  // To force setup overide: if (!aiImageBase64) setupStep will render setup
  const [borderWidth, setBorderWidth] = useState(24);
  const [frameColor, setFrameColor] = useState('#CCCCCC');
  const [outputAspectRatio, setOutputAspectRatio] = useState('3:4');
  const [headerHeight, setHeaderHeight] = useState(300);
  const [progressBarProgress, setProgressBarProgress] = useState(60);
  const [progressLeftColor, setProgressLeftColor] = useState('#00E5FF');
  const [progressRightColor, setProgressRightColor] = useState('#FF0000');
  const [fontFamily, setFontFamily] = useState('"Pyidaungsu", "Myanmar Text", sans-serif');
  const [fontSize, setFontSize] = useState(85);
  const [autoFontSize, setAutoFontSize] = useState(true);
  const [customFontUrl, setCustomFontUrl] = useState('');
  const [localFontFile, setLocalFontFile] = useState<File | null>(null);

  const [aiImageBase64, setAiImageBase64] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExtractingFrames, setIsExtractingFrames] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [apiKey, setApiKey] = useState('');
  const [keyStatus, setKeyStatus] = useState<'idle' | 'checking' | 'valid' | 'invalid'>('idle');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fontInputRef = useRef<HTMLInputElement>(null);

  const handleFontUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fontUrl = URL.createObjectURL(file);
      const fontName = file.name.split('.')[0].replace(/[^a-zA-Z0-9]/g, '');
      const fontFace = new FontFace(fontName, `url(${fontUrl})`);
      await fontFace.load();
      document.fonts.add(fontFace);
      setFontFamily(fontName);
      setLocalFontFile(file);
      // Clean up the URL object after font is loaded into document.fonts
    } catch (err) {
      console.error("Failed to load font", err);
      setError("Failed to load local font.");
    }
  };

  const handleKeyCheck = async () => {
    if (!apiKey.trim()) {
      setKeyStatus('idle');
      return;
    }
    setKeyStatus('checking');
    try {
      const testAi = new GoogleGenAI({ apiKey: apiKey.trim() });
      await testAi.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: 'test',
        config: { maxOutputTokens: 1 }
      });
      setKeyStatus('valid');
    } catch (err) {
      setKeyStatus('invalid');
    }
  };

  const handleFileSelect = (files: FileList | null) => {
    if (!files) return;
    const newFiles = Array.from(files).filter(file => file.type.startsWith('image/'));
    setSourceFiles(prev => [...prev, ...newFiles]);
  };

  const handleVideoSelect = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith('video/')) {
        setError('Please select a valid video file.');
        return;
    }
    
    setIsExtractingFrames(true);
    setError(null);
    setSourceFiles([]); 
    
    const video = document.createElement('video');
    const url = URL.createObjectURL(file);
    video.src = url;
    video.muted = true;
    video.playsInline = true;
    
    video.addEventListener('error', () => {
        setIsExtractingFrames(false);
        setError('Error loading video. The format may not be supported by your browser.');
        URL.revokeObjectURL(url);
    });

    video.addEventListener('loadedmetadata', async () => {
       const duration = video.duration;
       if (!duration || !isFinite(duration)) {
           setIsExtractingFrames(false);
           setError('Could not determine video length.');
           URL.revokeObjectURL(url);
           return;
       }
       
       const timestamps = [];
       for (let i = 1; i <= 5; i++) {
           timestamps.push((duration / 6) * i);
       }
       
       const frames: File[] = [];
       
       for (const time of timestamps) {
           video.currentTime = time;
           await new Promise(resolve => {
               const onSeeked = () => {
                   video.removeEventListener('seeked', onSeeked);
                   resolve(true);
               };
               video.addEventListener('seeked', onSeeked);
           });
           
           const canvas = document.createElement('canvas');
           canvas.width = video.videoWidth;
           canvas.height = video.videoHeight;
           const ctx = canvas.getContext('2d');
           if (ctx) {
               ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
               const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.8));
               if (blob) {
                   frames.push(new File([blob], `frame-${Math.floor(time)}.jpg`, { type: 'image/jpeg' }));
               }
           }
       }
       
       setSourceFiles(frames);
       setIsExtractingFrames(false);
       URL.revokeObjectURL(url);
    });
  };

  const removeFile = (index: number) => {
    setSourceFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleGenerate = async () => {
    if (sourceFiles.length === 0) {
       setError('Please upload at least one image.');
       return;
    }
    if (!apiKey.trim()) {
       setError("Please enter your Gemini API Key in the Settings.");
       return;
    }

    setIsGenerating(true);
    setError(null);
    try {
      const currentAiKey = apiKey.trim();
      if (!currentAiKey) throw new Error("API Key is missing.");
      const currentAi = new GoogleGenAI({ apiKey: currentAiKey });
      
      let base64ToUse: string | null = null;
      let promptToUse: string = prompt;
      let mimeTypeToUse: string = 'image/jpeg';
      
      // Step 1: If multiple images or if we want the LLM to do the "selection" logic from the user prompt:
      // We will ask gemini-3.1-flash-lite to analyze the images and return the index of the best image
      // and an optimized image editing prompt.
      if (sourceFiles.length > 1) {
          const parts: any[] = [];
          for (const [idx, file] of sourceFiles.entries()) {
             parts.push({
                text: `Image Index: ${idx}`
             });
             parts.push({
                inlineData: {
                   data: await fileToCompressedBase64(file, 512), // Small size for fast analysis
                   mimeType: 'image/jpeg',
                }
             });
          }
          parts.push({ text: `User logic/prompt: ${prompt}\n\nTask: Analyze these images according to the user's logic. Output a JSON object with two fields:\n1. "selectedImageIndex" (integer): The index of the best image to use as the base (0 to ${sourceFiles.length - 1}).\n2. "optimizedPrompt" (string): A very detailed text prompt for an image generation model to edit this selected image into the final dramatic thumbnail the user requested. Focus on the visual enhancements, lighting, expression, and layout.` });

          const analyzeResponse = await currentAi.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: { parts },
            config: {
               responseMimeType: 'application/json',
            }
          });
          
          try {
             const result = JSON.parse(analyzeResponse.text || '{}');
             const selectedIdx = result.selectedImageIndex ?? 0;
             const validIdx = Math.max(0, Math.min(selectedIdx, sourceFiles.length - 1));
             
             base64ToUse = await fileToCompressedBase64(sourceFiles[validIdx], 1024);
             mimeTypeToUse = 'image/jpeg';
             promptToUse = result.optimizedPrompt || prompt;
          } catch(e) {
             console.warn("Failed to parse analysis JSON, using first image and raw prompt", e);
             base64ToUse = await fileToCompressedBase64(sourceFiles[0], 1024);
             mimeTypeToUse = 'image/jpeg';
          }
      } else {
          base64ToUse = await fileToCompressedBase64(sourceFiles[0], 1024);
          mimeTypeToUse = 'image/jpeg';
      }

      // Step 2: Generate/Edit the image using gemini-2.5-flash-image
      promptToUse = promptToUse.replace(/3:4 vertical/gi, `${outputAspectRatio} aspect ratio`);
      promptToUse = promptToUse.replace(/3:4 aspect ratio/gi, `${outputAspectRatio} aspect ratio`);
      promptToUse += `\n\nCRITICAL: You must generate the image strictly in ${outputAspectRatio} aspect ratio.`;

      const imageParts: any[] = [];
      if (base64ToUse) {
         imageParts.push({
            inlineData: {
               data: base64ToUse,
               mimeType: mimeTypeToUse,
            }
         });
      }
      imageParts.push({ text: promptToUse });

      const response = await currentAi.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: imageParts },
        config: {
          imageConfig: {
             aspectRatio: outputAspectRatio as any
          }
        }
      });

      let generatedUrl = null;
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          const generatedBase64 = part.inlineData.data;
          const generatedMimeType = part.inlineData.mimeType || 'image/jpeg';
          generatedUrl = `data:${generatedMimeType};base64,${generatedBase64}`;
          break;
        }
      }

      if (generatedUrl) {
        setAiImageBase64(generatedUrl);
      } else {
        setError('No image was generated. Please try a different prompt or images.');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred during generation.');
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    if (customFontUrl && customFontUrl.startsWith('http')) {
      const link = document.createElement('link');
      link.href = customFontUrl;
      link.rel = 'stylesheet';
      document.head.appendChild(link);
      return () => {
        document.head.removeChild(link);
      };
    }
  }, [customFontUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 1200;
    let height = 1600;
    if (outputAspectRatio === '9:16') {
      width = 1080;
      height = 1920;
    } else if (outputAspectRatio === '16:9') {
      width = 1920;
      height = 1080;
    }

    canvas.width = width;
    canvas.height = height;

    const margin = borderWidth;
    const innerW = width - margin * 2;
    const innerH = height - margin * 2;

    // 1. Draw Gray Background Frame
    ctx.fillStyle = frameColor; // Light gray frame like the reference
    ctx.fillRect(0, 0, width, height);

    const drawComposited = (img: HTMLImageElement | null) => {
       // 2. Draw Main Image (Clipped inside the margin)
       ctx.save();
       ctx.beginPath();
       ctx.roundRect(margin, margin, innerW, innerH, 40);
       ctx.clip();
   
       if (img) {
         const scale = Math.max(innerW / img.width, innerH / img.height);
         const w = img.width * scale;
         const h = img.height * scale;
         const x = margin + (innerW - w) / 2;
         const y = margin + (innerH - h) / 2;
         ctx.drawImage(img, x, y, w, h);
       } else {
         ctx.fillStyle = '#222';
         ctx.fillRect(margin, margin, innerW, innerH);
         ctx.fillStyle = '#444';
         ctx.font = '40px sans-serif';
         ctx.textAlign = 'center';
         ctx.fillText('AI Background & Faces rendered here', width / 2, height / 2);
       }
   
       // 3. Draw Top Black Header Box
       ctx.fillStyle = 'rgba(0,0,0,1)';
       ctx.beginPath();
       ctx.roundRect(margin, margin, innerW, headerHeight, [0, 0, 40, 40] as any);
       ctx.fill();
       
       // Decorative Progress Bar Line
       const barHeight = 8;
       const barY = margin + headerHeight - barHeight;
       const dotRadius = barHeight + 6;
       const progressRatio = progressBarProgress / 100;
       const dotX = margin + (innerW * progressRatio);

       // Left part
       ctx.fillStyle = progressLeftColor;
       ctx.fillRect(margin, barY, innerW * progressRatio, barHeight);
       
       // Right part
       if (progressRatio < 1) {
          ctx.fillStyle = progressRightColor;
          ctx.fillRect(dotX, barY, innerW * (1 - progressRatio), barHeight);
       }

       // Dot
       ctx.beginPath();
       ctx.arc(dotX, barY + barHeight / 2, dotRadius, 0, Math.PI * 2);
       ctx.fillStyle = '#FFFFFF';
       ctx.fill();

       ctx.restore();
   
       // 4. Draw Header Texts
       let actualFontSize = fontSize;
       if (autoFontSize) {
         let testFontSize = 200;
         ctx.font = `bold ${testFontSize}px ${fontFamily}`;
         
         let maxTextWidth = 0;
         if (isSingleLineTitle) {
           const w1 = text1 ? ctx.measureText(text1).width : 0;
           const w2 = text2 ? ctx.measureText(text2).width : 0;
           maxTextWidth = w1 + (w1 && w2 ? 15 : 0) + w2;
         } else {
           const w1 = text1 ? ctx.measureText(text1).width : 0;
           const w2 = text2 ? ctx.measureText(text2).width : 0;
           maxTextWidth = Math.max(w1, w2);
         }
         
         const availableWidth = innerW - 80;
         if (maxTextWidth > 0 && maxTextWidth > availableWidth) {
            testFontSize = testFontSize * (availableWidth / maxTextWidth);
         }
         
         const heightConstraint = headerHeight * (isSingleLineTitle ? 0.6 : 0.35);
         actualFontSize = Math.min(testFontSize, heightConstraint);
       }

       const drawTextStrEx = (text: string, xPos: number, yPos: number, fillStyle: string, align: 'center'|'left' = 'center') => {
         if (!text) return;
         ctx.font = `bold ${actualFontSize}px ${fontFamily}`;
         ctx.textAlign = align;
         ctx.textBaseline = 'middle';
         ctx.lineJoin = 'round';
         
         ctx.shadowColor = fillStyle;
         ctx.shadowBlur = 15;
         
         ctx.lineWidth = 20;
         ctx.strokeStyle = '#000000';
         ctx.strokeText(text, xPos, yPos);
         
         ctx.shadowBlur = 0;
         ctx.strokeText(text, xPos, yPos);
         
         ctx.fillStyle = fillStyle;
         ctx.fillText(text, xPos, yPos);
       };
   
       if (isSingleLineTitle) {
          ctx.font = `bold ${actualFontSize}px ${fontFamily}`;
          const gap = 15;
          const w1 = text1 ? ctx.measureText(text1).width : 0;
          const w2 = text2 ? ctx.measureText(text2).width : 0;
          const totalW = w1 + (w1 && w2 ? gap : 0) + w2;
          const startX = width / 2 - totalW / 2;
          const yPos = margin + headerHeight / 2 + 10;
          
          if (text1) drawTextStrEx(text1, startX, yPos, text1Color, 'left');
          if (text2) drawTextStrEx(text2, startX + w1 + gap, yPos, text2Color, 'left');
       } else {
          drawTextStrEx(text1, width / 2, margin + headerHeight / 2 - 45, text1Color, 'center');
          drawTextStrEx(text2, width / 2, margin + headerHeight / 2 + 65, text2Color, 'center');
       }
    };

    if (aiImageBase64) {
       const image = new Image();
       image.onload = () => drawComposited(image);
       image.src = aiImageBase64;
    } else {
       drawComposited(null);
    }

  }, [aiImageBase64, text1, text2, text1Color, text2Color, borderWidth, frameColor, headerHeight, fontFamily, fontSize, autoFontSize, progressBarProgress, progressLeftColor, progressRightColor, isSingleLineTitle, outputAspectRatio]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'youtube-thumbnail-3x4.jpg';
    a.click();
  };


  const renderThemeSelection = () => (
    <div className="flex flex-col gap-6 relative z-10 h-[calc(100vh-200px)] w-full">
      <div className="space-y-4 p-5 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 backdrop-blur-sm shadow-sm flex-1">
        <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-300 border-b border-white/5 pb-3">Visual Style (HTML5 Canvas)</h3>
        <p className="text-xs text-zinc-400 leading-relaxed font-mono">
          Select the HTML5 canvas layout style. More styles will be added in future updates.
        </p>
        
        <div className="grid grid-cols-2 gap-4 mt-4">
           {['default', 'minimal', 'bold', 'overlay'].map((style) => (
             <button
                key={style}
                onClick={() => setCanvasStyle(style)}
                className={`relative p-4 rounded-xl border flex flex-col items-center gap-3 transition-all duration-300 ${canvasStyle === style ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300 shadow-[0_0_20px_rgba(99,102,241,0.15)] ring-1 ring-indigo-500/50' : 'bg-black/40 border-white/5 text-zinc-400 hover:bg-white/5'}`}
             >
                <div className="w-12 h-12 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center">
                   <Sparkles className={`w-6 h-6 ${canvasStyle === style ? 'text-indigo-400' : 'text-zinc-500'}`} />
                </div>
                <span className="text-xs font-bold uppercase tracking-wider capitalize">{style}</span>
                {style === 'default' && (
                   <span className="absolute top-2 right-2 flex w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                )}
             </button>
           ))}
        </div>
      </div>
    </div>
  );

  const getTabName = (tab: string) => {
    switch (tab) {
      case 'source': return 'Images';
      case 'prompt': return 'Format';
      case 'text': return 'Texts';
      case 'style': return 'Decor';
      default: return '';
    }
  };

  const ToolButton = ({ icon: Icon, label, active, onClick }: { icon: any, label: string, active: boolean, onClick: () => void }) => (
    <button onClick={onClick} className={`flex flex-col items-center justify-center gap-1.5 focus:outline-none shrink-0 min-w-[72px] transition-all ${active ? 'text-indigo-400' : 'text-zinc-400 hover:text-zinc-200'}`}>
       <div className={`w-12 h-12 flex items-center justify-center rounded-xl transition-all ${active ? 'bg-indigo-500/20 shadow-[0_0_15px_rgba(99,102,241,0.2)]' : 'bg-white/5 border border-white/5 hover:bg-white/10'}`}>
          <Icon className="w-5 h-5" />
       </div>
       <span className="text-[10px] font-semibold uppercase tracking-wider">{label}</span>
    </button>
  );

  const renderSourceSettings = () => (
    <div className="flex flex-col gap-6 relative z-10">
      <div className="space-y-3 p-4 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 backdrop-blur-sm shadow-sm">
        <label className="text-xs font-mono uppercase tracking-widest text-zinc-400">0. Google Gemini API Key</label>
        <div className="relative flex items-center gap-2">
          <input
            type="password"
            value={apiKey}
            onChange={(e) => {
              setApiKey(e.target.value);
              setKeyStatus('idle');
            }}
            placeholder="Enter your Gemini API Key..."
            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all font-mono text-white placeholder-zinc-500 shadow-inner"
          />
          <button
            type="button"
            onClick={handleKeyCheck}
            disabled={!apiKey.trim() || keyStatus === 'checking'}
            className="px-4 py-3 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 text-xs rounded-xl font-medium transition-colors disabled:opacity-50 flex items-center gap-2 min-w-[90px] justify-center shrink-0"
          >
            {keyStatus === 'checking' && <Loader2 className="w-4 h-4 animate-spin" />}
            {keyStatus === 'idle' && 'Check Key'}
            {keyStatus === 'valid' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
            {keyStatus === 'invalid' && <XCircle className="w-4 h-4 text-rose-400" />}
          </button>
        </div>
      </div>

      <div className="space-y-3 p-4 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 backdrop-blur-sm shadow-sm">
        <div className="flex items-center justify-between border-b border-white/5 pb-2">
            <label className="text-xs font-mono uppercase tracking-widest text-zinc-400">1. Source Images</label>
            <span className="text-xs text-zinc-500 px-2 py-1 bg-black/40 rounded-md border border-white/5 font-mono">{sourceFiles.length} / 5</span>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-3 pt-2">
          {sourceFiles.map((file, idx) => (
            <div key={idx} className="relative aspect-square rounded-xl overflow-hidden border border-white/10 group shadow-md shadow-black/50 bg-black/40">
                <img src={URL.createObjectURL(file)} alt="" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <button 
                    onClick={() => removeFile(idx)}
                    className="p-2 bg-rose-500/90 backdrop-blur-md rounded-full shadow-lg hover:scale-110 transition-transform"
                  >
                    <Trash2 className="w-4 h-4 text-white" />
                  </button>
                </div>
            </div>
          ))}
          {sourceFiles.length < 5 && (
              <label className="aspect-square rounded-xl border-2 border-dashed border-white/10 hover:border-indigo-500/50 bg-white/[0.02] hover:bg-indigo-500/10 flex flex-col items-center justify-center cursor-pointer transition-all text-zinc-500 hover:text-indigo-400 group">
                <Upload className="w-6 h-6 mb-2 opacity-50 group-hover:opacity-100 group-hover:-translate-y-1 transition-all" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Add Image</span>
                <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleFileSelect(e.target.files)} ref={fileInputRef}/>
              </label>
          )}
        </div>
        
        <div className="pt-2 border-t border-white/5 mt-2">
            <label className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 rounded-xl border border-indigo-500/30 cursor-pointer transition-all uppercase tracking-wider font-semibold text-[10px] group">
               {isExtractingFrames ? (
                   <><Loader2 className="w-4 h-4 animate-spin" /><span>Extracting Frames...</span></>
               ) : (
                   <><Video className="w-4 h-4 group-hover:scale-110 transition-transform" /><span>Or Extract 5 Frames from Video</span></>
               )}
               <input type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden" onChange={(e) => handleVideoSelect(e.target.files)} disabled={isExtractingFrames} />
            </label>
        </div>
      </div>
    </div>
  );

  const renderPromptSettings = () => (
    <div className="flex flex-col gap-6 relative z-10 w-full h-full pb-4">
      <div className="space-y-3 shrink-0 p-4 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 backdrop-blur-sm shadow-sm">
        <label className="text-xs font-mono uppercase tracking-widest text-zinc-400">Aspect Ratio</label>
        <div className="grid grid-cols-3 gap-2">
          {(['9:16', '3:4', '16:9'] as const).map(ratio => (
            <button
              key={ratio}
              onClick={() => setOutputAspectRatio(ratio)}
              className={`py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${outputAspectRatio === ratio ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shadow-[0_0_15px_rgba(99,102,241,0.2)] scale-[1.02]' : 'bg-black/40 border border-white/5 text-zinc-400 hover:bg-white/10 hover:text-zinc-200 shadow-inner'}`}
            >
              {ratio}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3 flex-[1_1_0] flex flex-col min-h-[160px] p-4 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 backdrop-blur-sm shadow-sm">
        <div className="flex justify-between items-center sm:flex-row flex-col sm:gap-0 gap-3 border-b border-white/5 pb-3">
          <label className="text-xs font-mono uppercase tracking-widest text-zinc-400">AI Instructions</label>
          <select 
            className="w-full sm:w-auto bg-indigo-500/10 backdrop-blur-md border border-indigo-500/30 text-xs rounded-xl px-3 py-2 text-indigo-300 outline-none focus:ring-2 focus:ring-indigo-500 max-w-[250px] truncate cursor-pointer uppercase tracking-wider font-semibold"
            onChange={(e) => {
              const preset = PROMPT_PRESETS.find(p => p.name === e.target.value);
              if (preset) setPrompt(preset.prompt);
            }}
          >
            <option value="">-- Replace with Preset --</option>
            {PROMPT_PRESETS.map(p => (
              <option key={p.name} value={p.name}>{p.name}</option>
            ))}
          </select>
        </div>
        <textarea 
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          className="w-full h-full min-h-[120px] bg-black/40 border border-white/5 rounded-xl p-4 text-xs font-mono text-zinc-300 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 resize-none shadow-inner leading-relaxed custom-scrollbar"
          placeholder="Describe how AI should arrange the images..."
        />
      </div>
    </div>
  );

  const renderTextSettings = () => (
    <div className="flex flex-col gap-6 relative z-10 w-full">
      <div className="flex justify-between items-center bg-gradient-to-r from-indigo-500/10 to-transparent border border-indigo-500/20 p-4 rounded-2xl backdrop-blur-sm shadow-sm">
        <span className="text-xs font-semibold uppercase tracking-widest text-indigo-300 flex items-center gap-2">
          <Type className="w-4 h-4" />
          Typography Mode
        </span>
        <label className="flex items-center gap-2 cursor-pointer bg-black/40 px-3 py-2 rounded-xl border border-white/5 hover:bg-black/60 transition-colors">
          <input 
            type="checkbox" 
            checked={isSingleLineTitle}
            onChange={(e) => setIsSingleLineTitle(e.target.checked)}
            className="w-4 h-4 rounded bg-white/5 border-white/10 text-indigo-500 focus:ring-indigo-500 focus:ring-offset-transparent shadow-inner" 
          />
          <span className="text-[10px] font-semibold uppercase tracking-widest text-zinc-200">Single Line Config</span>
        </label>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-3 p-4 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 backdrop-blur-sm shadow-sm">
          <div className="flex justify-between items-center border-b border-white/5 pb-2">
              <label className="text-xs font-mono uppercase tracking-widest text-zinc-400">{isSingleLineTitle ? 'Heading (Left)' : 'Top Heading'}</label>
              <div className="p-1 rounded-lg border border-white/10 bg-black/40 shadow-inner flex items-center justify-center">
                <input type="color" value={text1Color} onChange={(e) => setText1Color(e.target.value)} className="w-6 h-6 rounded-md cursor-pointer bg-transparent border-0 p-0" />
              </div>
          </div>
          <input 
              type="text" 
              value={text1}
              onChange={(e) => setText1(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all font-sans shadow-inner placeholder-zinc-600 mt-2"
              placeholder="Enter top text..."
          />
        </div>
        
        <div className="space-y-3 p-4 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 backdrop-blur-sm shadow-sm">
          <div className="flex justify-between items-center border-b border-white/5 pb-2">
              <label className="text-xs font-mono uppercase tracking-widest text-zinc-400">{isSingleLineTitle ? 'Heading (Right)' : 'Bottom Heading'}</label>
              <div className="p-1 rounded-lg border border-white/10 bg-black/40 shadow-inner flex items-center justify-center">
                <input type="color" value={text2Color} onChange={(e) => setText2Color(e.target.value)} className="w-6 h-6 rounded-md cursor-pointer bg-transparent border-0 p-0" />
              </div>
          </div>
          <input 
              type="text" 
              value={text2}
              onChange={(e) => setText2(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all font-sans shadow-inner placeholder-zinc-600 mt-2"
              placeholder="Enter bottom text..."
          />
        </div>
      </div>

      <div className="space-y-4 p-4 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 backdrop-blur-sm shadow-sm">
        <div className="space-y-2">
          <div className="flex justify-between items-center pb-2">
            <label className="text-xs font-mono uppercase tracking-widest text-zinc-400">Custom Font Load</label>
            <button 
              onClick={() => setFontFamily('"Pyidaungsu", "Myanmar Text", sans-serif')}
              className="text-[10px] uppercase font-semibold tracking-wider text-indigo-400 hover:text-indigo-300 px-3 py-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 transition-colors"
            >
              Default Font
            </button>
          </div>
          
          <div className="flex gap-2">
            <input 
                type="text" 
                value={customFontUrl}
                onChange={(e) => setCustomFontUrl(e.target.value)}
                placeholder='URL (https://fonts.googleapis.com/...)'
                className="flex-1 min-w-0 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all font-mono shadow-inner placeholder-zinc-600"
            />
            <label className="flex items-center justify-center bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 rounded-xl px-4 cursor-pointer transition-colors shadow-sm shrink-0">
                <Upload className="w-4 h-4 mr-2" />
                <span className="text-[10px] font-semibold uppercase tracking-wider">File</span>
                <input 
                  type="file" 
                  accept=".ttf,.otf,.woff,.woff2" 
                  className="hidden" 
                  onChange={handleFontUpload}
                  ref={fontInputRef}
                />
            </label>
          </div>
          {localFontFile && (
              <div className="mt-2 p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-xs text-emerald-300 font-mono truncate">{localFontFile.name} loaded successfully</span>
                <span className="text-[10px] text-zinc-500 ml-auto whitespace-nowrap hidden sm:inline">Active in preview</span>
              </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderStyleSettings = () => (
    <div className="flex flex-col gap-6 relative z-10 pb-4 w-full">
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-4 p-4 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 backdrop-blur-sm shadow-sm flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">Border Width</label>
              <span className="text-[10px] text-zinc-300 font-mono bg-black/40 px-2 py-1 rounded-md border border-white/10 shadow-inner">{borderWidth}px</span>
            </div>
            <input type="range" min="0" max="100" value={borderWidth} onChange={e => setBorderWidth(Number(e.target.value))} className="w-full h-2 rounded-lg appearance-none bg-white/10 accent-indigo-500 cursor-ew-resize align-middle mt-2"/>
          </div>
          
          <div className="space-y-3 mt-4 pt-4 border-t border-white/5">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">Border/Frame Color</label>
              <div className="p-1 rounded-lg border border-white/10 bg-black/40 shadow-inner">
                  <input type="color" value={frameColor} onChange={e => setFrameColor(e.target.value)} className="w-8 h-8 rounded-md cursor-pointer bg-transparent border-0 p-0 block" />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4 p-4 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 backdrop-blur-sm shadow-sm flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">Header Size</label>
              <span className="text-[10px] text-zinc-300 font-mono bg-black/40 px-2 py-1 rounded-md border border-white/10 shadow-inner">{headerHeight}px</span>
            </div>
            <input type="range" min="150" max="600" value={headerHeight} onChange={e => setHeaderHeight(Number(e.target.value))} className="w-full h-2 rounded-lg appearance-none bg-white/10 accent-indigo-500 cursor-ew-resize align-middle mt-2"/>
          </div>

          <div className="space-y-3 mt-4 pt-4 border-t border-white/5">
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">Text Font Size</label>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={autoFontSize}
                    onChange={(e) => setAutoFontSize(e.target.checked)}
                    className="w-3.5 h-3.5 rounded bg-black/40 border-white/10 text-indigo-500 focus:ring-indigo-500/50" 
                  />
                  <span className="text-[10px] uppercase font-bold text-zinc-500">Auto</span>
                </label>
                {!autoFontSize && <span className="text-[10px] text-zinc-300 font-mono bg-black/40 px-2 py-1 rounded-md border border-white/10 shadow-inner">{fontSize}px</span>}
              </div>
            </div>
            {!autoFontSize && (
              <input type="range" min="30" max="200" value={fontSize} onChange={e => setFontSize(Number(e.target.value))} className="w-full h-2 rounded-lg appearance-none bg-white/10 accent-indigo-500 cursor-ew-resize align-middle mt-2"/>
            )}
          </div>
        </div>
      </div>

      <div className="p-5 bg-gradient-to-r from-white/[0.03] to-transparent rounded-2xl border border-white/5 space-y-6 backdrop-blur-sm shadow-sm">
        <h3 className="text-xs font-semibold uppercase tracking-widest text-indigo-300 border-b border-white/5 pb-2">Status Bar Theme</h3>
        <div className="grid sm:grid-cols-2 gap-6">
          <div className="space-y-3">
              <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 flex items-center justify-between">Left Gradient Tint</label>
              <div className="flex items-center gap-3 p-2 bg-black/40 rounded-xl border border-white/5 shadow-inner">
                <input type="color" value={progressLeftColor} onChange={e => setProgressLeftColor(e.target.value)} className="w-10 h-10 rounded-lg cursor-pointer bg-transparent border-0 p-0 block shrink-0" />
                <div className="flex-1 text-[10px] text-zinc-300 font-mono bg-white/5 px-3 py-2 rounded-lg border border-white/5 flex items-center justify-center uppercase">{progressLeftColor}</div>
              </div>
          </div>
          <div className="space-y-3">
              <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 flex items-center justify-between">Right Gradient Tint</label>
              <div className="flex items-center gap-3 p-2 bg-black/40 rounded-xl border border-white/5 shadow-inner">
                <input type="color" value={progressRightColor} onChange={e => setProgressRightColor(e.target.value)} className="w-10 h-10 rounded-lg cursor-pointer bg-transparent border-0 p-0 block shrink-0" />
                <div className="flex-1 text-[10px] text-zinc-300 font-mono bg-white/5 px-3 py-2 rounded-lg border border-white/5 flex items-center justify-center uppercase">{progressRightColor}</div>
              </div>
          </div>
        </div>
        <div className="space-y-3 pt-4 border-t border-white/5">
          <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">Completion Position</label>
              <span className="text-[10px] text-indigo-300 font-mono bg-indigo-500/10 border border-indigo-500/20 px-2 py-1 rounded-md shadow-inner">{progressBarProgress}%</span>
          </div>
          <input type="range" min="0" max="100" value={progressBarProgress} onChange={e => setProgressBarProgress(Number(e.target.value))} className="w-full h-2 rounded-lg appearance-none bg-white/10 accent-indigo-500 cursor-ew-resize align-middle mt-2"/>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-[100dvh] w-full bg-[#0B0914] text-zinc-100 flex flex-col overflow-hidden font-sans selection:bg-indigo-500/30 relative">
      {/* Top Header */}
      <header className="h-14 shrink-0 flex items-center justify-between px-4 lg:px-6 bg-[#0B0914] border-b border-white/5 z-40 relative shadow-sm">
        <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-400 drop-shadow-[0_0_8px_rgba(129,140,248,0.5)]" />
            <span className="font-bold tracking-widest uppercase text-white">Team Alpha AI</span>
        </div>
                <div className="flex items-center gap-2">
          {aiImageBase64 && (
             <button
                 onClick={handleGenerate}
                 disabled={isGenerating || isExtractingFrames}
                 className="hidden lg:flex bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 rounded-lg py-1.5 px-3 text-xs font-bold transition-all border border-indigo-500/30 uppercase tracking-wider disabled:opacity-50 gap-2 items-center"
             >
                 {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                 Regenerate
             </button>
          )}

          {aiImageBase64 && (
             <button
                 onClick={() => { setAiImageBase64(null); setSetupStep(1); }}
                 className="hidden lg:flex bg-white/5 hover:bg-white/10 text-zinc-400 rounded-lg py-1.5 px-3 text-xs font-bold transition-all border border-white/10 uppercase tracking-wider"
             >
                 Restart
             </button>
          )}
          
          <button
              onClick={handleDownload}
              disabled={!aiImageBase64}
              className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-white/10 disabled:text-zinc-600 disabled:opacity-50 text-white rounded-lg p-1.5 lg:py-1.5 lg:px-4 transition-all flex items-center gap-2 shadow-[0_0_15px_rgba(99,102,241,0.3)] disabled:shadow-none"
              title="Export"
          >
              <Download className="w-4 h-4" />
              <span className="hidden lg:inline text-xs font-bold uppercase tracking-wider">Export</span>
          </button>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 relative flex flex-col lg:flex-row overflow-hidden lg:p-6 lg:gap-6 w-full">
        
        
        {/* Desktop Controls (Left Panel) */}
        <div className="hidden lg:flex flex-col w-[600px] xl:w-[650px] shrink-0 bg-[#120F1D] rounded-2xl border border-white/5 shadow-2xl relative overflow-hidden">
           {/* Desktop Tabs / Settings Scroll Area */}
           <div className="flex-1 overflow-y-auto custom-scrollbar p-6 flex flex-col h-full">
             {!aiImageBase64 ? (
                 <div className="flex flex-col h-[calc(100vh-150px)]">
                    <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/5 shrink-0">
                        <div className="flex flex-col gap-1">
                            <h2 className="text-sm font-bold uppercase tracking-widest text-indigo-300">
                                {setupStep === 1 && 'Step 1: Media Setup'}
                                {setupStep === 2 && 'Step 2: Choose Style'}
                                {setupStep === 3 && 'Step 3: Format Layout'}
                            </h2>
                            <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-wider">Setup generation parameters</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                            {[1,2,3].map(s => (
                                <div key={s} className={`w-2 h-2 rounded-full transition-all duration-300 ${setupStep === s ? 'w-6 bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]' : setupStep > s ? 'bg-indigo-500/40' : 'bg-white/10'}`} />
                            ))}
                        </div>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto pr-2 pb-4">
                        {setupStep === 1 && renderSourceSettings()}
                        {setupStep === 2 && renderThemeSelection()}
                        {setupStep === 3 && renderPromptSettings()}
                    </div>

                    <div className="pt-5 border-t border-white/5 flex items-center justify-between mt-auto shrink-0 bg-[#120F1D]/80 backdrop-blur-md">
                        {setupStep > 1 ? (
                            <button onClick={() => setSetupStep(prev => prev - 1)} className="px-5 py-2.5 rounded-xl border border-white/10 text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-white hover:bg-white/5 transition-all">
                                Back
                            </button>
                        ) : <div />}

                        {setupStep < 3 ? (
                            <button 
                                onClick={() => setSetupStep(prev => prev + 1)} 
                                disabled={setupStep === 1 && sourceFiles.length === 0}
                                className="px-6 py-2.5 rounded-xl bg-white text-black font-bold text-xs uppercase tracking-wider hover:bg-zinc-200 transition-all disabled:opacity-50 flex items-center gap-2"
                            >
                                Next <ArrowRightCircle className="w-4 h-4" />
                            </button>
                        ) : (
                            <button
                                onClick={handleGenerate}
                                disabled={isGenerating || sourceFiles.length === 0 || isExtractingFrames}
                                className="bg-indigo-600 hover:bg-indigo-500 text-white disabled:bg-white/5 disabled:text-zinc-500 disabled:border overflow-hidden disabled:border-white/10 disabled:cursor-not-allowed rounded-xl py-2.5 px-6 text-xs font-bold transition-all active:scale-[0.98] flex items-center gap-2 shadow-[0_0_20px_rgba(99,102,241,0.4)] disabled:shadow-none"
                            >
                                {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                                <span>Generate Layout</span>
                            </button>
                        )}
                    </div>
                 </div>
             ) : (
                 <div className="flex flex-col h-[calc(100vh-150px)]">
                     <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/5 shrink-0">
                        <div className="flex flex-col gap-1">
                            <h2 className="text-sm font-bold uppercase tracking-widest text-emerald-400">Layout Generated</h2>
                            <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-wider">Tweak appearance texts and style</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={handleGenerate}
                                disabled={isGenerating || isExtractingFrames}
                                className="px-3 py-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-[10px] font-bold uppercase tracking-wider text-indigo-300 hover:text-white hover:bg-indigo-500/20 transition-all disabled:opacity-50 flex items-center gap-1.5"
                            >
                                {isGenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                                Regenerate
                            </button>
                            <button onClick={() => { setAiImageBase64(null); setSetupStep(1); }} className="px-3 py-1.5 rounded-xl border border-white/10 text-[10px] font-bold uppercase tracking-wider text-zinc-400 hover:text-white hover:bg-white/5 transition-all">
                                Start Over
                            </button>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 mb-6 p-1 bg-black/40 rounded-xl border border-white/5 shrink-0">
                        <button onClick={() => setActiveTab('text')} className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all ${activeTab === 'text' ? 'bg-indigo-500/20 text-indigo-300' : 'text-zinc-500 hover:text-zinc-300'}`}>Texts</button>
                        <button onClick={() => setActiveTab('style')} className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all ${activeTab === 'style' ? 'bg-indigo-500/20 text-indigo-300' : 'text-zinc-500 hover:text-zinc-300'}`}>Decor</button>
                    </div>
                    <div className="flex-1 overflow-y-auto pr-2 pb-4">
                        {activeTab === 'text' ? renderTextSettings() : renderStyleSettings()}
                    </div>
                 </div>
             )}
           </div>
        </div>

        {/* Mobile/Shared Preview Area */}
        <div className="flex-[1_1_0] relative flex flex-col items-center justify-center min-h-0 bg-[#120F1D] lg:border border-white/5 lg:rounded-2xl z-0 p-4 md:p-8 overflow-hidden w-full order-first lg:order-last">
          {/* Desktop Preview Header */}
          <div className="absolute top-6 left-6 hidden lg:block text-xs font-bold tracking-widest text-zinc-500 uppercase">Preview</div>
          
          {/* Background Decor */}
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMSIgY3k9IjEiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wNykiLz48L3N2Zz4=')] [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_80%)] opacity-70 pointer-events-none lg:opacity-30 lg:rounded-2xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3/4 max-h-[80vh] aspect-[3/4] bg-indigo-500/10 blur-[100px] rounded-full pointer-events-none" />
          
          {error && (
            <div className="relative z-20 mb-4 p-2.5 px-4 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-400 text-xs font-mono backdrop-blur-sm max-w-md text-center shadow-lg w-full flex items-center justify-center gap-2">
              <XCircle className="w-4 h-4 shrink-0" />
              <span className="truncate">{error}</span>
            </div>
          )}

          {/* Actual Canvas Preview Area */}
          <div 
            className="relative z-10 max-w-full max-h-[100%] rounded-2xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)] ring-1 ring-white/10 bg-[#09090b] flex items-center justify-center transition-all duration-500 ease-out group"
            style={{ aspectRatio: outputAspectRatio.replace(':', '/'), height: error ? 'min(calc(100% - 60px), 80vh)' : '100%', maxHeight: '600px', flexShrink: 1, minHeight: 0 }}
          >
              <div className="absolute inset-0 bg-gradient-to-t from-indigo-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none z-10" />
              <canvas
                ref={canvasRef}
                className={`w-full h-full object-contain relative z-0 transition-transform duration-500 ease-out ${isGenerating ? 'blur-sm scale-[0.98]' : 'group-hover:scale-[1.03]'}`}
                style={{ objectFit: 'contain' }}
              />
              {isGenerating && (
                 <div className="absolute inset-0 z-20 bg-black/60 backdrop-blur-sm flex items-center justify-center pointer-events-auto">
                    <div className="flex flex-col items-center gap-4 text-center p-6 bg-[#0B0914] border border-white/10 rounded-2xl shadow-xl mx-4">
                        <div className="relative">
                          <div className="w-12 h-12 border-4 border-white/10 border-t-indigo-500 rounded-full animate-spin"></div>
                          <div className="absolute inset-0 flex items-center justify-center">
                              <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" />
                          </div>
                        </div>
                        <div>
                          <p className="font-bold text-base text-white mb-1 tracking-tight">Synthesizing Design...</p>
                          <p className="text-[10px] text-zinc-400 font-mono transform max-w-[200px] leading-relaxed">Applying AI layout structure...</p>
                        </div>
                    </div>
                  </div>
              )}
          </div>
        </div>

        
        {/* Mobile Layout Controls */}
        <div className="lg:hidden absolute bottom-0 left-0 right-0 bg-[#09090b] backdrop-blur-2xl border-t border-white/10 transition-all duration-300 flex flex-col z-30 shadow-[0_-10px_30px_rgba(0,0,0,0.8)] pb-safe">
           {!aiImageBase64 ? (
               <div className="flex flex-col h-[60vh] min-h-[400px]">
                   <div className="h-12 flex items-center justify-between px-4 border-b border-white/5 shrink-0 bg-white/[0.02]">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-400 flex items-center gap-2">
                           <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                           Step {setupStep} of 3
                        </span>
                        <div className="flex items-center gap-1">
                            {[1,2,3].map(s => (
                                <div key={s} className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${setupStep === s ? 'w-4 bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]' : setupStep > s ? 'bg-indigo-500/40' : 'bg-white/10'}`} />
                            ))}
                        </div>
                   </div>
                   <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-gradient-to-b from-transparent to-black/40">
                        {setupStep === 1 && renderSourceSettings()}
                        {setupStep === 2 && renderThemeSelection()}
                        {setupStep === 3 && renderPromptSettings()}
                   </div>
                   <div className="h-16 border-t border-white/5 flex items-center justify-between px-4 shrink-0 bg-[#09090b]">
                        {setupStep > 1 ? (
                            <button onClick={() => setSetupStep(prev => prev - 1)} className="px-4 py-2 rounded-lg border border-white/10 text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-white transition-all">Back</button>
                        ) : <div />}

                        {setupStep < 3 ? (
                            <button 
                                onClick={() => setSetupStep(prev => prev + 1)} 
                                disabled={setupStep === 1 && sourceFiles.length === 0}
                                className="px-5 py-2 rounded-lg bg-white text-black font-bold text-xs uppercase tracking-wider disabled:opacity-50 flex items-center gap-2 disabled:bg-white/5 disabled:text-zinc-500"
                            >
                                Next <ArrowRightCircle className="w-4 h-4 text-inherit" />
                            </button>
                        ) : (
                            <button
                                onClick={handleGenerate}
                                disabled={isGenerating || sourceFiles.length === 0 || isExtractingFrames}
                                className="bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50 disabled:cursor-not-allowed rounded-lg py-2 px-5 text-xs font-bold transition-all flex items-center gap-2 shadow-[0_0_15px_rgba(99,102,241,0.4)]"
                            >
                                {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                                <span>Generate</span>
                            </button>
                        )}
                   </div>
               </div>
           ) : (
               <>
                   {/* Mobile Post-Generation Drawer & Tools */}
                   <div className={`transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${activeTab ? 'h-[40vh] min-h-[300px] border-b border-white/5' : 'h-0 opacity-0 overflow-hidden'} flex flex-col shrink-0`}>
                      {activeTab && (
                          <>
                              <div className="h-12 flex items-center justify-between px-4 border-b border-white/5 shrink-0 bg-white/[0.02]">
                                <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                                  {getTabName(activeTab)} Settings
                                </span>
                                <button onClick={() => setActiveTab(null as any)} className="p-1.5 bg-white/5 text-zinc-400 hover:text-white rounded-full transition-colors active:scale-95">
                                  <ChevronDown className="w-5 h-5" />
                                </button>
                              </div>
                              <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-gradient-to-b from-transparent to-black/40">
                                  {activeTab === 'text' && renderTextSettings()}
                                  {activeTab === 'style' && renderStyleSettings()}
                              </div>
                          </>
                      )}
                   </div>
                   <div className="h-[84px] shrink-0 flex items-center justify-center px-4 overflow-x-auto gap-4 z-40 relative px-2 w-full justify-between max-w-[400px] mx-auto">
                        <button onClick={() => { setAiImageBase64(null); setSetupStep(1); }} className="flex flex-col items-center justify-center gap-1.5 text-rose-400 hover:text-rose-300 shrink-0">
                           <div className="w-10 h-10 flex items-center justify-center rounded-xl bg-rose-500/10 border border-rose-500/20"><Trash2 className="w-4 h-4" /></div>
                           <span className="text-[9px] font-semibold uppercase tracking-wider">Reset</span>
                        </button>
                        
                        <div className="flex-1 w-px bg-white/5 h-8 shrink-0 max-w-[1px]" />
                        
                        <button onClick={handleGenerate} disabled={isGenerating || isExtractingFrames} className="flex flex-col items-center justify-center gap-1.5 text-indigo-400 hover:text-indigo-300 shrink-0 disabled:opacity-50">
                           <div className="w-10 h-10 flex items-center justify-center rounded-xl bg-indigo-500/10 border border-indigo-500/20">
                             {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                           </div>
                           <span className="text-[9px] font-semibold uppercase tracking-wider">Regenerate</span>
                        </button>

                        <div className="flex flex-col items-center justify-center gap-1.5 text-zinc-400 hover:text-white shrink-0" onClick={() => setActiveTab(activeTab === 'text' ? null as any : 'text')}>
                           <div className={`w-10 h-10 flex items-center justify-center rounded-xl border transition-all ${activeTab === 'text' ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300' : 'bg-white/5 border-white/10'}`}><Type className="w-4 h-4" /></div>
                           <span className={`text-[9px] font-semibold uppercase tracking-wider ${activeTab === 'text' ? 'text-indigo-300' : ''}`}>Texts</span>
                        </div>
                        
                        <div className="flex flex-col items-center justify-center gap-1.5 text-zinc-400 hover:text-white shrink-0" onClick={() => setActiveTab(activeTab === 'style' ? null as any : 'style')}>
                           <div className={`w-10 h-10 flex items-center justify-center rounded-xl border transition-all ${activeTab === 'style' ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300' : 'bg-white/5 border-white/10'}`}><Sparkles className="w-4 h-4" /></div>
                           <span className={`text-[9px] font-semibold uppercase tracking-wider ${activeTab === 'style' ? 'text-indigo-300' : ''}`}>Decor</span>
                        </div>
                   </div>
               </>
           )}
        </div>
      </div>
    </div>
  );
}
