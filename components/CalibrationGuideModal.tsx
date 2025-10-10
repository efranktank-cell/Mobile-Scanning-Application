import React from 'react';
import { InformationCircleIcon, ProjectorIcon, XMarkIcon } from './icons';

interface CalibrationGuideModalProps {
  onClose: () => void;
}

const CalibrationGuideModal: React.FC<CalibrationGuideModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-gray-800 border border-cyan-500/30 rounded-xl shadow-2xl shadow-cyan-500/10 w-full max-w-lg text-gray-200 p-6 relative animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors">
            <XMarkIcon className="w-6 h-6" />
        </button>

        <div className="flex items-center gap-4 mb-4">
            <InformationCircleIcon className="w-10 h-10 text-cyan-400 flex-shrink-0"/>
            <h2 className="text-2xl font-bold text-white">Projector Setup Guide</h2>
        </div>
        
        <p className="text-gray-400 mb-6">
            This is the final step before projection! The goal is to map your digital design onto your real-world object.
        </p>

        <div className="space-y-4 text-left">
            <div className="flex items-start gap-4">
                <div className="font-bold text-cyan-400 text-xl flex-shrink-0 mt-1">1.</div>
                <div>
                    <h3 className="font-semibold text-white">Connect to Your Projector</h3>
                    <p className="text-sm text-gray-400">
                        Connect your phone/device to your physical projector using a cable (like HDMI) or wirelessly (like Chromecast/AirPlay). You should see your screen on the projected surface.
                    </p>
                </div>
            </div>
             <div className="flex items-start gap-4">
                <div className="font-bold text-cyan-400 text-xl flex-shrink-0 mt-1">2.</div>
                <div>
                    <h3 className="font-semibold text-white">Aim the Projector</h3>
                    <p className="text-sm text-gray-400">
                        Position your projector so the <span className="text-cyan-300 font-medium">calibration grid</span> (the box on the right) is displayed on your target object (e.g., your stable, a wall, etc.).
                    </p>
                </div>
            </div>
             <div className="flex items-start gap-4">
                <div className="font-bold text-cyan-400 text-xl flex-shrink-0 mt-1">3.</div>
                <div>
                    <h3 className="font-semibold text-white">Map the Corners</h3>
                    <p className="text-sm text-gray-400">
                        On your phone screen, drag the <span className="text-green-400 font-medium">green control points</span> so the corners of the scene image match the corners of your real-world object. This tells the app how to warp the image for a perfect fit.
                    </p>
                </div>
            </div>
        </div>

        <div className="mt-8 text-center">
             <button
                onClick={onClose}
                className="bg-cyan-500 text-white font-bold py-3 px-8 rounded-full text-base hover:bg-cyan-600 transition-all duration-300 transform hover:scale-105 shadow-lg shadow-cyan-500/20"
              >
                Got It, Let's Calibrate!
              </button>
        </div>
      </div>
    </div>
  );
};

export default CalibrationGuideModal;