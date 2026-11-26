# App Store Connect — metin taslağı

Durum: taslak, hiçbir şey yayımlanmadı. Dil kuralı (iOS): "bağış" yerine **"askıya porsiyon/ürün al"**, "ön ödemeli", "işletmede bırak". Gerekçe: [ios-arastirma.md](../ios-arastirma.md) bölüm 1.2 (3.2.2(iv) riski). "Kupon", "hediye kartı", "bağış topluyoruz", "yardım kampanyası" ifadelerinden kaçının.

Karakter sayıları Apple sınırlarına göre kontrol edildi (aşağıdaki sayılar yaklaşık; Connect alanı son sözü söyler).

## 1. Temel alanlar (Türkçe, ana dil)

| Alan | Sınır | Metin | Uzunluk |
|---|---|---|---|
| Uygulama adı | 30 | `Askıda` | 6 |
| Alt başlık | 30 | `Askıya al, yemek ulaşsın` | 24 |
| Alt başlık alternatifi | 30 | `Ön ödemeli askıda ürün` | 22 |
| Tanıtım metni (promotional) | 170 | `Yakınındaki lokantadan bir porsiyon ya da ürünü askıya al. Ulaştığında bildirim gelsin, sertifikanı al. Son saatte kalan ürünlerde indirimli fırsatları kaçırma.` | ~160 |
| Anahtar kelimeler | 100 | `askıda,askıda ekmek,yemek,porsiyon,ön ödeme,israf,indirim,yakınımda,lokanta,giyim,şeffaf,sertifika` | ~98 |
| Telif | - | `© 2026 Askıda` (şirket kurulunca tüzel kişi adı: `© 2026 <Şirket Unvanı>`) | |

Anahtar kelime notları: Apple'da uygulama adı ve kategori zaten aranır, tekrar yazmayın; virgülden sonra boşluk bırakmayın. Rakip adı (Too Good To Go, Ekmekcell) yazmayın, red sebebi.

## 2. Açıklama (Türkçe, ≤4000; aşağıdaki ~2100 karakter)

```
Askıda, "askıda ekmek" geleneğini dijitale taşır. Yakınındaki bir lokantadan ya da giyim mağazasından bir porsiyon yemek veya bir ürün satın alır, onu işletmede "askıda" bırakırsın. İhtiyacı olan biri kapıdaki Askıda tabelasını görüp kasiyere söylediğinde, askıdaki ürün ona teslim edilir.

NASIL ÇALIŞIR
• Yakınımda ekranında konumuna göre işletmeleri ve şu an askıda bekleyen ürünleri gör.
• Bir işletme seç, kaç porsiyon/ürün bırakmak istediğini belirle ve ödemeni yap. Ödeme, işletmeden ön ödemeli ürün satın almadır; ürün işletmede, uygulama dışında teslim edilir.
• Askıdaki ürünün kullanıldığında bildirim al: "Bıraktığın porsiyon bugün saat 13:40'ta bir kişiye ulaştı." Karşı tarafın hiçbir kimlik bilgisi paylaşılmaz.

ŞEFFAFLIK
• Her ödemede tutarın ne kadarının işletmeye gittiğini, ne kadarının platformun işletim gideri (komisyon) olduğunu açıkça görürsün.
• "Bağışım nerede" ekranında bıraktığın her ürünün durumunu izle: Askıda, Kısmen kullanıldı, Ulaştı.
• Her işletmenin sayfasında canlı sayaç: kaç ürün bırakıldı, kaçı ulaştı, şu an kaç porsiyon askıda.
• Yazdırılabilir makbuz ve doğrulama bağlantılı Gönüllülük Sertifikası.

SON SAAT FIRSATLARI
İşletmeler gün sonunda kalan ürünleri önce ücretsiz askıya koyar; bitiş saatine yaklaşırken indirimli satışa açar. Uygulamadan indirimli ürünü ayır, 6 haneli teslim koduyla işletmeden al. Hem tasarruf et, hem gıda israfı azalsın.

TELEFONU OLMAYAN BİRİ İÇİN DE ERİŞİLEBİLİR
Askıdaki ürüne ulaşmak için uygulama gerekmez. İşletmenin kapısındaki Askıda tabelasını gören kişi kasiyere söylemesi yeterlidir. Hiçbir kayıt, telefon ya da kimlik istenmez. Uygulamayı kullanmak isteyen ihtiyaç sahipleri için isteğe bağlı, tek seferlik ve gizli bir kayıt vardır; bu bilgi işletmeyle paylaşılmaz.

İŞLETMELER İÇİN
Kasiyer paneliyle askıdaki ürün tek dokunuşla düşülür; fazla ürün adet ve bitiş saatiyle askıya eklenir; son saat satışları ve teslim kodu doğrulama aynı yerde.

GİZLİLİK
Kart bilgilerin bizim sunucularımıza hiç ulaşmaz; ödeme lisanslı ödeme kuruluşu üzerinden alınır. Reklam yok, izleme yok. Konumun yalnızca uygulamayı kullanırken, yakındaki işletmeleri sıralamak için kullanılır ve sunucuda saklanmaz. Hesabını istediğin an uygulamadan silebilirsin. Apple ile giriş desteklenir.

Soruların için: askida.app/destek
```

Not: "Ürün ihtiyaç sahibine ücretsiz teslim edilir" cümlesi doğru ve tüketimin uygulama dışında olduğunu gösterir; ama "bağış", "hayır kurumu", "yardım topluyoruz" geçmiyor.

## 3. İngilizce (ikinci yerelleştirme, en-US)

| Alan | Metin |
|---|---|
| Name | `Askıda` (30'a kadar; ASCII alternatifi: `Askida`) |
| Subtitle | `Prepay a meal, pass it on` (25) |
| Promotional text | `Buy a prepaid meal or item at a nearby business and leave it "askıda" (on the hook) for someone who needs it. Get notified when it reaches them.` |
| Keywords | `askida,suspended meal,pay it forward,food,restaurant,prepaid,waste,discount,nearby,clothing,transparent` |

Description (EN):

```
Askıda brings the Turkish "suspended meal" tradition to your phone. Buy a meal or an item at a nearby restaurant or clothing store and leave it "askıda" (on the hook). When someone in need sees the Askıda sign at the door and asks the cashier, the waiting item is handed to them.

HOW IT WORKS
• See nearby businesses and what is waiting on the hook right now.
• Choose a business, pick how many meals/items to leave, and pay. This is a prepaid purchase from the business; the item is handed over at the business, outside the app.
• Get notified when your item is used. No personal details about the recipient are ever shared.

TRANSPARENCY
• Every payment shows how much goes to the business and how much is the platform's operating fee.
• Track each item: On the hook, Partly used, Delivered.
• A live counter on every business page, a printable receipt and a verifiable Volunteer Certificate.

LAST-HOUR DEALS
Businesses first offer leftovers for free on the hook, then discount them near closing time. Reserve a discounted item and pick it up with a 6-digit code. Save money and cut food waste.

NO PHONE NEEDED TO RECEIVE
Anyone can ask the cashier for an item on the hook. No app, no sign-up, no ID.

PRIVACY
We never receive your card details. No ads, no tracking. Location is used only while the app is open, to sort nearby businesses, and is not stored on our servers. You can delete your account in the app at any time. Sign in with Apple is supported.

Support: askida.app/destek
```

## 4. Kategori

| | Öneri | Gerekçe |
|---|---|---|
| Birincil | **Yemek ve İçecek (Food & Drink)** | Ana kullanım: işletmeden yemek/ürün satın alma, yakınındaki lokantalar. Kullanıcı niyeti ile eşleşir; "Sosyal"/"Yaşam tarzı"ndan daha az riskli. |
| İkincil | **Yaşam Tarzı (Lifestyle)** | Giyim ürünleri ve topluluk yönü. Alternatif: Alışveriş. |
| Kaçının | Yardımsever/hayır kurumu odaklı bir kategori | "Bağış" izlenimi (3.2.2) ve kâr amacı gütmeyen kuruluş beklentisi doğurur. (Apple'da "Charity" ayrı kategori değil; yine de açıklamada böyle konumlanmayın.) |

## 5. Yaş derecelendirmesi (Connect soru formu, öneri)

| Soru | Cevap |
|---|---|
| Şiddet, korku, cinsel içerik, küfür, alkol/tütün/uyuşturucu referansı | Yok |
| Kumar / simüle kumar | Yok |
| Tıbbi/tedavi bilgisi | Yok |
| Kullanıcı içeriği (yorum, mesaj, fotoğraf) | Yok (eklenirse 1.2 gereği moderasyon + yeniden değerlendirme) |
| Web'de serbest gezinme | Yok |
| Uygulama içi satın alma (IAP) | Yok (ödeme fiziksel ürün için, 3.1.3(e)) |
| Sonuç | **4+** beklenir |

## 6. URL'ler (yer tutucu, yayında olmalı)

| Alan | URL | Durum |
|---|---|---|
| Destek URL | `https://askida.app/destek` | Sayfa yok, eklenecek (iletişim formu/e-posta: destek@askida.app) |
| Pazarlama URL (isteğe bağlı) | `https://askida.app` | Alan adı alınacak |
| Gizlilik politikası URL (zorunlu) | `https://askida.app/gizlilik` | Sayfa yok; taslak: [gizlilik-etiketi.md](gizlilik-etiketi.md) |
| Hesap silme bilgi sayfası (öneri) | `https://askida.app/hesap-silme` | İsteğe bağlı |

## 7. Ekran görüntüsü planı

Boyutlar: 6.9" (1320×2868 px) ve 6.5" (1284×2778 px, 6.9" yoksa zorunlu değil ama önerilir). Altı ekran, Türkçe alt yazı (en kısa tutun, ≤2 satır). Gerçek veriyle, demo işletmelerle çekilsin; kişisel veri görünmesin. Fiziksel iPhone veya TestFlight build ile çekilir (Linux'ta simülatör yok).

| # | Ekran | Başlık (6.9" ve 6.5" aynı) | Not |
|---|---|---|---|
| 1 | Yakınımda: mesafeli liste, "Ücretsiz askıda" / "Son saat indirimli" rozetleri | `Yakınındaki askıdakileri gör` | İlk ekran en önemlisi |
| 2 | İşletme sayfası: canlı sayaç ("42 bırakıldı · 37 ulaştı") | `Ne kadarı ulaştı, açıkça gör` | |
| 3 | Askıya porsiyon/ürün al ekranı + komisyon dökümü | `Ön ödemeli: tutarın ne kadarı işletmeye?` | "Bağış" yazan UI yok |
| 4 | Bağışım nerede: durum etiketleri (Askıda / Ulaştı) | `Bıraktığın ürünü takip et` | Bölüm başlığı "Takip" |
| 5 | Son saat rezervasyonu + 6 haneli teslim kodu | `Son saatte indirimli, koduyla al` | |
| 6 | Gönüllülük Sertifikası / bildirim "Ürünün ulaştı" | `Ulaştığında haber al, sertifikanı al` | |

Not: `app.json`'da `supportsTablet` ayarı yok. Varsayılan iPad desteği açıksa iPad ekran görüntüsü de istenir; yalnızca iPhone yapılacaksa `ios.supportsTablet: false` yazılmalı (karar).
