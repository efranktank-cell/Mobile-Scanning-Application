import React, { useState, useCallback } from 'react';
import { AppStep } from './types';
import WelcomeScreen from './components/WelcomeScreen';
import CaptureScreen from './components/CaptureScreen';
import EditorView from './components/EditorView';

const App: React.FC = () => {
  const [appStep, setAppStep] = useState<AppStep>(AppStep.Welcome);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  const handleStart = useCallback(() => {
    setAppStep(AppStep.Capture);
  }, []);

  const handleCaptureComplete = useCallback((imageDataUrl: string) => {
    setCapturedImage(imageDataUrl);
    setAppStep(AppStep.Editor);
  }, []);

  const handleBackToCapture = useCallback(() => {
    setCapturedImage(null);
    setAppStep(AppStep.Capture);
  }, []);
  
  const renderContent = () => {
    switch (appStep) {
      case AppStep.Welcome:
        return <WelcomeScreen onStart={handleStart} />;
      case AppStep.Capture:
        return <CaptureScreen onCaptureComplete={handleCaptureComplete} setAppStep={setAppStep} />;
      case AppStep.Editor:
        if (capturedImage) {
          return <EditorView sceneImage={capturedImage} onBack={handleBackToCapture} />;
        }
        // Fallback if image is missing, though this shouldn't happen in normal flow
        setAppStep(AppStep.Capture);
        return null;
      default:
        return <WelcomeScreen onStart={handleStart} />;
    }
  };

  return (
    <main className="h-screen w-screen bg-gray-900 font-sans overflow-hidden">
      {renderContent()}
    </main>
  );
};

export default App;
