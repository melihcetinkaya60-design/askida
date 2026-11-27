"use client";

/** Kök yerleşim hata verdiğinde gösterilir; kendi html/body'sini taşır ve bileşen kitaplığına bağımlı değildir. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="tr">
      <body style={{ margin: 0, background: "#fffaf3", color: "#1f1b16", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ maxWidth: 520, margin: "0 auto", padding: "96px 20px", textAlign: "center" }}>
          <h1 style={{ fontSize: 28 }}>Bir şeyler ters gitti</h1>
          <p style={{ color: "#4a443d" }}>Beklenmeyen bir hata oluştu. Lütfen sayfayı yeniden dene.</p>
          <button
            onClick={reset}
            style={{ marginTop: 24, background: "#c2410c", color: "#fff", border: 0, borderRadius: 999, padding: "12px 24px", fontWeight: 600, fontSize: 16, cursor: "pointer" }}
          >
            Tekrar dene
          </button>
        </main>
      </body>
    </html>
  );
}
