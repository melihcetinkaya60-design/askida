"use client";

import { useState } from "react";

/** Hikâye görseli (1080×1920 PNG): destekleyen tarayıcıda Web Share ile dosya paylaşımı, yoksa indirme. */
export function ShareButtons({ imageUrl, fileName, text }: { imageUrl: string; fileName: string; text: string }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function getFile(): Promise<File> {
    const res = await fetch(imageUrl);
    if (!res.ok) throw new Error("Görsel oluşturulamadı");
    return new File([await res.blob()], fileName, { type: "image/png" });
  }

  function download(file: File) {
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function run(share: boolean) {
    setBusy(true);
    setMsg("");
    try {
      const file = await getFile();
      if (share && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text });
      } else {
        download(file);
        if (share) setMsg("Tarayıcın dosya paylaşmayı desteklemiyor; görsel indirildi.");
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) setMsg(e instanceof Error ? e.message : "Paylaşılamadı");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="print:hidden">
      <div className="flex flex-wrap justify-center gap-2">
        <button onClick={() => run(true)} disabled={busy} className="rounded-full bg-brand-dark px-5 py-2 text-sm font-semibold text-white hover:bg-[#9a3412] disabled:opacity-60">
          Paylaş
        </button>
        <button onClick={() => run(false)} disabled={busy} className="rounded-full border border-ink/20 px-5 py-2 text-sm font-semibold hover:border-brand disabled:opacity-60">
          Hikâye görseli indir
        </button>
      </div>
      {msg && <p className="mt-2 text-center text-xs text-ink/60" role="status">{msg}</p>}
    </div>
  );
}
