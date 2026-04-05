import multer from "multer";
import { cloudinary, isCloudinaryEnabled } from "../config/cloudinary";
import { AppError } from "../middleware/errorHandler";

// Store in memory — we pipe directly to Cloudinary
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter(_req, file, cb) {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new AppError("Only image files are allowed", 400));
  },
});

export const uploadToCloudinary = async (
  buffer: Buffer,
  folder: string,
): Promise<string> => {
  if (!isCloudinaryEnabled())
    throw new AppError("Image upload is not configured", 503);

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `threadly/${folder}`, resource_type: "image" },
      (err, result) => {
        if (err || !result) return reject(new AppError("Upload failed", 500));
        resolve(result.secure_url);
      },
    );
    stream.end(buffer);
  });
};

export const deleteFromCloudinary = async (url: string): Promise<void> => {
  if (!isCloudinaryEnabled()) return;
  // Extract public_id from URL
  const parts = url.split("/");
  const file = parts[parts.length - 1].split(".")[0];
  const folder = parts[parts.length - 2];
  await cloudinary.uploader.destroy(`threadly/${folder}/${file}`);
};
