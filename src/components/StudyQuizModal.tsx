import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Brain,
  CheckCircle2,
  Flame,
  Layers,
  RotateCcw,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { EXTRA_UI } from '../i18n/localizeContent';
import type { AppLanguage } from '../utils/academicLogic';

interface StudyQuizModalProps {
  open: boolean;
  language: AppLanguage;
  onClose: () => void;
  onAskAi?: (prompt: string) => void;
}

interface LocalizedCardContent {
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

interface QuizCard {
  id: number;
  course: string;
  tone: 'Lecture' | 'Lab' | 'Tutorial' | 'Exam';
  correctIndex: number;
  en: LocalizedCardContent;
  ta: LocalizedCardContent;
  si: LocalizedCardContent;
}

const DECK: QuizCard[] = [
  {
    id: 1,
    course: 'CS304',
    tone: 'Lecture',
    correctIndex: 0,
    en: {
      question: 'Which heuristic property guarantees optimality in A* search?',
      options: [
        'Admissibility (never overestimates cost)',
        'Exponential branching factor',
        'Random tie-breaking',
        'Greedy depth expansion',
      ],
      answer: 'Admissibility: h(n) ≤ h*(n)',
      explanation:
        'An admissible heuristic never overestimates the true remaining cost to the goal, ensuring A* finds the optimal path.',
    },
    ta: {
      question: 'A* தேடலில் உகந்த முடிவை உறுதி செய்யும் ஹியூரிஸ்டிக் பண்பு எது?',
      options: [
        'ஏற்புடைமை (செலவை அதிகமாகக் கணக்கிடாது)',
        'அடுக்குக்குறி கிளை காரணி',
        'சீரற்ற சமநிலை உடைப்பு',
        'பேராசை ஆழ விரிவாக்கம்',
      ],
      answer: 'ஏற்புடைமை: h(n) ≤ h*(n)',
      explanation:
        'ஏற்புடைய ஹியூரிஸ்டிக் இலக்கை அடைய உள்ள உண்மையான செலவை ஒருபோதும் அதிகமாகக் கணக்கிடாததால், A* சிறந்த பாதையைக் கண்டறியும்.',
    },
    si: {
      question: 'A* සෙවුමේදී ප්‍රශස්ත විසඳුමක් සහතික කරන හියුරිස්ටික් ගුණාංගය කුමක්ද?',
      options: [
        'පිළිගත හැකි බව (වැය අධිතක්සේරු නොකරයි)',
        'ඝාතීය ශාඛා සාධකය',
        'අහඹු සමතාවය බිඳීම',
        'ගිජු ගැඹුර විස්තාරණය',
      ],
      answer: 'පිළිගත හැකි බව: h(n) ≤ h*(n)',
      explanation:
        'පිළිගත හැකි හියුරිස්ටික් එකක් ඉලක්කයට යන සැබෑ වැය කිසිවිටෙක අධිතක්සේරු නොකරන බැවින් A* ප්‍රශස්ත මාර්ගය සොයා ගනී.',
    },
  },
  {
    id: 2,
    course: 'CS301',
    tone: 'Lab',
    correctIndex: 1,
    en: {
      question:
        'In the Raft consensus protocol, what happens if a follower receives no heartbeat?',
      options: [
        'It deletes its committed log',
        'It becomes a candidate and starts an election',
        'It switches immediately to passive client mode',
        'It doubles its replication interval',
      ],
      answer: 'Election Timeout → Candidate State',
      explanation:
        'When an election timeout elapses without leader heartbeats, a follower increments the term and requests votes.',
    },
    ta: {
      question:
        'Raft ஒருமித்த நெறிமுறையில், பின்தொடரும் முனைக்கு heartbeat கிடைக்கவில்லை என்றால் என்ன நடக்கும்?',
      options: [
        'அது தனது பதிவுகளை அழிக்கும்',
        'வேட்பாளராக மாறி தேர்தலைத் தொடங்கும்',
        'உடனடியாக கிளையண்ட் முறைக்கு மாறும்',
        'நகலெடுப்பு இடைவெளியை இரட்டிப்பாக்கும்',
      ],
      answer: 'தேர்தல் நேரமுடிவு → வேட்பாளர் நிலை',
      explanation:
        'தலைவரின் heartbeat இல்லாமல் தேர்தல் நேரம் முடிவடைந்தால், முனை term ஐ உயர்த்தி வாக்குகளைக் கோரும்.',
    },
    si: {
      question:
        'Raft එකඟතා ප්‍රොටෝකෝලයේදී follower කෙනෙකුට heartbeat නොලැබුණහොත් කුමක් සිදුවේද?',
      options: [
        'එය තම ලොගය මකා දමයි',
        'අපේක්ෂකයෙකු වී මැතිවරණයක් ආරම්භ කරයි',
        'වහාම client ප්‍රකාරයට මාරු වේ',
        'අනුකරණ කාලය දෙගුණ කරයි',
      ],
      answer: 'මැතිවරණ කාලසීමාව → අපේක්ෂක තත්ත්වය',
      explanation:
        'නායකයාගේ heartbeat නොමැතිව කාලසීමාව ඉකුත් වූ විට follower කෙනෙකු term අගය වැඩි කර ඡන්ද ඉල්ලයි.',
    },
  },
  {
    id: 3,
    course: 'SE302',
    tone: 'Lecture',
    correctIndex: 2,
    en: {
      question:
        'Which design pattern decouples an object from notifying multiple dependents of state changes?',
      options: ['Singleton', 'Adapter', 'Observer', 'Builder'],
      answer: 'Observer Pattern',
      explanation:
        'The Observer pattern lets subscribers register for automatic updates whenever a subject changes state.',
    },
    ta: {
      question:
        'நிலை மாற்றங்களை பல சார்புப் பொருட்களுக்குத் தானாக அறிவிக்கும் வடிவமைப்பு முறை எது?',
      options: ['Singleton', 'Adapter', 'Observer', 'Builder'],
      answer: 'Observer முறை',
      explanation:
        'முதன்மைப் பொருளின் நிலை மாறும்போது, பதிவு செய்துள்ள அனைத்து சார்புப் பொருட்களுக்கும் Observer முறை தானாகத் தகவல் அனுப்பும்.',
    },
    si: {
      question:
        'තත්ත්ව වෙනස්වීම් පිළිබඳව බහුවිධ යැපෙන වස්තූන්ට ස්වයංක්‍රීයව දැනුම් දෙන සැලසුම් රටාව කුමක්ද?',
      options: ['Singleton', 'Adapter', 'Observer', 'Builder'],
      answer: 'Observer රටාව',
      explanation:
        'Observer රටාව මඟින් ප්‍රධාන වස්තුව වෙනස් වන සෑම විටම ලියාපදිංචි වූ ග්‍රාහකයන්ට ස්වයංක්‍රීයව යාවත්කාලීන ලබා දේ.',
    },
  },
  {
    id: 4,
    course: 'MA205',
    tone: 'Tutorial',
    correctIndex: 0,
    en: {
      question:
        'If a square matrix A has determinant det(A) = 0, what does that imply?',
      options: [
        'A is singular and not invertible',
        'A is always an identity matrix',
        'All eigenvalues are strictly positive',
        'A is orthogonal',
      ],
      answer: 'Singular Matrix (no inverse)',
      explanation:
        'A zero determinant means linearly dependent rows/columns and at least one zero eigenvalue, so A⁻¹ does not exist.',
    },
    ta: {
      question:
        'ஒரு சதுர அணி A இன் அணிக்கோவை det(A) = 0 எனில் அது எதைக் குறிக்கிறது?',
      options: [
        'A ஒரு தனித்த அணி (நேர்மாறு இல்லை)',
        'A எப்போதும் அலகு அணி',
        'எல்லா ஐகன் மதிப்புகளும் நேர்மறை',
        'A செங்குத்து அணி',
      ],
      answer: 'தனித்த அணி (நேர்மாறு இல்லை)',
      explanation:
        'அணிக்கோவை பூஜ்ஜியம் எனில் வரிசைகள்/நிரல்கள் நேரியல் சார்புடையவை; எனவே A⁻¹ இல்லை.',
    },
    si: {
      question:
        'සමචතුරස්‍ර න්‍යාසයක නිර්ණායකය det(A) = 0 නම් එයින් අදහස් වන්නේ කුමක්ද?',
      options: [
        'A ඒකල න්‍යාසයකි (ප්‍රතිලෝමයක් නැත)',
        'A සැමවිටම ඒකක න්‍යාසයකි',
        'සියලුම eigenvalues ධන වේ',
        'A ලම්බක න්‍යාසයකි',
      ],
      answer: 'ඒකල න්‍යාසය (ප්‍රතිලෝමයක් නැත)',
      explanation:
        'ශුන්‍ය නිර්ණායකයක් යනු පේළි/තීරු රේඛීයව යැපෙන බවත් A⁻¹ නොපවතින බවත්ය.',
    },
  },
  {
    id: 5,
    course: 'CS301',
    tone: 'Lab',
    correctIndex: 1,
    en: {
      question:
        'According to the CAP theorem, during a network partition a distributed store must choose between:',
      options: [
        'CPU and RAM',
        'Consistency and Availability',
        'Latency and Bandwidth',
        'Encryption and Compression',
      ],
      answer: 'Consistency (C) vs Availability (A)',
      explanation:
        'When a network partition (P) occurs, a system must either reject stale requests (CP) or keep responding with potentially stale data (AP).',
    },
    ta: {
      question:
        'CAP கோட்பாட்டின்படி, பிணையப் பிரிவின் போது ஒரு பகிர்ந்தமைக்கப்பட்ட அமைப்பு எவற்றில் ஒன்றைத் தேர்ந்தெடுக்க வேண்டும்?',
      options: [
        'CPU மற்றும் RAM',
        'நிலைத்தன்மை மற்றும் கிடைக்கும் தன்மை',
        'தாமதம் மற்றும் அலைவரிசை',
        'குறியாக்கம் மற்றும் சுருக்கம்',
      ],
      answer: 'நிலைத்தன்மை (C) vs கிடைக்கும் தன்மை (A)',
      explanation:
        'பிணையப் பிரிவு (P) நிகழும்போது, அமைப்பு பழைய கோரிக்கைகளை நிராகரிக்க (CP) அல்லது தொடர்ந்து பதிலளிக்க (AP) வேண்டும்.',
    },
    si: {
      question:
        'CAP ප්‍රමේයයට අනුව ජාල බෙදීමකදී බෙදාහැරි පද්ධතියක් තෝරාගත යුත්තේ කුමන දෙක අතරින්ද?',
      options: [
        'CPU සහ RAM',
        'අනුකූලතාව සහ ලබාගත හැකි බව',
        'ප්‍රමාදය සහ කලාප පළල',
        'සංකේතනය සහ සම්පීඩනය',
      ],
      answer: 'අනුකූලතාව (C) vs ලබාගත හැකි බව (A)',
      explanation:
        'ජාල බෙදීමක් (P) ඇති වූ විට, පද්ධතියක් පැරණි ඉල්ලීම් ප්‍රතික්ෂේප කිරීම (CP) හෝ දිගටම ප්‍රතිචාර දැක්වීම (AP) තෝරාගත යුතුය.',
    },
  },
  {
    id: 6,
    course: 'ENG210',
    tone: 'Tutorial',
    correctIndex: 1,
    en: {
      question: 'What is the primary purpose of an academic abstract?',
      options: [
        'Replace the entire methodology section',
        'Summarize purpose, methods, key results, and conclusion concisely',
        'List all bibliography entries in alphabetical order',
        'Provide raw experimental logs',
      ],
      answer: 'Concise standalone research summary',
      explanation:
        'A strong abstract gives readers the problem, approach, findings, and takeaway in 150–250 words.',
    },
    ta: {
      question: 'ஒரு கல்வி ஆய்வுச் சுருக்கத்தின் (abstract) முக்கிய நோக்கம் என்ன?',
      options: [
        'முழு செயல்முறைப் பிரிவையும் மாற்றுதல்',
        'நோக்கம், முறை, முக்கிய முடிவுகள் மற்றும் தீர்மானத்தைச் சுருக்கமாக வழங்குதல்',
        'அனைத்து மேற்கோள் பட்டியல்களையும் வரிசைப்படுத்துதல்',
        'மூல சோதனைப் பதிவுகளைக் காட்டுதல்',
      ],
      answer: 'சுருக்கமான சுயாதீன ஆய்வுச் சுருக்கம்',
      explanation:
        'சிறந்த ஆய்வுச் சுருக்கம் 150–250 சொற்களில் பிரச்சனை, அணுகுமுறை மற்றும் முடிவுகளைத் தெளிவாகக் கூறும்.',
    },
    si: {
      question: 'ශාස්ත්‍රීය සාරාංශයක (abstract) ප්‍රධාන අරමුණ කුමක්ද?',
      options: [
        'සම්පූර්ණ ක්‍රමවේද කොටස ප්‍රතිස්ථාපනය කිරීම',
        'අරමුණ, ක්‍රම, ප්‍රධාන ප්‍රතිඵල සහ නිගමනය කෙටියෙන් සාරාංශ කිරීම',
        'සියලුම යොමු අකාරාදී පිළිවෙලට ලැයිස්තුගත කිරීම',
        'අමු පරීක්ෂණ ලොග් ලබා දීම',
      ],
      answer: 'කෙටි ස්වාධීන පර්යේෂණ සාරාංශය',
      explanation:
        'හොඳ සාරාංශයක් වචන 150–250කින් ගැටළුව, ප්‍රවේශය, සොයාගැනීම් සහ නිගමනය පැහැදිලිව ඉදිරිපත් කරයි.',
    },
  },
];

export function StudyQuizModal({
  open,
  language,
  onClose,
  onAskAi,
}: StudyQuizModalProps) {
  const ui = EXTRA_UI[language];
  const [mode, setMode] = useState<'flashcards' | 'quiz'>('flashcards');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [finished, setFinished] = useState(false);

  if (!open) return null;

  const card = DECK[index];
  const localized = card[language];
  const progressPct = Math.round(((index + 1) / DECK.length) * 100);

  const resetAll = () => {
    setIndex(0);
    setFlipped(false);
    setSelectedOption(null);
    setScore(0);
    setStreak(0);
    setFinished(false);
  };

  const handleSelectOption = (optIdx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(optIdx);
    if (optIdx === card.correctIndex) {
      setScore((s) => s + 1);
      setStreak((st) => {
        const next = st + 1;
        setBestStreak((b) => Math.max(b, next));
        return next;
      });
    } else {
      setStreak(0);
    }
  };

  const handleNext = () => {
    setFlipped(false);
    setSelectedOption(null);
    if (index + 1 >= DECK.length) {
      if (mode === 'quiz') setFinished(true);
      else setIndex(0);
    } else {
      setIndex((i) => i + 1);
    }
  };

  const handlePrev = () => {
    setFlipped(false);
    setSelectedOption(null);
    setIndex((i) => (i - 1 + DECK.length) % DECK.length);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      data-testid="study-quiz-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-[#0D1526] border border-blue-500/40 p-6 space-y-5 shadow-2xl animate-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Brain className="h-5 w-5 text-cyan-400 shrink-0" />
            <h2 className="font-display text-lg font-bold text-white">
              {ui.arenaTitle}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#060B18] border border-slate-800">
              <button
                type="button"
                data-testid="arena-mode-flashcards"
                onClick={() => {
                  setMode('flashcards');
                  resetAll();
                }}
                className={`px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  mode === 'flashcards'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>{ui.flashcardsTab}</span>
              </button>
              <button
                type="button"
                data-testid="arena-mode-quiz"
                onClick={() => {
                  setMode('quiz');
                  resetAll();
                }}
                className={`px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  mode === 'quiz'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Award className="h-3.5 w-3.5" />
                <span>{ui.quickQuizTab}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={ui.closeAria}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Progress + Streak Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-mono tabular-nums">
              {index + 1} / {DECK.length} · {card.course}
            </span>
            {mode === 'quiz' && (
              <div className="flex items-center gap-4 font-mono tabular-nums">
                <span className="text-emerald-400">
                  {ui.scoreLabel}: {score}
                </span>
                <span className="text-amber-300 flex items-center gap-1">
                  <Flame className="h-3.5 w-3.5" />
                  {streak}
                </span>
              </div>
            )}
          </div>
          <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-400 transition-all duration-300"
              style={{ width: `${finished ? 100 : progressPct}%` }}
            />
          </div>
        </div>

        {/* Mode 1: 3D Flip Flashcards */}
        {mode === 'flashcards' && (
          <div className="space-y-4">
            <div className="flip-stage">
              <button
                type="button"
                data-testid="flashcard-flip-btn"
                onClick={() => setFlipped((f) => !f)}
                className={`w-full min-h-[220px] text-left flip-card ${
                  flipped ? 'is-flipped' : ''
                }`}
              >
                <div
                  data-session-type={card.tone}
                  className="flip-face rounded-2xl tt-session-card p-6 min-h-[220px] flex flex-col justify-between gap-4"
                >
                  <p className="font-mono text-xs font-semibold tt-accent-text">
                    {card.course} · {ui.questionWord}
                  </p>
                  <p className="font-display text-lg font-semibold text-white leading-snug">
                    {localized.question}
                  </p>
                  <p className="text-xs text-slate-400">{ui.flipRevealHint}</p>
                </div>

                <div
                  data-session-type="Lab"
                  className="flip-face flip-back absolute inset-0 rounded-2xl tt-session-card p-6 min-h-[220px] flex flex-col justify-between gap-4"
                >
                  <p className="font-mono text-xs font-semibold tt-accent-text">
                    {card.course} · {ui.answerWord}
                  </p>
                  <div className="space-y-2">
                    <p className="font-display text-lg font-bold tt-accent-text">
                      {localized.answer}
                    </p>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {localized.explanation}
                    </p>
                  </div>
                  <p className="text-xs text-slate-400">{ui.flipBackHint}</p>
                </div>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrev}
                  className="px-3.5 py-2 rounded-xl border border-slate-700 hover:border-blue-500/40 text-xs font-medium text-slate-200 flex items-center gap-1.5"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>{ui.previousBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <span>{ui.nextCardBtn}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              {onAskAi && (
                <button
                  type="button"
                  onClick={() => {
                    onAskAi(
                      language === 'ta'
                        ? `"${localized.question}" (${card.course}) என்ற கருத்தை எளிய எடுத்துக்காட்டுடன் தமிழில் விளக்குங்கள்.`
                        : language === 'si'
                          ? `"${localized.question}" (${card.course}) සංකල්පය සරල උදාහරණයක් සමඟ සිංහලෙන් පැහැදිලි කරන්න.`
                          : `Explain this ${card.course} concept step by step with a simple University of Vavuniya exam example: "${localized.question}"`,
                    );
                    onClose();
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#060B18] border border-blue-500/40 text-xs font-medium text-cyan-300 flex items-center gap-1.5"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{ui.explainWithAiBtn}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Mode 2: Multiple-Choice Quiz */}
        {mode === 'quiz' && !finished && (
          <div className="space-y-4">
            <div
              data-session-type={card.tone}
              className="rounded-2xl tt-session-card p-5 space-y-2"
            >
              <p className="font-mono text-xs font-semibold tt-accent-text">
                {card.course}
              </p>
              <p className="font-display text-base sm:text-lg font-semibold text-white">
                {localized.question}
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5">
              {localized.options.map((opt, optIdx) => {
                const picked = selectedOption === optIdx;
                const isRight = optIdx === card.correctIndex;
                let styleClass =
                  'bg-[#060B18] border border-slate-800 hover:border-blue-500/40 text-slate-200';
                if (selectedOption !== null) {
                  if (isRight) {
                    styleClass =
                      'bg-emerald-500/15 border border-emerald-500/60 text-emerald-200';
                  } else if (picked && !isRight) {
                    styleClass =
                      'bg-red-500/15 border border-red-500/60 text-red-200';
                  } else {
                    styleClass =
                      'bg-[#060B18] border border-slate-800/60 text-slate-500';
                  }
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    data-testid={`quiz-opt-${optIdx}`}
                    disabled={selectedOption !== null}
                    onClick={() => handleSelectOption(optIdx)}
                    className={`rounded-xl p-3.5 text-left text-xs font-medium flex items-start justify-between gap-2 transition-all ${styleClass}`}
                  >
                    <span>{opt}</span>
                    {selectedOption !== null && isRight && (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    )}
                    {selectedOption !== null && picked && !isRight && (
                      <XCircle className="h-4 w-4 text-red-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && (
              <div className="rounded-xl bg-[#060B18] border border-slate-700 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-enter">
                <p className="text-xs text-slate-300 leading-relaxed">
                  {localized.explanation}
                </p>
                <button
                  type="button"
                  data-testid="quiz-next-btn"
                  onClick={handleNext}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5"
                >
                  <span>
                    {index + 1 >= DECK.length ? ui.seeScoreBtn : ui.nextBtn}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Quiz Summary Screen */}
        {mode === 'quiz' && finished && (
          <div className="rounded-2xl bg-[#060B18] border border-blue-500/40 p-8 text-center space-y-4 animate-enter">
            <Award className="h-10 w-10 text-cyan-400 mx-auto" />
            <h3 className="font-display text-2xl font-bold text-white">
              {score} / {DECK.length}
            </h3>
            <p className="text-sm text-slate-300">
              {ui.bestStreakLabel}:{' '}
              <span className="font-mono text-amber-300">{bestStreak}</span>
              {' · '}
              {score === DECK.length
                ? ui.perfectScoreMsg
                : score >= 4
                  ? ui.strongReadyMsg
                  : ui.reviewHintMsg}
            </p>
            <div className="flex flex-wrap justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={resetAll}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{ui.tryAgainBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('flashcards');
                  resetAll();
                }}
                className="px-4 py-2 rounded-xl border border-slate-700 text-xs font-medium text-slate-200"
              >
                {ui.reviewFlashcardsBtn}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
