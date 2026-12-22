import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { z } from "zod";

const uploadAnswer = z.object({
  storageId: z.custom<Id<"_storage">>((value) => typeof value === "string"),
});

/** Sends a file to an upload address of Convex. */
export const postFile = async (
  uploadUrl: string,
  file: File
): Promise<Id<"_storage">> => {
  const response = await fetch(uploadUrl, {
    body: file,
    headers: { "Content-Type": file.type },
    method: "POST",
  });
  if (!response.ok) {
    throw new Error(`Upload answered ${response.status}`);
  }
  return uploadAnswer.parse(await response.json()).storageId;
};
