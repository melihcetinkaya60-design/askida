"use client";

export function PrintButton() {
  return (
    <button onClick={() => window.print()} className="rounded-full bg-brand-dark px-6 py-2.5 font-semibold text-white hover:bg-[#9a3412] print:hidden">
      Yazdır / PDF kaydet
    </button>
  );
}
