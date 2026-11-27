import type { Metadata } from "next";
import { CorporateForm } from "./CorporateForm";

export const metadata: Metadata = { title: "Kurumsal bağış", description: "Şirketiniz adına düzenli askı bırakın, aylık etki raporunuzu alın." };

export default function Kurumsal() {
  return (
    <section className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="text-3xl font-bold">Kurumsal bağış</h1>
      <p className="mt-3 text-ink/70">
        Şirketiniz, ekibiniz ya da müşterileriniz adına her ay belirli sayıda askı bırakın. Bağışlar yerel esnafa gider,
        ihtiyaç sahibine ulaştıkça etkiyi aylık raporla belgelersiniz.
      </p>
      <ul className="mt-5 list-disc space-y-2 pl-5 text-sm text-ink/70">
        <li>Aylık yazdırılabilir etki raporu: kaç askı ulaştı, hangi ilçeler, hangi işletmeler.</li>
        <li>Ekibinize gönüllülük sertifikası ve paylaşılabilir hikâye görseli.</li>
        <li>Bağışın büyük bölümü doğrudan işletmeye gider; hesaplama şeffaflık sayfasında açıktır.</li>
      </ul>
      <h2 className="mt-10 text-xl font-bold">Başvuru formu</h2>
      <p className="text-sm text-ink/60">Formu doldurun, sizinle iletişime geçelim.</p>
      <CorporateForm />
    </section>
  );
}
