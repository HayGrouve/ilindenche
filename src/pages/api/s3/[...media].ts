import { isAuthorized } from "@tinacms/auth";
import { createMediaHandler } from "next-tinacms-s3/dist/handlers";
import { withUploadSizeLimit } from "@/lib/media-upload";

export const config = {
  api: {
    bodyParser: false,
  },
};

const s3AccessKeyId =
  process.env.S3_ACCESS_KEY || process.env.S3_ACCESS_KEY_ID || "";
const s3SecretAccessKey =
  process.env.S3_SECRET_KEY || process.env.S3_SECRET_ACCESS_KEY || "";

const s3Config = {
  credentials: {
    accessKeyId: s3AccessKeyId,
    secretAccessKey: s3SecretAccessKey,
  },
  region: process.env.S3_REGION || "auto",
  endpoint: process.env.S3_ENDPOINT || undefined,
  forcePathStyle: true,
};
const bucket = process.env.S3_BUCKET || "";

const mediaHandler = createMediaHandler(
  {
    config: s3Config,
    bucket,
    authorized: async (req) => {
      if (
        process.env.NODE_ENV === "development" &&
        process.env.TINA_LOCAL_DEV === "true"
      ) {
        return true;
      }

      try {
        const user = await isAuthorized(
          req,
          process.env.NEXT_PUBLIC_TINA_CLIENT_ID
        );
        return Boolean(user && user.verified);
      } catch (error) {
        console.error("[api/s3] TinaCloud authorization check failed:", error);
        return false;
      }
    },
  },
  {
    cdnUrl: process.env.NEXT_PUBLIC_S3_CDN_URL || undefined,
  }
);

export default withUploadSizeLimit(mediaHandler, { config: s3Config, bucket });
