import { NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = new Map([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/webp", "webp"],
]);

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const { id } = await params;
  const room = await prisma.room.findUnique({ where: { id } });
  if (!room) return NextResponse.json({ error: "Table not found" }, { status: 404 });
  if (room.hostId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Only the host can change the map" }, { status: 403 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Attach an image file" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Keep the map under 5 MB" }, { status: 413 });
  }

  const extension = ALLOWED.get(file.type);
  if (!extension) {
    return NextResponse.json({ error: "Use PNG, JPG or WebP" }, { status: 415 });
  }

  const uploadDir = path.join(process.cwd(), process.env.UPLOAD_DIR ?? "public/uploads");
  await mkdir(uploadDir, { recursive: true });

  const filename = `map-${room.code}-${Date.now()}.${extension}`;
  await writeFile(path.join(uploadDir, filename), Buffer.from(await file.arrayBuffer()));

  const url = `/uploads/${filename}`;
  await prisma.board.updateMany({ where: { roomId: id }, data: { imageUrl: url } });

  return NextResponse.json({ ok: true, url });
}
