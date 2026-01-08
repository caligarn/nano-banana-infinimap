/**
 * Unified type exports
 * Import shared types from this single entry point.
 */

export type * from "../drizzle/schema";
export * from "./_core/errors";

/**
 * Tile coordinate and canvas constants
 */
export const TILE_SIZE = 256;
export const MAX_ZOOM = 8;
export const WORLD_SIZE = Math.pow(2, MAX_ZOOM) * TILE_SIZE; // 65536px

export interface TileCoordinate {
  z: number; // Zoom level (0-8)
  x: number; // Horizontal position
  y: number; // Vertical position
}

export interface GenerateTileRequest {
  z: number;
  x: number;
  y: number;
  prompt: string;
  stylePreset?: string;
}

export interface GenerateTileResponse {
  success: boolean;
  tile?: {
    id: number;
    z: number;
    x: number;
    y: number;
    status: string;
    imagePath?: string | null;
    contentVersion: number;
  };
  error?: string;
}

export const STYLE_PRESETS = {
  fantasy: "isometric fantasy landscape with vibrant colors",
  scifi: "futuristic sci-fi environment with neon lights",
  nature: "natural landscape with realistic textures",
  abstract: "abstract geometric patterns and shapes",
  pixel: "pixel art style retro gaming aesthetic",
  watercolor: "soft watercolor painting style",
} as const;

export type StylePresetKey = keyof typeof STYLE_PRESETS;
