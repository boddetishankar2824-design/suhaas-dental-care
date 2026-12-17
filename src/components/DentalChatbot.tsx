"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { scrollToSection } from "./SmoothScroll";
import {
  WELCOME_MESSAGE_TEXT,
  formatTimeNow,
  type ChatMessage,
} from "@/data/chatbot";

export function DentalChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome",
      sender: "assistant",
      text: WELCOME_MESSAGE_TEXT,
      timestamp: "",
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const messagesScrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);
  const msgSeqRef = useRef(0);

  // Set welcome timestamp cleanly on first client open so SSR hydration stays exact
  const openChat = () => {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === "welcome" && !msg.timestamp
          ? { ...msg, timestamp: formatTimeNow() }
          : msg
      )
    );
    setIsOpen(true);
  };

  const closeChat = () => {
    setIsOpen(false);
  };

  // GSAP open animation + Escape to close + focus input gently on desktop
  useEffect(() => {
    if (!isOpen) return;

    const panel = panelRef.current;
    if (panel && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.fromTo(
        panel,
        { y: 18, scale: 0.95, opacity: 0 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.32,
          ease: "power3.out",
          clearProps: "transform,opacity",
        }
      );
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    // Focus input on non-coarse pointers so mobile keyboard doesn't pop abruptly on open
    if (window.matchMedia("(pointer: fine)").matches) {
      const focusTimer = setTimeout(() => inputRef.current?.focus(), 140);
      return () => {
        clearTimeout(focusTimer);
        window.removeEventListener("keydown", onKeyDown);
      };
    }

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  // Auto-scroll internal chat container to latest message (never scrolls page)
  useEffect(() => {
    const container = messagesScrollRef.current;
    if (!container) return;
    container.scrollTop = container.scrollHeight;
  }, [messages, isTyping, isOpen]);

  // Abort any pending API request if component unmounts
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || inFlightRef.current || isTyping) return;

    inFlightRef.current = true;
    msgSeqRef.current += 1;
    const userMsg: ChatMessage = {
      id: `user-${msgSeqRef.current}`,
      sender: "user",
      text: trimmed,
      timestamp: formatTimeNow(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInputValue("");
    setIsTyping(true);

    // Build session conversation history (excluding welcome & previous error bubbles)
    const apiMessages = nextMessages
      .filter((m) => m.id !== "welcome" && !m.isError)
      .map((m) => ({
        role: m.sender,
        content: m.text,
      }));

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages }),
        signal: controller.signal,
      });

      const data = (await response.json().catch(() => null)) as {
        reply?: string;
        error?: string;
      } | null;

      if (!response.ok || !data?.reply) {
        throw new Error(
          data?.error ||
            "Unable to reach Suhaas AI right now. Please call 094923 44288 for assistance."
        );
      }

      msgSeqRef.current += 1;
      const botMsg: ChatMessage = {
        id: `bot-${msgSeqRef.current}`,
        sender: "assistant",
        text: data.reply,
        timestamp: formatTimeNow(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      const errorText =
        err instanceof Error && err.message
          ? err.message
          : "Unable to reach Suhaas AI right now. Please call 094923 44288 for assistance.";

      msgSeqRef.current += 1;
      const errMsg: ChatMessage = {
        id: `err-${msgSeqRef.current}`,
        sender: "assistant",
        text: errorText,
        timestamp: formatTimeNow(),
        isError: true,
        action: { label: "Call 094923 44288", href: "tel:+919492344288", external: true },
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      inFlightRef.current = false;
      setIsTyping(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(inputValue);
  };

  return (
    <>
      {/* Floating Launcher (Bottom-Right Corner across all pages) */}
      {!isOpen && (
        <div className="group/launcher fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-50 flex items-center gap-3">
          {/* Hover / Focus Tooltip */}
          <div className="pointer-events-none hidden sm:block opacity-0 translate-x-1.5 transition-all duration-200 group-hover/launcher:opacity-100 group-hover/launcher:translate-x-0 group-focus-within/launcher:opacity-100 group-focus-within/launcher:translate-x-0">
            <span className="rounded-full border border-cyan-200/35 bg-[#0f2f4f]/90 px-3.5 py-1.5 text-[12px] font-medium text-cyan-50 shadow-[0_8px_24px_rgba(6,22,40,0.35)] backdrop-blur-md whitespace-nowrap">
              Ask Suhaas AI
            </span>
          </div>

          <button
            type="button"
            onClick={openChat}
            aria-label="Ask Suhaas AI — Open dental assistant"
            aria-haspopup="dialog"
            aria-expanded={isOpen}
            className="group relative flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border border-cyan-200/50 bg-[linear-gradient(135deg,#38bdf8_0%,#1d619e_55%,#103354_100%)] text-white shadow-[0_12px_32px_rgba(34,211,238,0.35),0_0_24px_rgba(103,232,249,0.28)] transition-all duration-300 hover:scale-105 hover:-translate-y-0.5 hover:shadow-[0_16px_40px_rgba(103,232,249,0.5)] active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full bg-cyan-300/20 blur-md transition-opacity duration-300 group-hover:opacity-100 opacity-70"
            />
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="relative h-6 w-6 text-white transition-transform duration-300 group-hover:scale-105"
              aria-hidden="true"
            >
              <path d="M12 3a8 8 0 0 0-8 8c0 1.8.6 3.5 1.6 4.8L4.5 20l4.3-1.1A8 8 0 1 0 12 3Z" />
              <path d="M9 10.5h.01" strokeWidth="2.4" />
              <path d="M12 10.5h.01" strokeWidth="2.4" />
              <path d="M15 10.5h.01" strokeWidth="2.4" />
            </svg>
          </button>
        </div>
      )}

      {/* Chatbot Window (Desktop floating panel / Mobile near full-screen) */}
      {isOpen && (
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="false"
          aria-label="Suhaas AI Assistant Chat Window"
          className="fixed inset-x-2.5 top-2.5 bottom-2.5 h-[calc(100dvh-20px)] sm:inset-auto sm:bottom-6 sm:right-6 z-50 flex flex-col overflow-hidden rounded-[24px] sm:rounded-[28px] border border-cyan-200/32 bg-[#0c2642]/94 sm:w-[400px] sm:h-[590px] sm:max-h-[calc(100svh-48px)] backdrop-blur-2xl shadow-[0_28px_76px_rgba(4,16,32,0.58),0_0_44px_rgba(56,189,248,0.16)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 border-b border-white/14 bg-[linear-gradient(135deg,rgba(25,70,114,0.85),rgba(13,40,68,0.9))] px-4 py-3.5 sm:px-5 sm:py-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-cyan-200/45 bg-[linear-gradient(135deg,#38bdf8_0%,#154c80_100%)] text-white shadow-[0_6px_18px_rgba(56,189,248,0.28)]">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <path d="M12 3a8 8 0 0 0-8 8c0 1.8.6 3.5 1.6 4.8L4.5 20l4.3-1.1A8 8 0 1 0 12 3Z" />
                  <path d="M9.5 11.2c.6.8 1.5 1.2 2.5 1.2s1.9-.4 2.5-1.2" />
                </svg>
                {/* Visual Online Indicator */}
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#0e2a47] bg-emerald-400 shadow-[0_0_8px_#34d399]"
                />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="truncate text-[15px] font-semibold tracking-[-0.01em] text-white">
                    Suhaas AI Assistant
                  </h2>
                </div>
                <p className="truncate text-[12px] text-cyan-100/80">
                  Your dental care companion
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={closeChat}
                aria-label="Minimize chat window"
                title="Minimize"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-white/80 transition-colors hover:bg-white/18 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
              >
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                >
                  <path d="M3.5 8h9" />
                </svg>
              </button>

              <button
                type="button"
                onClick={closeChat}
                aria-label="Close chat window"
                title="Close"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-white/80 transition-colors hover:bg-white/18 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
              >
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                >
                  <path d="M4 4l8 8" />
                  <path d="M12 4l-8 8" />
                </svg>
              </button>
            </div>
          </div>

          {/* Internal Scrollable Messages Container (isolated from Lenis via data-lenis-prevent) */}
          <div
            ref={messagesScrollRef}
            data-lenis-prevent
            className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-3.5"
          >
            {messages.map((msg) => {
              const isUser = msg.sender === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-[13.5px] leading-[1.55] whitespace-pre-line ${
                      isUser
                        ? "rounded-br-sm bg-gradient-to-br from-[#2d76b5] to-[#1a4e7f] text-white border border-cyan-200/35 shadow-[0_8px_22px_rgba(10,36,64,0.28)]"
                        : msg.isError
                        ? "rounded-bl-sm bg-rose-500/15 text-rose-100 border border-rose-300/30 backdrop-blur-md"
                        : "rounded-bl-sm bg-white/10 text-white/92 border border-white/15 backdrop-blur-md"
                    }`}
                  >
                    <p>{msg.text}</p>

                    {msg.action && (
                      <div className="mt-2.5 pt-2 border-t border-white/14">
                        {msg.action.external ? (
                          <a
                            href={msg.action.href}
                            className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-cyan-200 hover:text-white transition-colors"
                          >
                            <span>{msg.action.label}</span>
                            <span aria-hidden="true">→</span>
                          </a>
                        ) : (
                          <a
                            href={msg.action.href}
                            onClick={(e) => {
                              if (msg.action?.href.startsWith("#")) {
                                e.preventDefault();
                                setIsOpen(false);
                                scrollToSection(msg.action.href);
                              } else {
                                setIsOpen(false);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-cyan-200 hover:text-white transition-colors"
                          >
                            <span>{msg.action.label}</span>
                            <span aria-hidden="true">→</span>
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  {msg.timestamp && (
                    <span className="mt-1 px-1 text-[10.5px] text-white/48">
                      {msg.timestamp}
                    </span>
                  )}
                </div>
              );
            })}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex items-start" aria-live="polite" aria-label="Assistant is typing">
                <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-white/15 bg-white/10 px-4 py-3">
                  <span className="h-2 w-2 rounded-full bg-cyan-200 animate-bounce motion-reduce:animate-none [animation-delay:-0.25s]" />
                  <span className="h-2 w-2 rounded-full bg-cyan-200 animate-bounce motion-reduce:animate-none [animation-delay:-0.12s]" />
                  <span className="h-2 w-2 rounded-full bg-cyan-200 animate-bounce motion-reduce:animate-none" />
                </div>
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="border-t border-white/14 bg-[#0b223a]/90 p-3 sm:p-3.5"
          >
            <div className="flex items-center gap-2 rounded-full border border-white/20 bg-[#103052]/85 pl-4 pr-1.5 py-1.5 focus-within:border-cyan-200/65 focus-within:ring-2 focus-within:ring-cyan-200/30">
              <input
                ref={inputRef}
                type="text"
                maxLength={1500}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Ask about treatments, hours, location..."
                aria-label="Type your message to Suhaas AI Assistant"
                className="min-w-0 flex-1 bg-transparent text-[14px] text-white placeholder:text-white/45 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isTyping}
                aria-label="Send message"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 ${
                  inputValue.trim() && !isTyping
                    ? "cursor-pointer bg-white text-[#103354] shadow-[0_4px_14px_rgba(165,243,252,0.32)] hover:bg-cyan-50"
                    : "cursor-not-allowed bg-white/12 text-white/35"
                }`}
              >
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path d="M17 3 9 11" />
                  <path d="m17 3-5 14-3-6-6-3 14-5Z" />
                </svg>
              </button>
            </div>
            <p className="mt-1.5 text-center text-[10.5px] text-white/48">
              Suhaas AI • Call 094923 44288 for personal dental advice
            </p>
          </form>
        </div>
      )}
    </>
  );
}
