import { beforeEach, describe, expect, it, vi } from "vitest";

import { ConflictError } from "@/shared/actions/safe-action";

vi.mock("./repository", () => ({
  apartmentRepository: {
    list: vi.fn(),
    listImages: vi.fn(),
    findStatus: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    markSold: vi.fn(),
    imageKeys: vi.fn(),
    remove: vi.fn(),
    countImages: vi.fn(),
    addImage: vi.fn(),
    removeImage: vi.fn(),
    browse: vi.fn(),
    findAvailable: vi.fn(),
    sitemapEntries: vi.fn(),
  },
}));
vi.mock("@/shared/storage/s3", () => ({
  putImage: vi.fn(),
  deleteObject: vi.fn(),
  publicUrl: (key: string) => `http://cdn/${key}`,
}));
vi.mock("@/shared/auth/guard", () => ({
  requireRole: vi.fn(),
  UnauthorizedError: class extends Error {},
  ForbiddenError: class extends Error {},
}));

import { deleteObject, putImage } from "@/shared/storage/s3";

import { apartmentRepository as repo } from "./repository";
import { apartmentService } from "./service";

const input = { address: "Lot 12", priceMga: 90_000_000, siteId: 1 };
const file = new File(["x"], "a.png", { type: "image/png" });
const pgError = (code: string) => Object.assign(new Error("pg"), { code });

describe("apartmentService", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(repo.findStatus).mockResolvedValue("AVAILABLE");
  });

  it("lists apartments with their image URLs", async () => {
    vi.mocked(repo.list).mockResolvedValue([{ id: 1 }, { id: 2 }] as never);
    vi.mocked(repo.listImages).mockResolvedValue([
      { id: 7, apartmentId: 2, key: "k/a.png" },
    ] as never);
    const rows = await apartmentService.list();
    expect(rows[0]?.images).toEqual([]);
    expect(rows[1]?.images).toEqual([{ id: 7, url: "http://cdn/k/a.png" }]);
  });

  it("refuses to edit or delete a sold apartment", async () => {
    vi.mocked(repo.findStatus).mockResolvedValue("SOLD");
    await expect(apartmentService.update(1, input)).rejects.toBeInstanceOf(ConflictError);
    await expect(apartmentService.remove(1)).rejects.toBeInstanceOf(ConflictError);
    expect(repo.update).not.toHaveBeenCalled();
    expect(repo.remove).not.toHaveBeenCalled();
  });

  it("reports a missing apartment", async () => {
    vi.mocked(repo.findStatus).mockResolvedValue(undefined as never);
    await expect(apartmentService.update(9, input)).rejects.toThrow("introuvable");
  });

  it("maps foreign key violations to a ConflictError", async () => {
    vi.mocked(repo.create).mockRejectedValue(pgError("23503"));
    await expect(apartmentService.create(input)).rejects.toBeInstanceOf(ConflictError);
  });

  it("deletes the stored images when removing an apartment, even if storage fails", async () => {
    vi.mocked(repo.imageKeys).mockResolvedValue(["a.png", "b.png"]);
    vi.mocked(repo.remove).mockResolvedValue(true);
    vi.mocked(deleteObject)
      .mockRejectedValueOnce(new Error("s3 down"))
      .mockResolvedValue(undefined);
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await expect(apartmentService.remove(1)).resolves.toBeUndefined();
    expect(deleteObject).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });

  it("stores an uploaded image at the next position", async () => {
    vi.mocked(repo.countImages).mockResolvedValue(2);
    vi.mocked(putImage).mockResolvedValue("apartments/1/x.png");
    vi.mocked(repo.addImage).mockResolvedValue({ id: 5 } as never);
    await apartmentService.addImage(1, file);
    expect(repo.addImage).toHaveBeenCalledWith(1, "apartments/1/x.png", 2);
  });

  it("enforces the image limit before uploading", async () => {
    vi.mocked(repo.countImages).mockResolvedValue(10);
    await expect(apartmentService.addImage(1, file)).rejects.toBeInstanceOf(ConflictError);
    expect(putImage).not.toHaveBeenCalled();
  });

  it("turns a rejected image into a ConflictError", async () => {
    vi.mocked(repo.countImages).mockResolvedValue(0);
    vi.mocked(putImage).mockRejectedValue(new Error("Unsupported image type"));
    await expect(apartmentService.addImage(1, file)).rejects.toBeInstanceOf(ConflictError);
  });

  it("removes the uploaded object when the database insert fails", async () => {
    vi.mocked(repo.countImages).mockResolvedValue(0);
    vi.mocked(putImage).mockResolvedValue("apartments/1/x.png");
    vi.mocked(repo.addImage).mockRejectedValue(pgError("23503"));
    vi.mocked(deleteObject).mockResolvedValue(undefined);
    await expect(apartmentService.addImage(1, file)).rejects.toBeInstanceOf(ConflictError);
    expect(deleteObject).toHaveBeenCalledWith("apartments/1/x.png");
  });

  it("marks an apartment sold and returns its price, or refuses when unavailable", async () => {
    const tx = {} as never;
    vi.mocked(repo.markSold).mockResolvedValueOnce(90_000_000);
    await expect(apartmentService.markSold(tx, 1)).resolves.toBe(90_000_000);
    vi.mocked(repo.markSold).mockResolvedValueOnce(undefined as never);
    await expect(apartmentService.markSold(tx, 1)).rejects.toBeInstanceOf(ConflictError);
  });

  it("removes an image row and its object, or reports it missing", async () => {
    vi.mocked(repo.removeImage)
      .mockResolvedValueOnce("k.png")
      .mockResolvedValueOnce(undefined as never);
    vi.mocked(deleteObject).mockResolvedValue(undefined);
    await apartmentService.removeImage(3);
    expect(deleteObject).toHaveBeenCalledWith("k.png");
    await expect(apartmentService.removeImage(4)).rejects.toBeInstanceOf(ConflictError);
  });

  describe("public catalogue", () => {
    const filter = { page: 1 };

    it("computes the page count and picks the first image as cover", async () => {
      vi.mocked(repo.browse).mockResolvedValue({
        rows: [{ id: 1 }, { id: 2 }],
        total: 25,
      } as never);
      vi.mocked(repo.listImages).mockResolvedValue([
        { id: 1, apartmentId: 2, key: "b.png" },
        { id: 2, apartmentId: 2, key: "c.png" },
      ] as never);
      const result = await apartmentService.browse(filter);
      expect(repo.browse).toHaveBeenCalledWith(filter, 12, 0);
      expect(result).toMatchObject({ total: 25, page: 1, pageCount: 3 });
      expect(result.items[0]?.coverUrl).toBeNull();
      expect(result.items[1]?.coverUrl).toBe("http://cdn/b.png");
    });

    it("clamps a page past the end to the last page", async () => {
      vi.mocked(repo.browse)
        .mockResolvedValueOnce({ rows: [], total: 25 } as never)
        .mockResolvedValueOnce({ rows: [{ id: 1 }], total: 25 } as never);
      vi.mocked(repo.listImages).mockResolvedValue([]);
      const result = await apartmentService.browse({ page: 99 });
      expect(repo.browse).toHaveBeenLastCalledWith({ page: 99 }, 12, 24);
      expect(result.page).toBe(3);
      expect(result.items).toHaveLength(1);
    });

    it("handles an empty catalogue", async () => {
      vi.mocked(repo.browse).mockResolvedValue({ rows: [], total: 0 } as never);
      vi.mocked(repo.listImages).mockResolvedValue([]);
      await expect(apartmentService.browse({ page: 4 })).resolves.toMatchObject({
        page: 1,
        pageCount: 1,
        items: [],
      });
    });

    it("returns details with all image URLs, or null when unavailable", async () => {
      vi.mocked(repo.findAvailable).mockResolvedValueOnce({ id: 1 } as never);
      vi.mocked(repo.listImages).mockResolvedValue([
        { id: 1, apartmentId: 1, key: "a.png" },
      ] as never);
      await expect(apartmentService.detail(1)).resolves.toMatchObject({
        id: 1,
        imageUrls: ["http://cdn/a.png"],
      });
      vi.mocked(repo.findAvailable).mockResolvedValueOnce(undefined as never);
      await expect(apartmentService.detail(2)).resolves.toBeNull();
    });
  });

  it("updates an available apartment", async () => {
    vi.mocked(repo.update).mockResolvedValue({ id: 1 } as never);
    await expect(apartmentService.update(1, input)).resolves.toEqual({ id: 1 });
  });

  it("reports a sale racing an update or delete", async () => {
    vi.mocked(repo.update).mockResolvedValue(undefined as never);
    vi.mocked(repo.imageKeys).mockResolvedValue([]);
    vi.mocked(repo.remove).mockResolvedValue(false);
    await expect(apartmentService.update(1, input)).rejects.toBeInstanceOf(ConflictError);
    await expect(apartmentService.remove(1)).rejects.toBeInstanceOf(ConflictError);
  });

  it("rethrows unknown errors", async () => {
    vi.mocked(repo.create).mockRejectedValue(new Error("boom"));
    await expect(apartmentService.create(input)).rejects.toThrow("boom");
  });

  it("exposes sitemap entries", async () => {
    vi.mocked(repo.sitemapEntries).mockResolvedValue([{ id: 1 }] as never);
    await expect(apartmentService.sitemapEntries()).resolves.toEqual([{ id: 1 }]);
  });
});
