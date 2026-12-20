import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  CheckCircle2,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { sendAgentChat } from '../../api/movies';
import { useToast } from './Toast';

const MARKDOWN_COMPONENTS = {
  p: ({ children }) => (
    <p className="mb-2 leading-relaxed last:mb-0">{children}</p>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold text-[#F9FAFB]">{children}</strong>
  ),
  em: ({ children }) => (
    <em className="italic text-slate-200">{children}</em>
  ),
  ul: ({ children }) => (
    <ul className="my-2 list-disc space-y-2 pl-4">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="my-2 list-decimal space-y-2 pl-4">{children}</ol>
  ),
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  code: ({ children }) => (
    <code className="rounded bg-black/25 px-1 py-0.5 font-mono text-xs text-slate-200">
      {children}
    </code>
  ),
};

const STARTER_PROMPTS = [
  'What should I watch tonight?',
  'Show my highest-rated sci-fi movies',
  'Add Inception (2010) to my watchlist',
];

const INITIAL_ASSISTANT_MESSAGE = {
  id: 'welcome',
  role: 'model',
  text: "Hi! I'm NextReel Concierge. Ask me for tonight's watch picks based on your favorite genres, check your stats, or ask me to add and update movies in your collection.",
  actionsTaken: [],
};

/**
 * Slide-over NextReel Concierge AI drawer powered by Gemini function calling.
 */
export default function AiAssistantDrawer({ isOpen, onClose, onDataUpdated }) {
  const toast = useToast();
  const [messages, setMessages] = useState([INITIAL_ASSISTANT_MESSAGE]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);

  const scrollContainerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose?.();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isSending, isOpen]);

  async function submitPrompt(rawText) {
    const trimmed = String(rawText || '').trim();
    if (!trimmed || isSending) return;

    const historyForApi = messages
      .filter((msg) => msg.id !== 'welcome' && !msg.isError)
      .map((msg) => ({ role: msg.role, text: msg.text }));

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      actionsTaken: [],
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    try {
      const result = await sendAgentChat({
        message: trimmed,
        history: historyForApi,
      });

      const actions = Array.isArray(result?.actionsTaken)
        ? result.actionsTaken
        : [];

      setMessages((prev) => [
        ...prev,
        {
          id: `model-${Date.now()}`,
          role: 'model',
          text: result?.reply || 'Done.',
          actionsTaken: actions,
        },
      ]);

      if (result?.updatedData) {
        onDataUpdated?.();
        const summaryLabel =
          actions[0]?.label || 'Collection updated';
        const movieTitle = actions[0]?.title
          ? `"${actions[0].title}" — ${summaryLabel}`
          : 'NextReel Concierge updated your collection.';
        toast.success(movieTitle, 'Concierge action complete');
      }
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: 'model',
          text:
            error?.message ||
            'Unable to reach NextReel Concierge right now. Please try again.',
          actionsTaken: [],
          isError: true,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    submitPrompt(input);
  }

  function handleResetConversation() {
    if (isSending) return;
    setMessages([INITIAL_ASSISTANT_MESSAGE]);
  }

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm transition-opacity duration-200"
          onClick={() => onClose?.()}
          aria-hidden="true"
        />
      )}

      {/* Slide-over Chat Drawer */}
      <aside
        role="dialog"
        aria-modal={isOpen}
        aria-label="NextReel Concierge AI Assistant"
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-white/10 bg-[#1a2333] text-[#F9FAFB] shadow-2xl transition-transform duration-200 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
        }`}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#243044] px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E50914] text-[#F9FAFB] shadow-sm">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-bold tracking-tight text-[#F9FAFB]">
                NextReel Concierge
              </h2>
              <p className="text-xs text-slate-400">
                Your personal cinema AI assistant
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleResetConversation}
              disabled={isSending || messages.length <= 1}
              aria-label="Reset chat"
              title="New conversation"
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-[#F9FAFB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] disabled:opacity-40"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onClose?.()}
              aria-label="Close NextReel Concierge"
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-[#F9FAFB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Messages Area */}
        <div
          ref={scrollContainerRef}
          className="flex-1 space-y-4 overflow-y-auto px-4 pt-5 pb-4"
        >
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  isUser ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                    isUser
                      ? 'rounded-tr-sm bg-[#E50914] text-[#F9FAFB]'
                      : msg.isError
                        ? 'rounded-tl-sm border border-[#E50914]/40 bg-[#E50914]/15 text-[#F9FAFB]'
                        : 'rounded-tl-sm border border-white/10 bg-[#243044] text-[#F9FAFB]'
                  }`}
                >
                  {isUser ? (
                    <p className="whitespace-pre-line leading-relaxed">
                      {msg.text}
                    </p>
                  ) : (
                    <ReactMarkdown components={MARKDOWN_COMPONENTS}>
                      {String(msg.text || '')}
                    </ReactMarkdown>
                  )}
                </div>

                {msg.actionsTaken && msg.actionsTaken.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {msg.actionsTaken.map((action, idx) => (
                      <span
                        key={`${msg.id}-action-${idx}`}
                        className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300"
                      >
                        <CheckCircle2
                          className="h-3 w-3 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          {action.label}
                          {action.title ? `: ${action.title}` : ''}
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Starter Chips shown on initial welcome */}
          {messages.length === 1 && !isSending && (
            <div className="space-y-2 pt-2">
              <p className="text-xs font-medium text-slate-400">
                Try asking:
              </p>
              <div className="flex flex-wrap gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => submitPrompt(prompt)}
                    className="rounded-xl border border-white/10 bg-[#243044] px-3 py-1.5 text-left text-xs font-medium text-[#F9FAFB] transition-all duration-200 hover:border-[#E50914]/70 hover:bg-[#243044]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Typing / Loading Indicator */}
          {isSending && (
            <div className="flex items-start">
              <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-tl-sm border border-white/10 bg-[#243044] px-4 py-3">
                <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.3s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.15s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400" />
              </div>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <form
          onSubmit={handleFormSubmit}
          className="border-t border-white/10 bg-[#243044] p-3.5"
        >
          <div className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              disabled={isSending}
              placeholder="Ask Concierge..."
              aria-label="Message NextReel Concierge"
              className="flex-1 rounded-xl border border-white/10 bg-[#101827] px-3.5 py-2.5 text-sm text-[#F9FAFB] placeholder:text-slate-400 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] disabled:cursor-not-allowed disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              aria-label="Send message"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E50914] text-[#F9FAFB] transition-all duration-200 hover:bg-[#E50914]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </aside>
    </>
  );
}
