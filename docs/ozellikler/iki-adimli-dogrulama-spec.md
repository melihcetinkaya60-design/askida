# SMS ile hesap doğrulama ve iki adımlı giriş (2FA) — tasarım ve sözleşme

3 Aralık 2026. Kullanıcı isteği: kayıt olurken hesap doğrulaması ve iki faktörlü doğrulama; kod SMS ile gelsin.

## Kurallar

- **Kayıtta telefon zorunlu ve doğrulanır:** E-posta + şifre ile bağışçı kaydı ve işletme kaydı artık telefon numarası ister. Kayıt isteği hesabı **beklemede** oluşturur (`User.phoneVerifiedAt = null`) ve SMS kodu gönderir; token yalnızca kod doğrulanınca verilir. Doğrulanmamış hesap giriş yapamaz (girişte yeniden kod gönderilir).
- **Girişte iki adım:** Şifreyle giriş yapan ve `twoFactorEnabled = true` olan hesap için doğru şifreden sonra SMS kodu istenir. Yeni hesaplarda varsayılan açık; Ayarlar → Hesap → "İki adımlı doğrulama" ile kapatılabilir (kapatmak için de SMS kodu gerekir).
- **Telefonla (SMS) giriş** zaten SMS kodlu; ek adım yok. **Apple/Google** girişlerinde ek adım yok (sağlayıcının kendi doğrulaması). **Demo hesapları** (`/demo/login`) muaf.
- Geliştirme modunda SMS sahte sağlayıcıdan gider ve kod ekranda gösterilir (`devCode`), production'da asla.

## Güvenlik

- Kod 6 hane, `crypto.randomInt`; HMAC özeti saklanır; 5 dk geçerli; en fazla 5 hatalı deneme sonra kilit; yeni kod için 60 sn bekleme; telefon başına saatte 5 SMS (mevcut OTP kuralları).
- `challengeId` rastgele (UUID), tek kullanımlık, kullanıcıya ve amaca bağlı (`REGISTER` / `LOGIN` / `DISABLE_2FA` / `ADD_PHONE`); süresi dolunca geçersiz.
- Yanıtlarda telefon maskeli gösterilir (`+90 5•• ••• •• 67`).
- Şifre hatalıysa SMS **gönderilmez** (SMS bombalamaya karşı) ve "E-posta veya şifre hatalı" döner.
- Aynı telefon başka doğrulanmış hesapta varsa kayıt 409.

## API

| Uç | Yanıt |
|---|---|
| `POST /auth/register` `{ name, email, password, phone }` | 201 `{ challengeId, phoneMasked, expiresIn, devCode? }` (token yok) |
| `POST /auth/business/register` (+ `owner.phone` zorunlu) | aynı biçim |
| `POST /auth/login` `{ email, password }` | doğrulanmamış hesap veya 2FA açık → 200 `{ mfaRequired: true, challengeId, phoneMasked, expiresIn, devCode? }`; aksi hâlde eskisi gibi `AuthResponse` |
| `POST /auth/verify` `{ challengeId, code }` | 200 `AuthResponse` (REGISTER'da `phoneVerifiedAt` dolar) · 400 kod hatalı · 410 süresi doldu · 429 çok deneme |
| `POST /auth/resend` `{ challengeId }` | yeni kod (60 sn kuralı), aynı challenge |
| `GET /me/security` | `{ phone, phoneVerified, twoFactorEnabled }` |
| `POST /me/2fa` `{ enabled }` | açarken telefon doğrulanmış olmalı; kapatırken `{ challengeId }` döner → `/auth/verify` ile onay |

`AuthUser` ek: `phoneVerified: boolean`, `twoFactorEnabled: boolean`. Mevcut kullanıcılar (geçiş): telefonu olan ve SMS ile giriş yapmış olanlar doğrulanmış sayılır; şifreli eski hesaplarda 2FA kapalı başlar.

## Mobil ve web

- Kayıt formlarına telefon alanı (zorunlu) ve ardından **"Telefonunu doğrula"** ekranı: 6 kutulu kod girişi (otomatik ilerleme, yapıştırma, iOS `textContentType="oneTimeCode"` ile SMS'ten otomatik doldurma), maskeli numara, 60 sn geri sayımlı "Kodu tekrar gönder", geliştirme modunda sarı kutu + "Kodu doldur".
- Girişte `mfaRequired` gelirse aynı doğrulama ekranı ("Giriş için doğrulama").
- Ayarlar → Hesap → **İki adımlı doğrulama** anahtarı ve telefon durumu.
- Hata mesajları Türkçe ve yönlendirici.
