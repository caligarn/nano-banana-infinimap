import React, { useEffect, useRef, useState, useCallback } from "react";
import { Stage, Layer, Rect, Image as KonvaImage, Text } from "react-konva";
import { TileCoordinate, TILE_SIZE, MAX_ZOOM } from "@shared/types";
import { tileKey, tileToWorld, getVisibleTiles } from "@/lib/canvas";
import { trpc } from "@/lib/trpc";
import Konva from "konva";

interface InfiniteCanvasProps {
  onTileClick?: (coord: TileCoordinate) => void;
  onTileRightClick?: (coord: TileCoordinate) => void;
}

export default function InfiniteCanvas({ onTileClick, onTileRightClick }: InfiniteCanvasProps) {
  const stageRef = useRef<Konva.Stage>(null);
  const [stageSize, setStageSize] = useState({ width: window.innerWidth, height: window.innerHeight });
  const [stagePos, setStagePos] = useState({ x: 0, y: 0 });
  const [stageScale, setStageScale] = useState(1);
  const [zoom, setZoom] = useState(MAX_ZOOM);
  const [visibleTiles, setVisibleTiles] = useState<TileCoordinate[]>([]);
  const [tileImages, setTileImages] = useState<Map<string, HTMLImageElement>>(new Map());

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      setStageSize({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Update visible tiles when viewport changes
  useEffect(() => {
    const tiles = getVisibleTiles(
      stagePos.x,
      stagePos.y,
      stageSize.width,
      stageSize.height,
      zoom,
      stageScale
    );
    setVisibleTiles(tiles);
  }, [stagePos, stageSize, stageScale, zoom]);

  // Load tile images when visible tiles change
  useEffect(() => {
    const loadTileImage = async (tile: TileCoordinate) => {
      const key = tileKey(tile);
      
      // Skip if already loaded
      if (tileImages.has(key)) return;

      try {
        // Fetch tile image from backend
        const response = await fetch(
          `/api/trpc/tiles.getImage?input=${encodeURIComponent(
            JSON.stringify({ json: tile })
          )}`
        );
        
        const data = await response.json();
        
        if (data.result?.data?.json) {
          const { data: imageData, mimeType } = data.result.data.json;
          const img = new window.Image();
          img.src = `data:${mimeType};base64,${imageData}`;
          
          img.onload = () => {
            setTileImages((prev) => new Map(prev).set(key, img));
          };

          img.onerror = () => {
            console.error(`Failed to load tile image: ${key}`);
          };
        }
      } catch (error) {
        console.error(`Error loading tile ${key}:`, error);
      }
    };

    // Load all visible tiles
    visibleTiles.forEach((tile) => {
      loadTileImage(tile);
    });
  }, [visibleTiles]);

  // Handle wheel zoom
  const handleWheel = useCallback((e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;

    const oldScale = stage.scaleX();
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const mousePointTo = {
      x: (pointer.x - stage.x()) / oldScale,
      y: (pointer.y - stage.y()) / oldScale,
    };

    const direction = e.evt.deltaY > 0 ? -1 : 1;
    const scaleBy = 1.1;
    const newScale = direction > 0 ? oldScale * scaleBy : oldScale / scaleBy;

    // Clamp scale
    const clampedScale = Math.max(0.1, Math.min(5, newScale));

    setStageScale(clampedScale);

    const newPos = {
      x: pointer.x - mousePointTo.x * clampedScale,
      y: pointer.y - mousePointTo.y * clampedScale,
    };

    setStagePos(newPos);
  }, []);

  // Handle tile click
  const handleTileClick = useCallback(
    (coord: TileCoordinate, e: Konva.KonvaEventObject<MouseEvent>) => {
      if (e.evt.button === 0) {
        // Left click
        onTileClick?.(coord);
      } else if (e.evt.button === 2) {
        // Right click
        e.evt.preventDefault();
        onTileRightClick?.(coord);
      }
    },
    [onTileClick, onTileRightClick]
  );

  return (
    <div className="w-full h-screen bg-gray-900">
      <Stage
        ref={stageRef}
        width={stageSize.width}
        height={stageSize.height}
        draggable
        onWheel={handleWheel}
        x={stagePos.x}
        y={stagePos.y}
        scaleX={stageScale}
        scaleY={stageScale}
        onDragEnd={(e) => {
          setStagePos({ x: e.target.x(), y: e.target.y() });
        }}
      >
        <Layer>
          {visibleTiles.map((tile) => {
            const worldPos = tileToWorld(tile);
            const key = tileKey(tile);
            const image = tileImages.get(key);

            return (
              <React.Fragment key={key}>
                {/* Tile background */}
                <Rect
                  x={worldPos.x}
                  y={worldPos.y}
                  width={TILE_SIZE}
                  height={TILE_SIZE}
                  fill="#333"
                  stroke="#555"
                  strokeWidth={1}
                  onClick={(e) => handleTileClick(tile, e)}
                  onContextMenu={(e) => handleTileClick(tile, e)}
                />

                {/* Tile image */}
                {image && (
                  <KonvaImage
                    x={worldPos.x}
                    y={worldPos.y}
                    width={TILE_SIZE}
                    height={TILE_SIZE}
                    image={image}
                    onClick={(e) => handleTileClick(tile, e)}
                    onContextMenu={(e) => handleTileClick(tile, e)}
                  />
                )}

                {/* Tile coordinates (for debugging) */}
                <Text
                  x={worldPos.x + 4}
                  y={worldPos.y + 4}
                  text={`${tile.x},${tile.y}`}
                  fontSize={10}
                  fill="#666"
                />
              </React.Fragment>
            );
          })}
        </Layer>
      </Stage>

      {/* UI Overlay */}
      <div className="absolute top-4 left-4 bg-black/70 text-white px-4 py-2 rounded-lg text-sm">
        <div>Zoom: {zoom}</div>
        <div>Scale: {stageScale.toFixed(2)}x</div>
        <div>Tiles: {visibleTiles.length}</div>
        <div>Loaded: {tileImages.size}</div>
        <div className="text-xs text-gray-400 mt-2">
          Scroll to zoom • Drag to pan • Click tile to generate
        </div>
      </div>
    </div>
  );
}
