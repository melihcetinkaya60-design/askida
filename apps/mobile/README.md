# Askıda — mobil uygulama (Expo)

Kökten çalıştırın: `pnpm dev:mobile` (Node 22+ gerekir). Telefonda **Expo Go** ile QR'ı okutun.

Telefonda test ederken `.env` dosyasına bilgisayarın yerel IP'sini yazın:

```
EXPO_PUBLIC_API_URL=http://192.168.1.x:4000
```

Ekranlar `src/app/` altında (Expo Router): `index` (bağış noktaları), `nokta/[id]` (bakiye + bağış),
`explore` (nasıl çalışır). Paket eklerken `npx expo install <paket>` kullanın.
