import { put } from '@vercel/blob';
import { verifyAdminBearer } from '@/lib/security';

const ALLOWED_EXTENSIONS = new Set(['pdf', 'png', 'jpg', 'jpeg', 'webp']);

export async function POST(request: Request) {
  try {
    if (!verifyAdminBearer(request.headers.get('authorization'))) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
    if (!token || token.startsWith('vercel_blob_rw_token')) {
      return Response.json({ error: 'Vercel Blob token not configured' }, { status: 503 });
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

    if (file.size > 5 * 1024 * 1024) {
      return Response.json({ error: 'File exceeds 5MB limit' }, { status: 400 });
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
    const blob = await put(`portfolio-assets/${safeName}`, file, {
      access: 'public',
    });

    return Response.json({ ok: true, url: blob.url, pathname: blob.pathname });
  } catch (err) {
    console.error('Blob upload error:', err);
    return Response.json({ error: 'Asset upload failed' }, { status: 500 });
  }
}
