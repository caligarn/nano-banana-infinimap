# HexNetok - TODO

## Phase 1: Project Setup
- [x] Install Konva.js and React Konva dependencies
- [x] Install Sharp for image processing
- [x] Install Google Generative AI SDK
- [x] Set up project file structure

## Phase 2: Database & Backend
- [x] Create tiles table schema with coordinates, status, prompts
- [x] Create generation_queue table for async processing
- [x] Implement tile CRUD operations in db.ts
- [x] Create tRPC procedures for tile operations

## Phase 3: Image Processing Pipeline
- [x] Implement checkerboard pattern generator
- [x] Create 3x3 neighbor composition function
- [x] Build radial blending algorithm with Sharp
- [x] Implement tile extraction from generated images
- [x] Set up file storage for WebP tiles

## Phase 4: Gemini API Integration
- [x] Configure Gemini API client
- [x] Create generation orchestrator with neighbor awareness
- [x] Implement prompt enhancement system
- [x] Add error handling and retry logic
- [x] Create generation queue processor

## Phase 5: Infinite Canvas UI
- [x] Set up Konva Stage with pan and zoom
- [x] Implement tile grid rendering system
- [x] Add viewport culling for performance
- [x] Create tile coordinate system
- [x] Implement default placeholder tiles

## Phase 6: Generation Modal & Controls
- [x] Build generation modal with prompt input
- [x] Add style preset selector
- [x] Create tile context menu (regenerate, delete, info)
- [x] Implement tile metadata display
- [x] Add cost estimation display

## Phase 7: Real-time Feedback
- [x] Add loading states during generation
- [x] Implement progress indicators
- [x] Create tile preview before accepting
- [x] Add error notifications with toast
- [x] Show generation status updates

## Phase 8: Testing & Optimization
- [x] Test tile generation with various prompts
- [x] Verify neighbor-aware blending works
- [x] Test pan/zoom performance
- [x] Optimize image loading and caching
- [x] Write vitest tests for core functions
- [ ] Create initial checkpoint

## Phase 9: Documentation
- [ ] Add usage instructions
- [ ] Document API endpoints
- [ ] Create example prompts guide


## New Changes
- [x] Change tile generation from protectedProcedure to publicProcedure
- [x] Change regenerate from protectedProcedure to publicProcedure
- [x] Remove login requirement from frontend tile click handler
- [x] Update UI to remove login button and auth checks
- [x] Test anonymous tile generation


## Bug Fixes
- [x] Fix Select component error - remove empty string SelectItem value


## Critical Bugs
- [x] Fix tile images not displaying - showing checkerboard instead
- [x] Debug tile generation and storage
- [x] Verify default tile creation
- [x] Check tRPC image loading endpoint
- [x] Improved fallback tile generation with colorful gradients


## Fal.ai Integration
- [x] Request FAL_AI_API_KEY from user
- [x] Replace Gemini image generation with Flux Schnell
- [x] Implement fal.ai API client
- [x] Update tile generation to use Flux Schnell
- [x] Test real AI image generation end-to-end
- [x] Update README with fal.ai information


## Project Rename
- [x] Update project name in package.json
- [x] Update title in client/index.html
- [x] Update title in Home.tsx
- [x] Update README.md with new name
- [x] VITE_APP_TITLE (built-in, cannot be modified via webdev_edit_secrets)
