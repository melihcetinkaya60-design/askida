# Ayarlar ve rol bazlı Hesabım — tasarım ve sözleşme

1 Aralık 2026. Kullanıcı isteği: uygulamaya çalışan bölümleri olan bir **Ayarlar** ekranı ve **Hesabım**'da işletme, bağışçı ve admin için ayrı hesap ekranları.

## Mobil yapı

- **Hesabım** (`hesabim.tsx`) role göre farklı içerik gösterir; üstte profil başlığı (ad, rol rozeti, e-posta/telefon) ve sağ üstte ⚙︎ **Ayarlar**.
  - **Bağışçı (DONOR):** özet kartı (toplam askı, ulaşan, bu ay), Askılarım/Bağışlarım, Rozetlerim, Sertifika, Rezervasyonlarım, Bildirimler.
  - **İhtiyaç sahibi (BENEFICIARY):** kalan günlük hak, aktif ayırma, kasada gösterilecek kod/QR kart, en yakın açık askılar kısayolu.
  - **Kurumsal (CORPORATE):** şirket özeti (bu ay askı, ulaşan, harcama), aylık etki raporu, rapor paylaş.
  - **İşletme sahibi (BUSINESS_OWNER):** işletme kartı (ad, ilçe, onay durumu, bakiye, yanıt puanı), İşletme modu, **İşletme bilgileri** (ad, adres, birim bedeli, çalışma saatleri düzenle), **Kasiyerler** (listele, ekle, kaldır), QR sticker.
  - **Kasiyer (CASHIER):** işletme adı, İşletme modu, bugünkü özet; düzenleme yetkisi yok.
  - **Admin (ADMIN):** platform özeti (işletme, bağışçı, bugün ulaşan, bekleyen başvuru), **Onay bekleyen işletmeler** (onayla / reddet + sebep), **Kurumsal başvurular** listesi, **İşletmeler** listesi (aktif/pasif yap).
- **Ayarlar** (`ayarlar.tsx`) — çalışan bölümler:
  1. **Hesap:** profil düzenle (ad), şifre değiştir (şifresi olan hesaplar), giriş yöntemleri (e-posta / telefon / Apple / Google bağlı mı — salt okunur).
  2. **Bildirimler:** mevcut `bildirim-ayarlari` ekranı.
  3. **Görünüm:** mevcut `gorunum` ekranı (büyük yazı, yüksek kontrast, sade mod).
  4. **Gizlilik ve izinler:** konum ve kamera izin durumu + "Ayarlarda aç" (`Linking.openSettings()`), hikâye paylaşımı varsayılanı (bağışta kutu varsayılan açık/kapalı — `User.storyConsentDefault`), **Verilerimi indir** (KVKK; `GET /me/export` JSON → paylaş).
  5. **Uygulama:** karşılamayı tekrar göster, önbelleği temizle (yerel ayarlar hariç), demo paneli (yalnızca demo modunda).
  6. **Hakkında:** sürüm (expo-constants), KVKK / gizlilik / kullanım şartları (web sayfaları), destek e-postası (mailto), açık kaynak bağlantısı (GitHub).
  7. **Oturum:** çıkış yap, hesabı sil (mevcut akış).

## API (apps/api)

| Uç | Not |
|---|---|
| `PATCH /me` `{ name, storyConsentDefault? }` | Ad 2–80. |
| `POST /me/password` `{ current, next }` | Şifresi olan hesaplar; yanlış mevcut şifre 400; yeni şifre ≥ 8. |
| `GET /me/login-methods` | `{ email: bool, phone: bool, apple: bool, google: bool, password: bool }` |
| `GET /me/export` | Kullanıcının kendi verisi (profil, bağışlar, makbuz özetleri, bildirimler, rozetler, sertifikalar, tercihler) JSON; başka kimse hakkında veri yok, ihtiyaç sahibi bilgisi yok. |
| `PATCH /panel/business` (yalnızca BUSINESS_OWNER) | Mevcut çalışma saatlerine ek: `name`, `address`, `district`, `unitPriceKurus`. Vergi no değiştirilemez. |
| `GET /panel/staff` · `POST /panel/staff` `{ name, email, password }` · `DELETE /panel/staff/:userId` | Yalnızca sahibi; kendi işletmesi; kasiyer oluşturur/kaldırır (kaldırma = businessId null + rol DONOR); kendini kaldıramaz. |
| `GET /admin/stats` | `{ businesses: { active, pending }, donors, todayUsed, monthDonatedKurus, pendingCorporate }` |
| `GET /admin/businesses?status=pending\|active\|inactive` · `POST /admin/businesses/:id/approve` · `POST /admin/businesses/:id/reject {reason}` · `POST /admin/businesses/:id/deactivate` | Onay → `active=true` + sahibine bildirim; red → sebep kaydı (`Business.rejectedReason`) + bildirim. |
| `GET /admin/corporate-inquiries` | Liste (IP özeti gösterilmez). |
| `requireAdmin` | Rol veritabanından okunur (token'a güvenilmez). Demo tohumuna **Admin** rolü ve 1 onay bekleyen işletme + 2 kurumsal başvuru eklenir; demo panelinde 7. rol. |
