import { describe, expect, it, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import type { User } from "../drizzle/schema";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createTestContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@example.com",
    name: "Test User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return ctx;
}

describe("Tile Operations", () => {
  it("should get style presets", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const presets = await caller.tiles.getStylePresets();

    expect(presets).toBeDefined();
    expect(Array.isArray(presets)).toBe(true);
    expect(presets.length).toBeGreaterThan(0);
    expect(presets[0]).toHaveProperty("key");
    expect(presets[0]).toHaveProperty("description");
  });

  it("should get a tile by coordinates", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const tile = await caller.tiles.get({ z: 8, x: 0, y: 0 });

    // Tile may or may not exist, but query should not throw
    expect(tile === null || typeof tile === "object").toBe(true);
  });

  it("should get tile image (default placeholder)", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.tiles.getImage({ z: 8, x: 999, y: 999 });

    expect(result).toBeDefined();
    expect(result).toHaveProperty("data");
    expect(result).toHaveProperty("mimeType");
    expect(typeof result.data).toBe("string");
    expect(result.data.length).toBeGreaterThan(0);
  });

  it("should get multiple tiles", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const tiles = await caller.tiles.getMany({
      coords: [
        { z: 8, x: 0, y: 0 },
        { z: 8, x: 1, y: 0 },
        { z: 8, x: 0, y: 1 },
      ],
    });

    expect(Array.isArray(tiles)).toBe(true);
  });

  it("should get tiles in a region", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const tiles = await caller.tiles.getRegion({
      z: 8,
      minX: 0,
      maxX: 2,
      minY: 0,
      maxY: 2,
    });

    expect(Array.isArray(tiles)).toBe(true);
  });

  it("should validate tile coordinates", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // Invalid zoom level
    await expect(
      caller.tiles.get({ z: 10, x: 0, y: 0 })
    ).rejects.toThrow();

    // Valid coordinates should not throw
    await expect(
      caller.tiles.get({ z: 8, x: 0, y: 0 })
    ).resolves.toBeDefined();
  });
});

describe("Tile Generation", () => {
  it("should allow generation without authentication", async () => {
    // Create context without user
    const ctx: TrpcContext = {
      user: null,
      req: {
        protocol: "https",
        headers: {},
      } as TrpcContext["req"],
      res: {
        clearCookie: () => {},
      } as TrpcContext["res"],
    };

    const caller = appRouter.createCaller(ctx);

    // Should not throw authentication error
    // May fail for other reasons (like Gemini API not available), but not auth
    try {
      await caller.tiles.generate({
        z: 8,
        x: 0,
        y: 0,
        prompt: "test prompt",
      });
      expect(true).toBe(true);
    } catch (error: any) {
      // Should not be an authentication error
      expect(error.message).not.toContain("UNAUTHORIZED");
    }
  }, 60000); // 60 second timeout for AI generation

  it("should validate prompt length", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // Empty prompt
    await expect(
      caller.tiles.generate({
        z: 8,
        x: 0,
        y: 0,
        prompt: "",
      })
    ).rejects.toThrow();

    // Too long prompt (over 1000 chars)
    const longPrompt = "a".repeat(1001);
    await expect(
      caller.tiles.generate({
        z: 8,
        x: 0,
        y: 0,
        prompt: longPrompt,
      })
    ).rejects.toThrow();
  });
});
