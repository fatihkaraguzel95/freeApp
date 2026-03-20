import Link from "next/link";

export default function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
      <div className="text-7xl mb-6">🚀</div>
      <h2 className="text-2xl font-bold text-zinc-300 mb-3">
        Henüz uygulama yok
      </h2>
      <p className="text-zinc-500 max-w-sm mb-8">
        İlk fikrini gönder! AI onayladıktan sonra otomatik olarak bir mini uygulama oluşturacak.
      </p>
      <Link
        href="/ideas"
        className="px-6 py-3 rounded-xl font-semibold bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 transition-all"
      >
        Fikir Gönder
      </Link>
    </div>
  );
}
