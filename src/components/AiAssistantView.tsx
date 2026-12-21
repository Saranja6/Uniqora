import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Bot,
  Check,
  Copy,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { EXTRA_UI } from '../i18n/localizeContent';
import { TRANSLATIONS } from '../i18n/translations';
import { apiFetch, apiStreamSse } from '../lib/apiClient';
import type {
  ChatConversation,
  ChatMessage,
  GroundedSourceItem,
} from '../types/campus';
import type { AppLanguage } from '../utils/academicLogic';

interface AiAssistantViewProps {
  language: AppLanguage;
  initialPrompt?: string | null;
  onConsumeInitialPrompt?: () => void;
}

const STARTER_PROMPTS: Record<AppLanguage, string[]> = {
  en: [
    'What faculties and departments are at the University of Vavuniya?',
    'How can I contact the Pampaimadu University Library?',
    'Explain A* heuristic admissibility with a simple example.',
    'What is the official contact for the Vice Chancellor and Registrar?',
  ],
  ta: [
    'வவுனியா பல்கலைக்கழகத்தில் உள்ள பீடங்கள் மற்றும் துறைகள் என்ன?',
    'பம்பைமடு நூலகத்தை எவ்வாறு தொடர்பு கொள்ளலாம்?',
    'A* தேடல் வழிமுறையின் admissibility பற்றி எளிமையாக விளக்குங்கள்.',
    'பதிவாளர் மற்றும் துணைவேந்தர் அலுவலகத் தொடர்பு விவரங்கள் என்ன?',
  ],
  si: [
    'වවුනියාව විශ්වවිද්‍යාලයේ පීඨ සහ දෙපාර්තමේන්තු මොනවාද?',
    'පම්පෛමඩු විශ්වවිද්‍යාල පුස්තකාලය සම්බන්ධ කරගන්නේ කෙසේද?',
    'A* ඇල්ගොරිතමයේ admissibility සරල උදාහරණයකින් පැහැදිලි කරන්න.',
    'ලේඛකාධිකාරී සහ උපකුලපති කාර්යාලයේ නිල සම්බන්ධතා මොනවාද?',
  ],
};

export function AiAssistantView({
  language,
  initialPrompt,
  onConsumeInitialPrompt,
}: AiAssistantViewProps) {
  const t = TRANSLATIONS[language];
  const ui = EXTRA_UI[language];
  const [chatLang, setChatLang] = useState<AppLanguage>(language);
  const [detectedLang, setDetectedLang] = useState<AppLanguage | null>(null);
  const [messageSources, setMessageSources] = useState<
    Record<number, GroundedSourceItem[]>
  >({});
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [streamingReply, setStreamingReply] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setChatLang(language);
  }, [language]);

  const loadConversations = async () => {
    setLoadingHistory(true);
    try {
      const data = await apiFetch<{
        conversations: ChatConversation[];
        activeMessages: ChatMessage[];
      }>('/api/ai/conversations');
      setConversations(data.conversations);
      if (data.conversations.length > 0) {
        setActiveConvId(data.conversations[0].id);
        setMessages(data.activeMessages);
      } else {
        setActiveConvId(null);
        setMessages([]);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to load chat history.',
      );
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    void loadConversations();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending, streamingReply]);

  const consumedPromptRef = useRef<string | null>(null);
  useEffect(() => {
    if (!initialPrompt || loadingHistory || sending) return;
    if (consumedPromptRef.current === initialPrompt) return;
    consumedPromptRef.current = initialPrompt;
    setActiveConvId(null);
    setMessages([]);
    onConsumeInitialPrompt?.();
    void sendMessage(initialPrompt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt, loadingHistory]);

  const handleSelectConversation = async (id: number) => {
    setError(null);
    setActiveConvId(id);
    try {
      const data = await apiFetch<{
        conversation: ChatConversation;
        messages: ChatMessage[];
      }>(`/api/ai/conversations/${id}/messages`);
      setMessages(data.messages);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to load messages.',
      );
    }
  };

  const handleNewConversation = () => {
    setActiveConvId(null);
    setMessages([]);
    setError(null);
  };

  const handleDeleteConversation = async (id: number) => {
    try {
      await apiFetch(`/api/ai/conversations/${id}`, { method: 'DELETE' });
      const remaining = conversations.filter((c) => c.id !== id);
      setConversations(remaining);
      if (activeConvId === id) {
        if (remaining.length > 0) {
          await handleSelectConversation(remaining[0].id);
        } else {
          handleNewConversation();
        }
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to delete conversation.',
      );
    }
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    setError(null);
    setSending(true);
    setStreamingReply('');
    setInput('');

    const optimisticUser: ChatMessage = {
      id: -Date.now(),
      conversationId: activeConvId ?? 0,
      role: 'user',
      content: trimmed,
      groundedSources: null,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);

    let receivedMetaUserId: number | null = null;

    try {
      type ChatStreamEvent =
        | {
            type: 'meta';
            conversation: ChatConversation;
            userMessage: ChatMessage;
          }
        | { type: 'delta'; text: string }
        | {
            type: 'done';
            conversation: ChatConversation;
            userMessage: ChatMessage;
            assistantMessage: ChatMessage;
            detectedLanguage?: AppLanguage;
            sources?: GroundedSourceItem[];
          }
        | { type: 'error'; error: string };

      await apiStreamSse<ChatStreamEvent>(
        '/api/ai/chat/stream',
        {
          conversationId: activeConvId,
          message: trimmed,
          language: chatLang,
        },
        (evt) => {
          if (evt.type === 'meta') {
            receivedMetaUserId = evt.userMessage.id;
            setActiveConvId(evt.conversation.id);
            setConversations((prev) => {
              const exists = prev.some((c) => c.id === evt.conversation.id);
              return exists
                ? [
                    evt.conversation,
                    ...prev.filter((c) => c.id !== evt.conversation.id),
                  ]
                : [evt.conversation, ...prev];
            });
            setMessages((prev) => [
              ...prev.filter((m) => m.id !== optimisticUser.id),
              evt.userMessage,
            ]);
          } else if (evt.type === 'delta' && evt.text) {
            setStreamingReply((prev) => prev + evt.text);
          } else if (evt.type === 'done') {
            setStreamingReply('');
            if (evt.detectedLanguage) {
              setDetectedLang(evt.detectedLanguage);
            }
            if (evt.sources && evt.sources.length > 0) {
              setMessageSources((prev) => ({
                ...prev,
                [evt.assistantMessage.id]: evt.sources!,
              }));
            }
            setActiveConvId(evt.conversation.id);
            setConversations((prev) => [
              evt.conversation,
              ...prev.filter((c) => c.id !== evt.conversation.id),
            ]);
            setMessages((prev) => [
              ...prev.filter(
                (m) => m.id !== optimisticUser.id && m.id !== evt.userMessage.id,
              ),
              evt.userMessage,
              evt.assistantMessage,
            ]);
          }
        },
      );
    } catch (err: unknown) {
      setStreamingReply('');
      if (receivedMetaUserId === null) {
        setMessages((prev) => prev.filter((m) => m.id !== optimisticUser.id));
        setInput(trimmed);
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to contact AI Academic Assistant.',
      );
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleCopy = async (id: number, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard blocked in sandbox fallback ignored silently
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-5 h-[calc(100vh-8.5rem)] min-h-[540px] animate-enter">
      {/* Left Conversation History Sidebar */}
      <aside className="lg:col-span-3 rounded-2xl bg-[#0D1526] border border-slate-800/90 p-4 flex flex-col gap-3 overflow-hidden">
        <button
          type="button"
          onClick={handleNewConversation}
          className="w-full py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors shrink-0"
        >
          <MessageSquarePlus className="h-4 w-4" />
          <span>{t.aiTutor.newConversation}</span>
        </button>

        <div className="text-[11px] font-medium text-slate-500 px-1 pt-1">
          {t.aiTutor.historyTitle}
        </div>

        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
          {loadingHistory ? (
            <p className="text-xs text-slate-500 px-2 py-4">
              {t.aiTutor.loadingThreads}
            </p>
          ) : conversations.length === 0 ? (
            <p className="text-xs text-slate-500 px-2 py-4">
              {t.aiTutor.emptyThreads}
            </p>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.id}
                className={`group flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs transition-colors ${
                  activeConvId === conv.id
                    ? 'bg-blue-600/15 border border-blue-500/40 text-white'
                    : 'bg-[#060B18] border border-transparent hover:border-slate-800 text-slate-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectConversation(conv.id)}
                  className="flex-1 text-left truncate"
                >
                  {conv.title}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteConversation(conv.id)}
                  aria-label={`Delete conversation ${conv.title}`}
                  className="opacity-60 hover:opacity-100 hover:text-red-400 shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Main Chat Canvas */}
      <section className="lg:col-span-9 rounded-2xl bg-[#0D1526] border border-slate-800/90 flex flex-col overflow-hidden">
        {/* Chat Header */}
        <div className="px-5 py-4 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                {t.aiTutor.title}
              </h2>
              <p className="text-xs text-slate-400">{t.aiTutor.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              data-testid="ai-autodetect-badge"
              className="px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-[11px] font-medium text-cyan-300 whitespace-nowrap"
            >
              {detectedLang
                ? `${ui.detectedBadgePrefix}: ${detectedLang === 'en' ? 'EN' : detectedLang === 'ta' ? 'தமிழ்' : 'සිංහල'}`
                : ui.autoDetectLabel}
            </span>
            <div
              className="flex items-center gap-1 p-1 rounded-xl bg-[#060B18] border border-slate-800"
              role="group"
              aria-label={t.common.languageLabel}
            >
              {(['en', 'ta', 'si'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => {
                    setChatLang(lang);
                    setDetectedLang(null);
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    chatLang === lang
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {lang === 'en' ? 'English' : lang === 'ta' ? 'தமிழ்' : 'සිංහල'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Messages Scroll Viewport */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto space-y-6 py-8">
              <div className="space-y-2">
                <h3 className="font-display text-xl font-bold text-white">
                  {t.aiTutor.emptyStateTitle}
                </h3>
                <p className="text-sm text-slate-400">
                  {t.aiTutor.emptyStateDesc}
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5 w-full text-left">
                {STARTER_PROMPTS[chatLang].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="p-3.5 rounded-xl bg-[#060B18] hover:bg-slate-900 border border-slate-800 hover:border-blue-500/40 text-xs text-slate-200 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${
                    isUser ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {!isUser && (
                    <div className="h-8 w-8 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center shrink-0 mt-1">
                      <Bot className="h-4 w-4 text-blue-400" />
                    </div>
                  )}

                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-2 ${
                      isUser
                        ? 'bg-blue-600 text-white'
                        : 'bg-[#060B18] border border-slate-800 text-slate-200'
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{msg.content}</div>

                    {!isUser && (
                      <div className="pt-2 border-t border-slate-800/80 space-y-2 text-[11px] text-slate-400">
                        {(() => {
                          const liveSources = messageSources[msg.id];
                          const parsedFallback: GroundedSourceItem[] =
                            !liveSources?.length &&
                            msg.groundedSources &&
                            msg.groundedSources.includes('[')
                              ? msg.groundedSources
                                  .split(' · ')
                                  .map((chunk) => chunk.trim())
                                  .filter(Boolean)
                                  .map((chunk) => {
                                    const m = chunk.match(/^\[([^\]]+)\]\s*(.+)$/);
                                    return m
                                      ? { type: m[1], title: m[2] }
                                      : { type: 'Source', title: chunk };
                                  })
                              : [];
                          const sourcesToRender: GroundedSourceItem[] =
                            liveSources?.length ? liveSources : parsedFallback;
                          return sourcesToRender.length > 0 ? (
                            <div className="space-y-1">
                              <p className="text-[10px] font-semibold uppercase tracking-wide text-cyan-300">
                                {ui.sourcesHeading}
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {sourcesToRender.map((src, idx) => (
                                  <span
                                    key={`${src.type}-${idx}`}
                                    title={src.detail}
                                    className="px-2 py-0.5 rounded-md bg-[#0D1526] border border-slate-700 text-slate-200 inline-flex items-center gap-1"
                                  >
                                    <span className="font-mono text-[10px] text-cyan-300">
                                      {src.type}
                                    </span>
                                    <span>{src.title}</span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          ) : null;
                        })()}
                        <div className="flex items-center justify-between gap-4">
                          <span className="truncate">
                            {msg.groundedSources || t.aiTutor.defaultSource}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.content)}
                            className="flex items-center gap-1 text-slate-300 hover:text-white whitespace-nowrap shrink-0"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                                <span>{t.common.copied}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>{t.common.copy}</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <div className="h-8 w-8 rounded-lg bg-slate-800 flex items-center justify-center shrink-0 mt-1">
                      <User className="h-4 w-4 text-slate-300" />
                    </div>
                  )}
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex items-start gap-3">
              <div className="h-8 w-8 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center shrink-0 mt-1">
                <Bot className="h-4 w-4 text-blue-400" />
              </div>
              {streamingReply ? (
                <div
                  data-testid="ai-streaming-bubble"
                  className="max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed bg-[#060B18] border border-slate-800 text-slate-200 whitespace-pre-wrap"
                >
                  {streamingReply}
                  <span className="inline-block w-1.5 h-4 ml-1 align-middle bg-blue-400 animate-pulse" />
                </div>
              ) : (
                <div className="rounded-2xl bg-[#060B18] border border-slate-800 px-4 py-3 text-xs text-slate-400">
                  {t.aiTutor.thinking}
                </div>
              )}
            </div>
          )}

          <div ref={endRef} />
        </div>

        {error && (
          <div
            role="alert"
            className="mx-5 mb-2 rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-2.5 text-xs text-red-200"
          >
            {error}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-slate-800/80 flex items-center gap-3 shrink-0"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              TRANSLATIONS[chatLang].aiTutor.inputPlaceholder ||
              t.aiTutor.inputPlaceholder
            }
            aria-label={t.aiTutor.inputPlaceholder}
            className="flex-1 rounded-xl bg-[#060B18] border border-slate-800 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <Send className="h-4 w-4" />
            <span>{t.aiTutor.sendBtn}</span>
          </button>
        </form>
      </section>
    </div>
  );
}
