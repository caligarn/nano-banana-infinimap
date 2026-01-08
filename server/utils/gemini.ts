import { GoogleGenerativeAI } from "@google/generative-ai";

/**
 * Gemini API integration for tile generation
 */

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

/**
 * Test if Gemini API is configured correctly
 */
export async function testGeminiConnection(): Promise<boolean> {
  try {
    if (!process.env.GEMINI_API_KEY) {
      console.error("[Gemini] API key not configured");
      return false;
    }

    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });
    const result = await model.generateContent("Hello");
    const response = await result.response;
    
    return response.text().length > 0;
  } catch (error) {
    console.error("[Gemini] Connection test failed:", error);
    return false;
  }
}

/**
 * Generate an image using Gemini with a composite context image
 */
export async function generateTileImage(
  prompt: string,
  contextImageBase64: string
): Promise<Buffer | null> {
  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("Gemini API key not configured");
    }

    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });

    const enhancedPrompt = `${prompt}

You are looking at a 3x3 grid of tiles (768x768 pixels total, each tile is 256x256 pixels).
The center tile is marked with a gray and white checkerboard pattern - this is the area you need to fill.
The surrounding tiles may contain existing content or also be checkerboard (empty).

Your task: Generate content ONLY for the center checkerboard tile that seamlessly blends with any existing neighboring tiles. Match the art style, lighting, perspective, and content of the neighbors. The edges of your generated content must align perfectly with the adjacent tiles to create a continuous, seamless image.

Important: 
- Only modify the center checkerboard area
- Blend naturally with existing neighbor tiles
- Maintain consistent style and perspective
- Ensure edges align perfectly for seamless transitions`;

    const imagePart = {
      inlineData: {
        data: contextImageBase64,
        mimeType: "image/png",
      },
    };

    const result = await model.generateContent([enhancedPrompt, imagePart]);
    const response = await result.response;

    // Note: Gemini text models don't generate images yet
    // This is a placeholder for when image generation becomes available
    // For now, we'll need to use a different approach or wait for the API

    console.warn("[Gemini] Image generation not yet supported in this API");
    return null;
  } catch (error) {
    console.error("[Gemini] Image generation failed:", error);
    return null;
  }
}

/**
 * Enhance a user prompt with style and context
 */
export function enhancePrompt(userPrompt: string, stylePreset?: string): string {
  let enhanced = userPrompt;

  if (stylePreset) {
    enhanced = `${stylePreset}. ${enhanced}`;
  }

  return enhanced;
}
