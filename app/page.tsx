import { createServerSupabase } from "@/lib/supabase-server";
import AppTile from "@/components/AppTile";
import EmptyState from "@/components/EmptyState";

export const revalidate = 30;

export default async function HomePage() {
  const supabase = createServerSupabase();

  const { data: apps } = await supabase
    .schema("freeapp")
    .from("generated_apps")
    .select("*, app_ideas(title, description)")
    .order("created_at", { ascending: false });

  return (
    <div className="min-h-screen px-4 py-10 max-w-7xl mx-auto">
      <div className="mb-10">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">
          Mini Uygulamalar
        </h1>
        <p className="text-zinc-400 mt-2">
          AI tarafından otomatik üretilen mini uygulamalar
        </p>
      </div>

      {!apps || apps.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {apps.map((app) => (
            <AppTile key={app.id} app={app} />
          ))}
        </div>
      )}
    </div>
  );
}
