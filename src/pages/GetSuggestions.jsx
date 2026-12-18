import { useEffect, useRef, useState } from 'react';
import { Loader2, RotateCcw, Send, Sparkles } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/useAuth';
import Card from '../components/Card';

const MAX_INPUT_CHARS = 500;
let messageSeq = 0;
const nextMessageId = (prefix) => {
  messageSeq += 1;
  return `${prefix}-${messageSeq}`;
};

const STARTER_PROMPTS = [
  'Recommend something based on what I recently watched',
  'Mind-bending sci-fi series under 2 seasons',
  'Feel-good movie under 2 hours for tonight',
  'Underrated thriller movies with a clever twist',
];

const createWelcomeMessage = (username) => ({
  id: 'welcome',
  role: 'model',
  text: `Hey${username ? ` ${username}` : ''}! Tell me what mood, genre, or vibe you're looking for — or ask me to pick something based on your watch history.`,
  cards: [],
});

const GetSuggestionsInner = ({ username }) => {
  const [messages, setMessages] = useState(() => [createWelcomeMessage(username)]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  const sendMessage = async (rawText) => {
    const text = (rawText ?? input).trim();
    if (!text || sending) return;

    const userMsg = {
      id: nextMessageId('u'),
      role: 'user',
      text,
      cards: [],
    };

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome' && !m.isError)
      .slice(-8)
      .map((m) => ({
        role: m.role,
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    if (rawText === undefined) setInput('');
    setSending(true);

    try {
      const { data } = await api.post('/ai/chat', {
        message: text,
        history: historyPayload,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId('m'),
          role: 'model',
          text: data.reply || 'Here are my top picks for you:',
          cards: data.cards || [],
        },
      ]);
    } catch (err) {
      const errMsg =
        err.response?.data?.message || 'Unable to get recommendations right now. Please try again.';
      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId('e'),
          role: 'model',
          text: errMsg,
          cards: [],
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  const handleClear = () => {
    if (sending) return;
    setMessages([createWelcomeMessage(username)]);
    setInput('');
  };

  return (
    <main className="mx-auto flex max-w-5xl flex-col px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
            <Sparkles className="h-3.5 w-3.5" />
            AI Powered Concierge
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-dark-on-surface">
            For You
          </h1>
          <p className="text-sm text-dark-on-surface-variant">
            Personalized movie &amp; series picks backed by your watch history and live TMDB data.
          </p>
        </div>

        {messages.length > 1 && (
          <button
            type="button"
            disabled={sending}
            onClick={handleClear}
            className="glass-control inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-dark-on-surface hover:border-accent/60 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New Chat
          </button>
        )}
      </div>

      {/* Starter Prompt Chips */}
      <div className="flex flex-wrap gap-2">
        {STARTER_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={sending}
            onClick={() => sendMessage(prompt)}
            className="glass-control rounded-full px-3.5 py-1.5 text-xs font-medium text-dark-on-surface transition hover:border-accent/60 hover:text-accent disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Messages Feed */}
      <section className="glass-panel flex min-h-[420px] flex-col justify-between rounded-3xl p-4 sm:p-6">
        <div className="space-y-5">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';

            if (isUser) {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] sm:max-w-[70%] rounded-2xl rounded-br-sm bg-accent px-4 py-3 text-sm font-medium text-[#17122b] shadow-md shadow-accent/20">
                    {msg.text}
                  </div>
                </div>
              );
            }

            return (
              <div key={msg.id} className="flex flex-col items-start gap-3">
                <div
                  className={`max-w-[92%] sm:max-w-[82%] rounded-2xl rounded-bl-sm border px-4 py-3 text-sm leading-relaxed ${
                    msg.isError
                      ? 'border-rose-400/40 bg-rose-500/15 text-rose-300'
                      : 'border-dark-outline-variant/40 bg-dark-surface-container-high/85 text-dark-on-surface'
                  }`}
                >
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-accent">
                    <Sparkles className="h-3 w-3" />
                    BingeX AI
                  </div>
                  <p className="whitespace-pre-line">{msg.text}</p>
                </div>

                {msg.cards?.length > 0 && (
                  <div className="grid w-full grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4 pt-1">
                    {msg.cards.map((item) => (
                      <div key={`${item.mediaType}:${item.id}`} className="flex flex-col">
                        <Card item={item} />
                        {item.reason && (
                          <p className="mt-1.5 line-clamp-2 px-0.5 text-[11px] leading-snug text-dark-on-surface-variant">
                            {item.reason}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {sending && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-dark-outline-variant/40 bg-dark-surface-container-high/85 px-4 py-3 text-xs text-dark-on-surface-variant w-fit">
              <Loader2 className="h-4 w-4 animate-spin text-accent" />
              <span>Finding picks tailored for you...</span>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="mt-6 flex items-center gap-2.5 rounded-2xl border border-dark-outline-variant/50 bg-dark-surface-container px-3.5 py-2 focus-within:border-accent/70 transition-colors"
        >
          <input
            type="text"
            maxLength={MAX_INPUT_CHARS}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask for movie or series recommendations..."
            className="flex-1 bg-transparent py-1.5 text-sm text-dark-on-surface placeholder:text-dark-on-surface-variant focus:outline-none"
          />
          <span className="hidden sm:inline text-[11px] font-mono text-dark-on-surface-variant">
            {input.length}/{MAX_INPUT_CHARS}
          </span>
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send message"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-[#17122b] transition hover:opacity-90 active:scale-95 disabled:opacity-45"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </button>
        </form>
      </section>
    </main>
  );
};

const GetSuggestions = () => {
  const { user } = useAuth();
  const userId = user?.id || user?._id || 'guest';
  return <GetSuggestionsInner key={userId} username={user?.username} />;
};

export default GetSuggestions;
