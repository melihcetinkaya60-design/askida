/**
 * Geliştirme verisi: Beyoğlu ve Fatih pilot bölgesinden örnek (kurgusal) işletmeler
 * ve her biri için bir kasiyer hesabı. Gerçek işletme bilgisi DEĞİLDİR.
 */
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/password.js";

const prisma = new PrismaClient();

const businesses = [
  { name: "Örnek Lokanta (Demo)", category: "FOOD", district: "Beyoğlu", address: "Demo Sk. No:1, Beyoğlu", lat: 41.0336, lng: 28.9770, unitPriceKurus: 10000, qrSlug: "demo-lokanta" },
  { name: "Örnek Pide Salonu (Demo)", category: "FOOD", district: "Fatih", address: "Demo Cd. No:12, Fatih", lat: 41.0130, lng: 28.9497, unitPriceKurus: 9000, qrSlug: "demo-pide" },
  { name: "Örnek Esnaf Lokantası (Demo)", category: "FOOD", district: "Fatih", address: "Demo Sk. No:7, Fatih", lat: 41.0186, lng: 28.9397, unitPriceKurus: 12000, qrSlug: "demo-esnaf" },
  { name: "Örnek Giyim (Demo)", category: "CLOTHING", district: "Beyoğlu", address: "Demo Cd. No:45, Beyoğlu", lat: 41.0369, lng: 28.9850, unitPriceKurus: 20000, qrSlug: "demo-giyim" },
  { name: "Örnek İkinci El Mağaza (Demo)", category: "CLOTHING", district: "Fatih", address: "Demo Sk. No:3, Fatih", lat: 41.0082, lng: 28.9600, unitPriceKurus: 15000, qrSlug: "demo-ikinciel" },
] as const;

async function main() {
  const cashierPassword = await hashPassword("kasiyer123");
  for (const [i, b] of businesses.entries()) {
    const business = await prisma.business.upsert({
      where: { qrSlug: b.qrSlug },
      update: {},
      create: { ...b, taxNumber: `000000000${i}`, balanceUnits: 3 },
    });
    if ((await prisma.listing.count({ where: { businessId: business.id } })) === 0) {
      const tonight = new Date();
      tonight.setHours(22, 0, 0, 0);
      await prisma.listing.create({
        data: b.category === "FOOD"
          ? { businessId: business.id, title: "Mercimek çorbası + pilav", category: "FOOD", quantity: 2, availableUntil: tonight }
          : { businessId: business.id, title: "Mont (M beden)", category: "CLOTHING", quantity: 1 },
      });
    }
    await prisma.user.upsert({
      where: { email: `kasiyer${i + 1}@askida.local` },
      update: {},
      create: {
        name: `Kasiyer ${i + 1}`,
        email: `kasiyer${i + 1}@askida.local`,
        passwordHash: cashierPassword,
        role: "CASHIER",
        businessId: business.id,
      },
    });
  }
  console.log(`Seed tamam: ${businesses.length} demo işletme. Kasiyer girişi: kasiyer1@askida.local / kasiyer123`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
