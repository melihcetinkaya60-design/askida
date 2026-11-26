import { Prisma } from "@prisma/client";

/** İş kuralı hatası: istemciye status + Türkçe mesaj olarak döner. */
export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/**
 * Serializable işlemde eşzamanlı iki istek çakışırsa Postgres birini geri çevirir (P2034).
 * Bu beklenen bir durumdur: kısa bekleyip yeniden deneriz.
 */
export async function withSerializableRetry<T>(fn: () => Promise<T>, attempts = 5): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (err) {
      const conflict = err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2034";
      if (!conflict || i >= attempts) throw err;
      await new Promise((r) => setTimeout(r, 20 * i + Math.random() * 30));
    }
  }
}

export const SERIALIZABLE = { isolationLevel: Prisma.TransactionIsolationLevel.Serializable } as const;

/** Benzersizlik ihlali (P2002) mi? */
export function isUniqueViolation(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

/** İstanbul saatiyle SS:dd. */
export function hhmmIstanbul(d: Date): string {
  return d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" });
}
