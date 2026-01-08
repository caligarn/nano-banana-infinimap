import { TileCoordinate, STYLE_PRESETS, StylePresetKey } from "@shared/types";
import { getNeighborGrid, tileKey } from "./coordinates";
import { getTile, getTiles, upsertTile, updateTileStatus } from "../db";
import { loadTileImage, saveTileImage } from "./storage";
import { compose3x3Grid, extractCenterTile, convertToWebP, resizeToTileSize, generateFallbackTile } from "./imageProcessing";
import { generateTileImage, enhancePrompt } from "./gemini";
import { v4 as uuidv4 } from "uuid";

/**
 * Tile generation orchestrator
 * Handles the full pipeline of neighbor-aware tile generation
 */

export interface GenerationOptions {
  prompt: string;
  stylePreset?: StylePresetKey;
  userId?: number;
}

export interface GenerationResult {
  success: boolean;
  tileId?: number;
  imagePath?: string;
  error?: string;
}

/**
 * Main function to generate a tile with neighbor awareness
 */
export async function generateTile(
  coord: TileCoordinate,
  options: GenerationOptions
): Promise<GenerationResult> {
  try {
    console.log(`[TileGenerator] Starting generation for tile ${tileKey(coord)}`);

    // Step 1: Mark tile as PENDING
    const existingTile = await getTile(coord);
    const seed = uuidv4();

    const tileRecord = await upsertTile({
      z: coord.z,
      x: coord.x,
      y: coord.y,
      status: "PENDING",
      prompt: options.prompt,
      stylePreset: options.stylePreset,
      seed,
      userId: options.userId,
      contentVersion: existingTile ? (existingTile.contentVersion || 0) + 1 : 1,
    });

    // Step 2: Load neighbor tiles
    const neighborCoords = getNeighborGrid(coord);
    const neighborTiles = await getTiles(neighborCoords);

    // Build a map of neighbor images
    const neighborImages = new Map<string, Buffer>();

    for (const neighborCoord of neighborCoords) {
      const dx = neighborCoord.x - coord.x;
      const dy = neighborCoord.y - coord.y;
      const key = `${dx}_${dy}`;

      // Load the neighbor's image if it exists
      const neighborTile = neighborTiles.find(
        (t) => t.z === neighborCoord.z && t.x === neighborCoord.x && t.y === neighborCoord.y
      );

      if (neighborTile && neighborTile.status === "READY") {
        const imageBuffer = await loadTileImage(neighborCoord);
        if (imageBuffer) {
          neighborImages.set(key, imageBuffer);
        }
      }
    }

    console.log(
      `[TileGenerator] Found ${neighborImages.size} existing neighbor tiles (excluding center)`
    );

    // Step 3: Compose 3x3 grid with checkerboard for empty tiles
    const compositeImage = await compose3x3Grid(neighborImages);

    // Step 4: Convert to base64 for Gemini API
    const compositeBase64 = compositeImage.toString("base64");

    // Step 5: Enhance prompt with style preset
    const styleDescription = options.stylePreset
      ? STYLE_PRESETS[options.stylePreset]
      : undefined;
    const enhancedPromptText = enhancePrompt(options.prompt, styleDescription);

    console.log(`[TileGenerator] Enhanced prompt: ${enhancedPromptText}`);

    // Step 6: Generate image with Gemini
    // NOTE: Gemini 2.0 Flash doesn't support image generation yet
    // For now, we'll create a mock generated tile
    // TODO: Replace with actual Gemini image generation when available
    const generatedImage = await generateTileImage(enhancedPromptText, compositeBase64);

    if (!generatedImage) {
      // Fallback: Generate a colorful placeholder based on prompt
      // This is temporary until Gemini image generation is available
      console.warn("[TileGenerator] Using fallback: generating colorful placeholder");
      
      // Generate a simple gradient tile with prompt text
      const fallbackTile = await generateFallbackTile(options.prompt, seed);
      const webpTile = await convertToWebP(fallbackTile);

      // Step 7: Save the generated tile
      const imagePath = await saveTileImage(coord, webpTile);

      // Step 8: Update tile record
      await upsertTile({
        z: coord.z,
        x: coord.x,
        y: coord.y,
        status: "READY",
        imagePath,
        contentHash: seed, // Use seed as content hash for now
      });

      console.log(`[TileGenerator] Tile generated successfully (fallback mode): ${imagePath}`);

      return {
        success: true,
        tileId: tileRecord.id,
        imagePath,
      };
    }

    // If we have a real generated image from Gemini
    const resizedImage = await resizeToTileSize(generatedImage);
    const webpImage = await convertToWebP(resizedImage);

    // Step 7: Save the generated tile
    const imagePath = await saveTileImage(coord, webpImage);

    // Step 8: Update tile record
    await upsertTile({
      z: coord.z,
      x: coord.x,
      y: coord.y,
      status: "READY",
      imagePath,
      contentHash: seed,
    });

    console.log(`[TileGenerator] Tile generated successfully: ${imagePath}`);

    return {
      success: true,
      tileId: tileRecord.id,
      imagePath,
    };
  } catch (error) {
    console.error(`[TileGenerator] Generation failed for ${tileKey(coord)}:`, error);

    // Mark tile as failed
    await updateTileStatus(coord, "EMPTY");

    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Regenerate an existing tile
 */
export async function regenerateTile(
  coord: TileCoordinate,
  options: GenerationOptions
): Promise<GenerationResult> {
  console.log(`[TileGenerator] Regenerating tile ${tileKey(coord)}`);
  return generateTile(coord, options);
}

/**
 * Delete a tile and its image
 */
export async function deleteTileData(coord: TileCoordinate): Promise<void> {
  console.log(`[TileGenerator] Deleting tile ${tileKey(coord)}`);

  const tile = await getTile(coord);
  if (tile) {
    // Delete from storage
    const { deleteTileImage } = await import("./storage");
    await deleteTileImage(coord);

    // Delete from database
    const { deleteTile } = await import("../db");
    await deleteTile(coord);
  }
}
