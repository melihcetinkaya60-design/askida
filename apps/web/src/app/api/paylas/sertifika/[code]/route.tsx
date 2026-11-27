import { possessiveTr, type CertificatePublic } from "@askida/shared";
import { api, ApiError } from "@/lib/api";
import { Card, storyImage } from "@/lib/shareImage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let cert: CertificatePublic;
  try {
    cert = await api<CertificatePublic>(`/certificates/${encodeURIComponent(code)}`);
  } catch (e) {
    const notFound = e instanceof ApiError && e.status === 404;
    return Response.json({ error: notFound ? "Sertifika bulunamadı" : "Görsel oluşturulamadı" }, { status: notFound ? 404 : 502 });
  }
  if (cert.revoked) return Response.json({ error: "Sertifika iptal edildi" }, { status: 410 });
  return storyImage(
    <Card
      title="Gönüllülük Sertifikası"
      big={cert.displayName}
      lines={[`${cert.totalUnits} askı bıraktı`, cert.usedUnits > 0 ? `${possessiveTr(cert.usedUnits)} ihtiyaç sahibine ulaştı` : "henüz ihtiyaç sahibine ulaşmadı", ...(cert.districts.length ? [cert.districts.slice(0, 4).join(", ")] : [])]}
      footer={`askida.app/sertifika/${cert.code}`}
    />,
  );
}
