import React, { useEffect, useRef, useState, useCallback } from "react";
import { Stage, Layer, Rect, Image as KonvaImage, Text } from "react-konva";
import { TileCoordinate, TILE_SIZE, MAX_ZOOM } from "@shared/types";
import { tileKey, tileToWorld, worldToTile, getVisibleTiles } from "@/lib/canvas";
import { trpc } from "@/lib/trpc";
import Konva from "konva";
import { toast } from "sonner";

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
  const [loadingTiles, setLoadingTiles] = useState<Set<string>>(new Set());
  const utils = trpc.useUtils();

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

  // Load tile images
  useEffect(() => {
    const loadTiles = async () => {
      for (const tile of visibleTiles) {
        const key = tileKey(tile);
        if (tileImages.has(key) || loadingTiles.has(key)) continue;

        setLoadingTiles((prev) => new Set(prev).add(key));

        try {
          const result = await utils.tiles.getImage.fetch(tile);
          const img = new window.Image();
          img.src = `data:${result.mimeType};base64,${result.data}`;
          
          img.onload = () => {
            setTileImages((prev) => new Map(prev).set(key, img));
            setLoadingTiles((prev) => {
              const next = new Set(prev);
              next.delete(key);
              return next;
            });
          };

          img.onerror = () => {
            console.error(`Failed to load tile image: ${key}`);
            setLoadingTiles((prev) => {
              const next = new Set(prev);
              next.delete(key);
              return next;
            });
          };
        } catch (error) {
          console.error(`Error loading tile ${key}:`, error);
          setLoadingTiles((prev) => {
            const next = new Set(prev);
            next.delete(key);
            return next;
          });
        }
      }
    };

    loadTiles();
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
            const isLoading = loadingTiles.has(key);

            return (
              <React.Fragment key={key}>
                {/* Tile background */}
                <Rect
                  x={worldPos.x}
                  y={worldPos.y}
                  width={TILE_SIZE}
                  height={TILE_SIZE}
                  fill={isLoading ? "#444" : "#333"}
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

                {/* Loading indicator */}
                {isLoading && (
                  <Text
                    x={worldPos.x + TILE_SIZE / 2 - 30}
                    y={worldPos.y + TILE_SIZE / 2 - 10}
                    text="Loading..."
                    fontSize={14}
                    fill="#999"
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
        <div className="text-xs text-gray-400 mt-2">
          Scroll to zoom • Drag to pan • Click tile to generate
        </div>
      </div>
    </div>
  );
}
