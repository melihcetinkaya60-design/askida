"use client";

export function PrintButton() {
  return (
    <button onClick={() => window.print()} className="rounded-full bg-brand px-6 py-2.5 font-semibold text-white hover:bg-brand-dark print:hidden">
      Yazdır / PDF kaydet
    </button>
  );
}
