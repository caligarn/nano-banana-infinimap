import React, { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { getLoginUrl } from "@/const";
import InfiniteCanvas from "@/components/InfiniteCanvas";
import GenerationModal from "@/components/GenerationModal";
import { TileCoordinate } from "@shared/types";
import { toast } from "sonner";
import { LogOut, Info } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function Home() {
  const { user, loading, isAuthenticated, logout } = useAuth();
  const [generationModalOpen, setGenerationModalOpen] = useState(false);
  const [selectedTile, setSelectedTile] = useState<TileCoordinate | null>(null);
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0);

  const handleTileClick = (coord: TileCoordinate) => {
    if (!isAuthenticated) {
      toast.error("Please log in to generate tiles");
      return;
    }

    setSelectedTile(coord);
    setGenerationModalOpen(true);
  };

  const handleGenerationSuccess = () => {
    // Refresh canvas by changing key
    setCanvasKey((prev) => prev + 1);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen overflow-hidden">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-black/70 to-transparent">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-white">Nano Banana Infinimap</h1>
            <Button
              variant="ghost"
              size="sm"
              className="text-white hover:bg-white/20"
              onClick={() => setInfoModalOpen(true)}
            >
              <Info className="h-4 w-4 mr-2" />
              About
            </Button>
          </div>

          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <>
                <span className="text-white text-sm">{user?.name || user?.email}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-white hover:bg-white/20"
                  onClick={() => logout()}
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </Button>
              </>
            ) : (
              <Button
                variant="default"
                size="sm"
                onClick={() => (window.location.href = getLoginUrl())}
              >
                Login to Generate
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Canvas */}
      <InfiniteCanvas key={canvasKey} onTileClick={handleTileClick} />

      {/* Generation Modal */}
      <GenerationModal
        open={generationModalOpen}
        onOpenChange={setGenerationModalOpen}
        tileCoord={selectedTile}
        onSuccess={handleGenerationSuccess}
      />

      {/* Info Modal */}
      <Dialog open={infoModalOpen} onOpenChange={setInfoModalOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>About Nano Banana Infinimap</DialogTitle>
            <DialogDescription>
              An AI-powered infinite canvas for generating seamless, neighbor-aware imagery
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 text-sm">
            <div>
              <h3 className="font-semibold mb-2">How It Works</h3>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>Click any tile to generate AI-powered imagery</li>
                <li>The AI considers neighboring tiles for seamless blending</li>
                <li>Uses Gemini 2.5 Flash Image for generation</li>
                <li>Scroll to zoom, drag to pan the infinite canvas</li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Features</h3>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>3x3 neighbor-aware tile generation</li>
                <li>Checkerboard masking for empty tiles</li>
                <li>Radial blending for seamless transitions</li>
                <li>Style presets for different art styles</li>
                <li>Persistent tile storage</li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Controls</h3>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li><strong>Left Click:</strong> Generate tile</li>
                <li><strong>Scroll Wheel:</strong> Zoom in/out</li>
                <li><strong>Drag:</strong> Pan the canvas</li>
              </ul>
            </div>

            <div className="bg-muted/50 p-3 rounded-lg">
              <p className="text-xs text-muted-foreground">
                <strong>Note:</strong> This is an experimental project inspired by the original
                nano-banana-infinimap. Image generation costs approximately $0.05-0.07 per tile.
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
