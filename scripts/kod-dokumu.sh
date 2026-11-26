#!/usr/bin/env bash
# docs/KOD-DOKUMU.md dosyasını git geçmişinden yeniden üretir:
# her commit için tarih/saat, açıklama ve değişen dosyalar (eklenen/silinen satır sayılarıyla).
# Kullanım: ./scripts/kod-dokumu.sh   (her commit'ten sonra çalıştırılır)
set -euo pipefail
cd "$(dirname "$0")/.."
out=docs/KOD-DOKUMU.md
{
  echo "# Kod dökümü"
  echo
  echo "Her commit'te hangi dosyaların değiştiği. En yeni üstte. Bu dosya \`scripts/kod-dokumu.sh\` ile otomatik üretilir; elle düzenlemeyin."
  echo "Özet açıklamalar için [GUNCELLEMELER.md](GUNCELLEMELER.md)."
  echo
  echo "Toplam commit: $(git rev-list --count HEAD) · Son güncelleme: $(date '+%d.%m.%Y %H:%M')"
  echo
  git log --date=format:'%d.%m.%Y %H:%M' --format='%H' | while read -r h; do
    subj=$(git log -1 --format='%s' "$h")
    when=$(git log -1 --date=format:'%d.%m.%Y %H:%M' --format='%ad' "$h")
    echo "## $when · \`${h:0:7}\` · $subj"
    echo
    echo "| Dosya | + | − |"
    echo "|---|---:|---:|"
    git show --numstat --format= "$h" | awk -F'\t' '$3 !~ /pnpm-lock.yaml/ {a=($1=="-")?"bin":$1; d=($2=="-")?"bin":$2; printf "| `%s` | %s | %s |\n", $3, a, d}'
    if git show --numstat --format= "$h" | grep -q 'pnpm-lock.yaml'; then echo "| \`pnpm-lock.yaml\` | (bağımlılık kilidi) | |"; fi
    echo
  done
} > "$out"
echo "Yazıldı: $out"
