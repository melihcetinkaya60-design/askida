# App Review Notes taslağı

App Store Connect > Sürüm > "Review Notes" alanına (İngilizce yazılması önerilir) yapıştırılacak metin ve demo hesap bilgileri. Köşeli parantez `[...]` yer tutucudur; gerçek değerler yayın öncesi doldurulur. Parolalar bu repoya yazılmaz.

## 1. Review Notes (EN, yapıştırılacak)

```
ABOUT THE APP
Askıda ("on the hook") is based on the Turkish "suspended meal" tradition. A user buys a prepaid meal or product from a participating local business (restaurant or clothing store) and leaves it at that business "on the hook". Later, a person who asks at the business's counter receives that prepaid item at no cost. The business hands over the physical item in the store.

PAYMENTS (Guideline 3.1.3(e), not IAP)
All purchases are for physical goods and services that are consumed outside the app, at the business: a prepaid meal/product, or a discounted item reserved for pickup. No digital content or app features are unlocked, so In-App Purchase is not used. Payments go through a licensed Turkish payment provider [iyzico / PayTR]; card data never reaches our servers. [Apple Pay is offered / will be offered when available.]

NOT A CHARITABLE DONATION (Guideline 3.2.2)
Askıda is a commercial marketplace, not a fundraising app. We do not collect funds for a charity or a nonprofit. The user is the buyer of an item sold by the business; the business is the seller and receives the money (minus a 6% platform fee, shown on every checkout). The in-app wording is "buy a meal/item and leave it on the hook", not "donate".

COMMISSION
A fixed 6% platform fee is shown at checkout as "X TL of Y TL goes to the business, Z TL (6%) is the platform's operating cost". The remainder is settled to the business.

ACCOUNTS
Sign in with Apple, phone number + SMS code, and Google are available. In-app account deletion: Account (Hesabım) tab > "Hesabı sil" (Delete account), confirmed by typing the word SİL. Deleting the account removes personal data; payment records are retained in anonymised form as required by law.

PERMISSIONS
Location (while using the app only): to sort nearby businesses by distance. It is sent only as a request parameter and is not stored. Camera: to scan the QR code on a business door.
There is no advertising, no tracking and no third-party analytics.

DEMO ACCOUNTS
Customer (donor) role:
  Sign-in method: phone + SMS code. Phone: [+90 5XX XXX XX XX]. Test SMS code: [123456] (fixed for this review account).
  Alternatively: e-mail [demo.donor@askida.app] / password [***]
Business cashier role (web panel, https://askida.app/panel):
  E-mail [demo.cashier@askida.app] / password [***]
  The cashier panel is on the web; the iOS app is the customer app.

HOW TO TEST
1. Sign in as the customer. The "Yakınımda" (Nearby) tab lists demo businesses (district: Beyoğlu, Fatih). Grant location permission or skip it; the list works without location.
2. Open a business, e.g. [Demo Lokanta], choose quantity, pay with the test payment [provider sandbox test card and details]. The item appears under "Takip" with status "Askıda" (On the hook).
3. In the web panel as the cashier, press "Askıdan 1 düş" (deduct 1). The customer receives the notification "Bağışın ulaştı" (your item reached someone) and the status changes to "Ulaştı".
4. Last-hour discount: business "[Demo Fırın]" has a listing with a discount window now. Tap the "Son saat indirimli" item, reserve 1; a 6-digit pickup code appears under "Rezervasyonlarım". In the panel > "Son saat satışları", enter that code to mark it picked up.
5. QR: the QR sticker slug for the demo business is [demo-lokanta]; the app's scanner (tab "Tara") opens https://askida.app/q/demo-lokanta. If the camera is not available, open that URL in Safari.
6. Certificate and receipt: Account > Sertifika creates a Volunteer Certificate with a verification link.
7. Delete account: Account > Hesabı sil.

CONTACT
[Name], [phone], destek@askida.app
```

## 2. Demo hesap kontrol listesi

| Öğe | Durum | Not |
|---|---|---|
| Bağışçı demo hesabı (telefon + sabit OTP) | Yer tutucu | Üretimde `SMS_PROVIDER` gerçek; inceleme hesabı için yalnızca bu numaraya sabit kod verecek bir allowlist gerekir (kod değişikliği, ayrı iş). Alternatif: e-posta + parola ile girişli hesap |
| Kasiyer demo hesabı | Yer tutucu | Seed: `kasiyer1@askida.local` / `kasiyer123` yalnızca geliştirme; üretimde ayrı hesap |
| Son saat ilanı her zaman aktif | Yer tutucu | İnceleme sırasında pencere dışına çıkmaması için bitiş saati ileri tarihli/yenilenen seed |
| Test ödeme | Yer tutucu | Sağlayıcının sandbox kartı; production'da gerçek ödeme almayacak demo işletme |
| Apple ile giriş | Review'da gerçek Apple ID ile test edilir | Apple "private relay" e-postası gelebilir; uygulama bunu kabul etmeli |
| Hesap silme | Mobil butonu yapılıyor | Silmeden sonra demo hesabı yeniden gerekir; ek demo hesabı hazırlayın |

## 3. Olası ret ve cevap (bağış riski)

| Olası ret | Kural | Cevap taslağı |
|---|---|---|
| "Uygulama bağış topluyor; yalnızca onaylı kâr amacı gütmeyen kuruluşlar yapabilir" | 3.2.1(vi), 3.2.2(iv) | "Askıda bağış toplamaz. Kullanıcı, işletmeden uygulama dışında tüketilecek fiziksel bir ürünü ön ödemeli satın alır (3.1.3(e)). Para işletmenindir; platform yalnızca %6 hizmet bedeli alır, bu ödemede açıkça gösterilir. Hiçbir hayır kurumu adına para toplanmıyor. Mağaza ve uygulama metinleri 'bağış' demiyor; bağlantı için ekran görüntüleri ekte." |
| "Fonların kullanımı/gizli bağış" | 3.2.2 | Takip ekranı, canlı sayaç ve bildirimle satın alınan ürünün teslimi gösterilir. Teslim kaydı işletme kasiyeri tarafından yapılır; ürün işletmede fiziksel olarak verilir. |
| "Dijital kupon/kod satılıyor, IAP gerekir" | 3.1.1 | "6 haneli kod yalnızca fiziksel ürün teslim doğrulamasıdır; uygulama içinde bir dijital içerik/özellik açmaz." |
| "Sosyal giriş var ama..." | 4.8 | Apple ile giriş ve e-posta+SMS sunuluyor, e-posta gizleme destekli. |
| Hesap silme eksik | 5.1.1(v) | Hesabım > Hesabı sil; Apple token iptali dahil (tamamlanınca). |
| Konum gerekçesi | 5.1.1 | Yalnızca kullanım sırasında, yakın işletmeleri sıralamak için; saklanmıyor, izin verilmese de uygulama çalışıyor. |

Yedek plan: ret tekrar ederse (a) Apple ile Resolution Center'da görüşme/telefon talebi, (b) yol B: onaylı nonprofit ortak (hukuki yapı kararına bağlı), (c) yol C: ödemeyi uygulama dışına taşıma. Bkz. [ios-arastirma.md](../ios-arastirma.md) bölüm 1.2.

Önemli: İnceleme notları ve gerçek akış birebir tutarlı olmalı. Hukuki çerçevede (2860/ticari satış kurgusu) avukat onayı gelmeden "bağış değildir" iddiasını yazmayın.
