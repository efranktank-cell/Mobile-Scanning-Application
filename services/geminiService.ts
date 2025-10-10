import { GoogleGenAI, Type, Modality } from "@google/genai";
import { AISuggestion } from "../types";
import { dataUrlToBase64, getMimeTypeFromDataUrl } from "../utils/imageUtils";

// FIX: Initialize GoogleGenAI with the apiKey in an object, as per the new API guidelines.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const suggestionSchema: any = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      name: {
        type: Type.STRING,
        description: "A short, descriptive name for the suggested area, e.g., 'Brick Wall', 'Door', 'Poster'.",
      },
      boundingBox: {
        type: Type.OBJECT,
        description: "A box outlining the suggested area.",
        properties: {
          topLeft: { type: Type.OBJECT, properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } } },
          topRight: { type: Type.OBJECT, properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } } },
          bottomLeft: { type: Type.OBJECT, properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } } },
          bottomRight: { type: Type.OBJECT, properties: { x: { type: Type.NUMBER }, y: { type: Type.NUMBER } } },
        },
        required: ["topLeft", "topRight", "bottomLeft", "bottomRight"],
      },
    },
    required: ["name", "boundingBox"],
  },
};

export const getAISuggestions = async (imageDataUrl: string): Promise<AISuggestion[]> => {
  try {
    const base64Data = dataUrlToBase64(imageDataUrl);
    const mimeType = getMimeTypeFromDataUrl(imageDataUrl);

    const imagePart = {
      inlineData: {
        data: base64Data,
        mimeType: mimeType,
      },
    };

    const textPart = {
      text: "Analyze this image of a real-world scene. Identify up to 5 flat, prominent, and interesting surfaces that would be good for projecting an image or video onto. For each surface, provide a descriptive name and a precise bounding box with coordinates for all four corners (topLeft, topRight, bottomLeft, bottomRight). The coordinates should be normalized from 0.0 to 1.0 based on the image dimensions.",
    };

    // FIX: Use the updated ai.models.generateContent API.
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: [textPart, imagePart] },
      config: {
        responseMimeType: 'application/json',
        responseSchema: suggestionSchema,
      },
    });

    // FIX: Use response.text to get the JSON string.
    const jsonText = response.text.trim();
    const suggestions = JSON.parse(jsonText);

    if (Array.isArray(suggestions)) {
      return suggestions as AISuggestion[];
    }
    return [];

  } catch (error) {
    console.error("Error getting AI suggestions:", error);
    throw new Error("Failed to get AI suggestions from the model.");
  }
};

export const generateDepthMap = async (imageDataUrl: string): Promise<string> => {
   try {
    const base64Data = dataUrlToBase64(imageDataUrl);
    const mimeType = getMimeTypeFromDataUrl(imageDataUrl);

    const imagePart = {
      inlineData: {
        data: base64Data,
        mimeType: mimeType,
      },
    };

    const textPart = {
      text: "Generate a high-contrast, single-channel grayscale depth map for this image. Nearer objects should be white, and farther objects should be black. Output only the image.",
    };
    
    // FIX: Use the correct model name and API structure for image editing tasks.
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [imagePart, textPart] },
        config: {
            // FIX: The responseModalities config is required for image output.
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });

    // FIX: Extract the image data correctly from the response parts.
    const imagePartResponse = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
    if (imagePartResponse && imagePartResponse.inlineData) {
        const base64Image = imagePartResponse.inlineData.data;
        const responseMimeType = imagePartResponse.inlineData.mimeType;
        return `data:${responseMimeType};base64,${base64Image}`;
    }

    throw new Error("No image was generated in the depth map response.");
  } catch (error) {
    console.error("Error generating depth map:", error);
    throw new Error("Failed to generate depth map.");
  }
};

export const generateSelectionMask = async (imageDataUrl: string, selectionPoint: {x: number, y: number}, imageWidth: number, imageHeight: number): Promise<string> => {
   try {
    const base64Data = dataUrlToBase64(imageDataUrl);
    const mimeType = getMimeTypeFromDataUrl(imageDataUrl);

    const imagePart = {
      inlineData: {
        data: base64Data,
        mimeType: mimeType,
      },
    };

    const textPart = {
      text: `A user clicked at coordinates (${Math.round(selectionPoint.x * imageWidth)}, ${Math.round(selectionPoint.y * imageHeight)}) within this image (dimensions: ${imageWidth}x${imageHeight}). Identify the primary object or distinct surface at that point. Generate a precise, solid white mask of that object on a pure black background. The mask should be the same dimensions as the original image. Only output the mask image.`,
    };

    // FIX: Use the correct model name and API structure for image editing tasks.
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [imagePart, textPart] },
        config: {
            // FIX: The responseModalities config is required for image output.
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });
    
    // FIX: Extract the image data correctly from the response parts.
    const imagePartResponse = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
     if (imagePartResponse && imagePartResponse.inlineData) {
        const base64Image = imagePartResponse.inlineData.data;
        const responseMimeType = imagePartResponse.inlineData.mimeType;
        return `data:${responseMimeType};base64,${base64Image}`;
    }

    throw new Error("No image was generated in the selection mask response.");
  } catch (error) {
    console.error("Error generating selection mask:", error);
    throw new Error("Failed to generate selection mask.");
  }
};

export const generateImage = async (prompt: string): Promise<string> => {
    try {
        // FIX: Use the 'imagen-4.0-generate-001' model for image generation tasks.
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: prompt,
            config: {
              numberOfImages: 1,
              outputMimeType: 'image/png',
            },
        });

        if (response.generatedImages && response.generatedImages.length > 0) {
            const base64Image = response.generatedImages[0].image.imageBytes;
            return `data:image/png;base64,${base64Image}`;
        }
        
        throw new Error("AI did not return an image.");

    } catch(error) {
        console.error("Error generating image:", error);
        throw new Error("Failed to generate image.");
    }
}
