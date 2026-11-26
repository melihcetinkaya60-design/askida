# Askıda — Alan Adı Araştırması

Tarih: 26 Kasım 2026
Kapsam: Yalnızca sorgu yapıldı. Kayıt, satın alma, sepet veya hesap açma yok; hiçbir sitede kişisel veri gönderilmedi.

## Sonuç

- **`askida` adının neredeyse tüm uzantıları alınmış durumda.** `askida.com`, `.org`, `.net`, `.app`, `.tr`, `.com.tr`, `.net.tr` ve `.org.tr` kayıtlı.
- **`askida.com.tr`, `askida.tr`, `askida.net.tr` ve `askida.org.tr`** aynı kayıt firmasında (İsimtescil), aynı gün (17 Ocak 2026) alınmış. Büyük olasılıkla tek sahibi var.
- **`askida.com.tr` sitesi aktif:** başlığı "Askıda Fatura". Aynı ada yakın bir proje olabilir, rakip veya çakışma riski var.
- **Hemen alınabilir (kesin doğrulandı):** `askidaya.com`, `askidabirak.com`, `askidaplatform.com`, `dijitalaskida.com`, `askidaya.com.tr`, `askidabirak.com.tr`, `askidaapp.com.tr`.
- **Belirsiz:** `askıda.com` ve `askıda.com.tr` (IDN). İkisi de süresi dolmak üzere veya dolmuş, kısa süre sonra düşebilir. Aşağıya bakın.
- **Önerilen yön:** Ana alan adı olarak `askidaya.com`, koruma için `askidaya.com.tr` ve `askidabirak.com`.

## Tablo 1 — Müsaitlik

Doğrulama yöntemleri:

- `.com`, `.net`: Verisign RDAP (`https://rdap.verisign.com/com/v1/domain/<ad>`). HTTP 404 = kayıt yok, HTTP 200 = kayıtlı.
- `.org`: PIR RDAP (`https://rdap.publicinterestregistry.org/rdap/domain/<ad>`).
- `.app`: Google Registry RDAP (`https://pubapi.registry.google/rdap/domain/<ad>`).
- `.tr` ve `.*.tr`: TRABIS whois, port 43. `whois` komutu kurulu değil, bu yüzden `printf "<ad>\r\n"` komutunu `/dev/tcp/whois.trabis.gov.tr/43` bağlantısına yazdım. `No match found` = müsait.
- `.tr` için RDAP yok: rdap.org "No RDAP service is available" döndürüyor.

| Alan adı | Durum | Doğrulama | Bitiş / sahip notu |
|---|---|---|---|
| askidaya.com | Müsait | Kesin: Verisign RDAP, HTTP 404 | — |
| askidaya.com.tr | Müsait | Kesin: TRABIS whois, `No match found for askidaya.com.tr` | — |
| askidabirak.com | Müsait | Kesin: Verisign RDAP, HTTP 404 | — |
| askidabirak.com.tr | Müsait | Kesin: TRABIS whois, `No match found` | — |
| askidaplatform.com | Müsait | Kesin: Verisign RDAP, HTTP 404 | — |
| dijitalaskida.com | Müsait | Kesin: Verisign RDAP, HTTP 404 | — |
| askidaapp.com.tr | Müsait | Kesin: TRABIS whois, `No match found` | — |
| askidavar.com | Kayıtlı | Kesin: Verisign RDAP, HTTP 200. Anasayfa: `Parked Domain name on Hostinger DNS system` | Kayıt 2026-01-10, bitiş 2027-01-10. Kayıt firması Hostinger. Park sayfası var, ama "satılık / sedo / dan.com / afternic" ifadesi bulunmadı. Satış durumu belirsiz. |
| askidaapp.com | Kayıtlı | Kesin: Verisign RDAP, HTTP 200. Anasayfa: Hostinger park sayfası | Kayıt 2024-12-23, bitiş 2027-12-23. Kayıt firması GoDaddy. Satılık işareti bulunmadı. Bir yan alternatif olarak düşünülmüştü, ama alınmış. |
| askida.com | Kayıtlı | Kesin: Verisign RDAP, HTTP 200 | Kayıt 2012-07-01, bitiş 2027-07-01. Kayıt firması GoDaddy. Anasayfa açılmadı (curl zaman aşımı). DNS: GoDaddy. Satılık işareti görülmedi. |
| askida.org | Kayıtlı | Kesin: PIR RDAP, HTTP 200 | Kayıt 2021-02-08, bitiş 2027-02-08. Kayıt firması Wild West Domains (GoDaddy grubu). Anasayfa açılmadı. Satılık işareti görülmedi. |
| askida.net | Kayıtlı (bilgi için) | Kesin: Verisign `/net/` RDAP, HTTP 200 | Kayıt 2018-09-26, bitiş 2027-09-26. Kayıt firması GoDaddy. Site aktif: "Herkes Alsın Diye..!" başlıklı, askıda ekmek/giyim/kitap temalı. Konu olarak doğrudan çakışıyor. |
| askida.app | Kayıtlı | Kesin: Google Registry RDAP, HTTP 200 | Kayıt 2024-07-15, bitiş 2027-07-15. Kayıt firması GoDaddy. Site `401 Not Authenticated` döndürüyor, DNS Cloudflare. Aktif bir proje olabilir. |
| askida.tr | Kayıtlı | Kesin: TRABIS whois, `Domain Status: Active` | Kayıt 2026-01-17, bitiş 2027-01-16. Kayıt firması İsimtescil. Kayıt sahibi gizli. Anasayfa açılmadı. |
| askida.com.tr | Kayıtlı | Kesin: TRABIS whois, `Domain Status: Active` | Kayıt 2026-01-17, bitiş 2028-01-16 (2 yıllık). Kayıt firması İsimtescil. Kayıt sahibi gizli ("Hidden upon user request"). DNS Cloudflare. Anasayfa: **"Askıda Fatura"**. Aktif proje, satılık değil gibi görünüyor. |
| askida.net.tr | Kayıtlı | Kesin: TRABIS whois, `Active` | Kayıt 2026-01-17, bitiş 2027-01-16. Kayıt firması İsimtescil. |
| askida.org.tr | Kayıtlı | Kesin: TRABIS whois, `Active` | Kayıt 2026-01-17, bitiş 2027-01-16. Kayıt firması İsimtescil. |
| askıda.com (xn--askda-p4a.com) | Kayıtlı, düşebilir | Kesin: Verisign RDAP, HTTP 200 | Kayıt 2021-12-01, **bitiş 2026-12-01 (5 gün sonra)**. Kayıt firması Nics Telekomunikasyon. Anasayfa açılmadı. Sahip yenilemezse yaklaşık 70–80 gün içinde (yenileme ek süresi, itfa dönemi) düşebilir. Bu süre tahmindir, garanti değil. |
| askıda.com.tr (xn--askda-p4a.com.tr) | Belirsiz | Kesin (kayıt var): TRABIS whois, `Domain Status: Suspended` | Kayıt 2025-11-07, **bitiş 2026-11-06 (süresi dolmuş)**. Kayıt sahibi: Çizgi Telekomünikasyon A.Ş. Askıya alınmış durumda. İleride serbest kalabilir ama zamanı bilinmiyor (tahmin). |
| askida.web.tr, askidaapp.tr | Müsait (ek kontrol) | Kesin: TRABIS whois, `No match found` | Yalnızca ek bilgi. `.web.tr` için ayrıca şartlar olabilir. |

Ek not: `.org.tr` uzantısı yalnızca dernek, vakıf ve benzeri kuruluşlara açıktır (kurum belgesi istenir). `askida.org.tr` zaten alınmış, `.net.tr` ise ağ/altyapı hizmeti sağlayanlar için tanımlıdır. Sahip bilgileri gizli olduğu için bu iki kaydın hangi koşulla alındığı bilinmiyor.

## Alternatifler (müsait, kesin doğrulandı)

- `askidaya.com` — kısa ve akılda kalıcı, ana aday.
- `askidabirak.com` — "askıya bırak" eylemini anlatır.
- `askidaplatform.com` ve `dijitalaskida.com` — daha uzun ve açıklayıcı, ikincil seçenek.
- `askidaya.com.tr` ve `askidabirak.com.tr` — Türkiye kullanıcıları için güven veren yerel uzantı.

## Tablo 2 — Fiyatlar (TL)

Kur: 1 USD = **50,72 TL**. Kaynak: open.er-api.com, güncelleme 26 Kasım 2026 00:02 UTC. Natro'nun kendi sayfası 50,68 TL kullanıyor, fark ihmal edilebilir.

Güvenilirlik: Porkbun fiyatları resmi API'den alındı (**kesin**). Türk kayıt firmalarının fiyatları anasayfa ve üçüncü taraf karşılaştırma sayfasından alındı (**tahmin**). Bu sayfalar çoğu zaman kampanyalı ilk yıl fiyatını gösteriyor, yenileme çok daha yüksek olabiliyor. Ödeme öncesi mutlaka kayıt firmasında kontrol edin.

| Uzantı | Kayıt firması | İlk yıl TL | Yenileme TL | KDV dahil mi | Kaynak |
|---|---|---|---|---|---|
| .com | Porkbun | ~599 (11,81 $) | ~599 (11,81 $) | Hayır, KDV eklenmemiş (yabancı firma, vergi ödeme sırasında değişebilir) | [Porkbun API](https://api.porkbun.com/api/json/v3/pricing/get) (kesin) |
| .org | Porkbun | ~405 (7,98 $) | ~600 (11,84 $) | Hayır | Porkbun API (kesin) |
| .app | Porkbun | ~444 (8,75 $) | ~757 (14,93 $) | Hayır | Porkbun API (kesin) |
| .net | Porkbun | ~635 (12,52 $) | ~635 (12,52 $) | Hayır | Porkbun API (kesin) |
| .com | Natro | ~152 (kampanya) | ~1.165 | Belirtilmemiş | [natro.com](https://www.natro.com) anasayfa (tahmin) |
| .com.tr | Natro | ~76 (kampanya) | ~1.013 (19,99 $ ile uyumlu) | Belirtilmemiş | natro.com anasayfa, [Karekod](https://www.karekod.org/blog/domain-fiyatlari/) (tahmin) |
| .tr | Natro | ~152 (kampanya) | ~760 (14,99 $) | Belirtilmemiş | natro.com, Karekod (tahmin) |
| .org | Natro | ~506 (kampanya) | ~1.342 | Belirtilmemiş | natro.com anasayfa (tahmin) |
| .com | İsimtescil | ~608 (11,99 $) | Bilinmiyor | Belirtilmemiş | [isimtescil.net](https://www.isimtescil.net) anasayfa, USD (tahmin) |
| .com.tr | İsimtescil | ~76 (1,49 $) | Bilinmiyor | Belirtilmemiş | isimtescil.net (tahmin) |
| .tr | İsimtescil | ~253 (4,99 $) | Bilinmiyor | Belirtilmemiş | isimtescil.net (tahmin) |
| .org | İsimtescil | ~456 (8,99 $) | Bilinmiyor | Belirtilmemiş | isimtescil.net (tahmin) |
| .net.tr | İsimtescil | ~101 (1,99 $) | Bilinmiyor | Belirtilmemiş | isimtescil.net (tahmin) |
| .com | Turhost | ~147 (2,90 $, kampanya) | ~1.115 (21,99 $) | Belirtilmemiş | Karekod karşılaştırma tablosu, 2 Kasım 2026 (tahmin) |
| .com.tr | Turhost | ~76 (1,49 $) | ~760 (14,99 $) | Belirtilmemiş | Karekod (tahmin) |
| .tr | Turhost | ~152 (2,99 $) | ~760 (14,99 $) | Belirtilmemiş | Karekod (tahmin) |
| .org | Turhost | ~608 (11,99 $) | ~1.166 (22,99 $) | Belirtilmemiş | Karekod (tahmin) |
| .app | Natro / Turhost / İsimtescil | Listelenmemiş | Listelenmemiş | — | Fiyat bulunamadı |
| IDN .com (askıda.com) | Tüm firmalar | .com ile aynı fiyat beklenir | .com ile aynı | — | Tahmin. Ayrı bir fiyat kaynağı bulunmadı |
| Namecheap | — | Doğrulanamadı | Doğrulanamadı | — | Fiyat sayfası okunamadı |
| Cloudflare Registrar | — | Doğrulanamadı | Doğrulanamadı | — | Toptan fiyat artı ICANN ücreti, kâr marjı yok. Güncel fiyat Cloudflare panelinde görülür. 2018 tarihli bir kaynak .com için 7,85 $ + 0,18 $ yazıyor, güncel değil |

Notlar:

- Türk firmalarında ilk yıl fiyatı çok düşük, yenileme 7–10 kat yüksek olabiliyor. Bütçeyi yenileme fiyatı üzerinden planlayın.
- Metunic'te .com.tr 109 TL ilk yıl / 299 TL yenileme, .tr 229 / 309 TL, .com 589,76 / 782,22 TL (KDV hariç). Bu firma istenen listede yoktu ama yenileme farkını göstermesi açısından karşılaştırma için değerli. Kaynak: Karekod.
- Fiyatlar KDV açısından net değil. Türk firmalarında faturaya %20 KDV eklenebilir, bu durumda yukarıdaki rakamlar bu oranda artar.

## Önerilen paket

| Alan adı | Rol | Kayıt firması | İlk yıl TL | Yenileme TL |
|---|---|---|---|---|
| askidaya.com | Ana alan adı | Porkbun | ~599 | ~599 |
| askidaya.com.tr | Yerel / koruma | Turhost (tahmin) | ~76 | ~760 |
| askidabirak.com | Koruma | Porkbun | ~599 | ~599 |
| **Toplam** | | | **~1.274** | **~1.958** |

- Toplam KDV hariç. Türk firmasında %20 KDV eklenirse `.com.tr` kalemi yaklaşık 91 / 912 TL olur.
- Daha ucuz seçenek: yalnızca `askidaya.com` + `askidaya.com.tr`, yaklaşık 675 TL ilk yıl ve 1.359 TL yenileme.
- `.com.tr` yenilemesi pahalı olabileceği için kayıt firmasını seçerken yenileme fiyatına bakın. Ana alan adını `.com` tutmak maliyet açısından daha öngörülebilir.

## Dikkat

- **Doğrulanmış olanlar ile tahminler ayrı okunmalı.** Müsaitlik sonuçları kayıt kurumlarının (Verisign, PIR, Google Registry, TRABIS) kendi sorgularından geldiği için kesin. Fiyatlar ise çoğunlukla tahmindir. Bir alan adını sorguladıktan sonra alınma ihtimali her zaman vardır, ödeme anında tekrar kontrol edin.
- **`.app` HTTPS ister.** `.app` uzantısı HSTS preload listesindedir, siteye düz HTTP ile erişilemez. Geçerli bir SSL sertifikası şarttır. Zaten alınmış olduğu için `askida.app` şu an gündemde değil.
- **`.tr` kuralları.** 14 Eylül 2022'de TRABIS devreye girdi. O tarihten sonra `.com.tr`, `.org.tr` ve `.net.tr` isimleri belgesiz, ilk gelen alır esasıyla kaydedilebiliyor. Doğrudan `.tr` (ör. `askida.tr`) kayıtları için BTK, başvurunun uygunluğunu değerlendirebilir ve kayıt firması aracılığıyla ek belge isteyebilir. `.com.tr` için güncel belge şartlarını TRABIS sitesinden teyit edin, tam kuralı bu araştırmada doğrulayamadım. Başvuru gerçek veya tüzel kişi adına yapılır ve kayıt firması üzerinden gider.
- **`.org.tr`** kurum (dernek, vakıf vb.) olmayanlara kapalı olabilir. `.net.tr` ağ/altyapı hizmeti amaçlıdır. Askıda gibi bir platform için `.com` ve `.com.tr` daha uygun.
- **IDN (askıda.com).** Noktasız "ı" harfi içerdiği için bazı e-posta sistemleri, sosyal ağlar ve bağlantı paylaşım araçları adresi `xn--askda-p4a.com` olarak gösterir. Kullanıcıların klavyede "ı" yazması da hataya açık. Ana alan adı olarak önerilmez, en fazla koruma amaçlı alınır.
- **Alınmış bir alan adını sahibinden satın almak pazarlıktır, sabit fiyat değildir.** `askida.com`, `.org`, `.net`, `.app` ve `.com.tr` için fiyat sahibe bağlıdır. Sahip bilgileri çoğunlukla gizli, ve hiçbirinde "satılık" işareti bulunmadı. İletişim için kayıt firması üzerinden (ör. alan adı aracılığı hizmeti) gitmek gerekir. Bu araştırmada sahiplerle iletişime geçilmedi.
- **Marka riski.** `askida.com.tr` ("Askıda Fatura") ve `askida.net` (askıda ekmek/giyim/kitap) benzer alanlarda aktif görünüyor. Ad ve alan adı seçmeden önce marka ve kullanıcı karışıklığı riskini değerlendirin.
- **`askıda.com` kısa vadede düşebilir.** Bitiş 2026-12-01. Düşerse yeniden sorgulayın, ama garanti yoktur ve alan adı "backorder" firmalarınca yakalanabilir.
