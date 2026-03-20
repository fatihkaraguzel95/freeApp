import { createServerSupabase } from "@/lib/supabase-server";
import AdminClient from "@/components/admin/AdminClient";

export const revalidate = 0;

export default async function AdminPage() {
  const supabase = createServerSupabase();

  const [{ data: ideas }, { data: logs }, { data: messages }] = await Promise.all([
    supabase
      .schema("freeapp")
      .from("app_ideas")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .schema("freeapp")
      .from("build_logs")
      .select("*, app_ideas(title)")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .schema("freeapp")
      .from("messages")
      .select("*")
      .order("created_at", { ascending: true })
      .limit(50),
  ]);

  return (
    <AdminClient
      initialIdeas={ideas || []}
      initialLogs={logs || []}
      initialMessages={messages || []}
    />
  );
}
