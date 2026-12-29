import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const DEFAULT_CERTIFICATES_BUCKET = "certificates";

/**
 * Returns true when Neon Object Storage S3 credentials and endpoint are configured.
 */
export function hasNeonStorage(): boolean {
  const endpoint = process.env.AWS_ENDPOINT_URL_S3?.trim();
  const keyId = process.env.AWS_ACCESS_KEY_ID?.trim();
  const secret = process.env.AWS_SECRET_ACCESS_KEY?.trim();
  return Boolean(endpoint && endpoint.startsWith("http") && keyId && secret);
}

export function getNeonStorageBucket(): string {
  return process.env.NEON_STORAGE_BUCKET?.trim() || DEFAULT_CERTIFICATES_BUCKET;
}

export function buildNeonPublicUrl(bucket: string, key: string, endpointOverride?: string): string {
  const base = (endpointOverride ?? process.env.AWS_ENDPOINT_URL_S3 ?? "").trim().replace(/\/+$/, "");
  const cleanKey = key.replace(/^\/+/, "");
  return `${base}/${bucket}/${cleanKey}`;
}

let _s3Client: S3Client | null = null;

function getS3Client(): S3Client {
  if (!_s3Client) {
    _s3Client = new S3Client({
      forcePathStyle: true,
      region: process.env.AWS_REGION?.trim() || "ap-southeast-1",
      endpoint: process.env.AWS_ENDPOINT_URL_S3?.trim(),
    });
  }
  return _s3Client;
}

/**
 * Uploads an object to Neon Object Storage via S3 path-style addressing.
 */
export async function uploadToNeonStorage(params: {
  bucket?: string;
  key: string;
  body: Buffer | Uint8Array;
  contentType: string;
  cacheControl?: string;
}): Promise<{ bucket: string; key: string; url: string }> {
  const bucket = params.bucket ?? getNeonStorageBucket();
  const cleanKey = params.key.replace(/^\/+/, "");
  await getS3Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: cleanKey,
      Body: params.body,
      ContentType: params.contentType,
      CacheControl: params.cacheControl ?? "public, max-age=31536000, immutable",
    }),
  );
  return {
    bucket,
    key: cleanKey,
    url: buildNeonPublicUrl(bucket, cleanKey),
  };
}
