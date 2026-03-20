import { createServerSupabase } from "@/lib/supabase-server";
import { notFound } from "next/navigation";
import dynamic from "next/dynamic";

export const revalidate = 60;

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function MiniAppPage({ params }: Props) {
  const { slug } = await params;
  const supabase = createServerSupabase();

  const { data: app } = await supabase
    .schema("freeapp")
    .from("generated_apps")
    .select("*, app_ideas(title, description)")
    .eq("slug", slug)
    .single();

  if (!app) notFound();

  // Dynamically load the generated app component
  let AppComponent: React.ComponentType | null = null;
  try {
    const mod = await import(`@/generated/${slug}`);
    AppComponent = mod.default;
  } catch {
    AppComponent = null;
  }

  return (
    <div className="min-h-screen">
      <div className="px-4 py-6 max-w-7xl mx-auto border-b border-white/5">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{app.icon}</span>
          <div>
            <h1 className="text-xl font-bold text-white">{app.name}</h1>
            <p className="text-sm text-zinc-400">{app.description}</p>
          </div>
        </div>
      </div>
      <div className="p-4">
        {AppComponent ? (
          <AppComponent />
        ) : (
          <div className="max-w-2xl mx-auto mt-20 text-center">
            <div className="text-6xl mb-4">⚙️</div>
            <h2 className="text-xl font-semibold text-zinc-300 mb-2">
              Uygulama Oluşturuluyor
            </h2>
            <p className="text-zinc-500">
              AI bu uygulamayı oluşturmaya devam ediyor. Lütfen kısa süre sonra tekrar kontrol edin.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
