import { MAX_PHOTO_BYTES } from "@paani/shared";
import { Router, type Request } from "express";
import multer from "multer";
import { Types } from "mongoose";
import { config } from "../config";
import { hmac, safeEqual } from "../lib/crypto";
import { ApiError, notFound } from "../lib/errors";
import { cleanJpeg } from "../lib/jpeg";
import { deletePhoto, openPhoto, putPhoto } from "../lib/storage";
import { Photo } from "../models";

const HOUR = 3_600_000;

export const photoUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_PHOTO_BYTES, files: 1, fields: 5 } }).single("photo");

export async function savePhoto(req: Request, orgId: Types.ObjectId, purpose: "report" | "resolve", uploadedBy: Types.ObjectId | null = null) {
  if (!req.file) throw new ApiError(400, "invalid", "Add a photo first.");
  const bytes = cleanJpeg(req.file.buffer);
  if (!bytes) throw new ApiError(415, "not_jpeg", "The photo must be a JPEG image.");
  const storageKey = await putPhoto(bytes);
  const photo = await Photo.create({ orgId, storageKey, purpose, uploadedBy });
  return photo.id as string;
}

const sign = (id: string, expires: number) => hmac(config.PHOTO_SECRET, `${id}.${expires}`);

// Link 1 se 2 ghante chalta hai. Aik ghante tak wahi link rehta hai, taake polling par photo dobara download na ho.
export function photoUrl(id: Types.ObjectId | null | undefined) {
  if (!id) return null;
  const expires = (Math.floor(Date.now() / HOUR) + 2) * HOUR;
  return `/api/v1/photos/${id}?e=${expires}&s=${sign(String(id), expires)}`;
}

export const photosRouter = Router();

photosRouter.get("/:id", async (req, res) => {
  const { id } = req.params;
  const expires = Number(req.query.e);
  const signature = String(req.query.s ?? "");
  if (!Types.ObjectId.isValid(id) || !(expires > Date.now()) || !safeEqual(signature, sign(id, expires))) {
    throw new ApiError(403, "link_expired", "This photo link has expired.");
  }
  const photo = await Photo.findById(id).setOptions({ skipTenant: true }); // sahi signature hi ijazat hai
  if (!photo) throw notFound("The photo");
  res.set({ "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=3600" });
  openPhoto(photo.storageKey)
    .on("error", (error) => {
      console.error("photo failed", error);
      if (res.headersSent) res.destroy();
      else {
        res.removeHeader("Cache-Control");
        res.status(404).end();
      }
    })
    .pipe(res);
});

// Photo bhej kar report na bheji: 24 ghante baad mita do.
export async function removeAbandonedPhotos(olderThanMs = 24 * HOUR) {
  const old = await Photo.find({ state: "temp", createdAt: { $lt: new Date(Date.now() - olderThanMs) } })
    .setOptions({ skipTenant: true })
    .limit(200);
  for (const photo of old) {
    // Pehle row: usi waqt koi report is photo ko laga rahi ho to mitana ruk jaye.
    const gone = await Photo.findOneAndDelete({ _id: photo._id, state: "temp" }).setOptions({ skipTenant: true });
    if (gone) await deletePhoto(gone.storageKey).catch((error) => console.error("photo cleanup failed", error));
  }
  return old.length;
}
