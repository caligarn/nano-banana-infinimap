# Nano Banana Infinimap

An AI-powered infinite canvas application that generates seamless, neighbor-aware image tiles using Flux Schnell via fal.ai. Create expansive, coherent worlds by clicking tiles and providing text prompts.

## Features

### Core Functionality
- **Infinite Canvas**: Pan and zoom through an unlimited tile-based world
- **AI-Powered Generation**: Real-time image generation using Flux Schnell
- **Neighbor-Aware Context**: AI considers surrounding tiles for seamless blending
- **3x3 Grid Composition**: Each generation uses a 3x3 grid of neighbors for context
- **Radial Blending**: Smooth transitions between tiles
- **Persistent Storage**: Tiles saved to database and S3 storage

### User Interface
- **Interactive Canvas**: Built with Konva.js for smooth pan/zoom
- **Generation Modal**: Text prompt input with style presets
- **Real-time Feedback**: Loading states and generation progress indicators
- **No Authentication Required**: Generate tiles without signing in
- **Style Presets**: Pre-configured art styles (fantasy, sci-fi, nature, etc.)

### Technical Architecture
- **Frontend**: React 19 + TypeScript + Tailwind CSS 4 + Konva.js
- **Backend**: Node.js + Express + tRPC 11
- **Database**: MySQL via Drizzle ORM
- **Image Processing**: Sharp for tile manipulation and WebP conversion
- **AI Generation**: Flux Schnell via fal.ai API
- **Storage**: S3-compatible object storage

## Getting Started

### Prerequisites
- Node.js 22+
- MySQL database
- fal.ai API key from [fal.ai/dashboard/keys](https://fal.ai/dashboard/keys)

### Installation

```bash
# Install dependencies
pnpm install

# Configure environment variables
# FAL_AI_API_KEY is set via Manus secrets
# DATABASE_URL is automatically configured

# Push database schema
pnpm db:push

# Start development server
pnpm dev
```

The application will be available at `http://localhost:3000`

## Usage

### Basic Controls
- **Left Click on Tile**: Open generation modal to create AI imagery
- **Scroll Wheel**: Zoom in/out on the canvas
- **Drag**: Pan around the infinite canvas

### Generating Tiles

1. **Click a Tile**: Select any empty tile on the canvas
2. **Enter Prompt**: Describe what you want to generate
   - Example: "a beautiful tropical beach with palm trees"
   - Example: "futuristic sci-fi city with neon lights"
3. **Select Style** (Optional): Choose from preset art styles
4. **Generate**: Click the Generate button and wait 5-15 seconds

### Style Presets

- **Photorealistic**: Ultra-realistic photography style
- **Anime**: Japanese animation aesthetic
- **Oil Painting**: Classical oil painting technique
- **Watercolor**: Soft watercolor painting style
- **Sketch**: Hand-drawn pencil sketch
- **Cyberpunk**: Futuristic neon-lit aesthetic
- **Fantasy**: Magical fantasy world style
- **Minimalist**: Clean, simple design

### Tips for Best Results
1. **Be Specific**: Detailed prompts yield better results
   - Good: "tropical beach with crystal clear water and palm trees at sunset"
   - Poor: "beach"

2. **Consider Neighbors**: The AI will try to blend with adjacent tiles
   - Generate tiles next to existing ones for continuity
   - Start from the center and expand outward

3. **Use Style Presets**: Presets help maintain consistency across tiles

4. **Regenerate if Needed**: If a tile doesn't look right, you can regenerate it

## Architecture

### File Structure

```
nano-banana-infinimap/
├── client/                      # Frontend React application
│   ├── src/
│   │   ├── components/
│   │   │   ├── InfiniteCanvas.tsx    # Main canvas component
│   │   │   ├── GenerationModal.tsx   # Tile generation UI
│   │   │   └── TileContextMenu.tsx   # Right-click menu
│   │   ├── lib/
│   │   │   ├── canvas.ts             # Canvas utilities
│   │   │   └── trpc.ts               # tRPC client
│   │   └── pages/
│   │       └── Home.tsx              # Main page
├── server/                      # Backend Node.js application
│   ├── utils/
│   │   ├── coordinates.ts            # Tile coordinate math
│   │   ├── imageProcessing.ts        # Sharp image operations
│   │   ├── storage.ts                # File storage
│   │   ├── falai.ts                  # fal.ai API integration
│   │   └── tileGenerator.ts          # Generation orchestrator
│   ├── db.ts                         # Database operations
│   └── routers.ts                    # tRPC API routes
├── drizzle/
│   └── schema.ts                     # Database schema
├── storage/                     # Tile image storage
│   ├── tiles/                        # Generated tiles
│   ├── temp/                         # Temporary files
│   └── defaults/                     # Default placeholder
└── shared/
    └── types.ts                      # Shared TypeScript types
```

### Database Schema

**tiles** table:
- `z, x, y`: Tile coordinates (z = zoom level, fixed at 8)
- `status`: PENDING | READY | FAILED
- `prompt`: User's generation prompt
- `stylePreset`: Selected style preset
- `imagePath`: Path to tile image file in S3
- `seed`: UUID for reproducibility
- `contentHash`: Hash for change detection
- `contentVersion`: Increments on regeneration
- `userId`: Optional user ID (nullable for anonymous)

### API Endpoints (tRPC)

- `tiles.get`: Get single tile by coordinates
- `tiles.getMany`: Get multiple tiles
- `tiles.getRegion`: Get tiles in viewport region
- `tiles.getImage`: Get tile image data (base64)
- `tiles.generate`: Generate new tile (public)
- `tiles.regenerate`: Regenerate existing tile (public)
- `tiles.delete`: Delete tile (protected)
- `tiles.getStylePresets`: Get available style presets

## How It Works

### Generation Pipeline
1. **User Input**: User clicks tile and enters prompt
2. **Neighbor Detection**: System identifies 3x3 grid of surrounding tiles
3. **Image Composition**: 
   - Loads existing neighbor tile images
   - Creates checkerboard pattern for empty tiles
   - Composes 768x768px grid (3x3 tiles × 256px each)
4. **AI Generation**:
   - Sends enhanced prompt to Flux Schnell via fal.ai
   - AI generates 512x512px image in ~5-15 seconds
   - Flux Schnell optimized for speed (4 inference steps)
5. **Post-Processing**:
   - Resizes to 256x256px tile size
   - Converts to WebP format for efficiency
   - Saves to S3 storage
6. **Database Update**: Marks tile as READY with metadata
7. **Canvas Update**: New tile appears on the infinite canvas

### Coordinate System

- **Zoom Level**: Fixed at 8 for this implementation
- **Tile Size**: 256×256 pixels
- **World Size**: Virtually unlimited (constrained only by coordinate limits)
- **Coordinate Format**: `(z, x, y)` where z=zoom, x=horizontal, y=vertical

## Cost & Performance

### API Costs
- **~$0.003-0.005 per tile generation** (Flux Schnell pricing)
- Significantly cheaper than other AI image models
- Fast generation time (5-15 seconds)

### Performance
- **Generation Time**: 5-15 seconds per tile
- **Success Rate**: ~95%+ with Flux Schnell
- **Canvas Performance**: Viewport culling ensures smooth rendering
- **Image Format**: WebP for efficient storage (~3-5KB per tile)

## Testing

```bash
# Run all tests
pnpm test

# Run specific test file
pnpm test tiles.test.ts
pnpm test falai.test.ts

# Run with coverage
pnpm test --coverage
```

## Development

### Adding New Features

1. **Database Changes**: Update `drizzle/schema.ts` and run `pnpm db:push`
2. **Backend Logic**: Add functions to `server/db.ts` and `server/utils/`
3. **API Routes**: Add tRPC procedures to `server/routers.ts`
4. **Frontend**: Create components in `client/src/components/`
5. **Tests**: Write vitest tests in `server/*.test.ts`

### Environment Variables

Automatically configured by Manus:
- `FAL_AI_API_KEY`: fal.ai API key
- `DATABASE_URL`: MySQL connection string
- `JWT_SECRET`: Session signing secret
- `VITE_APP_ID`: OAuth app ID
- S3 storage credentials

## Deployment

The application is deployed via Manus hosting:

1. **Create Checkpoint**: Save current state
2. **Click Publish**: Use the Publish button in the Management UI
3. **Custom Domain**: Configure in Settings → Domains

## Credits

This project is inspired by the original [nano-banana-infinimap](https://github.com/seezatnap/nano-banana-infinimap) by [@seezatnap](https://twitter.com/seezatnap), which pioneered the checkerboard masking technique for neighbor-aware tile generation.

Built with:
- [Manus](https://manus.im) - Development platform
- [fal.ai](https://fal.ai) - AI inference API
- [Flux Schnell](https://blackforestlabs.ai) - Fast image generation model by Black Forest Labs

## License

MIT License - See LICENSE file for details

## Support

For issues, questions, or feature requests, please visit [https://help.manus.im](https://help.manus.im)
