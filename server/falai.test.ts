import { describe, it, expect } from "vitest";
import { testFalConnection, generateFluxImage } from "./utils/falai";

describe("Fal.ai API Integration", () => {
  it("should successfully connect to fal.ai API with provided key", async () => {
    const isConnected = await testFalConnection();
    expect(isConnected).toBe(true);
  }, 90000); // 90 second timeout for image generation

  it("should generate an image with Flux Schnell", async () => {
    const imageBuffer = await generateFluxImage("a red circle on white background", 256, 256);
    expect(imageBuffer).not.toBeNull();
    expect(imageBuffer).toBeInstanceOf(Buffer);
    if (imageBuffer) {
      expect(imageBuffer.length).toBeGreaterThan(0);
    }
  }, 90000);
});
