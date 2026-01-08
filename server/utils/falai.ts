import { fal } from "@fal-ai/client";
import axios from "axios";

/**
 * fal.ai API integration for Flux Schnell image generation
 */

const FAL_API_KEY = process.env.FAL_AI_API_KEY;

// Configure fal client
if (FAL_API_KEY) {
  fal.config({
    credentials: FAL_API_KEY,
  });
}

interface FluxSchnellInput {
  prompt: string;
  image_size?: "square" | "square_hd" | "portrait_4_3" | "portrait_16_9" | "landscape_4_3" | "landscape_16_9";
  num_inference_steps?: number;
  num_images?: number;
  enable_safety_checker?: boolean;
}

interface FluxSchnellOutput {
  images: Array<{
    url: string;
    width: number;
    height: number;
    content_type: string;
  }>;
  timings: {
    inference: number;
  };
  seed: number;
  has_nsfw_concepts: boolean[];
  prompt: string;
}

/**
 * Generate an image using Flux Schnell via fal.ai
 */
export async function generateFluxImage(
  prompt: string,
  width: number = 256,
  height: number = 256
): Promise<Buffer | null> {
  if (!FAL_API_KEY) {
     console.error("[Fal.ai] FAL_API_KEY not configured");
    return null;
  }

  try {
    console.log(`[Fal.ai] Generating image with prompt: "${prompt}"`);

    const input: FluxSchnellInput = {
      prompt,
      image_size: "square",  // Use preset for faster generation (512x512)
      num_inference_steps: 4, // Schnell is optimized for 4 steps
      num_images: 1,
      enable_safety_checker: false,
    };

    // Use the subscribe method which handles the queue automatically
    const response = (await fal.subscribe("fal-ai/flux/schnell", {
      input,
      logs: false,
      onQueueUpdate: (update: any) => {
        if (update.status === "IN_PROGRESS") {
          console.log(`[Fal.ai] Queue status: ${update.status}`);
        }
      },
    })) as any;

    const result = response.data as FluxSchnellOutput;

    if (!result.images || result.images.length === 0) {
      console.error("[Fal.ai] No images returned from API");
      return null;
    }

    const imageUrl = result.images[0].url;
    console.log(`[Fal.ai] Image generated successfully in ${result.timings.inference}ms`);

    // Download the generated image
    const imageResponse = await axios.get(imageUrl, {
      responseType: "arraybuffer",
      timeout: 30000,
    });

    return Buffer.from(imageResponse.data);
  } catch (error: any) {
    if (error.body) {
      console.error("[Fal.ai] API error:", error.status, error.body);
    } else {
      console.error("[Fal.ai] Error generating image:", error.message);
    }
    return null;
  }
}

/**
 * Test the fal.ai API connection
 */
export async function testFalConnection(): Promise<boolean> {
  if (!FAL_API_KEY) {
    console.error("[Fal.ai] FAL_API_API_KEY not configured");
    return false;
  }

  try {
    // Try a simple generation to test the API key
    const result = await generateFluxImage("test image", 256, 256);
    return result !== null;
  } catch (error) {
    console.error("[Fal.ai] Connection test failed:", error);
    return false;
  }
}
