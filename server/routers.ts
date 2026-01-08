import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import { getTile, getTiles, getTilesInRegion } from "./db";
import { generateTile, regenerateTile, deleteTileData } from "./utils/tileGenerator";
import { loadTileImage, loadDefaultTile } from "./utils/storage";
import { createDefaultTile } from "./utils/imageProcessing";
import { STYLE_PRESETS } from "@shared/types";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  tiles: router({
    get: publicProcedure
      .input(z.object({ z: z.number().int().min(0).max(8), x: z.number().int(), y: z.number().int() }))
      .query(async ({ input }) => await getTile(input)),

    getMany: publicProcedure
      .input(z.object({ coords: z.array(z.object({ z: z.number().int().min(0).max(8), x: z.number().int(), y: z.number().int() })) }))
      .query(async ({ input }) => await getTiles(input.coords)),

    getRegion: publicProcedure
      .input(z.object({ z: z.number().int().min(0).max(8), minX: z.number().int(), maxX: z.number().int(), minY: z.number().int(), maxY: z.number().int() }))
      .query(async ({ input }) => await getTilesInRegion(input.z, input.minX, input.maxX, input.minY, input.maxY)),

    getImage: publicProcedure
      .input(z.object({ z: z.number().int().min(0).max(8), x: z.number().int(), y: z.number().int() }))
      .query(async ({ input }) => {
        const imageBuffer = await loadTileImage(input);
        if (!imageBuffer) {
          let defaultBuffer = await loadDefaultTile();
          if (!defaultBuffer) {
            defaultBuffer = await createDefaultTile();
            const { saveDefaultTile } = await import("./utils/storage");
            await saveDefaultTile(defaultBuffer);
          }
          return { data: defaultBuffer.toString("base64"), mimeType: "image/png" };
        }
        return { data: imageBuffer.toString("base64"), mimeType: "image/webp" };
      }),

    generate: protectedProcedure
      .input(z.object({ z: z.number().int().min(0).max(8), x: z.number().int(), y: z.number().int(), prompt: z.string().min(1).max(1000), stylePreset: z.enum(Object.keys(STYLE_PRESETS) as [string, ...string[]]).optional() }))
      .mutation(async ({ input, ctx }) => {
        const result = await generateTile({ z: input.z, x: input.x, y: input.y }, { prompt: input.prompt, stylePreset: input.stylePreset as any, userId: ctx.user.id });
        if (!result.success) throw new Error(result.error || "Generation failed");
        const tile = await getTile({ z: input.z, x: input.x, y: input.y });
        return { success: true, tile };
      }),

    regenerate: protectedProcedure
      .input(z.object({ z: z.number().int().min(0).max(8), x: z.number().int(), y: z.number().int(), prompt: z.string().min(1).max(1000), stylePreset: z.enum(Object.keys(STYLE_PRESETS) as [string, ...string[]]).optional() }))
      .mutation(async ({ input, ctx }) => {
        const result = await regenerateTile({ z: input.z, x: input.x, y: input.y }, { prompt: input.prompt, stylePreset: input.stylePreset as any, userId: ctx.user.id });
        if (!result.success) throw new Error(result.error || "Regeneration failed");
        const tile = await getTile({ z: input.z, x: input.x, y: input.y });
        return { success: true, tile };
      }),

    delete: protectedProcedure
      .input(z.object({ z: z.number().int().min(0).max(8), x: z.number().int(), y: z.number().int() }))
      .mutation(async ({ input }) => {
        await deleteTileData(input);
        return { success: true };
      }),

    getStylePresets: publicProcedure.query(() => {
      return Object.entries(STYLE_PRESETS).map(([key, description]) => ({ key, description }));
    }),
  }),
});

export type AppRouter = typeof appRouter;
