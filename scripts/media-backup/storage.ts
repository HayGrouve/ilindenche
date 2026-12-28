import {
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  type S3Client,
} from "@aws-sdk/client-s3";

export interface RemoteFile {
  key: string;
  size: number;
  /** Without quotes. The MD5 of the file, unless it was uploaded in parts. */
  etag: string;
  lastModified?: string;
}

export interface FileHeaders {
  contentType?: string;
  cacheControl?: string;
}

/** The four things a backup needs from the bucket. There is no delete. */
export interface MediaStorage {
  list(): Promise<RemoteFile[]>;
  get(key: string): Promise<{ body: Buffer; headers: FileHeaders }>;
  put(key: string, body: Buffer, headers: FileHeaders): Promise<void>;
  head(key: string): Promise<{ size: number; etag: string }>;
}

const cleanEtag = (etag: string | undefined) => (etag ?? "").replace(/"/g, "");

export function createS3Storage(client: S3Client, bucket: string): MediaStorage {
  return {
    async list() {
      const files: RemoteFile[] = [];
      let token: string | undefined;
      do {
        const page = await client.send(
          new ListObjectsV2Command({ Bucket: bucket, ContinuationToken: token })
        );
        for (const object of page.Contents ?? []) {
          if (object.Key === undefined || object.Size === undefined) {
            throw new Error("The bucket listed a file without a name or size.");
          }
          files.push({
            key: object.Key,
            size: object.Size,
            etag: cleanEtag(object.ETag),
            lastModified: object.LastModified?.toISOString(),
          });
        }
        token = page.NextContinuationToken;
        if (page.IsTruncated && !token) {
          throw new Error("The bucket's file list was cut short.");
        }
      } while (token);
      return files;
    },

    async get(key) {
      const object = await client.send(
        new GetObjectCommand({ Bucket: bucket, Key: key })
      );
      if (!object.Body) throw new Error("The bucket sent no content.");
      return {
        body: Buffer.from(await object.Body.transformToByteArray()),
        headers: {
          contentType: object.ContentType,
          cacheControl: object.CacheControl,
        },
      };
    },

    async put(key, body, headers) {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: body,
          ContentType: headers.contentType,
          CacheControl: headers.cacheControl,
        })
      );
    },

    async head(key) {
      const object = await client.send(
        new HeadObjectCommand({ Bucket: bucket, Key: key })
      );
      return { size: object.ContentLength ?? -1, etag: cleanEtag(object.ETag) };
    },
  };
}
