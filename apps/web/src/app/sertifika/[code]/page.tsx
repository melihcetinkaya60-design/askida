import { headers } from "next/headers";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { possessiveTr, type CertificatePublic } from "@askida/shared";
import { api, ApiError } from "@/lib/api";
import { ShareButtons } from "@/components/ShareButtons";
import { PrintButton } from "./PrintButton";

export const dynamic = "force-dynamic";

export default async function CertificatePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let cert: CertificatePublic;
  try {
    cert = await api<CertificatePublic>(`/certificates/${encodeURIComponent(code)}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }

  if (cert.revoked) {
    return (
      <section className="mx-auto max-w-md px-5 py-16 text-center">
        <p className="text-xl font-bold"><span className="text-brand-dark">●</span> Askıda</p>
        <h1 className="mt-6 text-2xl font-bold">Bu sertifika iptal edildi</h1>
        <p className="mt-2 text-sm text-ink/60">
          Sertifika sahibi hesabını sildiği için <span className="font-mono">{cert.code}</span> kodlu sertifika artık geçerli değil.
        </p>
      </section>
    );
  }

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const qr = await QRCode.toDataURL(`${proto}://${host}/sertifika/${cert.code}`, { width: 320, margin: 1 });
  const issued = new Date(cert.issuedAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" });

  return (
    <section className="px-4 py-8 print:p-0">
      <style>{`@page { size: A4 landscape; margin: 0; } @media print { body { background: #fff !important; } }`}</style>
      <div className="mx-auto flex aspect-[297/210] w-full max-w-4xl flex-col items-center justify-between border-[10px] border-double border-brand bg-white p-10 text-center print:max-w-none print:w-[297mm] print:h-[210mm]">
        <p className="text-xl font-bold"><span className="text-brand-dark">●</span> Askıda</p>
        <div>
          <h1 className="font-serif text-4xl font-bold text-brand sm:text-5xl">Gönüllülük Sertifikası</h1>
          <p className="mt-6 text-sm uppercase tracking-widest text-ink/50">Bu sertifika</p>
          <p className="mt-1 font-serif text-4xl">{cert.displayName}</p>
          <p className="mt-6 text-lg">
            {cert.totalUnits} askı bıraktı, {cert.usedUnits > 0 ? `${possessiveTr(cert.usedUnits)} ihtiyaç sahibine ulaştı` : "henüz ihtiyaç sahibine ulaşmadı"}.
          </p>
          {cert.districts.length > 0 && <p className="mt-1 text-ink/60">{cert.districts.join(", ")}</p>}
        </div>
        <div className="flex w-full items-end justify-between text-left text-sm">
          <div>
            <p className="text-ink/60">Düzenlenme tarihi</p>
            <p className="font-semibold">{issued}</p>
            <p className="mt-3 text-ink/60">Doğrulama kodu</p>
            <p className="font-mono font-semibold tracking-widest">{cert.code}</p>
          </div>
          <div className="flex items-end gap-3 text-right">
            <p className="max-w-56 text-xs text-ink/60">
              Bu sertifika askida.app/sertifika/{cert.code} adresinden doğrulanabilir.
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="Doğrulama QR kodu" className="h-24 w-24" />
          </div>
        </div>
      </div>
      <div className="mt-6 text-center print:hidden">
        <PrintButton />
        <div className="mt-3">
          <ShareButtons
            imageUrl={`/api/paylas/sertifika/${encodeURIComponent(cert.code)}`}
            fileName={`askida-sertifika-${cert.code}.png`}
            text={`${cert.totalUnits} askı bıraktım, ${cert.usedUnits > 0 ? `${possessiveTr(cert.usedUnits)} ihtiyaç sahibine ulaştı` : "henüz ihtiyaç sahibine ulaşmadı"}. #Askıda`}
          />
        </div>
      </div>
    </section>
  );
}
