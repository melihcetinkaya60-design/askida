import { randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { FastifyInstance } from "fastify";
import multipart from "@fastify/multipart";
import fstatic from "@fastify/static";
import type { UploadResponse } from "@askida/shared";
import { createRateLimiter } from "../lib/memory.js";
import { MAX_UPLOAD_BYTES, UPLOAD_DIR, UPLOAD_NAME_REGEX, detectImageType } from "../lib/upload.js";
import { ensureUploadDir } from "../lib/upload-store.js";

const limiter = createRateLimiter(20, 60_000);

export async function uploadRoutes(app: FastifyInstance) {
  await ensureUploadDir();
  await app.register(multipart, { limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, fields: 5 } });

  // Salt okunur servis: dizin listesi yok; yalnızca sunucunun ürettiği UUID adları (yol gezintisi 404).
  await app.register(fstatic, {
    root: UPLOAD_DIR,
    prefix: "/uploads/",
    index: false,
    list: false,
    dotfiles: "deny",
    cacheControl: true,
    maxAge: "7d",
    immutable: true,
    setHeaders: (res) => {
      res.header("X-Content-Type-Options", "nosniff");
    },
  });
  app.addHook("onRequest", async (req, reply) => {
    const path = req.url.split("?")[0] ?? "";
    if (path.startsWith("/uploads/") && !UPLOAD_NAME_REGEX.test(path.slice("/uploads/".length))) {
      return reply.code(404).send({ error: "Bulunamadı" });
    }
  });

  app.post("/panel/uploads", { preHandler: app.requireStaff }, async (req, reply) => {
    if (!limiter.take(req.user.sub)) return reply.code(429).send({ error: "Çok fazla yükleme, biraz bekleyin" });
    if (!req.isMultipart()) return reply.code(400).send({ error: "Fotoğraf multipart/form-data olarak gönderilmeli" });
    const file = await req.file();
    if (!file) return reply.code(400).send({ error: "Fotoğraf bulunamadı" });
    if (file.mimetype !== "image/jpeg" && file.mimetype !== "image/png") {
      file.file.resume();
      return reply.code(400).send({ error: "Yalnızca JPEG veya PNG fotoğraf yüklenebilir" });
    }
    let buf: Buffer;
    try {
      buf = await file.toBuffer();
    } catch {
      return reply.code(413).send({ error: "Fotoğraf en fazla 2 MB olabilir" });
    }
    if (file.file.truncated) return reply.code(413).send({ error: "Fotoğraf en fazla 2 MB olabilir" });
    // İçerik türü istemciden gelir; asıl doğrulama dosyanın ilk baytları.
    const kind = detectImageType(buf);
    if (!kind || kind.mime !== file.mimetype) {
      return reply.code(400).send({ error: "Dosya geçerli bir JPEG ya da PNG fotoğraf değil" });
    }
    const name = `${randomUUID()}.${kind.ext}`;
    await writeFile(join(UPLOAD_DIR, name), buf, { flag: "wx" });
    req.log.info({ name, size: buf.length, businessId: req.user.businessId }, "fotoğraf yüklendi");
    const res: UploadResponse = { url: `/uploads/${name}` };
    return reply.code(201).send(res);
  });
}
