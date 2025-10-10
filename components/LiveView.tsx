import React from 'react';
import { ProjectionAssets, TransformStyle, EffectType } from '../types';
import { XMarkIcon } from './icons';
import EffectsOverlay from './EffectsOverlay';

interface LiveViewProps {
  assets: ProjectionAssets;
  transformStyle: TransformStyle;
  onExit: () => void;
  activeEffect: EffectType;
}

const LiveView: React.FC<LiveViewProps> = ({ assets, transformStyle, onExit, activeEffect }) => {
  const { sourceUrl, sourceType, selectionMask, finalPreview, sceneImage } = assets;

  const renderContent = () => {
    if (sourceType === 'video' && sourceUrl) {
      return (
        <video
          src={sourceUrl}
          autoPlay
          loop
          muted // Important for autoplay in browsers
          playsInline
          className="w-full h-full object-cover"
        />
      );
    }
    // For images, we show the high-quality AI generated preview if available, otherwise the source image
    const imageToShow = finalPreview || (sourceType === 'image' && sourceUrl ? sourceUrl : sceneImage);
    return (
      <img
        src={imageToShow}
        alt="Final AI Projection"
        className="w-full h-full object-cover"
      />
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center overflow-hidden">
      <div
        className="absolute w-full h-full"
        style={{
          ...transformStyle,
          maskImage: selectionMask ? `url(${selectionMask})` : 'none',
          WebkitMaskImage: selectionMask ? `url(${selectionMask})` : 'none',
          maskSize: '100% 100%',
          WebkitMaskSize: '100% 100%',
        }}
      >
        {renderContent()}
        <EffectsOverlay effect={activeEffect} />
      </div>
      <button
        onClick={onExit}
        className="absolute bottom-5 right-5 z-50 bg-white/20 text-white backdrop-blur-sm px-4 py-2 rounded-lg hover:bg-white/30 transition-colors flex items-center gap-2"
        aria-label="Exit Live Mode"
      >
        <XMarkIcon className="w-5 h-5" /> Exit
      </button>
    </div>
  );
};

export default LiveView;