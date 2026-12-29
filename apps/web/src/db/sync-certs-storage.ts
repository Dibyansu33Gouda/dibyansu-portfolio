import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { getDb, hasDatabaseUrl } from "./index";
import { certifications } from "./schema";
import { SEED_CERTIFICATIONS } from "./seed-data";
import { hasNeonStorage, uploadToNeonStorage } from "../lib/neon-storage";

function contentTypeFor(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".pdf") return "application/pdf";
  if (ext === ".png") return "image/png";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".webp") return "image/webp";
  return "application/octet-stream";
}

async function main() {
  if (!hasNeonStorage()) {
    console.error("Neon Storage credentials (AWS_ENDPOINT_URL_S3, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY) are missing in .env.");
    process.exit(1);
  }
  if (!hasDatabaseUrl()) {
    console.error("DATABASE_URL is missing in .env.");
    process.exit(1);
  }

  const publicDir = path.resolve(import.meta.dirname, "../../public");
  const db = getDb();
  let uploadedCount = 0;

  for (const cert of SEED_CERTIFICATIONS) {
    const assetDiskPath = path.join(publicDir, cert.assetPath);
    const thumbDiskPath = path.join(publicDir, cert.thumbPath);
    if (!fs.existsSync(assetDiskPath)) continue;

    const assetBytes = fs.readFileSync(assetDiskPath);
    const uploadedAsset = await uploadToNeonStorage({
      key: cert.assetPath.replace(/^assets\//, ""),
      body: assetBytes,
      contentType: contentTypeFor(assetDiskPath),
    });

    if (fs.existsSync(thumbDiskPath)) {
      const thumbBytes = fs.readFileSync(thumbDiskPath);
      await uploadToNeonStorage({
        key: cert.thumbPath.replace(/^assets\//, ""),
        body: thumbBytes,
        contentType: contentTypeFor(thumbDiskPath),
      });
    }

    await db
      .update(certifications)
      .set({ blobUrl: uploadedAsset.url })
      .where(eq(certifications.slug, cert.slug));

    uploadedCount += 1;
    console.log(`Synced ${cert.slug} -> ${uploadedAsset.url}`);
  }

  console.log(`Completed Neon Object Storage certificate sync (${uploadedCount} certificates).`);
}

if (typeof process !== "undefined" && process.argv[1]?.endsWith("sync-certs-storage.ts")) {
  main().catch((err) => {
    console.error("Certificate storage sync failed:", err);
    process.exit(1);
  });
}
