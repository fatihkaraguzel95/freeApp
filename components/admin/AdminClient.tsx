"use client";

import { useState, useEffect, useRef } from "react";
import { createClientSupabase } from "@/lib/supabase-client";
import {
  CheckCircle, XCircle, Clock, Zap, TerminalSquare,
  MessageSquare, Send, RefreshCw, ChevronDown
} from "lucide-react";

type Idea = {
  id: string;
  title: string;
  description: string | null;
  status: "pending" | "approved" | "processing" | "completed" | "rejected";
  created_at: string;
};

type Log = {
  id: string;
  idea_id: string | null;
  message: string;
  level: "info" | "warning" | "error" | "success";
  created_at: string;
  app_ideas?: { title: string } | null;
};

type Message = {
  id: string;
  content: string;
  sender: "admin" | "agent";
  created_at: string;
};

const STATUS_CONFIG = {
  pending: { label: "Beklemede", color: "text-yellow-400", bg: "bg-yellow-500/10 border-yellow-500/20", icon: Clock },
  approved: { label: "Onaylandı", color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/20", icon: CheckCircle },
  processing: { label: "İşleniyor", color: "text-violet-400", bg: "bg-violet-500/10 border-violet-500/20", icon: Zap },
  completed: { label: "Tamamlandı", color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20", icon: CheckCircle },
  rejected: { label: "Reddedildi", color: "text-red-400", bg: "bg-red-500/10 border-red-500/20", icon: XCircle },
};

const LOG_COLORS = {
  info: "text-zinc-300",
  warning: "text-yellow-400",
  error: "text-red-400",
  success: "text-emerald-400",
};

const LOG_PREFIX = {
  info: "[INFO]",
  warning: "[WARN]",
  error: "[ERR ]",
  success: "[ OK ]",
};

type Tab = "ideas" | "logs" | "chat";

export default function AdminClient({
  initialIdeas,
  initialLogs,
  initialMessages,
}: {
  initialIdeas: Idea[];
  initialLogs: Log[];
  initialMessages: Message[];
}) {
  const [tab, setTab] = useState<Tab>("ideas");
  const [ideas, setIdeas] = useState(initialIdeas);
  const [logs, setLogs] = useState(initialLogs);
  const [messages, setMessages] = useState(initialMessages);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const supabase = createClientSupabase();

  // Realtime subscriptions
  useEffect(() => {
    const ideasChannel = supabase
      .channel("freeapp_ideas")
      .on("postgres_changes", {
        event: "*",
        schema: "freeapp",
        table: "app_ideas",
      }, (payload) => {
        if (payload.eventType === "INSERT") {
          setIdeas((prev) => [payload.new as Idea, ...prev]);
        } else if (payload.eventType === "UPDATE") {
          setIdeas((prev) =>
            prev.map((i) => (i.id === payload.new.id ? (payload.new as Idea) : i))
          );
        }
      })
      .subscribe();

    const logsChannel = supabase
      .channel("freeapp_logs")
      .on("postgres_changes", {
        event: "INSERT",
        schema: "freeapp",
        table: "build_logs",
      }, (payload) => {
        setLogs((prev) => [payload.new as Log, ...prev].slice(0, 200));
      })
      .subscribe();

    const msgChannel = supabase
      .channel("freeapp_messages")
      .on("postgres_changes", {
        event: "INSERT",
        schema: "freeapp",
        table: "messages",
      }, (payload) => {
        setMessages((prev) => [...prev, payload.new as Message]);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(ideasChannel);
      supabase.removeChannel(logsChannel);
      supabase.removeChannel(msgChannel);
    };
  }, [supabase]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function updateStatus(id: string, status: Idea["status"]) {
    setLoading(id + status);
    await supabase
      .schema("freeapp")
      .from("app_ideas")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id);
    setLoading(null);
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim() || sending) return;
    setSending(true);
    await supabase
      .schema("freeapp")
      .from("messages")
      .insert({ content: message.trim(), sender: "admin" });
    setMessage("");
    setSending(false);
  }

  const tabs: { id: Tab; label: string; icon: typeof MessageSquare; count?: number }[] = [
    { id: "ideas", label: "Fikirler", icon: Zap, count: ideas.filter((i) => i.status === "pending").length },
    { id: "logs", label: "Loglar", icon: TerminalSquare, count: logs.length },
    { id: "chat", label: "Agent Chat", icon: MessageSquare },
  ];

  return (
    <div className="min-h-screen px-4 py-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-1">Admin Panel</h1>
        <p className="text-zinc-400 text-sm">Fikirleri yönet, logları izle, agent ile iletişim kur</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        {(["pending", "approved", "processing", "completed"] as const).map((s) => {
          const cfg = STATUS_CONFIG[s];
          const count = ideas.filter((i) => i.status === s).length;
          return (
            <div key={s} className={`rounded-xl p-4 border glass ${cfg.bg}`}>
              <p className={`text-2xl font-bold ${cfg.color}`}>{count}</p>
              <p className="text-xs text-zinc-400 mt-0.5">{cfg.label}</p>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 p-1 bg-white/5 rounded-xl w-fit">
        {tabs.map(({ id, label, icon: Icon, count }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === id ? "bg-white/10 text-white" : "text-zinc-400 hover:text-white"
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
            {count !== undefined && count > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full text-xs bg-violet-500/30 text-violet-300">
                {count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Ideas Tab */}
      {tab === "ideas" && (
        <div className="space-y-3">
          {ideas.length === 0 && (
            <div className="text-center py-16 text-zinc-500">Henüz fikir yok</div>
          )}
          {ideas.map((idea) => {
            const cfg = STATUS_CONFIG[idea.status];
            const Icon = cfg.icon;
            return (
              <div key={idea.id} className="glass rounded-xl p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${cfg.bg} ${cfg.color}`}>
                        <Icon className="w-3 h-3" />
                        {cfg.label}
                      </span>
                      <span className="text-xs text-zinc-500">
                        {new Date(idea.created_at).toLocaleString("tr-TR")}
                      </span>
                    </div>
                    <p className="text-white font-medium">{idea.title}</p>
                    {idea.description && (
                      <p className="text-zinc-400 text-sm mt-1 line-clamp-2">{idea.description}</p>
                    )}
                  </div>

                  {idea.status === "pending" && (
                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => updateStatus(idea.id, "approved")}
                        disabled={loading === idea.id + "approved"}
                        className="px-3 py-1.5 rounded-lg text-sm font-medium bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 border border-emerald-500/20 transition-all disabled:opacity-50"
                      >
                        Onayla
                      </button>
                      <button
                        onClick={() => updateStatus(idea.id, "rejected")}
                        disabled={loading === idea.id + "rejected"}
                        className="px-3 py-1.5 rounded-lg text-sm font-medium bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/20 transition-all disabled:opacity-50"
                      >
                        Reddet
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Logs Tab */}
      {tab === "logs" && (
        <div className="bg-black/40 rounded-xl border border-white/5 p-4 font-mono text-xs max-h-[600px] overflow-y-auto">
          {logs.length === 0 && (
            <p className="text-zinc-500 text-center py-8">Henüz log yok</p>
          )}
          {logs.map((log) => (
            <div key={log.id} className="flex gap-3 py-0.5 hover:bg-white/5 px-1 rounded">
              <span className="text-zinc-600 shrink-0">
                {new Date(log.created_at).toLocaleTimeString("tr-TR")}
              </span>
              <span className={`shrink-0 font-bold ${LOG_COLORS[log.level]}`}>
                {LOG_PREFIX[log.level]}
              </span>
              {log.app_ideas && (
                <span className="text-cyan-600 shrink-0">[{log.app_ideas.title.slice(0, 20)}]</span>
              )}
              <span className={LOG_COLORS[log.level]}>{log.message}</span>
            </div>
          ))}
        </div>
      )}

      {/* Chat Tab */}
      {tab === "chat" && (
        <div className="flex flex-col h-[600px]">
          <div className="flex-1 overflow-y-auto space-y-3 mb-4 p-4 bg-black/20 rounded-xl border border-white/5">
            {messages.length === 0 && (
              <p className="text-zinc-500 text-center py-8 text-sm">
                Agent ile iletişim başlat. Komut ver veya soru sor.
              </p>
            )}
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === "admin" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm ${
                    msg.sender === "admin"
                      ? "bg-violet-600 text-white rounded-br-sm"
                      : "bg-white/10 text-zinc-200 rounded-bl-sm"
                  }`}
                >
                  {msg.sender === "agent" && (
                    <p className="text-xs text-zinc-400 mb-1 font-medium">🤖 Agent</p>
                  )}
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                  <p className="text-xs opacity-50 mt-1">
                    {new Date(msg.created_at).toLocaleTimeString("tr-TR")}
                  </p>
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={sendMessage} className="flex gap-2">
            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Agent'a mesaj yaz veya komut ver..."
              className="flex-1 px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-zinc-500 focus:outline-none focus:border-violet-500 transition-all"
            />
            <button
              type="submit"
              disabled={sending || !message.trim()}
              className="p-3 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
