import { TileCoordinate, TILE_SIZE, MAX_ZOOM } from "@shared/types";

/**
 * Canvas utilities for coordinate conversion and tile management
 */

/**
 * Convert world pixel coordinates to tile coordinates
 */
export function worldToTile(worldX: number, worldY: number, zoom: number): TileCoordinate {
  return {
    z: zoom,
    x: Math.floor(worldX / TILE_SIZE),
    y: Math.floor(worldY / TILE_SIZE),
  };
}

/**
 * Convert tile coordinates to world pixel coordinates (top-left corner)
 */
export function tileToWorld(coord: TileCoordinate): { x: number; y: number } {
  return {
    x: coord.x * TILE_SIZE,
    y: coord.y * TILE_SIZE,
  };
}

/**
 * Get tiles visible in the current viewport
 */
export function getVisibleTiles(
  viewportX: number,
  viewportY: number,
  viewportWidth: number,
  viewportHeight: number,
  zoom: number,
  scale: number
): TileCoordinate[] {
  // Calculate world coordinates of viewport corners
  const worldX = -viewportX / scale;
  const worldY = -viewportY / scale;
  const worldWidth = viewportWidth / scale;
  const worldHeight = viewportHeight / scale;

  // Calculate tile range
  const minTileX = Math.floor(worldX / TILE_SIZE);
  const minTileY = Math.floor(worldY / TILE_SIZE);
  const maxTileX = Math.ceil((worldX + worldWidth) / TILE_SIZE);
  const maxTileY = Math.ceil((worldY + worldHeight) / TILE_SIZE);

  // Generate tile coordinates
  const tiles: TileCoordinate[] = [];
  for (let y = minTileY; y <= maxTileY; y++) {
    for (let x = minTileX; x <= maxTileX; x++) {
      tiles.push({ z: zoom, x, y });
    }
  }

  return tiles;
}

/**
 * Generate a unique key for a tile
 */
export function tileKey(coord: TileCoordinate): string {
  return `${coord.z}_${coord.x}_${coord.y}`;
}

/**
 * Check if two coordinates are equal
 */
export function coordsEqual(a: TileCoordinate, b: TileCoordinate): boolean {
  return a.z === b.z && a.x === b.x && a.y === b.y;
}

/**
 * Clamp a value between min and max
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Calculate the maximum tiles at a given zoom level
 */
export function getMaxTilesAtZoom(zoom: number): number {
  return Math.pow(2, zoom);
}

/**
 * Check if tile coordinates are valid
 */
export function isValidTileCoord(coord: TileCoordinate): boolean {
  if (coord.z < 0 || coord.z > MAX_ZOOM) return false;
  const maxTiles = getMaxTilesAtZoom(coord.z);
  return coord.x >= 0 && coord.x < maxTiles && coord.y >= 0 && coord.y < maxTiles;
}
