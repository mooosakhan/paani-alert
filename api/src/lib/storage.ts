import mongoose, { Types } from "mongoose";

// Abhi photos MongoDB (GridFS) mein hain, taake kisi account ke baghair chale.
// Deploy par Cloudinary lagana ho to sirf yeh teen functions badlenge.
const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db!, { bucketName: "photoFiles" });

export async function putPhoto(bytes: Buffer): Promise<string> {
  const upload = bucket().openUploadStream("photo.jpg");
  await new Promise<void>((done, fail) => {
    upload.once("finish", () => done()).once("error", fail);
    upload.end(bytes);
  });
  return upload.id.toString();
}

export const openPhoto = (key: string) => bucket().openDownloadStream(new Types.ObjectId(key));
export const deletePhoto = (key: string) => bucket().delete(new Types.ObjectId(key));

export async function readPhoto(key: string): Promise<Buffer> {
  const parts: Buffer[] = [];
  for await (const part of openPhoto(key)) parts.push(part as Buffer);
  return Buffer.concat(parts);
}
