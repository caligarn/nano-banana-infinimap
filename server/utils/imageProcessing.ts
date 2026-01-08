import sharp from "sharp";
import { TILE_SIZE } from "@shared/types";

/**
 * Image processing utilities for tile generation
 */

/**
 * Generate a checkerboard pattern to indicate empty tiles
 */
export async function generateCheckerboard(
  width: number = TILE_SIZE,
  height: number = TILE_SIZE,
  squareSize: number = 16
): Promise<Buffer> {
  const svg = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="checkerboard" x="0" y="0" width="${squareSize * 2}" height="${squareSize * 2}" patternUnits="userSpaceOnUse">
          <rect fill="#CCCCCC" x="0" y="0" width="${squareSize}" height="${squareSize}"/>
          <rect fill="#FFFFFF" x="${squareSize}" y="0" width="${squareSize}" height="${squareSize}"/>
          <rect fill="#FFFFFF" x="0" y="${squareSize}" width="${squareSize}" height="${squareSize}"/>
          <rect fill="#CCCCCC" x="${squareSize}" y="${squareSize}" width="${squareSize}" height="${squareSize}"/>
        </pattern>
      </defs>
      <rect fill="url(#checkerboard)" x="0" y="0" width="${width}" height="${height}"/>
    </svg>
  `;

  return sharp(Buffer.from(svg))
    .png()
    .toBuffer();
}

/**
 * Compose a 3x3 grid of tiles with checkerboard for missing tiles
 * Returns a 768x768 image (3 tiles x 256px each)
 */
export async function compose3x3Grid(
  tiles: Map<string, Buffer> // key format: "dx_dy" where dx,dy are -1,0,1
): Promise<Buffer> {
  const gridSize = TILE_SIZE * 3; // 768px
  const checkerboard = await generateCheckerboard();

  const composites: Array<{ input: Buffer; top: number; left: number }> = [];

  // Build the 3x3 grid
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const key = `${dx}_${dy}`;
      const tileBuffer = tiles.get(key) || checkerboard;

      composites.push({
        input: tileBuffer,
        top: (dy + 1) * TILE_SIZE,
        left: (dx + 1) * TILE_SIZE,
      });
    }
  }

  // Create base canvas
  const canvas = sharp({
    create: {
      width: gridSize,
      height: gridSize,
      channels: 4,
      background: { r: 200, g: 200, b: 200, alpha: 1 },
    },
  });

  return canvas.composite(composites).png().toBuffer();
}

/**
 * Extract the center tile from a 3x3 grid image
 */
export async function extractCenterTile(gridImage: Buffer): Promise<Buffer> {
  return sharp(gridImage)
    .extract({
      left: TILE_SIZE,
      top: TILE_SIZE,
      width: TILE_SIZE,
      height: TILE_SIZE,
    })
    .png()
    .toBuffer();
}

/**
 * Apply radial blending between two tiles
 * This helps smooth out minor alignment issues at tile edges
 */
export async function radialBlend(
  newTile: Buffer,
  oldTile: Buffer,
  blendRadius: number = 32
): Promise<Buffer> {
  // For now, we'll use a simple edge feathering approach
  // Create a mask that fades at the edges
  const maskSvg = `
    <svg width="${TILE_SIZE}" height="${TILE_SIZE}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="fadeTop" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" style="stop-color:black;stop-opacity:0" />
          <stop offset="${(blendRadius / TILE_SIZE) * 100}%" style="stop-color:white;stop-opacity:1" />
          <stop offset="${100 - (blendRadius / TILE_SIZE) * 100}%" style="stop-color:white;stop-opacity:1" />
          <stop offset="100%" style="stop-color:black;stop-opacity:0" />
        </linearGradient>
        <linearGradient id="fadeLeft" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style="stop-color:black;stop-opacity:0" />
          <stop offset="${(blendRadius / TILE_SIZE) * 100}%" style="stop-color:white;stop-opacity:1" />
          <stop offset="${100 - (blendRadius / TILE_SIZE) * 100}%" style="stop-color:white;stop-opacity:1" />
          <stop offset="100%" style="stop-color:black;stop-opacity:0" />
        </linearGradient>
      </defs>
      <rect fill="url(#fadeTop)" width="${TILE_SIZE}" height="${TILE_SIZE}"/>
    </svg>
  `;

  // For initial implementation, just return the new tile
  // Advanced blending can be added later if needed
  return newTile;
}

/**
 * Convert image to WebP format for efficient storage
 */
export async function convertToWebP(imageBuffer: Buffer, quality: number = 90): Promise<Buffer> {
  return sharp(imageBuffer)
    .webp({ quality })
    .toBuffer();
}

/**
 * Resize image to tile size if needed
 */
export async function resizeToTileSize(imageBuffer: Buffer): Promise<Buffer> {
  return sharp(imageBuffer)
    .resize(TILE_SIZE, TILE_SIZE, {
      fit: "cover",
      position: "center",
    })
    .png()
    .toBuffer();
}

/**
 * Get image metadata
 */
export async function getImageMetadata(imageBuffer: Buffer) {
  return sharp(imageBuffer).metadata();
}

/**
 * Create a default placeholder tile
 */
export async function createDefaultTile(): Promise<Buffer> {
  const svg = `
    <svg width="${TILE_SIZE}" height="${TILE_SIZE}" xmlns="http://www.w3.org/2000/svg">
      <rect fill="#f0f0f0" width="${TILE_SIZE}" height="${TILE_SIZE}"/>
      <circle cx="${TILE_SIZE / 2}" cy="${TILE_SIZE / 2}" r="40" fill="#d0d0d0"/>
      <text x="${TILE_SIZE / 2}" y="${TILE_SIZE / 2 + 5}" 
            font-family="Arial" font-size="14" fill="#999" 
            text-anchor="middle">Empty</text>
    </svg>
  `;

  return sharp(Buffer.from(svg))
    .png()
    .toBuffer();
}

/**
 * Generate a colorful fallback tile based on prompt and seed
 * Used when AI image generation is not available
 */
export async function generateFallbackTile(prompt: string, seed: string): Promise<Buffer> {
  // Generate deterministic colors from seed
  const hash = seed.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const hue1 = (hash % 360);
  const hue2 = ((hash * 137) % 360); // Golden angle for nice color harmony
  
  // Truncate prompt for display
  const displayPrompt = prompt.length > 40 ? prompt.substring(0, 37) + '...' : prompt;
  
  const svg = `
    <svg width="${TILE_SIZE}" height="${TILE_SIZE}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:hsl(${hue1}, 70%, 60%);stop-opacity:1" />
          <stop offset="100%" style="stop-color:hsl(${hue2}, 70%, 40%);stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect fill="url(#grad)" width="${TILE_SIZE}" height="${TILE_SIZE}"/>
      <rect fill="rgba(0,0,0,0.3)" x="10" y="${TILE_SIZE - 60}" width="${TILE_SIZE - 20}" height="50" rx="5"/>
      <text x="${TILE_SIZE / 2}" y="${TILE_SIZE - 35}" 
            font-family="Arial" font-size="12" fill="white" 
            text-anchor="middle" font-weight="bold">Generated Tile</text>
      <text x="${TILE_SIZE / 2}" y="${TILE_SIZE - 20}" 
            font-family="Arial" font-size="10" fill="rgba(255,255,255,0.8)" 
            text-anchor="middle">${displayPrompt.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</text>
    </svg>
  `;

  return sharp(Buffer.from(svg))
    .png()
    .toBuffer();
}
