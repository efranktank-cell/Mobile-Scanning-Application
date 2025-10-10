
import React, { useRef, useEffect, useCallback, useState } from 'react';
import { CameraIcon } from './icons';

interface MappingViewProps {
  onCapture: (imageDataUrl: string) => void;
  onError: (message: string) => void;
}

const MappingView: React.FC<MappingViewProps> = ({ onCapture, onError }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);

  useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            setIsCameraReady(true);
          };
        }
      } catch (err) {
        console.error("Camera access denied:", err);
        onError("Camera access was denied. Please enable camera permissions in your browser settings to use this app.");
      }
    };

    startCamera();

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onError]);

  const handleCaptureClick = useCallback(() => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const context = canvas.getContext('2d');
      if (context) {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageDataUrl = canvas.toDataURL('image/jpeg', 0.9);
        onCapture(imageDataUrl);
      } else {
        onError("Could not get canvas context to capture image.");
      }
    }
  }, [onCapture, onError]);

  return (
    <div className="relative h-full w-full bg-black flex items-center justify-center">
      <video
        ref={videoRef}
        playsInline
        autoPlay
        className="w-full h-full object-cover"
      />
      <canvas ref={canvasRef} className="hidden" />

      {/* Overlay and Button */}
      <div className="absolute inset-0 flex flex-col items-center justify-end p-8 bg-black bg-opacity-30">
        {!isCameraReady && (
          <div className="text-white text-lg font-semibold animate-pulse">Initializing Camera...</div>
        )}
        <button
          onClick={handleCaptureClick}
          disabled={!isCameraReady}
          className="w-20 h-20 bg-white rounded-full flex items-center justify-center border-4 border-gray-400 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity duration-300"
          aria-label="Capture and Analyze Frame"
        >
          <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center active:bg-gray-200">
            <CameraIcon className="w-8 h-8 text-gray-800" />
          </div>
        </button>
        <p className="text-white mt-4 font-medium">Tap to capture & analyze frame</p>
      </div>
    </div>
  );
};

export default MappingView;
