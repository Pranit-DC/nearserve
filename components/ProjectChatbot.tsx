"use client";

import { useState, useRef, useEffect } from "react";
import { MessageSquare, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import React from "react";
import { useClickOutside } from "@/components/smoothui/ai-input/use-click-outside";

type Message = {
  role: "user" | "bot";
  content: string;
};

const FEEDBACK_WIDTH = 500;
const FEEDBACK_HEIGHT = 600;

const getResponsiveDimensions = () => {
  const width = window.visualViewport?.width ?? window.innerWidth;
  const height = window.visualViewport?.height ?? window.innerHeight;
  return {
    width: Math.min(FEEDBACK_WIDTH, Math.max(width - 32, 160)),
    height: Math.min(FEEDBACK_HEIGHT, Math.max(height - 72, 190)),
  };
};

export default function ProjectChatbot() {
  const rootRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLTextAreaElement | null>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLButtonElement>(null);

  const [showFeedback, setShowFeedback] = useState(false);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [dimensions, setDimensions] = useState({
    width: FEEDBACK_WIDTH,
    height: FEEDBACK_HEIGHT,
  });
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "bot",
      content:
        "Hi! Ask me anything about the NearServe architecture or features.",
    },
  ]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Initialize and update dimensions on client side
  useEffect(() => {
    if (!mounted || typeof window === "undefined") return;

    // Set initial dimensions after mount
    setDimensions(getResponsiveDimensions());
    // Throttle resize updates using requestAnimationFrame to avoid
    // excessive state updates during continuous resize/orientation changes.
    let rafId: number | null = null;
    const handleResize = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        setDimensions(getResponsiveDimensions());
        rafId = null;
      });
    };

    // Prefer visualViewport resize events when available (handles virtual keyboard).
    const vv = window.visualViewport;
    if (vv && typeof vv.addEventListener === "function") {
      vv.addEventListener("resize", handleResize);
    }

    window.addEventListener("resize", handleResize);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (vv && typeof vv.removeEventListener === "function") {
        vv.removeEventListener("resize", handleResize);
      }
      window.removeEventListener("resize", handleResize);
    };
  }, [mounted]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ block: "nearest" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, showFeedback]);

  const closeFeedback = React.useCallback(() => {
    setShowFeedback(false);
    feedbackRef.current?.blur();
  }, []);

  const openFeedback = React.useCallback(() => {
    setShowFeedback(true);
  }, []);

  useClickOutside(rootRef, closeFeedback);

  function closeAndRestoreFocus() {
    closeFeedback();
    requestAnimationFrame(() => dockRef.current?.focus());
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMessage }),
      });

      const data = await res.json();

      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          content: data.response || "Sorry, I encountered an error.",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "bot", content: "Network error. Please try again." },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitRef.current?.click();
    }
  };

  return (
    <aside className="chat-widget" aria-label="NearServe AI" ref={rootRef}>
      {showFeedback ? (
        <form
          className="chat-panel"
          aria-labelledby="chat-title"
          style={dimensions}
          onSubmit={handleSubmit}
          onKeyDown={(event) => {
            if (event.key === "Escape") closeAndRestoreFocus();
          }}
        >
          <header className="chat-heading">
            <h2 id="chat-title">NearServe AI</h2>
            <Button variant="ghost" className="site-icon-button" onClick={closeAndRestoreFocus} type="button" aria-label="Close chat">
              <X size={20} aria-hidden="true" />
            </Button>
          </header>
          <div className="chat-messages" role="log" aria-label="Conversation">
            {messages.map((message, index) => (
              <div key={index} className={message.role === "user" ? "chat-message chat-message-user" : "chat-message"}>
                <ReactMarkdown>{message.content}</ReactMarkdown>
              </div>
            ))}
            {isLoading && <p role="status">Waiting for a reply…</p>}
            <div ref={messagesEndRef} />
          </div>
          <div className="chat-composer">
            <label htmlFor="nearserve-chat-message">Message</label>
            <div>
              <textarea
                id="nearserve-chat-message"
                autoFocus
                name="message"
                onKeyDown={onKeyDown}
                ref={feedbackRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                rows={2}
                aria-describedby="chat-shortcuts"
              />
              <Button variant="ghost" className="site-button" ref={submitRef} type="submit" disabled={isLoading || !input.trim()}>
                Send
              </Button>
            </div>
            <p id="chat-shortcuts">Enter to send. Shift+Enter for a new line.</p>
          </div>
        </form>
      ) : (
        <Button variant="ghost" ref={dockRef} className="site-button site-button-secondary chat-dock" type="button" onClick={openFeedback}>
          <MessageSquare size={18} aria-hidden="true" /> Ask AI
        </Button>
      )}
    </aside>
  );
}
