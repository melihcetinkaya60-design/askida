import type { DemoRoleInfo } from "@askida/shared";

/** Demo hesaplarının e-postası ve sabit ihtiyaç sahibi kodu (seed-demo ile aynı). */
export const DEMO_EMAIL_DOMAIN = "demo.askida.local";
export const demoEmail = (key: string) => `${key}@${DEMO_EMAIL_DOMAIN}`;
export const AYSE_CODE = "AYSE7K2M";

export const DEMO_ROLES: DemoRoleInfo[] = [
  { key: "elif", name: "Elif", description: "Bağışçı · 23 bağış, sertifika, bildirimler", role: "DONOR" },
  { key: "can", name: "Can", description: "Yeni bağışçı · henüz bağışı yok", role: "DONOR" },
  { key: "ayse", name: "Ayşe teyze", description: "İhtiyaç sahibi · telefonsuz, QR kart ile", role: null },
  { key: "mert", name: "Mert", description: "Öğrenci · ihtiyaç sahibi, bugünkü hakkı dolmuş", role: "BENEFICIARY" },
  { key: "haci", name: "Hacı Lokantası", description: "İşletme sahibi ve kasiyer", role: "BUSINESS_OWNER" },
  { key: "kurumsal", name: "Yıldız Teknoloji", description: "Kurumsal hesap · 50 çalışan, aylık rapor", role: "CORPORATE" },
  { key: "admin", name: "Askıda Yönetici", description: "Admin · 1 onay bekleyen işletme, 2 kurumsal başvuru", role: "ADMIN" },
];

