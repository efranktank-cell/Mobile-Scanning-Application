import React, { useState, useEffect, useRef } from 'react';
import { EditorStep, ProjectionAssets, LoadingState, AISuggestion, SelectionTool, Point, TransformStyle, MediaType, EffectType } from '../types';
import * as geminiService from '../services/geminiService';
import { binarizeMaskImage, cropImageWithMask, dataUrlToBase64, fileToBase64 } from '../utils/imageUtils';
import { getPerspectiveTransform, applyPerspectiveTransform } from '../utils/perspective';
import Spinner from './Spinner';
import { ChevronLeftIcon, SparklesIcon, UploadIcon, PlayIcon } from './icons';
import LiveView from './LiveView';
import CalibrationGuideModal from './CalibrationGuideModal';

interface EditorViewProps {
  sceneImage: string;
  onBack: () => void;
}

const loadingMessages: Record<LoadingState, string> = {
  idle: '',
  depth: 'Generating depth map...',
  mask: 'Creating selection mask...',
  project: 'Projecting content...',
  suggestions: 'Analyzing scene for surfaces...',
  'generate-image': 'Generating AI image...',
};

const EditorView: React.FC<EditorViewProps> = ({ sceneImage, onBack }) => {
  const [editorStep, setEditorStep] = useState<EditorStep>(EditorStep.Analyzing);
  const [loadingState, setLoadingState] = useState<LoadingState>('suggestions');
  const [error, setError] = useState<string | null>(null);
  
  const [assets, setAssets] = useState<ProjectionAssets>({
    sceneImage: sceneImage,
    depthMap: null,
    selectionMask: null,
    sourceUrl: null,
    sourceType: null,
    sourceData: null,
    finalPreview: null,
  });

  const [suggestions, setSuggestions] = useState<AISuggestion[]>([]);
  const [selectionTool] = useState<SelectionTool>('wand');
  const [aiPrompt, setAiPrompt] = useState('');
  
  const [isLive, setIsLive] = useState(false);
  const [showCalibrationHelp, setShowCalibrationHelp] = useState(false);
  const [activeEffect, setActiveEffect] = useState<EffectType>(null);
  
  const imageRef = useRef<HTMLImageElement>(null);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });

  // For calibration
  const [transformStyle, setTransformStyle] = useState<TransformStyle>({ transform: '', transformOrigin: '0 0' });
  const [calibrationPoints, setCalibrationPoints] = useState<Point[]>([
    { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }
  ]);

  useEffect(() => {
    const analyzeScene = async () => {
      setLoadingState('suggestions');
      setError(null);
      try {
        const [aiSuggestions, depthMap] = await Promise.all([
          geminiService.getAISuggestions(sceneImage),
          geminiService.generateDepthMap(sceneImage)
        ]);
        setSuggestions(aiSuggestions);
        setAssets(prev => ({ ...prev, depthMap }));
        setEditorStep(EditorStep.SelectArea);
      } catch (err: any) {
        setError(err.message || "Failed to analyze the scene.");
      } finally {
        setLoadingState('idle');
      }
    };
    analyzeScene();
  }, [sceneImage]);

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    setImageSize({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight });
  };
  
  const handleSuggestionClick = async (suggestion: AISuggestion) => {
    setLoadingState('mask');
    setError(null);
    try {
      const { topLeft, bottomRight } = suggestion.boundingBox;
      const clickPoint = {
        x: (topLeft.x + bottomRight.x) / 2,
        y: (topLeft.y + bottomRight.y) / 2,
      };
      const mask = await geminiService.generateSelectionMask(sceneImage, clickPoint, imageSize.width, imageSize.height);
      const sanitizedMask = await binarizeMaskImage(mask);
      setAssets(prev => ({ ...prev, selectionMask: sanitizedMask }));
      setEditorStep(EditorStep.SelectSource);
    } catch (err: any) {
      setError(err.message || "Failed to create a mask for the selection.");
    } finally {
      setLoadingState('idle');
    }
  };

  const handleImageClick = async (e: React.MouseEvent<HTMLDivElement>) => {
    if (selectionTool !== 'wand' || !imageRef.current) return;
    setLoadingState('mask');
    setError(null);
    try {
      const rect = imageRef.current.getBoundingClientRect();
      const clickPoint = {
        x: (e.clientX - rect.left) / rect.width,
        y: (e.clientY - rect.top) / rect.height,
      };
      const mask = await geminiService.generateSelectionMask(sceneImage, clickPoint, imageSize.width, imageSize.height);
      const sanitizedMask = await binarizeMaskImage(mask);
      setAssets(prev => ({...prev, selectionMask: sanitizedMask }));
      setEditorStep(EditorStep.SelectSource);
    } catch (err: any) {
       setError(err.message || "Failed to create a mask for the selection.");
    } finally {
      setLoadingState('idle');
    }
  };

  const handleSourceUpload = async (file: File) => {
    const dataUrl = await fileToBase64(file);
    const mediaType: MediaType = file.type.startsWith('image') ? 'image' : 'video';
    const finalPreview = mediaType === 'image' && assets.selectionMask ? await cropImageWithMask(dataUrl, assets.selectionMask) : dataUrl;
    setAssets(prev => ({
      ...prev,
      sourceUrl: dataUrl,
      sourceType: mediaType,
      sourceData: mediaType === 'image' ? dataUrlToBase64(dataUrl) : null,
      finalPreview
    }));
    setEditorStep(EditorStep.Preview);
  };

  const handleAIGenerate = async () => {
    if (!aiPrompt) return;
    setLoadingState('generate-image');
    setError(null);
    try {
      const generatedImage = await geminiService.generateImage(aiPrompt);
      const finalPreview = assets.selectionMask ? await cropImageWithMask(generatedImage, assets.selectionMask) : generatedImage;

      setAssets(prev => ({
        ...prev,
        sourceUrl: generatedImage,
        sourceType: 'image',
        sourceData: dataUrlToBase64(generatedImage),
        finalPreview: finalPreview, 
      }));
      setEditorStep(EditorStep.Preview);
    } catch (err: any) {
      setError(err.message || "Failed to generate AI content.");
    } finally {
      setLoadingState('idle');
    }
  };

  const resetSelection = () => {
    setAssets(prev => ({...prev, selectionMask: null, sourceUrl: null, sourceType: null, finalPreview: null }));
    setEditorStep(EditorStep.SelectArea);
  };

  const handleStartProjection = () => {
    setEditorStep(EditorStep.Calibrate);
    if (!localStorage.getItem('hasSeenCalibrationHelp')) {
        setShowCalibrationHelp(true);
        localStorage.setItem('hasSeenCalibrationHelp', 'true');
    }
  };
  
  const updateCalibrationPoint = (index: number, point: Point) => {
    const newPoints = [...calibrationPoints];
    newPoints[index] = point;
    setCalibrationPoints(newPoints);
  };
  
  useEffect(() => {
    if (editorStep !== EditorStep.Calibrate || !imageSize.width || !imageSize.height) return;
    
    const srcPoints = [
      {x: 0, y: 0}, {x: imageSize.width, y: 0}, {x: 0, y: imageSize.height}, {x: imageSize.width, y: imageSize.height}
    ];

    const dstPoints = [
        { x: calibrationPoints[0].x * imageSize.width, y: calibrationPoints[0].y * imageSize.height },
        { x: calibrationPoints[1].x * imageSize.width, y: calibrationPoints[1].y * imageSize.height },
        { x: calibrationPoints[2].x * imageSize.width, y: calibrationPoints[2].y * imageSize.height },
        { x: calibrationPoints[3].x * imageSize.width, y: calibrationPoints[3].y * imageSize.height },
    ];
    
    const transformMatrix = getPerspectiveTransform(srcPoints, dstPoints);
    if(transformMatrix) {
        setTransformStyle(applyPerspectiveTransform(transformMatrix));
    }

  }, [calibrationPoints, imageSize, editorStep]);


  return (
    <div className="h-full w-full flex flex-col bg-gray-900 text-white">
      <header className="flex items-center p-3 bg-gray-800/50 backdrop-blur-sm z-20">
        <button onClick={editorStep <= EditorStep.SelectArea ? onBack : resetSelection} className="p-2 rounded-full hover:bg-white/10">
          <ChevronLeftIcon className="w-6 h-6" />
        </button>
        <h1 className="text-lg font-bold mx-auto">Projection Editor</h1>
        <div className="w-10"></div>
      </header>
      
      <div className="flex-1 flex flex-col md:flex-row-reverse overflow-hidden">
        <aside className="w-full md:w-80 lg:w-96 bg-gray-900/80 p-4 overflow-y-auto flex flex-col">
            {editorStep === EditorStep.Analyzing && (
                <div className="flex flex-col items-center justify-center text-center h-full">
                    <Spinner />
                    <p className="mt-4 text-lg font-semibold">{loadingMessages[loadingState]}</p>
                    <p className="text-gray-400">Please wait while we analyze your scene...</p>
                </div>
            )}
            
            {editorStep === EditorStep.SelectArea && (
                <div>
                    <h2 className="text-xl font-bold mb-2">Select a Surface</h2>
                    <p className="text-gray-400 mb-4">Tap on a suggested area or use the magic wand to select any surface.</p>
                    {suggestions.map((s, i) => (
                        <button key={i} onClick={() => handleSuggestionClick(s)} className="w-full text-left p-3 mb-2 bg-gray-800 rounded-lg hover:bg-cyan-500/20 transition-colors">
                            {s.name}
                        </button>
                    ))}
                </div>
            )}

            {editorStep === EditorStep.SelectSource && (
                <div>
                    <h2 className="text-xl font-bold mb-2">Choose Content</h2>
                    <p className="text-gray-400 mb-4">Upload your own image/video, or generate one with AI.</p>
                    <label className="w-full flex items-center justify-center gap-3 p-6 mb-4 bg-gray-800 rounded-lg hover:bg-cyan-500/20 transition-colors cursor-pointer border-2 border-dashed border-gray-600 hover:border-cyan-500">
                        <UploadIcon className="w-6 h-6"/>
                        <span>Upload Image/Video</span>
                        <input type="file" className="hidden" accept="image/*,video/*" onChange={e => e.target.files && handleSourceUpload(e.target.files[0])}/>
                    </label>
                    <div className="p-4 bg-gray-800 rounded-lg">
                        <div className="flex items-center gap-2 mb-3">
                            <SparklesIcon className="w-6 h-6 text-cyan-400"/>
                            <h3 className="font-semibold">Generate with AI</h3>
                        </div>
                        <textarea value={aiPrompt} onChange={e => setAiPrompt(e.target.value)} placeholder="e.g., a beautiful galaxy" className="w-full p-2 rounded bg-gray-700 border border-gray-600 focus:ring-2 focus:ring-cyan-500 focus:outline-none resize-none" rows={3}></textarea>
                        <button onClick={handleAIGenerate} disabled={!aiPrompt || loadingState === 'generate-image'} className="w-full mt-3 bg-cyan-500 font-bold py-2 px-4 rounded-lg hover:bg-cyan-600 transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed flex items-center justify-center">
                            {loadingState === 'generate-image' ? <Spinner/> : 'Generate'}
                        </button>
                    </div>
                </div>
            )}

            {(editorStep === EditorStep.Preview || editorStep === EditorStep.Calibrate || editorStep === EditorStep.Project) && (
                 <div>
                    <h2 className="text-xl font-bold mb-2">Final Touches</h2>
                    <p className="text-gray-400 mb-4">Add effects or proceed to calibrate your projector.</p>
                    <div className="grid grid-cols-2 gap-2 mb-4">
                        <button onClick={() => setActiveEffect(e => e === 'snow' ? null : 'snow')} className={`p-3 rounded-lg flex flex-col items-center ${activeEffect === 'snow' ? 'bg-cyan-500' : 'bg-gray-800 hover:bg-gray-700'}`}>Snow</button>
                        <button onClick={() => setActiveEffect(e => e === 'fireworks' ? null : 'fireworks')} className={`p-3 rounded-lg flex flex-col items-center ${activeEffect === 'fireworks' ? 'bg-cyan-500' : 'bg-gray-800 hover:bg-gray-700'}`}>Fireworks</button>
                    </div>

                    <button onClick={handleStartProjection} className="w-full mt-auto bg-green-500 font-bold py-3 px-4 rounded-lg hover:bg-green-600 transition-colors flex items-center justify-center gap-2">
                        <PlayIcon className="w-6 h-6"/>
                        <span>Calibrate & Project</span>
                    </button>
                </div>
            )}
            {error && (
                <div className="mt-4 p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-300">
                    <p className="font-bold">An error occurred</p>
                    <p className="text-sm">{error}</p>
                </div>
            )}
        </aside>

        <main className="flex-1 bg-black relative flex items-center justify-center p-4">
          {loadingState !== 'idle' && editorStep < EditorStep.SelectSource && (
             <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center z-30">
               <Spinner />
               <p className="mt-4 text-lg font-semibold">{loadingMessages[loadingState]}</p>
             </div>
           )}
           <div ref={imageRef} className="relative max-w-full max-h-full aspect-auto cursor-crosshair" onClick={handleImageClick}>
                <img src={sceneImage} alt="Scene" onLoad={handleImageLoad} className="max-w-full max-h-full block" />
                {editorStep === EditorStep.SelectArea && suggestions.map((s, i) => {
                    const { topLeft, topRight, bottomRight, bottomLeft } = s.boundingBox;
                    const polygon = `${topLeft.x*100}% ${topLeft.y*100}%, ${topRight.x*100}% ${topRight.y*100}%, ${bottomRight.x*100}% ${bottomRight.y*100}%, ${bottomLeft.x*100}% ${bottomLeft.y*100}%`;
                    return (
                        <div key={i} onClick={() => handleSuggestionClick(s)} className="absolute inset-0 group cursor-pointer" style={{ clipPath: `polygon(${polygon})`}}>
                           <div className="w-full h-full bg-cyan-400/30 group-hover:bg-cyan-400/50 transition-colors border-2 border-cyan-400"></div>
                        </div>
                    );
                })}
                
                {assets.selectionMask && (
                    <div className="absolute inset-0 pointer-events-none" style={{
                        maskImage: `url(${assets.selectionMask})`, WebkitMaskImage: `url(${assets.selectionMask})`,
                        maskSize: '100% 100%', WebkitMaskSize: '100% 100%'
                    }}>
                       {(editorStep >= EditorStep.Preview) && assets.sourceUrl && (
                           assets.sourceType === 'image' ? 
                            <img src={assets.sourceUrl} alt="Preview" className="w-full h-full object-cover"/> :
                            <video src={assets.sourceUrl} autoPlay loop muted playsInline className="w-full h-full object-cover"/>
                       )}
                    </div>
                )}
                {editorStep === EditorStep.Calibrate && (
                    <div className="absolute inset-0 border-2 border-dashed border-green-500/50 pointer-events-none">
                        {calibrationPoints.map((p, i) => (
                             <div key={i}
                                  className="absolute w-6 h-6 bg-green-500 rounded-full border-2 border-white shadow-lg pointer-events-auto cursor-move"
                                  style={{ left: `calc(${p.x * 100}% - 12px)`, top: `calc(${p.y * 100}% - 12px)`}}
                                  onMouseDown={() => {
                                      const onMouseMove = (moveE: MouseEvent) => {
                                        if(!imageRef.current) return;
                                        const rect = imageRef.current.getBoundingClientRect();
                                        const newX = Math.max(0, Math.min(1, (moveE.clientX - rect.left) / rect.width));
                                        const newY = Math.max(0, Math.min(1, (moveE.clientY - rect.top) / rect.height));
                                        updateCalibrationPoint(i, { x: newX, y: newY });
                                      };
                                      const onMouseUp = () => {
                                        window.removeEventListener('mousemove', onMouseMove);
                                        window.removeEventListener('mouseup', onMouseUp);
                                      };
                                      window.addEventListener('mousemove', onMouseMove);
                                      window.addEventListener('mouseup', onMouseUp);
                                  }}
                             ></div>
                        ))}
                    </div>
                )}
           </div>
            {editorStep === EditorStep.Calibrate && (
                <div className="absolute right-4 top-4 w-1/4 max-w-[200px] border-2 border-cyan-400 aspect-video shadow-lg bg-black">
                     <div className="w-full h-full relative" style={transformStyle}>
                          <div className="w-full h-full object-cover" style={{
                            backgroundImage: `url(${assets.finalPreview || assets.sourceUrl || sceneImage})`,
                            backgroundSize: 'cover',
                            maskImage: `url(${assets.selectionMask})`, WebkitMaskImage: `url(${assets.selectionMask})`,
                            maskSize: '100% 100%', WebkitMaskSize: '100% 100%'
                          }}/>
                     </div>
                      <button onClick={() => setIsLive(true)} className="absolute -bottom-12 left-1/2 -translate-x-1/2 bg-green-500 text-white font-bold py-2 px-4 rounded-full">
                        Go Live
                      </button>
                </div>
            )}
        </main>
      </div>

      {isLive && <LiveView assets={assets} transformStyle={transformStyle} onExit={() => setIsLive(false)} activeEffect={activeEffect}/>}
      {showCalibrationHelp && <CalibrationGuideModal onClose={() => setShowCalibrationHelp(false)} />}
    </div>
  );
};

export default EditorView;
