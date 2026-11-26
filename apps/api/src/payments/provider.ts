/**
 * Ödeme sağlayıcı arayüzü. Kart bilgisi bu sunucuda ASLA işlenmez/saklanmaz;
 * gerçek sağlayıcı (İyzico/PayTR) kendi ödeme sayfasına yönlendirir ve
 * sonucu webhook ile bildirir. Gerçek entegrasyonda bağış PENDING kalır,
 * webhook gelince PAID olur ve bakiye o anda artar.
 */
export type PaymentResult = { ok: true; ref: string } | { ok: false; reason: string };

export interface PaymentProvider {
  name: string;
  charge(input: { amountKurus: number; idempotencyKey: string; description: string }): Promise<PaymentResult>;
}

/** Geliştirme için sahte sağlayıcı: her ödemeyi anında başarılı sayar. */
export const mockProvider: PaymentProvider = {
  name: "mock",
  async charge({ idempotencyKey }) {
    return { ok: true, ref: `mock_${idempotencyKey}` };
  },
};
