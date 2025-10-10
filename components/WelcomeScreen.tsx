import React from 'react';
import { AppLogoIcon } from './icons';

interface WelcomeScreenProps {
  onStart: () => void;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onStart }) => {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-8 bg-gray-900">
      <div className="mb-8 p-4 bg-cyan-400/10 rounded-full border-2 border-cyan-400/30 shadow-lg shadow-cyan-500/10">
        <AppLogoIcon className="w-24 h-24 text-cyan-400" />
      </div>
      <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">AI Real-World Projector</h1>
      <p className="text-lg text-gray-400 max-w-lg mx-auto">
        Transform your world. Capture any scene, select a surface, and use AI to project stunning visuals with realistic depth and lighting.
      </p>
      <button
        onClick={onStart}
        className="mt-12 bg-cyan-500 text-white font-bold py-4 px-10 rounded-full text-lg hover:bg-cyan-600 transition-all duration-300 transform hover:scale-105 shadow-xl shadow-cyan-500/20"
      >
        Begin Scene Capture
      </button>
    </div>
  );
};

export default WelcomeScreen;