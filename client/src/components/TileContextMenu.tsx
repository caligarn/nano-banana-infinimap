import React from "react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  ContextMenuSeparator,
} from "@/components/ui/context-menu";
import { TileCoordinate } from "@shared/types";
import { RotateCw, Trash2, Info } from "lucide-react";

interface TileContextMenuProps {
  children: React.ReactNode;
  tileCoord: TileCoordinate;
  onRegenerate?: (coord: TileCoordinate) => void;
  onDelete?: (coord: TileCoordinate) => void;
  onInfo?: (coord: TileCoordinate) => void;
}

export default function TileContextMenu({
  children,
  tileCoord,
  onRegenerate,
  onDelete,
  onInfo,
}: TileContextMenuProps) {
  return (
    <ContextMenu>
      <ContextMenuTrigger>{children}</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem onClick={() => onRegenerate?.(tileCoord)}>
          <RotateCw className="mr-2 h-4 w-4" />
          Regenerate
        </ContextMenuItem>
        <ContextMenuItem onClick={() => onDelete?.(tileCoord)}>
          <Trash2 className="mr-2 h-4 w-4" />
          Delete
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onClick={() => onInfo?.(tileCoord)}>
          <Info className="mr-2 h-4 w-4" />
          Tile Info
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
