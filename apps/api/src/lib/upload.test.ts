import { test } from "node:test";
import assert from "node:assert/strict";
import { UPLOAD_NAME_REGEX, detectImageType } from "./upload.js";

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const JPG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);

test("PNG ve JPEG sihirli baytlarla tanınır", () => {
  assert.deepEqual(detectImageType(PNG), { ext: "png", mime: "image/png" });
  assert.deepEqual(detectImageType(JPG), { ext: "jpg", mime: "image/jpeg" });
});

test("metin / boş / kısa / yarım imza reddedilir", () => {
  assert.equal(detectImageType(Buffer.from("hello, not an image")), null);
  assert.equal(detectImageType(new Uint8Array()), null);
  assert.equal(detectImageType(Uint8Array.from([0xff, 0xd8])), null);
  assert.equal(detectImageType(Uint8Array.from([0x89, 0x50, 0x4e, 0x47])), null);
  assert.equal(detectImageType(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>")), null);
  assert.equal(detectImageType(Buffer.from("GIF89a....")), null);
});

test("dosya adı biçimi: yol gezintisi ve tahmin edilebilir adlar geçmez", () => {
  const ok = "0f8fad5b-d9cb-469f-a165-70867728950e";
  assert.equal(UPLOAD_NAME_REGEX.test(`${ok}.png`), true);
  assert.equal(UPLOAD_NAME_REGEX.test(`${ok}.jpg`), true);
  assert.equal(UPLOAD_NAME_REGEX.test(`../${ok}.png`), false);
  assert.equal(UPLOAD_NAME_REGEX.test(`${ok}.svg`), false);
  assert.equal(UPLOAD_NAME_REGEX.test("logo.png"), false);
  assert.equal(UPLOAD_NAME_REGEX.test(`${ok}.png/../x`), false);
});
