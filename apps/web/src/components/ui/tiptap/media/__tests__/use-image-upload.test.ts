import { api } from "@reflet/backend/convex/_generated/api";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useImageUpload } from "@/components/ui/tiptap/media/use-image-upload";
import { answer, resetConvex, sentTo } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { generateUploadUrl, getStorageUrl } = api.storage;

describe("useImageUpload", () => {
  beforeEach(() => {
    resetConvex();
    answer(generateUploadUrl, "https://upload.example.com");
    answer(getStorageUrl, "https://storage.example.com/img.png");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ storageId: "storage-id-123" }))
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe("uploadImage", () => {
    it("rejects non-image files", async () => {
      const onError = vi.fn();
      const { result } = renderHook(() => useImageUpload({ onError }));

      const file = new File(["data"], "test.txt", { type: "text/plain" });
      let url: string | null = null;
      await act(async () => {
        url = await result.current.uploadImage(file);
      });

      expect(url).toBeNull();
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ message: "Please upload an image file" })
      );
    });

    it("rejects files larger than 5MB", async () => {
      const onError = vi.fn();
      const { result } = renderHook(() => useImageUpload({ onError }));

      const largeContent = new ArrayBuffer(6 * 1024 * 1024);
      const file = new File([largeContent], "large.png", { type: "image/png" });
      let url: string | null = null;
      await act(async () => {
        url = await result.current.uploadImage(file);
      });

      expect(url).toBeNull();
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining("smaller than 5MB"),
        })
      );
    });

    it("uploads image successfully", async () => {
      const onSuccess = vi.fn();
      const { result } = renderHook(() => useImageUpload({ onSuccess }));

      const file = new File(["image-data"], "pic.png", { type: "image/png" });
      let url: string | null = null;
      await act(async () => {
        url = await result.current.uploadImage(file);
      });

      expect(url).toBe("https://storage.example.com/img.png");
      expect(sentTo(generateUploadUrl)).toHaveLength(1);
      expect(fetch).toHaveBeenCalledWith(
        "https://upload.example.com",
        expect.objectContaining({
          body: file,
          headers: { "Content-Type": "image/png" },
          method: "POST",
        })
      );
      expect(onSuccess).toHaveBeenCalledWith(
        "https://storage.example.com/img.png"
      );
    });

    it("handles upload failure", async () => {
      vi.mocked(fetch).mockResolvedValueOnce(
        new Response(null, { status: 500 })
      );
      const onError = vi.fn();
      const { result } = renderHook(() => useImageUpload({ onError }));

      const file = new File(["data"], "pic.png", { type: "image/png" });
      let url: string | null = null;
      await act(async () => {
        url = await result.current.uploadImage(file);
      });

      expect(url).toBeNull();
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ message: "Failed to upload image" })
      );
    });

    it("handles getStorageUrl returning null", async () => {
      answer(getStorageUrl, null);
      const onError = vi.fn();
      const { result } = renderHook(() => useImageUpload({ onError }));

      const file = new File(["data"], "pic.png", { type: "image/png" });
      let url: string | null = null;
      await act(async () => {
        url = await result.current.uploadImage(file);
      });

      expect(url).toBeNull();
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ message: "Failed to get storage URL" })
      );
    });

    it("handles non-Error exceptions", async () => {
      answer(generateUploadUrl, () => Promise.reject("string error"));
      const onError = vi.fn();
      const { result } = renderHook(() => useImageUpload({ onError }));

      const file = new File(["data"], "pic.png", { type: "image/png" });
      await act(async () => {
        await result.current.uploadImage(file);
      });

      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ message: "Failed to upload image" })
      );
    });
  });
});
