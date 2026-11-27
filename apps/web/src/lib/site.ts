/**
 * Site adresi. Alan adı henüz seçilmedi (aday: askidaya.com); seçilince
 * NEXT_PUBLIC_SITE_URL ortam değişkenine yazılır.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const SITE_NAME = "Askıda";
export const SITE_DESCRIPTION =
  "Bağış yapmak bu kadar kolay olmamıştı, yardım almak bu kadar onurlu olmamıştı. Askıda, esnafı ihtiyaç sahipleriyle buluşturur.";
