import { put } from '@vercel/blob';
import { isNeonAdminSession } from '@/lib/auth/server';
import { hasNeonStorage, uploadToNeonStorage } from '@/lib/neon-storage';
import { verifyAdminBearer } from '@/lib/security';

const ALLOWED_EXTENSIONS = new Set(['pdf', 'png', 'jpg', 'jpeg', 'webp']);

export async function POST(request: Request) {
  try {
    const bearerAuthorized = verifyAdminBearer(request.headers.get('authorization'));
    const sessionAuthorized = bearerAuthorized ? false : await isNeonAdminSession();
    if (!bearerAuthorized && !sessionAuthorized) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const useNeonStorage = hasNeonStorage();
    const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
    const hasVercelBlob = Boolean(token && !token.startsWith('vercel_blob_rw_token'));
    if (!useNeonStorage && !hasVercelBlob) {
      return Response.json({ error: 'No object storage provider configured' }, { status: 503 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return Response.json({ error: 'Missing file form field' }, { status: 400 });
    }

    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return Response.json({ error: 'Unsupported asset extension' }, { status: 400 });
    }

    if (file.size > 10 * 1024 * 1024) {
      return Response.json({ error: 'File exceeds 10MB limit' }, { status: 400 });
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
    if (useNeonStorage) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const uploaded = await uploadToNeonStorage({
        key: `certs/${safeName}`,
        body: bytes,
        contentType: file.type || (ext === 'pdf' ? 'application/pdf' : `image/${ext}`),
      });
      return Response.json({
        ok: true,
        provider: 'neon-object-storage',
        url: uploaded.url,
        pathname: `${uploaded.bucket}/${uploaded.key}`,
      });
    }

    const blob = await put(`portfolio-assets/${safeName}`, file, {
      access: 'public',
    });

    return Response.json({
      ok: true,
      provider: 'vercel-blob',
      url: blob.url,
      pathname: blob.pathname,
    });
  } catch (err) {
    console.error('Object storage upload error:', err);
    return Response.json({ error: 'Asset upload failed' }, { status: 500 });
  }
}
