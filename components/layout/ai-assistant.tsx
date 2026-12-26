"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertCircle, ArrowUpRight, Bot, ImageOff, RotateCcw, Send, Sparkles, X } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { api, getErrorMessage } from "@/lib/api";
import { formatPrice, resolveImageUrl } from "@/lib/format";
import type { AiAssistantResponse } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  response?: AiAssistantResponse;
  failed?: boolean;
}

const QUICK_PROMPTS = [
  "Phone under ৳20,000",
  "Used books",
  "Laptop for students",
  "Furniture under ৳15,000",
];

const WELCOME_TEXT =
  "Hi! I'm Bechedaw Assistant. Tell me what you're looking for — a product, a category, your budget or condition — and I'll recommend only real, approved listings from Bechedaw.com.";

function createMessage(role: ChatMessage["role"], text: string, extra: Partial<ChatMessage> = {}): ChatMessage {
  return { id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, role, text, ...extra };
}

export function AiAssistant() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "welcome", role: "assistant", text: WELCOME_TEXT },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const hasUserMessage = messages.some((message) => message.role === "user");

  // Open when other parts of the app (for example the homepage CTA) request it.
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("bechedaw:open-assistant", onOpen);
    return () => window.removeEventListener("bechedaw:open-assistant", onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 80);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending, open]);

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (text.length < 2) return;
      if (text.length > 600) return;
      if (sending) return;
      setInput("");
      setMessages((current) => [...current, createMessage("user", text)]);
      setSending(true);
      try {
        const { data } = await api.post<AiAssistantResponse>("/ai/assistant", { message: text });
        setMessages((current) => [
          ...current,
          createMessage("assistant", data.reply, { response: data }),
        ]);
      } catch (error) {
        setMessages((current) => [
          ...current,
          createMessage(
            "assistant",
            getErrorMessage(error, "The assistant could not respond right now. Please try again."),
            { failed: true },
          ),
        ]);
      } finally {
        setSending(false);
      }
    },
    [sending],
  );

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void send(input);
  };

  const retryLast = () => {
    const lastUser = [...messages].reverse().find((message) => message.role === "user");
    if (!lastUser) return;
    setMessages((current) => {
      const last = current[current.length - 1];
      return last?.failed ? current.slice(0, -1) : current;
    });
    void send(lastUser.text);
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Bechedaw Assistant"
          className="group fixed bottom-5 right-5 z-[90] inline-flex h-14 items-center gap-2.5 rounded-full bg-brand-deep pl-4 pr-5 text-sm font-bold text-white shadow-pop transition hover:bg-brand sm:bottom-6 sm:right-6"
        >
          <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-sun text-brand-deep">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="hidden sm:inline">Ask Bechedaw</span>
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-sun" aria-hidden="true" />
        </button>
      )}

      {open && (
        <section
          aria-label="Bechedaw Assistant chat"
          className="animate-pop fixed inset-x-3 bottom-3 z-[95] flex h-[min(80vh,36rem)] flex-col overflow-hidden rounded-3xl border border-line bg-paper shadow-pop sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[24.5rem]"
        >
          <header className="relative flex items-center gap-3 overflow-hidden bg-brand-deep px-4 py-3.5 text-white">
            <div className="hero-grid pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-sun">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="relative min-w-0 flex-1">
              <p className="font-display text-sm font-bold">Bechedaw Assistant</p>
              <p className="truncate text-xs text-white/65">
                {user ? `Hi ${user.name.split(" ")[0]} · ` : ""}Live listings · Gemini guided
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="relative rounded-full p-2 text-white/75 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-cream/50 px-4 py-4">
            {messages.map((message) => {
              if (message.role === "user") {
                return (
                  <div key={message.id} className="flex justify-end">
                    <p className="max-w-[85%] whitespace-pre-line rounded-2xl rounded-br-md bg-brand px-3.5 py-2.5 text-sm leading-6 text-white shadow-soft">
                      {message.text}
                    </p>
                  </div>
                );
              }

              const response = message.response;
              return (
                <div key={message.id} className="flex justify-start">
                  <div className="w-full max-w-[94%] space-y-2">
                    <div
                      className={cn(
                        "rounded-2xl rounded-bl-md border px-3.5 py-3 text-sm leading-6 shadow-soft",
                        message.failed
                          ? "border-danger/20 bg-danger-soft text-danger-dark"
                          : "border-line bg-white text-ink",
                      )}
                    >
                      {message.failed && (
                        <span className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide">
                          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" /> Assistant unavailable
                        </span>
                      )}
                      <p className="whitespace-pre-line">{message.text}</p>
                      {message.failed && (
                        <button
                          type="button"
                          onClick={retryLast}
                          className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-danger transition hover:bg-danger hover:text-white"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Try again
                        </button>
                      )}
                    </div>

                    {response && response.listings.length > 0 && (
                      <div className="space-y-1.5" aria-label="Recommended listings">
                        <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
                          {response.listings.length} matching live listing{response.listings.length === 1 ? "" : "s"}
                        </p>
                        {response.listings.map((listing) => {
                          const image = resolveImageUrl(listing.images?.[0]);
                          return (
                            <Link
                              key={listing.id}
                              href={`/listings/${listing.id}`}
                              onClick={() => setOpen(false)}
                              className="group flex items-center gap-3 rounded-2xl border border-line bg-white p-2 pr-3 shadow-soft transition hover:border-brand/30 hover:shadow-card"
                            >
                              <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-soft text-brand/60">
                                {image ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={image} alt="" className="h-full w-full object-cover" loading="lazy" />
                                ) : (
                                  <ImageOff className="h-4 w-4" aria-hidden="true" />
                                )}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[13px] font-semibold text-ink group-hover:text-brand">
                                  {listing.title}
                                </span>
                                <span className="mt-0.5 block text-xs text-muted">
                                  <span className="font-bold text-brand-dark">{formatPrice(listing.price)}</span>
                                  {" · "}
                                  {listing.location}
                                </span>
                              </span>
                              <ArrowUpRight className="h-4 w-4 shrink-0 text-muted transition group-hover:text-brand" aria-hidden="true" />
                            </Link>
                          );
                        })}
                      </div>
                    )}

                    {response && response.suggestedCategories.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 px-0.5">
                        {response.suggestedCategories.map((category) => (
                          <Link
                            key={category.id}
                            href={`/listings?category=${encodeURIComponent(category.slug)}`}
                            onClick={() => setOpen(false)}
                            className="rounded-full border border-brand/20 bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand-dark transition hover:bg-brand hover:text-white"
                          >
                            Browse {category.name}
                          </Link>
                        ))}
                      </div>
                    )}

                    {response && (
                      <p className="px-1 text-[10px] font-medium uppercase tracking-wider text-muted/80">
                        {response.usedFallback ? "Smart listing match" : "Gemini-assisted"} · only live approved listings
                      </p>
                    )}
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-line bg-white px-3.5 py-2.5 text-xs font-medium text-muted shadow-soft" role="status">
                  <span className="flex gap-1" aria-hidden="true">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand [animation-delay:-0.2s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand [animation-delay:-0.1s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand" />
                  </span>
                  Searching live listings…
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {!hasUserMessage && (
            <div className="flex gap-1.5 overflow-x-auto border-t border-line bg-paper px-3 py-2.5 no-scrollbar">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void send(prompt)}
                  disabled={sending}
                  className="shrink-0 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-brand/30 hover:bg-brand-soft hover:text-brand-dark disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={submit} className="flex items-center gap-2 border-t border-line bg-white p-3">
            <label htmlFor="assistant-input" className="sr-only">
              Message Bechedaw Assistant
            </label>
            <input
              ref={inputRef}
              id="assistant-input"
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about products, budget, condition…"
              maxLength={600}
              autoComplete="off"
              className="h-11 flex-1 rounded-full border border-line bg-cream/50 px-4 text-sm text-ink placeholder:text-muted/60 focus:border-brand focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand/10"
            />
            <button
              type="submit"
              disabled={sending || input.trim().length < 2}
              aria-label="Send message"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
