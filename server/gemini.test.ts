import { describe, expect, it } from "vitest";
import { testGeminiConnection } from "./utils/gemini";

describe("Gemini API Integration", () => {
  it("should successfully connect to Gemini API with provided key", async () => {
    const isConnected = await testGeminiConnection();
    expect(isConnected).toBe(true);
  }, 30000); // 30 second timeout for API call
});
