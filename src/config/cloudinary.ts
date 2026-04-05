import { v2 as cloudinary } from "cloudinary";
import { env } from "./env";

if (
  env.CLOUDINARY_CLOUD_NAME &&
  env.CLOUDINARY_API_KEY &&
  env.CLOUDINARY_API_SECRET
) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  });
  console.log("✅  Cloudinary configured");
} else {
  console.warn("⚠️   Cloudinary credentials not set — image upload disabled");
}

export { cloudinary };

export const isCloudinaryEnabled = (): boolean =>
  !!(
    env.CLOUDINARY_CLOUD_NAME &&
    env.CLOUDINARY_API_KEY &&
    env.CLOUDINARY_API_SECRET
  );
