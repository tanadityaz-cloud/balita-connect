import fs from 'fs/promises';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';

const UPLOAD_DIR = path.resolve(process.cwd(), '.uploads');
const SAFE_FILE_ID_REGEX = /^[a-zA-Z0-9_-]+\.(jpg|png|webp)$/;

const EXT_TO_CONTENT_TYPE: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await context.params;

  if (!fileId || !SAFE_FILE_ID_REGEX.test(fileId)) {
    return NextResponse.json(
      { error: 'Identitas berkas media tidak valid.' },
      { status: 400 }
    );
  }

  const targetPath = path.resolve(UPLOAD_DIR, fileId);
  if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
    return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 });
  }

  try {
    const data = await fs.readFile(targetPath);
    const ext = fileId.split('.').pop() || 'jpg';
    const contentType = EXT_TO_CONTENT_TYPE[ext] || 'application/octet-stream';

    return new NextResponse(data, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'Berkas media tidak ditemukan.' },
      { status: 404 }
    );
  }
}
