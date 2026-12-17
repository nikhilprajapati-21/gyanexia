import React, { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import "./AIAssistant.css";
import { API_BASE_URL } from "../services/api";

const API_URL = `${API_BASE_URL}/ai/chat`;
const FRIENDLY_ERROR = "Gyanexia AI is temporarily unavailable. Please try again in a moment.";
const suggestedQuestions = [
  "What is Gyanexia?",
  "When is the Result Celebration?",
  "Who is the founder of Gyanexia?",
  "Help me solve a maths question.",
  "Tell me about Gyanexia Talent Hunt.",
];

const initialMessage = {
  id: "welcome",
  role: "assistant",
  text: "Hi! 👋 I’m **Gyanexia AI**, here to help you learn and find verified Gyanexia information.",
};

const AIAssistant = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState([initialMessage]);
  const [lastFailedMessage, setLastFailedMessage] = useState("");
  const [copiedId, setCopiedId] = useState("");
  const messagesEndRef = useRef(null);
  const requestRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isLoading]);

  useEffect(() => () => requestRef.current?.abort(), []);

  const clearChat = () => {
    requestRef.current?.abort();
    setMessages([initialMessage]);
    setMessage("");
    setLastFailedMessage("");
    setIsLoading(false);
  };

  const handleClose = () => {
    setIsOpen(false);
    clearChat();
  };

  const copyMessage = async (item) => {
    try {
      await navigator.clipboard.writeText(item.text);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId(""), 1500);
    } catch {
      // Clipboard support is optional; the response remains selectable.
    }
  };

  const sendMessage = async (rawMessage) => {
    const trimmedMessage = rawMessage.trim();
    if (!trimmedMessage || isLoading) return;

    const userMessage = { id: `user-${Date.now()}`, role: "user", text: trimmedMessage };
    const history = messages
      .filter((item) => item.id !== "welcome")
      .slice(-6)
      .map((item) => ({ role: item.role, text: item.text }));

    setMessages((previous) => [...previous, userMessage]);
    setMessage("");
    setLastFailedMessage("");
    setIsLoading(true);

    const controller = new AbortController();
    requestRef.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 30_000);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ message: trimmedMessage, history }),
      });
      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        throw new Error("Please log in to use Gyanexia AI.");
      }
      if (!response.ok) throw new Error(FRIENDLY_ERROR);

      setMessages((previous) => [...previous, {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        text: data?.reply || FRIENDLY_ERROR,
      }]);
    } catch (error) {
      const friendlyMessage = error?.message === "Please log in to use Gyanexia AI."
        ? error.message
        : FRIENDLY_ERROR;
      setLastFailedMessage(trimmedMessage);
      setMessages((previous) => [...previous, {
        id: `error-${Date.now()}`,
        role: "assistant",
        error: true,
        text: friendlyMessage,
      }]);
    } finally {
      window.clearTimeout(timeout);
      if (requestRef.current === controller) requestRef.current = null;
      setIsLoading(false);
    }
  };

  const handleSend = (event) => {
    event.preventDefault();
    sendMessage(message);
  };

  return (
    <>
      {!isOpen && (
        <button type="button" className="ai-assistant-button" onClick={() => setIsOpen(true)} aria-label="Open Gyanexia AI Assistant">
          <span className="ai-sparkle">✦</span><span className="ai-button-text">Need help?</span>
        </button>
      )}

      {isOpen && (
        <section className="ai-chat-window" aria-label="Gyanexia AI chat">
          <header className="ai-chat-header">
            <div className="ai-header-info"><div className="ai-avatar">✦</div><div><h3>Gyanexia AI</h3><span>Official Learning Assistant</span></div></div>
            <div className="ai-header-actions">
              <button type="button" className="ai-header-action" onClick={clearChat} aria-label="Clear chat">Clear</button>
              <button type="button" className="ai-close-button" onClick={handleClose} aria-label="Close Gyanexia AI">×</button>
            </div>
          </header>

          <div className="ai-chat-messages" aria-live="polite">
            {messages.map((item) => (
              <div key={item.id} className={`ai-message-row ${item.role === "user" ? "ai-user-row" : "ai-bot-row"}`}>
                <div className={`ai-message ${item.role === "user" ? "ai-user-message" : "ai-bot-message"} ${item.error ? "ai-error-message" : ""}`}>
                  {item.role === "assistant" ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>{item.text}</ReactMarkdown>
                  ) : item.text}
                  {item.role === "assistant" && !item.error && <button type="button" className="ai-copy-button" onClick={() => copyMessage(item)}>{copiedId === item.id ? "Copied" : "Copy"}</button>}
                  {item.error && lastFailedMessage && <button type="button" className="ai-retry-button" onClick={() => sendMessage(lastFailedMessage)} disabled={isLoading}>Retry</button>}
                </div>
              </div>
            ))}

            {messages.length === 1 && !isLoading && (
              <div className="ai-suggestions" aria-label="Suggested questions">
                {suggestedQuestions.map((question) => <button type="button" key={question} onClick={() => sendMessage(question)}>{question}</button>)}
              </div>
            )}

            {isLoading && <div className="ai-message-row ai-bot-row"><div className="ai-message ai-bot-message ai-thinking"><span></span><span></span><span></span><em>Thinking…</em></div></div>}
            <div ref={messagesEndRef} />
          </div>

          <form className="ai-chat-input-area" onSubmit={handleSend}>
            <input type="text" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Ask Gyanexia AI..." aria-label="Ask Gyanexia AI" disabled={isLoading} autoComplete="off" maxLength="1600" />
            <button type="submit" className="ai-send-button" disabled={!message.trim() || isLoading} aria-label="Send message">{isLoading ? "…" : "➤"}</button>
          </form>
        </section>
      )}
    </>
  );
};

export default AIAssistant;
