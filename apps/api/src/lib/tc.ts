import { createHmac, randomInt } from "node:crypto";
import { env } from "../env.js";

/** T.C. no düz metin olarak hiçbir yere yazılmaz; yalnızca bu özet saklanır. */
export function hashTc(tc: string): string {
  return createHmac("sha256", env.TC_HASH_SECRET).update(tc).digest("hex");
}

const ALPHABET = "ABCDEFGHJKLMNPRSTUVYZ23456789"; // karışan karakterler (O/0, I/1) yok
export function beneficiaryCode(): string {
  return Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
}

/** IP adresi ham saklanmaz (KVKK); hız sınırı ve kötüye kullanım izi için HMAC özeti. */
export function hashIp(ip: string): string {
  return createHmac("sha256", env.TC_HASH_SECRET).update(`ip:${ip}`).digest("hex");
}
