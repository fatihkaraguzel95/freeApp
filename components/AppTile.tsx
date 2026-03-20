import Link from "next/link";

interface App {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string;
  color: string;
  created_at: string;
  app_ideas?: { title: string; description: string | null } | null;
}

export default function AppTile({ app }: { app: App }) {
  return (
    <Link
      href={`/mini-apps/${app.slug}`}
      className="group relative overflow-hidden rounded-2xl p-5 glass glass-hover transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl block"
      style={{
        boxShadow: `0 0 0 0 ${app.color}33`,
      }}
    >
      <div
        className="absolute inset-0 opacity-10 group-hover:opacity-20 transition-opacity"
        style={{
          background: `radial-gradient(circle at top left, ${app.color}, transparent 70%)`,
        }}
      />

      <div className="relative">
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl mb-4"
          style={{ background: `${app.color}22`, border: `1px solid ${app.color}44` }}
        >
          {app.icon}
        </div>

        <h3 className="font-semibold text-white text-base mb-1 line-clamp-1">
          {app.name}
        </h3>

        {app.description && (
          <p className="text-zinc-400 text-sm line-clamp-2">{app.description}</p>
        )}

        <div className="mt-4 flex items-center justify-between">
          <span className="text-xs text-zinc-500">
            {new Date(app.created_at).toLocaleDateString("tr-TR")}
          </span>
          <span
            className="text-xs px-2 py-0.5 rounded-full font-medium"
            style={{ color: app.color, background: `${app.color}22` }}
          >
            Aç →
          </span>
        </div>
      </div>
    </Link>
  );
}
