"use client";

import { useState } from "react";
import { createClientSupabase } from "@/lib/supabase-client";
import { Send, Lightbulb, CheckCircle } from "lucide-react";

export default function IdeasPage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const supabase = createClientSupabase();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    setLoading(true);
    setError("");

    const { error: err } = await supabase
      .schema("freeapp")
      .from("app_ideas")
      .insert({ title: title.trim(), description: description.trim() || null });

    setLoading(false);

    if (err) {
      setError("Gönderim sırasında bir hata oluştu: " + err.message);
      return;
    }

    setSuccess(true);
    setTitle("");
    setDescription("");
    setTimeout(() => setSuccess(false), 4000);
  }

  const examples = [
    "Bana bir hesap makinesi yap",
    "Basit bir yapılacaklar listesi uygulaması",
    "Kelime sayacı aracı",
    "Renk paleti oluşturucu",
    "QR kod okuyucu/oluşturucu",
    "Basit bir not defteri",
  ];

  return (
    <div className="min-h-screen px-4 py-10 max-w-2xl mx-auto">
      <div className="mb-10">
        <div className="flex items-center gap-3 mb-3">
          <div className="p-2 rounded-xl bg-violet-500/20">
            <Lightbulb className="w-6 h-6 text-violet-400" />
          </div>
          <h1 className="text-3xl font-bold text-white">Fikir Gönder</h1>
        </div>
        <p className="text-zinc-400">
          Aklındaki mini uygulama fikrini yaz, AI otomatik olarak oluşturup ana ekrana eklesin.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-2">
            Uygulama Fikri *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Örn: Bana bir hesap makinesi yap"
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-zinc-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-all"
            maxLength={200}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-2">
            Detaylar (opsiyonel)
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Uygulamanın nasıl çalışmasını istediğini detaylandır..."
            rows={4}
            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-zinc-500 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-all resize-none"
            maxLength={1000}
          />
        </div>

        {error && (
          <p className="text-red-400 text-sm bg-red-500/10 px-4 py-2 rounded-lg border border-red-500/20">
            {error}
          </p>
        )}

        {success && (
          <div className="flex items-center gap-2 text-emerald-400 bg-emerald-500/10 px-4 py-3 rounded-xl border border-emerald-500/20">
            <CheckCircle className="w-5 h-5" />
            <span>Fikrin alındı! Admin onayından sonra AI oluşturmaya başlayacak.</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !title.trim()}
          className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-xl font-semibold bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {loading ? (
            <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <Send className="w-5 h-5" />
          )}
          {loading ? "Gönderiliyor..." : "Gönder"}
        </button>
      </form>

      <div className="mt-10">
        <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-3">
          Örnek Fikirler
        </p>
        <div className="flex flex-wrap gap-2">
          {examples.map((ex) => (
            <button
              key={ex}
              onClick={() => setTitle(ex)}
              className="text-sm px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:border-violet-500/50 transition-all"
            >
              {ex}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
