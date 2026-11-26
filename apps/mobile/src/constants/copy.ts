import { Platform } from 'react-native';
import type { Category } from '@askida/shared';

/**
 * Satın alma / bağış metinleri.
 * iOS'ta App Store kuralları gereği "bağış" yerine işletmeden ön ödemeli ürün/porsiyon
 * alıp askıya bırakmak anlatılır; Android mevcut dili korur.
 */
const ios = Platform.OS === 'ios';
const pick = <T,>(iosValue: T, other: T): T => (ios ? iosValue : other);

export const copy = {
  /** Bağış noktası ekranı: başlık. */
  pointTitle: pick('Askı noktası', 'Bağış noktası'),
  donorLogin: pick('Giriş', 'Bağışçı girişi'),
  /** Birim bırakma bölümü başlığı (kategoriye göre). */
  buyHeading: (category: Category) =>
    pick(category === 'FOOD' ? 'Askıya porsiyon al' : 'Askıya ürün al', 'Askıya bırak'),
  /** Birim fiyat satırı. */
  buyHeadingWithPrice: (category: Category, price: string) =>
    `${copy.buyHeading(category)} · birim ${price}`,
  /** Ana buton. */
  payButton: (amount: string) => pick(`${amount} öde, askıya bırak`, `${amount} bağışla`),
  /** Açıklama satırı (yalnızca iOS). */
  explanation: (category: Category): string | null =>
    ios
      ? `İşletmeden ön ödemeli ${category === 'FOOD' ? 'porsiyon' : 'ürün'} alırsın; ihtiyacı olan biri kasada ücretsiz teslim alır.`
      : null,
  loginChoice: pick('Askıya bırakmak istiyorum', 'Bağış yapmak istiyorum'),
  failed: pick('Satın alma yapılamadı', 'Bağış yapılamadı'),
  poolRow: pick('Askıda bekleyenler', 'Bağışla askıda'),
  track: pick('Askını takip et →', 'Bağışını takip et →'),
  // Hesap / listeler
  myDonations: pick('Askılarım', 'Bağışlarım'),
  myDonationsLoggedOut: pick('Askılarını görmek için giriş yap.', 'Bağışlarını görmek için giriş yap.'),
  whereIsIt: pick('Askım nerede', 'Bağışım nerede'),
  noDonations: pick('Henüz askın yok.', 'Henüz bağışın yok.'),
  donorRole: pick('Müşteri', 'Bağışçı'),
  countRow: pick('Askı sayısı', 'Bağış sayısı'),
  receiptTitle: pick('Satın alma makbuzu', 'Bağış makbuzu'),
  receiptText: pick('Askıda satın alma makbuzu', 'Askıda bağış makbuzu'),
  certIntro: pick(
    'Askılarının anlık durumuyla bir gönüllülük sertifikası oluştur. Yalnızca adının kısaltması ve sayılar yer alır.',
    'Bağışlarının anlık durumuyla bir gönüllülük sertifikası oluştur. Yalnızca adının kısaltması ve sayılar yer alır.',
  ),
};
