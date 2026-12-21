import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  BookOpen,
  CheckCircle2,
  FileText,
  HelpCircle,
  Languages,
  ListChecks,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { apiFetch, apiStreamSse } from '../lib/apiClient';
import type { DocumentAnalysis, UploadedDoc } from '../types/campus';
import type { AppLanguage } from '../utils/academicLogic';

interface DocumentIntelViewProps {
  language: AppLanguage;
}

interface McqQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface ShortAnswerItem {
  question: string;
  modelAnswer: string;
  keyPoints: string[];
}

export function DocumentIntelView({ language }: DocumentIntelViewProps) {
  const t = TRANSLATIONS[language];
  const [documents, setDocuments] = useState<UploadedDoc[]>([]);
  const [analyses, setAnalyses] = useState<DocumentAnalysis[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<number | null>(null);

  const [targetLang, setTargetLang] = useState<AppLanguage>(language);
  const [questionPrompt, setQuestionPrompt] = useState('');
  const [pasteMode, setPasteMode] = useState(false);
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteText, setPasteText] = useState('');

  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState<string | null>(null);
  const [streamingOutput, setStreamingOutput] = useState<{
    actionType: string;
    language: AppLanguage;
    text: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Interactive MCQ selections: key `${analysisId}-${qIndex}` -> selectedOptionIdx
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    setTargetLang(language);
  }, [language]);

  const loadDocs = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{
        documents: UploadedDoc[];
        analyses: DocumentAnalysis[];
      }>('/api/documents');
      setDocuments(data.documents);
      setAnalyses(data.analyses);
      if (data.documents.length > 0 && !selectedDocId) {
        setSelectedDocId(data.documents[0].id);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to load documents.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDocs();
  }, []);

  const selectedDoc =
    documents.find((d) => d.id === selectedDocId) ?? documents[0] ?? null;
  const docAnalyses = selectedDoc
    ? analyses.filter((a) => a.documentId === selectedDoc.id)
    : [];

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read selected file.'));
        reader.readAsDataURL(file);
      });

      const res = await apiFetch<{ document: UploadedDoc }>(
        '/api/documents/upload',
        {
          method: 'POST',
          body: JSON.stringify({
            fileName: file.name,
            mimeType: file.type || 'application/pdf',
            base64Data,
          }),
        },
      );
      setDocuments((prev) => [res.document, ...prev]);
      setSelectedDocId(res.document.id);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Failed to upload and extract file.',
      );
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handlePasteSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setUploading(true);
    try {
      const res = await apiFetch<{ document: UploadedDoc }>(
        '/api/documents/upload',
        {
          method: 'POST',
          body: JSON.stringify({
            fileName: pasteTitle.trim() || 'Lecture Notes.txt',
            mimeType: 'text/plain',
            plainText: pasteText,
          }),
        },
      );
      setDocuments((prev) => [res.document, ...prev]);
      setSelectedDocId(res.document.id);
      setPasteTitle('');
      setPasteText('');
      setPasteMode(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save notes.');
    } finally {
      setUploading(false);
    }
  };

  const runAnalysis = async (
    actionType: 'summary' | 'qa' | 'mcq' | 'short_answer' | 'explain' | 'translate',
    overrideLang?: AppLanguage,
    customPrompt?: string,
  ) => {
    if (!selectedDoc) return;
    setError(null);
    setAnalyzing(actionType);
    const chosenLang = overrideLang ?? targetLang;
    const promptVal = customPrompt ?? questionPrompt;

    try {
      if (actionType === 'mcq' || actionType === 'short_answer') {
        const res = await apiFetch<{ analysis: DocumentAnalysis }>(
          `/api/documents/${selectedDoc.id}/analyze`,
          {
            method: 'POST',
            body: JSON.stringify({
              actionType,
              language: chosenLang,
              prompt: promptVal,
            }),
          },
        );
        setAnalyses((prev) => [res.analysis, ...prev]);
      } else {
        setStreamingOutput({ actionType, language: chosenLang, text: '' });
        type DocStreamEvent =
          | { type: 'delta'; text: string }
          | { type: 'done'; analysis: DocumentAnalysis }
          | { type: 'error'; error: string };

        await apiStreamSse<DocStreamEvent>(
          `/api/documents/${selectedDoc.id}/analyze/stream`,
          {
            actionType,
            language: chosenLang,
            prompt: promptVal,
          },
          (evt) => {
            if (evt.type === 'delta' && evt.text) {
              setStreamingOutput((prev) =>
                prev
                  ? { ...prev, text: prev.text + evt.text }
                  : { actionType, language: chosenLang, text: evt.text },
              );
            } else if (evt.type === 'done') {
              setStreamingOutput(null);
              setAnalyses((prev) => [evt.analysis, ...prev]);
              if (actionType === 'qa') {
                setQuestionPrompt('');
              }
            }
          },
        );
      }
    } catch (err: unknown) {
      setStreamingOutput(null);
      setError(
        err instanceof Error ? err.message : 'Document analysis failed.',
      );
    } finally {
      setAnalyzing(null);
    }
  };

  const handleDeleteDoc = async (id: number) => {
    try {
      await apiFetch(`/api/documents/${id}`, { method: 'DELETE' });
      const rest = documents.filter((d) => d.id !== id);
      setDocuments(rest);
      if (selectedDocId === id) {
        setSelectedDocId(rest[0]?.id ?? null);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete document.');
    }
  };

  const renderAnalysisBody = (item: DocumentAnalysis) => {
    if (item.actionType === 'mcq') {
      try {
        const parsed = JSON.parse(item.response) as { questions?: McqQuestion[] };
        const list = parsed.questions ?? [];
        return (
          <div className="space-y-4">
            {list.map((q, qIdx) => {
              const key = `${item.id}-${qIdx}`;
              const chosen = mcqAnswers[key];
              return (
                <div
                  key={key}
                  className="rounded-xl bg-[#0D1526] border border-slate-800 p-4 space-y-2.5"
                >
                  <p className="text-sm font-semibold text-white">
                    {qIdx + 1}. {q.question}
                  </p>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oIdx) => {
                      const isChosen = chosen === oIdx;
                      const isCorrect = oIdx === q.correctIndex;
                      let style =
                        'bg-[#060B18] border-slate-800 text-slate-300 hover:border-blue-500/50';
                      if (chosen !== undefined) {
                        if (isCorrect) {
                          style =
                            'bg-emerald-500/15 border-emerald-500/50 text-emerald-200';
                        } else if (isChosen) {
                          style = 'bg-red-500/15 border-red-500/50 text-red-200';
                        }
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() =>
                            setMcqAnswers((prev) => ({ ...prev, [key]: oIdx }))
                          }
                          className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors ${style}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {chosen !== undefined && (
                    <p className="text-xs text-slate-300 pt-1">
                      <CheckCircle2 className="h-3.5 w-3.5 inline mr-1.5 text-emerald-400" />
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        );
      } catch {
        return <div className="whitespace-pre-wrap text-sm">{item.response}</div>;
      }
    }

    if (item.actionType === 'short_answer') {
      try {
        const parsed = JSON.parse(item.response) as {
          items?: ShortAnswerItem[];
        };
        const list = parsed.items ?? [];
        return (
          <div className="space-y-3">
            {list.map((qa, idx) => (
              <details
                key={idx}
                className="rounded-xl bg-[#0D1526] border border-slate-800 p-4"
              >
                <summary className="text-sm font-semibold text-white cursor-pointer">
                  Q{idx + 1}: {qa.question}
                </summary>
                <div className="mt-3 pt-3 border-t border-slate-800 space-y-2 text-xs text-slate-300">
                  <p>
                    <strong className="text-blue-300">
                      {t.docIntel.modelAnswer}
                    </strong>{' '}
                    {qa.modelAnswer}
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-slate-400">
                    {qa.keyPoints.map((kp, kIdx) => (
                      <li key={kIdx}>{kp}</li>
                    ))}
                  </ul>
                </div>
              </details>
            ))}
          </div>
        );
      } catch {
        return <div className="whitespace-pre-wrap text-sm">{item.response}</div>;
      }
    }

    return (
      <div className="whitespace-pre-wrap text-sm text-slate-200 leading-relaxed">
        {item.response}
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-enter">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            {t.docIntel.title}
          </h2>
          <p className="text-sm text-slate-400">{t.docIntel.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="cursor-pointer px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap">
            <Upload className="h-4 w-4" />
            <span>
              {uploading ? t.docIntel.extractingBtn : t.docIntel.uploadBtn}
            </span>
            <input
              type="file"
              accept=".pdf,.txt,.md,application/pdf,text/plain"
              onChange={handleFileChange}
              disabled={uploading}
              className="sr-only"
            />
          </label>
          <button
            type="button"
            onClick={() => setPasteMode((p) => !p)}
            className="px-4 py-2.5 rounded-xl bg-[#0D1526] hover:bg-slate-900 border border-slate-700 text-slate-200 text-xs font-medium whitespace-nowrap"
          >
            {pasteMode ? t.docIntel.closePasteBtn : t.docIntel.pasteBtn}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      {pasteMode && (
        <form
          onSubmit={handlePasteSubmit}
          className="rounded-2xl bg-[#0D1526] border border-slate-800 p-6 space-y-4"
        >
          <h3 className="font-display text-base font-semibold text-white">
            {t.docIntel.pasteTitle}
          </h3>
          <input
            type="text"
            value={pasteTitle}
            onChange={(e) => setPasteTitle(e.target.value)}
            placeholder={t.docIntel.pasteTitlePlaceholder}
            className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white"
          />
          <textarea
            rows={5}
            required
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder={t.docIntel.pasteBodyPlaceholder}
            className="w-full rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPasteMode(false)}
              className="px-4 py-2 rounded-xl border border-slate-700 text-xs text-slate-300"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
            >
              {t.docIntel.extractSaveBtn}
            </button>
          </div>
        </form>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Document Library Column */}
        <aside className="lg:col-span-4 rounded-2xl bg-[#0D1526] border border-slate-800/90 p-5 space-y-4">
          <h3 className="font-display text-sm font-semibold text-white">
            {t.docIntel.uploadedHeading} ({documents.length})
          </h3>

          {loading ? (
            <p className="text-xs text-slate-400">{t.docIntel.loadingDocs}</p>
          ) : documents.length === 0 ? (
            <div className="rounded-xl bg-[#060B18] border border-slate-800 p-6 text-center space-y-2">
              <FileText className="h-7 w-7 text-slate-500 mx-auto" />
              <p className="text-sm font-medium text-white">
                {t.docIntel.emptyTitle}
              </p>
              <p className="text-xs text-slate-400">{t.docIntel.emptyDesc}</p>
            </div>
          ) : (
            <div className="space-y-2">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className={`rounded-xl border p-3.5 flex items-start justify-between gap-2 transition-colors ${
                    selectedDoc?.id === doc.id
                      ? 'bg-blue-600/15 border-blue-500/40'
                      : 'bg-[#060B18] border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedDocId(doc.id)}
                    className="text-left min-w-0 flex-1 space-y-1"
                  >
                    <p className="text-sm font-medium text-white truncate">
                      {doc.fileName}
                    </p>
                    <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                      {Math.max(1, Math.round(doc.fileSize / 1024))} KB ·{' '}
                      {doc.extractedText.split(/\s+/).length}{' '}
                      {t.docIntel.wordsExtracted}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteDoc(doc.id)}
                    aria-label={`Delete ${doc.fileName}`}
                    className="p-1.5 text-slate-500 hover:text-red-400 shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {selectedDoc && (
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <p className="text-xs font-semibold text-slate-300">
                {t.docIntel.sourcePreview}
              </p>
              <div className="rounded-xl bg-[#060B18] border border-slate-800 p-3 max-h-56 overflow-y-auto text-xs text-slate-400 whitespace-pre-wrap leading-relaxed">
                {selectedDoc.extractedText.slice(0, 1800)}
                {selectedDoc.extractedText.length > 1800 ? '...' : ''}
              </div>
            </div>
          )}
        </aside>

        {/* Analysis Workspace Column */}
        <section className="lg:col-span-8 space-y-5">
          {!selectedDoc ? (
            <div className="rounded-2xl bg-[#0D1526] border border-slate-800 p-12 text-center space-y-3">
              <Sparkles className="h-8 w-8 text-blue-400 mx-auto" />
              <h3 className="font-display text-lg font-semibold text-white">
                {t.docIntel.selectTitle}
              </h3>
              <p className="text-sm text-slate-400 max-w-md mx-auto">
                {t.docIntel.selectDesc}
              </p>
            </div>
          ) : (
            <>
              {/* Action Controls */}
              <div className="rounded-2xl bg-[#0D1526] border border-slate-800 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-white">
                      {t.docIntel.analyzePrefix} {selectedDoc.fileName}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {t.docIntel.analyzeSubtitle}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 p-1 rounded-xl bg-[#060B18] border border-slate-800">
                    {(['en', 'ta', 'si'] as const).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setTargetLang(lang)}
                        className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap ${
                          targetLang === lang
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {lang === 'en'
                          ? 'English'
                          : lang === 'ta'
                            ? 'தமிழ்'
                            : 'සිංහල'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    disabled={Boolean(analyzing)}
                    onClick={() => void runAnalysis('summary')}
                    className="p-3 rounded-xl bg-[#060B18] hover:bg-slate-900 border border-slate-800 hover:border-blue-500/40 text-left text-xs font-medium text-white flex items-center gap-2 transition-colors"
                  >
                    <BookOpen className="h-4 w-4 text-blue-400 shrink-0" />
                    <span>
                      {analyzing === 'summary'
                        ? t.docIntel.toolSummarizing
                        : t.docIntel.toolSummary}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={Boolean(analyzing)}
                    onClick={() => void runAnalysis('mcq')}
                    className="p-3 rounded-xl bg-[#060B18] hover:bg-slate-900 border border-slate-800 hover:border-blue-500/40 text-left text-xs font-medium text-white flex items-center gap-2 transition-colors"
                  >
                    <ListChecks className="h-4 w-4 text-cyan-400 shrink-0" />
                    <span>
                      {analyzing === 'mcq'
                        ? t.docIntel.toolGenerating
                        : t.docIntel.toolMcq}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={Boolean(analyzing)}
                    onClick={() => void runAnalysis('short_answer')}
                    className="p-3 rounded-xl bg-[#060B18] hover:bg-slate-900 border border-slate-800 hover:border-blue-500/40 text-left text-xs font-medium text-white flex items-center gap-2 transition-colors"
                  >
                    <HelpCircle className="h-4 w-4 text-indigo-400 shrink-0" />
                    <span>
                      {analyzing === 'short_answer'
                        ? t.docIntel.toolGenerating
                        : t.docIntel.toolShortAnswer}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={Boolean(analyzing)}
                    onClick={() => void runAnalysis('explain')}
                    className="p-3 rounded-xl bg-[#060B18] hover:bg-slate-900 border border-slate-800 hover:border-blue-500/40 text-left text-xs font-medium text-white flex items-center gap-2 transition-colors"
                  >
                    <Sparkles className="h-4 w-4 text-amber-400 shrink-0" />
                    <span>
                      {analyzing === 'explain'
                        ? t.docIntel.toolExplaining
                        : t.docIntel.toolExplain}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={Boolean(analyzing)}
                    onClick={() => void runAnalysis('translate', 'ta')}
                    className="p-3 rounded-xl bg-[#060B18] hover:bg-slate-900 border border-slate-800 hover:border-blue-500/40 text-left text-xs font-medium text-white flex items-center gap-2 transition-colors"
                  >
                    <Languages className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>
                      {analyzing === 'translate'
                        ? t.docIntel.toolTranslating
                        : t.docIntel.toolTranslateTa}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={Boolean(analyzing)}
                    onClick={() => void runAnalysis('translate', 'si')}
                    className="p-3 rounded-xl bg-[#060B18] hover:bg-slate-900 border border-slate-800 hover:border-blue-500/40 text-left text-xs font-medium text-white flex items-center gap-2 transition-colors"
                  >
                    <Languages className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>
                      {analyzing === 'translate'
                        ? t.docIntel.toolTranslating
                        : t.docIntel.toolTranslateSi}
                    </span>
                  </button>
                </div>

                {/* Custom Q&A prompt about uploaded document */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void runAnalysis('qa');
                  }}
                  className="flex items-center gap-2.5 pt-1"
                >
                  <input
                    type="text"
                    value={questionPrompt}
                    onChange={(e) => setQuestionPrompt(e.target.value)}
                    placeholder={t.docIntel.qaPlaceholder}
                    aria-label={t.docIntel.qaPlaceholder}
                    className="flex-1 rounded-xl bg-[#060B18] border border-slate-800 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    disabled={Boolean(analyzing) || !questionPrompt.trim()}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    {analyzing === 'qa'
                      ? t.docIntel.answeringBtn
                      : t.docIntel.askBtn}
                  </button>
                </form>
              </div>

              {/* Generated Outputs */}
              <div className="space-y-4">
                {streamingOutput && (
                  <article className="rounded-2xl bg-[#060B18] border border-blue-500/40 p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
                      <div className="text-xs font-semibold text-blue-400">
                        {streamingOutput.actionType.replace('_', ' ').toUpperCase()} ·{' '}
                        {streamingOutput.language.toUpperCase()}
                      </div>
                    </div>
                    <div className="whitespace-pre-wrap text-sm text-slate-200 leading-relaxed">
                      {streamingOutput.text || '...'}
                      <span className="inline-block w-1.5 h-4 ml-1 align-middle bg-blue-400 animate-pulse" />
                    </div>
                  </article>
                )}

                {docAnalyses.length === 0 && !streamingOutput ? (
                  <div className="rounded-2xl bg-[#0D1526] border border-slate-800 p-8 text-center text-sm text-slate-400">
                    {t.docIntel.emptyAnalysisHint}{' '}
                    <span className="text-white font-medium">
                      {selectedDoc.fileName}
                    </span>
                    .
                  </div>
                ) : (
                  docAnalyses.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-2xl bg-[#060B18] border border-slate-800 p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
                        <div className="text-xs font-semibold text-blue-400">
                          {item.actionType.replace('_', ' ').toUpperCase()} ·{' '}
                          {item.language.toUpperCase()}
                        </div>
                        <span className="text-[11px] text-slate-500">
                          {item.prompt}
                        </span>
                      </div>
                      {renderAnalysisBody(item)}
                    </article>
                  ))
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
