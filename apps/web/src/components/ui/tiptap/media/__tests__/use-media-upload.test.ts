import { api } from "@reflet/backend/convex/_generated/api";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useMediaUpload } from "@/components/ui/tiptap/media/use-media-upload";
import { answer, resetConvex } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { generateUploadUrl, getStorageUrl } = api.storage;

describe("useMediaUpload", () => {
  beforeEach(() => {
    resetConvex();
    answer(generateUploadUrl, "https://upload.example.com");
    answer(getStorageUrl, "https://storage.example.com/media.jpg");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ storageId: "storage-id-456" }))
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe("uploadMedia", () => {
    it("uploads image successfully", async () => {
      const onSuccess = vi.fn();
      const { result } = renderHook(() => useMediaUpload({ onSuccess }));

      const file = new File(["data"], "photo.png", { type: "image/png" });
      let uploadResult: unknown = null;
      await act(async () => {
        uploadResult = await result.current.uploadMedia(file);
      });

      expect(uploadResult).toEqual({
        type: "image",
        url: "https://storage.example.com/media.jpg",
      });
      expect(onSuccess).toHaveBeenCalledWith({
        type: "image",
        url: "https://storage.example.com/media.jpg",
      });
    });

    it("uploads video successfully", async () => {
      const onSuccess = vi.fn();
      const { result } = renderHook(() => useMediaUpload({ onSuccess }));

      const file = new File(["data"], "clip.mp4", { type: "video/mp4" });
      let uploadResult: unknown = null;
      await act(async () => {
        uploadResult = await result.current.uploadMedia(file);
      });

      expect(uploadResult).toEqual({
        type: "video",
        url: "https://storage.example.com/media.jpg",
      });
    });

    it("rejects unsupported file types", async () => {
      const onError = vi.fn();
      const { result } = renderHook(() => useMediaUpload({ onError }));

      const file = new File(["data"], "doc.pdf", {
        type: "application/pdf",
      });
      let uploadResult: unknown = null;
      await act(async () => {
        uploadResult = await result.current.uploadMedia(file);
      });

      expect(uploadResult).toBeNull();
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining("image (JPEG, PNG, GIF, WebP)"),
        })
      );
    });

    it("rejects oversized images", async () => {
      const onError = vi.fn();
      const { result } = renderHook(() =>
        useMediaUpload({ maxImageSizeMB: 2, onError })
      );

      const largeContent = new ArrayBuffer(3 * 1024 * 1024);
      const file = new File([largeContent], "big.png", { type: "image/png" });
      let uploadResult: unknown = null;
      await act(async () => {
        uploadResult = await result.current.uploadMedia(file);
      });

      expect(uploadResult).toBeNull();
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining("smaller than 2 MB"),
        })
      );
    });

    it("rejects oversized videos", async () => {
      const onError = vi.fn();
      const { result } = renderHook(() =>
        useMediaUpload({ maxVideoSizeMB: 10, onError })
      );

      const largeContent = new ArrayBuffer(11 * 1024 * 1024);
      const file = new File([largeContent], "big.mp4", { type: "video/mp4" });
      let uploadResult: unknown = null;
      await act(async () => {
        uploadResult = await result.current.uploadMedia(file);
      });

      expect(uploadResult).toBeNull();
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining("smaller than 10 MB"),
        })
      );
    });

    it("handles upload failure (fetch not ok)", async () => {
      vi.mocked(fetch).mockResolvedValueOnce(
        new Response(null, { status: 500 })
      );
      const onError = vi.fn();
      const { result } = renderHook(() => useMediaUpload({ onError }));

      const file = new File(["data"], "pic.png", { type: "image/png" });
      let uploadResult: unknown = null;
      await act(async () => {
        uploadResult = await result.current.uploadMedia(file);
      });

      expect(uploadResult).toBeNull();
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({
          message: "Unable to upload the image. Try again.",
        })
      );
    });

    it("handles getStorageUrl returning null", async () => {
      answer(getStorageUrl, null);
      const onError = vi.fn();
      const { result } = renderHook(() => useMediaUpload({ onError }));

      const file = new File(["data"], "pic.png", { type: "image/png" });
      let uploadResult: unknown = null;
      await act(async () => {
        uploadResult = await result.current.uploadMedia(file);
      });

      expect(uploadResult).toBeNull();
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({
          message: "Unable to upload the image. Try again.",
        })
      );
    });

    it("handles non-Error exceptions", async () => {
      answer(generateUploadUrl, () => Promise.reject("unexpected"));
      const onError = vi.fn();
      const { result } = renderHook(() => useMediaUpload({ onError }));

      const file = new File(["data"], "pic.png", { type: "image/png" });
      await act(async () => {
        await result.current.uploadMedia(file);
      });

      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({
          message: "Unable to upload the image. Try again.",
        })
      );
    });

    it("resets uploading state after completion", async () => {
      const { result } = renderHook(() => useMediaUpload());

      const file = new File(["data"], "pic.png", { type: "image/png" });
      await act(async () => {
        await result.current.uploadMedia(file);
      });

      expect(result.current.isUploading).toBe(false);
      expect(result.current.uploadProgress).toBeNull();
    });

    it("resets uploading state after error", async () => {
      vi.mocked(fetch).mockRejectedValueOnce(new Error("network error"));
      const { result } = renderHook(() => useMediaUpload({ onError: vi.fn() }));

      const file = new File(["data"], "pic.png", { type: "image/png" });
      await act(async () => {
        await result.current.uploadMedia(file);
      });

      expect(result.current.isUploading).toBe(false);
      expect(result.current.uploadProgress).toBeNull();
    });
  });
});
