import React, { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TileCoordinate } from "@shared/types";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface GenerationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tileCoord: TileCoordinate | null;
  onSuccess?: () => void;
}

export default function GenerationModal({
  open,
  onOpenChange,
  tileCoord,
  onSuccess,
}: GenerationModalProps) {
  const [prompt, setPrompt] = useState("");
  const [stylePreset, setStylePreset] = useState<string | undefined>(undefined);

  const { data: stylePresets } = trpc.tiles.getStylePresets.useQuery();
  const generateMutation = trpc.tiles.generate.useMutation({
      onSuccess: () => {
        toast.success("Tile generated successfully!");
        onOpenChange(false);
        setPrompt("");
        setStylePreset(undefined);
        onSuccess?.();
      },
    onError: (error) => {
      toast.error(`Generation failed: ${error.message}`);
    },
  });

  const handleGenerate = () => {
    if (!tileCoord) return;
    if (!prompt.trim()) {
      toast.error("Please enter a prompt");
      return;
    }

    generateMutation.mutate({
      z: tileCoord.z,
      x: tileCoord.x,
      y: tileCoord.y,
      prompt: prompt.trim(),
      stylePreset: stylePreset && stylePreset !== "none" ? stylePreset : undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Generate Tile</DialogTitle>
          <DialogDescription>
            {tileCoord && (
              <span>
                Generating tile at coordinates ({tileCoord.x}, {tileCoord.y}, z{tileCoord.z})
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="prompt">Prompt</Label>
            <Textarea
              id="prompt"
              placeholder="Describe what you want to generate (e.g., 'isometric fantasy island with castle')"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={4}
              disabled={generateMutation.isPending}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="style">Style Preset (Optional)</Label>
            <Select value={stylePreset} onValueChange={(value) => setStylePreset(value === "none" ? undefined : value)} disabled={generateMutation.isPending}>
              <SelectTrigger id="style">
                <SelectValue placeholder="Select a style preset" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {stylePresets?.map((preset) => (
                  <SelectItem key={preset.key} value={preset.key}>
                    {preset.key.charAt(0).toUpperCase() + preset.key.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {stylePreset && stylePresets && (
              <p className="text-sm text-muted-foreground">
                {stylePresets.find((p) => p.key === stylePreset)?.description}
              </p>
            )}
          </div>

          <div className="bg-muted/50 p-3 rounded-lg text-sm space-y-1">
            <p className="font-medium">Generation Info:</p>
            <p className="text-muted-foreground">
              • The AI will consider neighboring tiles for seamless blending
            </p>
            <p className="text-muted-foreground">
              • Estimated cost: ~$0.05-0.07 per tile
            </p>
            <p className="text-muted-foreground">
              • Generation may take 10-30 seconds
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={generateMutation.isPending}
          >
            Cancel
          </Button>
          <Button onClick={handleGenerate} disabled={generateMutation.isPending || !prompt.trim()}>
            {generateMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Generate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
