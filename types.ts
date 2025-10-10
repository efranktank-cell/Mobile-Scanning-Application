export enum AppStep {
  Welcome,
  Capture,
  Editor,
}

export interface Point {
  x: number;
  y: number;
}

export interface BoundingBox {
  topLeft: Point;
  topRight: Point;
  bottomLeft: Point;
  bottomRight: Point;
}

export interface AISuggestion {
  name: string;
  boundingBox: BoundingBox;
}

export type MediaType = 'image' | 'video' | null;

export enum EditorStep {
  Analyzing,
  SelectArea,
  SelectSource,
  Preview,
  Calibrate,
  Project,
}

// FIX: Removed 'generate-video' as video generation is not implemented.
export type LoadingState = 'idle' | 'depth' | 'mask' | 'project' | 'suggestions' | 'generate-image';

export type SelectionTool = 'wand' | 'brush' | 'eraser';

export type EffectType = 'snow' | 'fireworks' | null;

export interface ProjectionAssets {
  sceneImage: string;
  depthMap: string | null;
  selectionMask: string | null;
  sourceUrl: string | null;
  sourceType: MediaType;
  sourceData: string | null; // base64 for images
  finalPreview: string | null;
}

export interface TransformStyle {
  transform: string;
  transformOrigin: string;
}
