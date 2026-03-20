/**
 * FreeApp Agent
 * - Polls Supabase for approved app ideas
 * - Uses Claude AI to generate mini React apps
 * - Commits & pushes to GitHub
 * - Updates Supabase with results
 * - Listens for admin messages and responds
 */

import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@supabase/supabase-js";
import { execSync } from "child_process";
import { writeFileSync, mkdirSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const APP_ROOT = join(__dirname, "..");
const GENERATED_DIR = join(APP_ROOT, "generated");
const POLL_INTERVAL_MS = 60 * 1000; // 60 seconds
const MSG_POLL_INTERVAL_MS = 15 * 1000; // 15 seconds

// Config from env
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const GITHUB_REPO = process.env.GITHUB_REPO || "https://github.com/fatihkaraguzel95/freeApp.git";

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY || !ANTHROPIC_API_KEY) {
  console.error("[AGENT] Missing required environment variables!");
  console.error("  NEXT_PUBLIC_SUPABASE_URL:", !!SUPABASE_URL);
  console.error("  SUPABASE_SERVICE_ROLE_KEY:", !!SUPABASE_SERVICE_KEY);
  console.error("  ANTHROPIC_API_KEY:", !!ANTHROPIC_API_KEY);
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: { persistSession: false },
});
const anthropic = new Anthropic({ apiKey: ANTHROPIC_API_KEY });

// ─── Logging ──────────────────────────────────────────────────────────────────

async function log(message, level = "info", ideaId = null) {
  const prefix = { info: "[INFO]", warning: "[WARN]", error: "[ERR ]", success: "[ OK ]" }[level];
  console.log(`${new Date().toISOString()} ${prefix} ${message}`);

  try {
    await supabase.schema("freeapp").from("build_logs").insert({
      idea_id: ideaId,
      message,
      level,
    });
  } catch (e) {
    console.error("[LOG WRITE FAILED]", e.message);
  }
}

// ─── Slug generator ───────────────────────────────────────────────────────────

function generateSlug(title) {
  const trMap = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", Ç: "C", Ğ: "G", İ: "I", Ö: "O", Ş: "S", Ü: "U" };
  return title
    .split("")
    .map((c) => trMap[c] || c)
    .join("")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);
}

// ─── Code Generator ───────────────────────────────────────────────────────────

async function generateAppCode(idea) {
  await log(`Claude ile kod üretiliyor: "${idea.title}"`, "info", idea.id);

  const prompt = `Sen bir uzman React/Next.js geliştiricisisin. Aşağıdaki mini uygulama fikrini gerçekleştir.

FİKİR: ${idea.title}
${idea.description ? `DETAY: ${idea.description}` : ""}

KURALLAR:
1. "use client" direktifi ile başla
2. Tek bir default export ile tam işlevsel React bileşeni yaz
3. Sadece React hooks ve Tailwind CSS kullan (import gerekmez, global olarak yüklü)
4. useState, useEffect gibi React hook'ları import et
5. Hiçbir dış kütüphane kullanma (sadece React)
6. Koyu tema kullan (bg-zinc-900, text-white vb.)
7. Responsive ve güzel görünümlü olsun
8. Tamamen işlevsel olsun
9. Türkçe UI metinleri kullan

ÇIKTI FORMATI - Sadece şu JSON'u döndür:
{
  "name": "Uygulama İsmi",
  "description": "Kısa açıklama (max 80 karakter)",
  "icon": "🔢",
  "color": "#6366f1",
  "code": "// React component kodu buraya"
}

Kod içinde backtick veya JSON özel karakterleri varsa escape et. Sadece JSON döndür, başka hiçbir şey yazma.`;

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 4096,
    messages: [{ role: "user", content: prompt }],
  });

  const text = response.content[0].text.trim();

  // Extract JSON
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("Claude JSON döndürmedi");

  const parsed = JSON.parse(jsonMatch[0]);
  return parsed;
}

// ─── Git operations ───────────────────────────────────────────────────────────

function gitPush(slug, appName) {
  try {
    execSync("git config user.email 'agent@freeapp.ai'", { cwd: APP_ROOT });
    execSync("git config user.name 'FreeApp Agent'", { cwd: APP_ROOT });
    execSync(`git add generated/${slug}.tsx`, { cwd: APP_ROOT });
    execSync(`git commit -m "feat: Add mini app - ${appName}"`, { cwd: APP_ROOT });
    execSync("git push origin main", { cwd: APP_ROOT, timeout: 30000 });
    return true;
  } catch (e) {
    console.error("[GIT ERROR]", e.message);
    return false;
  }
}

// ─── Process a single idea ────────────────────────────────────────────────────

async function processIdea(idea) {
  await log(`İşleme alındı: "${idea.title}"`, "info", idea.id);

  // Mark as processing
  await supabase
    .schema("freeapp")
    .from("app_ideas")
    .update({ status: "processing", updated_at: new Date().toISOString() })
    .eq("id", idea.id);

  try {
    // Generate code
    const result = await generateAppCode(idea);

    const slug = generateSlug(idea.title);
    const filePath = join(GENERATED_DIR, `${slug}.tsx`);

    // Write component file
    if (!existsSync(GENERATED_DIR)) mkdirSync(GENERATED_DIR, { recursive: true });

    writeFileSync(
      filePath,
      `${result.code}\n`,
      "utf-8"
    );

    await log(`Kod yazıldı: generated/${slug}.tsx`, "info", idea.id);

    // Insert into generated_apps
    const { error: insertErr } = await supabase
      .schema("freeapp")
      .from("generated_apps")
      .insert({
        idea_id: idea.id,
        name: result.name,
        slug,
        description: result.description,
        icon: result.icon || "🚀",
        color: result.color || "#6366f1",
      });

    if (insertErr) throw new Error("DB insert failed: " + insertErr.message);

    // Git push
    await log("GitHub'a push yapılıyor...", "info", idea.id);
    const pushed = gitPush(slug, result.name);

    if (pushed) {
      await log(`GitHub'a push edildi: ${slug}`, "success", idea.id);
    } else {
      await log("Git push başarısız (lokal kayıt tamam)", "warning", idea.id);
    }

    // Mark as completed
    await supabase
      .schema("freeapp")
      .from("app_ideas")
      .update({ status: "completed", updated_at: new Date().toISOString() })
      .eq("id", idea.id);

    await log(`✅ "${result.name}" tamamlandı! /mini-apps/${slug}`, "success", idea.id);

    // Notify admin via messages
    await supabase.schema("freeapp").from("messages").insert({
      content: `✅ Yeni uygulama hazır: **${result.name}** (${result.icon})\n📍 Adres: /mini-apps/${slug}\n📝 Fikir: "${idea.title}"`,
      sender: "agent",
    });

  } catch (err) {
    await log(`Hata: ${err.message}`, "error", idea.id);

    await supabase
      .schema("freeapp")
      .from("app_ideas")
      .update({ status: "approved", updated_at: new Date().toISOString() })
      .eq("id", idea.id); // Reset to approved so it can be retried

    await supabase.schema("freeapp").from("messages").insert({
      content: `❌ Hata oluştu: "${idea.title}"\n${err.message}\n\nFikir tekrar işleme alınmak üzere bırakıldı.`,
      sender: "agent",
    });
  }
}

// ─── Handle admin messages ────────────────────────────────────────────────────

let lastMessageId = null;

async function handleAdminMessages() {
  const query = supabase
    .schema("freeapp")
    .from("messages")
    .select("*")
    .eq("sender", "admin")
    .eq("read", false)
    .order("created_at", { ascending: true })
    .limit(5);

  const { data: msgs } = await query;
  if (!msgs || msgs.length === 0) return;

  for (const msg of msgs) {
    if (msg.id === lastMessageId) continue;
    lastMessageId = msg.id;

    await log(`Admin mesajı alındı: ${msg.content.slice(0, 50)}...`);

    // Mark as read
    await supabase.schema("freeapp").from("messages").update({ read: true }).eq("id", msg.id);

    // Generate AI response
    try {
      const response = await anthropic.messages.create({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 512,
        system: `Sen FreeApp'in AI agent'ısın. Türkçe konuş. Mini uygulama fabrikasının arka plan işlemcisisin.
Şu anda çalışan sistemin durumu hakkında kısa ve net cevaplar ver.
Sana gelen komutları yerine getirmeye çalış veya bilgi ver.`,
        messages: [{ role: "user", content: msg.content }],
      });

      const reply = response.content[0].text;

      await supabase.schema("freeapp").from("messages").insert({
        content: reply,
        sender: "agent",
      });
    } catch (e) {
      await supabase.schema("freeapp").from("messages").insert({
        content: `Mesajınız alındı ancak yanıt üretirken hata oluştu: ${e.message}`,
        sender: "agent",
      });
    }
  }
}

// ─── Main loop ────────────────────────────────────────────────────────────────

async function pollIdeas() {
  try {
    const { data: ideas, error } = await supabase
      .schema("freeapp")
      .from("app_ideas")
      .select("*")
      .eq("status", "approved")
      .order("created_at", { ascending: true })
      .limit(1);

    if (error) {
      await log("Supabase sorgu hatası: " + error.message, "error");
      return;
    }

    if (ideas && ideas.length > 0) {
      await processIdea(ideas[0]);
    }
  } catch (err) {
    await log("Poll hatası: " + err.message, "error");
  }
}

async function main() {
  await log("🤖 FreeApp Agent başlatıldı", "info");
  await log(`Supabase: ${SUPABASE_URL}`, "info");
  await log(`Poll aralığı: ${POLL_INTERVAL_MS / 1000}s`, "info");

  // Initial run
  await pollIdeas();
  await handleAdminMessages();

  // Schedule polls
  setInterval(pollIdeas, POLL_INTERVAL_MS);
  setInterval(handleAdminMessages, MSG_POLL_INTERVAL_MS);
}

main().catch((err) => {
  console.error("[FATAL]", err);
  process.exit(1);
});
