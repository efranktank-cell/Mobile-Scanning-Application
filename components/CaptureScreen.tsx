import React, { useState } from 'react';
import MappingView from './MappingView';
import { AppStep } from '../types';

interface CaptureScreenProps {
  onCaptureComplete: (imageDataUrl: string) => void;
  setAppStep: (step: AppStep) => void; // Allow going back
}

const CaptureScreen: React.FC<CaptureScreenProps> = ({ onCaptureComplete }) => {
  const [error, setError] = useState<string | null>(null);

  const handleCapture = (imageDataUrl: string) => {
    onCaptureComplete(imageDataUrl);
  };

  const handleError = (message: string) => {
    setError(message);
  };

  return (
    <div className="h-full w-full">
      {error ? (
        <div className="flex flex-col items-center justify-center h-full text-center p-8 bg-gray-900 text-white">
          <h2 className="text-2xl font-bold text-red-500 mb-4">Camera Error</h2>
          <p className="text-gray-300 max-w-md">{error}</p>
          <button
             onClick={() => window.location.reload()} // Simple way to ask for permissions again
             className="mt-8 bg-cyan-500 text-white font-bold py-3 px-6 rounded-full hover:bg-cyan-600 transition-colors"
           >
            Try Again
          </button>
        </div>
      ) : (
        <MappingView onCapture={handleCapture} onError={handleError} />
      )}
    </div>
  );
};

export default CaptureScreen;
