/** zod'u doğrudan bağımlılık yapmamak için yalnızca gereken şekil. */
type IssueError = { issues: { path: PropertyKey[]; message: string; code: string }[] };

const FIELD_LABELS: Record<string, string> = {
  email: 'E-posta',
  password: 'Şifre',
  name: 'Ad soyad',
  phone: 'Telefon',
  code: 'Kod',
  taxNumber: 'Vergi / T.C. no',
  category: 'Kategori',
  district: 'İlçe',
  address: 'Adres',
  lat: 'Konum',
  lng: 'Konum',
  unitPriceKurus: 'Askıda birim bedeli (10–2.000 TL)',
};

/** zod'un İngilizce varsayılan mesajlarını alan adıyla Türkçeleştirir; sözleşmedeki Türkçe mesajları aynen korur. */
export function firstIssue(err: IssueError): string {
  const issue = err.issues[0];
  if (!issue) return 'Bilgileri kontrol edin';
  const field = String(issue.path[issue.path.length - 1] ?? '');
  const label = FIELD_LABELS[field];
  if (issue.code === 'custom' || /[çğıöşüÇĞİÖŞÜ]/.test(issue.message)) return issue.message;
  if (field === 'name' && issue.path[0] === 'business') return 'İşletme adı geçersiz';
  if (field === 'password' && issue.code === 'too_small') return 'Şifre en az 8 karakter olmalı';
  return label ? `${label} geçersiz veya eksik` : 'Bilgileri kontrol edin';
}
