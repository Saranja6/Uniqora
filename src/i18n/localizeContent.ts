import type { AppLanguage } from '../utils/academicLogic';

type LocalizedPair = { ta: string; si: string };

const EXACT_CONTENT_MAP: Record<string, LocalizedPair> = {
  // Departments & Faculties
  'Information and Communication Technology': {
    ta: 'தகவல் மற்றும் தொடர்பாடல் தொழில்நுட்பம்',
    si: 'තොරතුරු හා සන්නිවේදන තාක්ෂණය',
  },
  'Computer Science': {
    ta: 'கணினி அறிவியல்',
    si: 'පරිගණක විද්‍යාව',
  },
  'Software Engineering': {
    ta: 'மென்பொருள் பொறியியல்',
    si: 'මෘදුකාංග ඉංජිනේරු විද්‍යාව',
  },
  Mathematics: {
    ta: 'கணிதம்',
    si: 'ගණිතය',
  },
  'Academic Skills': {
    ta: 'கல்வித் திறன்கள்',
    si: 'අධ්‍යයන කුසලතා',
  },
  'Faculty of Technological Studies': {
    ta: 'தொழில்நுட்ப ஆய்வுகள் பீடம்',
    si: 'තාක්ෂණික අධ්‍යයන පීඨය',
  },
  'Faculty of Applied Sciences': {
    ta: 'பயன்பாட்டு அறிவியல் பீடம்',
    si: 'ව්‍යවහාරික විද්‍යා පීඨය',
  },
  'Faculty of Business Studies': {
    ta: 'வணிக ஆய்வுகள் பீடம்',
    si: 'ව්‍යාපාර අධ්‍යයන පීඨය',
  },

  // Semesters
  'Semester 5': {
    ta: 'பருவம் 5',
    si: 'අධ්‍යයන වාරය 5',
  },

  // Seeded Course Titles & Exam Titles
  'Artificial Intelligence & Reasoning': {
    ta: 'செயற்கை நுண்ணறிவு & தர்க்கம்',
    si: 'කෘත්‍රිම බුද්ධිය සහ තර්කනය',
  },
  'Distributed Systems & Cloud Computing': {
    ta: 'பகிர்ந்தமைக்கப்பட்ட அமைப்புகள் & மேகக் கணினியியல்',
    si: 'බෙදාහැරි පද්ධති සහ ක්ලවුඩ් පරිගණකකරණය',
  },
  'Software Architecture & Design Patterns': {
    ta: 'மென்பொருள் கட்டமைப்பு & வடிவமைப்பு முறைகள்',
    si: 'මෘදුකාංග ගෘහ නිර්මාණ ශිල්පය සහ සැලසුම් රටා',
  },
  'Linear Algebra & Stochastic Optimization': {
    ta: 'நேரியல் இயற்கணிதம் & நிகழ்தகவு உகப்பாக்கம்',
    si: 'රේඛීය වීජ ගණිතය සහ සම්භාවිතා ප්‍රශස්තකරණය',
  },
  'Technical Writing & Research Ethics': {
    ta: 'தொழில்நுட்ப எழுத்து & ஆய்வு நெறிமுறைகள்',
    si: 'තාක්ෂණික ලේඛනය සහ පර්යේෂණ ආචාර ධර්ම',
  },
  'Artificial Intelligence & Reasoning (Midterm Exam)': {
    ta: 'செயற்கை நுண்ணறிவு & தர்க்கம் (இடைப்பருவத் தேர்வு)',
    si: 'කෘත්‍රිම බුද්ධිය සහ තර්කනය (මධ්‍ය වාර විභාගය)',
  },
  'Distributed Systems & Cloud Computing (Practical Exam)': {
    ta: 'பகிர்ந்தமைக்கப்பட்ட அமைப்புகள் & மேகக் கணினியியல் (செயல்முறைத் தேர்வு)',
    si: 'බෙදාහැරි පද්ධති සහ ක්ලවුඩ් පරිගණකකරණය (ප්‍රායෝගික විභාගය)',
  },
  'Software Architecture & Design Patterns (Written Exam)': {
    ta: 'மென்பொருள் கட்டமைப்பு & வடிவமைப்பு முறைகள் (எழுத்துத் தேர்வு)',
    si: 'මෘදුකාංග ගෘහ නිර්මාණ ශිල්පය සහ සැලසුම් රටා (ලිඛිත විභාගය)',
  },

  // Halls
  'Main Lecture Hall A1': {
    ta: 'பிரதான விரிவுரை மண்டபம் A1',
    si: 'ප්‍රධාන දේශන ශාලාව A1',
  },
  'AI & Systems Innovation Lab': {
    ta: 'AI & அமைப்புகள் புத்தாக்க ஆய்வகம்',
    si: 'AI සහ පද්ධති නවෝත්පාදන විද්‍යාගාරය',
  },
  'Engineering Auditorium B2': {
    ta: 'பொறியியல் கலையரங்கம் B2',
    si: 'ඉංජිනේරු ශ්‍රවණාගාරය B2',
  },
  'Main Library Seminar Room 2': {
    ta: 'பிரதான நூலகக் கருத்தரங்கு அறை 2',
    si: 'ප්‍රධාන පුස්තකාල සම්මන්ත්‍රණ කාමරය 2',
  },
  'Senate Examination Hall 1': {
    ta: 'செனட் தேர்வு மண்டபம் 1',
    si: 'සෙනෙට් විභාග ශාලාව 1',
  },

  // Assignments
  'A* Heuristic Search & Constraint Solver Lab': {
    ta: 'A* வழிமுறைத் தேடல் & கட்டுப்பாட்டுத் தீர்வி ஆய்வகம்',
    si: 'A* සෙවුම් ඇල්ගොරිතම සහ සීමා විසඳුම් විද්‍යාගාරය',
  },
  'Implement admissible heuristics and forward checking in Python and submit benchmark report.': {
    ta: 'Python இல் ஏற்புடைய ஹியூரிஸ்டிக் மற்றும் முன்னோக்கி சரிபார்ப்பைச் செயல்படுத்தி அறிக்கையைச் சமர்ப்பிக்கவும்.',
    si: 'Python භාෂාවෙන් හියුරිස්ටික් සහ ඉදිරි පරීක්ෂාව ක්‍රියාත්මක කර වාර්තාව ඉදිරිපත් කරන්න.',
  },
  'Raft Consensus Protocol Simulation': {
    ta: 'Raft ஒருமித்த நெறிமுறை ஒத்திகை',
    si: 'Raft එකඟතා ප්‍රොටෝකෝල අනුකරණය',
  },
  'Build leader election and log replication fault-tolerance tests for 5 nodes.': {
    ta: '5 முனைகளுக்குத் தலைவர் தேர்தல் மற்றும் பதிவு நகலெடுப்பு பிழைத் தாங்குதிறன் சோதனைகளை உருவாக்கவும்.',
    si: 'නෝඩ් 5ක් සඳහා නායක තේරීම සහ ලොග් අනුකරණ දෝෂ-ඉවසීමේ පරීක්ෂණ නිර්මාණය කරන්න.',
  },
  'Microservices Event-Driven Architecture ADR': {
    ta: 'நுண்சேவை நிகழ்வு-அடிப்படைக் கட்டமைப்பு ADR',
    si: 'ක්ෂුද්‍ර සේවා සිද්ධි-පාදක ගෘහ නිර්මාණ ADR',
  },
  'Draft Architecture Decision Records covering idempotency, saga orchestration, and observability.': {
    ta: 'மீள்தன்மை, சாகா ஒருங்கிணைப்பு மற்றும் கண்காணிப்புத்திறன் குறித்த கட்டமைப்பு முடிவுப் பதிவுகளை எழுதவும்.',
    si: 'නිශ්චලතාව, සාගා මෙහෙයුම් සහ නිරීක්ෂණ හැකියාව ආවරණය වන තීරණ වාර්තා සකසන්න.',
  },
  'Singular Value Decomposition Problem Set 4': {
    ta: 'ஒருமை மதிப்புச் சிதைவு கணக்குத் தொகுப்பு 4',
    si: 'Singular Value Decomposition ගැටළු කට්ටලය 4',
  },
  'Complete proofs for low-rank matrix approximation and PCA covariance diagonalization.': {
    ta: 'குறைந்த தரவரிசை அணி தோராயமாக்கல் மற்றும் PCA இணைமாறுபாடு மூலைவிட்டமாக்கல் நிரூபணங்களை முடிக்கவும்.',
    si: 'අඩු-ශ්‍රේණියේ න්‍යාස ආසන්න කිරීම සහ PCA විචල්‍යතා සාධන සම්පූර්ණ කරන්න.',
  },
  'Literature Review Abstract & Citation Audit': {
    ta: 'இலக்கிய மீளாய்வு சுருக்கம் & மேற்கோள் தணிக்கை',
    si: 'සාහිත්‍ය සමාලෝචන සාරාංශය සහ උපුටා දැක්වීම් පරීක්ෂාව',
  },
  'Distributed Hash Table Proof': {
    ta: 'பகிர்ந்தமைக்கப்பட்ட ஹேஷ் அட்டவணை நிரூபணம்',
    si: 'බෙදාහැරි හැෂ් වගු සාධනය',
  },
  'Submit annotated bibliography of 12 peer-reviewed IEEE/ACM papers.': {
    ta: '12 IEEE/ACM ஆய்வுக் கட்டுரைகளின் குறிப்புரை நூற்பட்டியலைச் சமர்ப்பிக்கவும்.',
    si: 'සමාලෝචිත IEEE/ACM පර්යේෂණ පත්‍රිකා 12ක විස්තරාත්මක නාමාවලියක් ඉදිරිපත් කරන්න.',
  },

  // Notifications
  'Critical Deadline Tomorrow': {
    ta: 'முக்கிய கடைசி நாள் நாளை',
    si: 'වැදගත් අවසන් දිනය හෙටයි',
  },
  'CS304 A* Heuristic Search & Constraint Solver Lab is due in 1 day.': {
    ta: 'CS304 A* வழிமுறைத் தேடல் ஆய்வகப் பணி இன்னும் 1 நாளில் சமர்ப்பிக்கப்பட வேண்டும்.',
    si: 'CS304 A* සෙවුම් විද්‍යාගාර පැවරුම දින 1කින් භාර දිය යුතුය.',
  },
  'Exam Admission Cards Ready': {
    ta: 'தேர்வு அனுமதி அட்டைகள் தயாராக உள்ளன',
    si: 'විභාග ප්‍රවේශ පත්‍ර සූදානම්',
  },
  'Download your Semester 5 admission card from the Registrar Desk before Dec 24.': {
    ta: 'டிசம்பர் 24-க்குள் பதிவாளர் தளத்திலிருந்து 5-ஆம் பருவ அனுமதி அட்டையைப் பதிவிறக்கவும்.',
    si: 'දෙසැම්බර් 24ට පෙර ලේඛකාධිකාරී ද්වාරයෙන් ඔබේ 5 වන වාර ප්‍රවේශ පත්‍රය බාගත කරන්න.',
  },

  // Campus Navigator Locations
  'University Library (Pampaimadu)': {
    ta: 'பல்கலைக்கழக நூலகம் (பம்பைமடு)',
    si: 'විශ්වවිද්‍යාල පුස්තකාලය (පම්පමඩු)',
  },
  'Central Library Building': {
    ta: 'மத்திய நூலகக் கட்டிடம்',
    si: 'මධ්‍යම පුස්තකාල ගොඩනැගිල්ල',
  },
  'Pampaimadu Campus': {
    ta: 'பம்பைமடு வளாகம்',
    si: 'පම්පමඩු පරිශ්‍රය',
  },
  'Faculty of Technological Studies (ICT)': {
    ta: 'தொழில்நுட்ப ஆய்வுகள் பீடம் (ICT)',
    si: 'තාක්ෂණික අධ්‍යයන පීඨය (ICT)',
  },
  'Technological Studies Complex': {
    ta: 'தொழில்நுட்ப ஆய்வுகள் வளாகம்',
    si: 'තාක්ෂණික අධ්‍යයන සංකීර්ණය',
  },
  'Applied Sciences Complex': {
    ta: 'பயன்பாட்டு அறிவியல் வளாகம்',
    si: 'ව්‍යවහාරික විද්‍යා සංකීර්ණය',
  },
  'Business Studies Block': {
    ta: 'வணிக ஆய்வுகள் கட்டிடம்',
    si: 'ව්‍යාපාර අධ්‍යයන ගොඩනැගිල්ල',
  },
  'Administration & Registrar Building': {
    ta: 'நிர்வாகம் & பதிவாளர் கட்டிடம்',
    si: 'පරිපාලන සහ ලේඛකාධිකාරී ගොඩනැගිල්ල',
  },
  'University Administration': {
    ta: 'பல்கலைக்கழக நிர்வாகம்',
    si: 'විශ්වවිද්‍යාල පරිපාලනය',
  },
  'Mannar Road, Pampaimadu': {
    ta: 'மன்னார் வீதி, பம்பைமடு',
    si: 'මන්නාරම පාර, පම්පමඩු',
  },
  'English Language Teaching (DELT) & Student Hub': {
    ta: 'ஆங்கில மொழி கற்பித்தல் (DELT) & மாணவர் மையம்',
    si: 'ඉංග්‍රීසි භාෂා ඉගැන්වීම (DELT) සහ ශිෂ්‍ය මධ්‍යස්ථානය',
  },
  'Student & Academic Commons': {
    ta: 'மாணவர் & கல்விப் பொது மையம்',
    si: 'ශිෂ්‍ය සහ අධ්‍යයන පොදු මධ්‍යස්ථානය',
  },
  'Check vau.ac.lk': {
    ta: 'vau.ac.lk ஐப் பார்க்கவும்',
    si: 'vau.ac.lk පරීක්ෂා කරන්න',
  },
  'Weekday hours': {
    ta: 'வாரநாள் நேரங்கள்',
    si: 'සතියේ දින වේලාවන්',
  },
  'University of Vavuniya main library serving all three faculties with collections and OPAC access. Desk: +94 24 222 8239.': {
    ta: 'மூன்று பீடங்களுக்கும் நூல்கள் மற்றும் OPAC சேவையை வழங்கும் வவுனியா பல்கலைக்கழக பிரதான நூலகம். தொலைபேசி: +94 24 222 8239.',
    si: 'පීඨ තුනටම පොත් එකතු සහ OPAC පහසුකම් සපයන වවුනියාව විශ්වවිද්‍යාල ප්‍රධාන පුස්තකාලය. දුරකථන: +94 24 222 8239.',
  },
  'Home to the Department of Information and Communication Technology (ICT) and lecture halls.': {
    ta: 'தகவல் மற்றும் தொடர்பாடல் தொழில்நுட்பத் துறை (ICT) மற்றும் விரிவுரை மண்டபங்கள் அமைந்துள்ள கட்டிடம்.',
    si: 'තොරතුරු හා සන්නිවේදන තාක්ෂණ දෙපාර්තමේන්තුව (ICT) සහ දේශන ශාලා පිහිටි ගොඩනැගිල්ල.',
  },
  'Houses the Department of Bio-Science and Department of Physical Science laboratories and lecture rooms.': {
    ta: 'உயிரியல் அறிவியல் மற்றும் இயற்பியல் அறிவியல் துறைகளின் ஆய்வகங்களும் வகுப்பறைகளும் அமைந்துள்ளன.',
    si: 'ජෛව විද්‍යා සහ භෞතික විද්‍යා දෙපාර්තමේන්තු වල විද්‍යාගාර සහ දේශන ශාලා පිහිටා ඇත.',
  },
  'Business Economics, Finance & Accountancy, and Management & Entrepreneurship departments.': {
    ta: 'வணிகப் பொருளியல், நிதி & கணக்கியல் மற்றும் முகாமைத்துவம் & தொழில்முனைவோர் துறைகள்.',
    si: 'ව්‍යාපාර ආර්ථික විද්‍යාව, මූල්‍ය හා ගිණුම්කරණය සහ කළමනාකරණ දෙපාර්තමේන්තු.',
  },
  'Vice Chancellor (+94 24 222 2264), Registrar (registrar@vau.ac.lk), and General Admin (+94 24 222 2265).': {
    ta: 'துணைவேந்தர் (+94 24 222 2264), பதிவாளர் (registrar@vau.ac.lk) மற்றும் பொது நிர்வாகம் (+94 24 222 2265).',
    si: 'උපකුලපති (+94 24 222 2264), ලේඛකාධිකාරී (registrar@vau.ac.lk) සහ සාමාන්‍ය පරිපාලනය (+94 24 222 2265).',
  },
  'Department of English Language Teaching (DELT) supporting students across all three faculties.': {
    ta: 'மூன்று பீட மாணவர்களுக்கும் ஆங்கிலத் திறன் ஆதரவளிக்கும் DELT துறை.',
    si: 'පීඨ තුනෙහිම සිසුන් සඳහා ඉංග්‍රීසි භාෂා සහාය සපයන DELT දෙපාර්තමේන්තුව.',
  },
};

export function localizeText(
  text: string | null | undefined,
  lang: AppLanguage,
): string {
  if (!text) return '';
  if (lang === 'en') return text;
  const hit = EXACT_CONTENT_MAP[text.trim()];
  if (hit) return hit[lang];
  // Handle dynamic "Semester N"
  const semMatch = text.trim().match(/^Semester\s+(\d+)$/i);
  if (semMatch) {
    return lang === 'ta'
      ? `பருவம் ${semMatch[1]}`
      : `අධ්‍යයන වාරය ${semMatch[1]}`;
  }
  return text;
}

export const EXTRA_UI = {
  en: {
    quickQuizBtn: 'Quick Quiz',
    prepWithAi: 'Prep with AI',
    todayWord: 'Today',
    daysLeft: (n: number) => `In ${n}d`,
    daysAgo: (n: number) => `${n}d ago`,
    allFilter: (n: number) => `All (${n})`,
    hoursSummary: (total: number, lec: number, lab: number, tut: number) =>
      `${total}h total · ${lec}h Lec · ${lab}h Lab · ${tut}h Tut`,
    searchTimetablePlaceholder: 'Search course, hall, lecturer...',
    searchTimetableAria: 'Search timetable',
    clearSearchAria: 'Clear search',
    ariaDayOfWeek: 'Day of week',
    ariaStartTime: 'Start time',
    ariaEndTime: 'End time',
    ariaSessionType: 'Session type',
    ariaExamDate: 'Exam date',
    arenaTitle: 'Interactive Study Arena',
    flashcardsTab: 'Flashcards',
    quickQuizTab: 'Quick Quiz',
    closeAria: 'Close',
    scoreLabel: 'Score',
    questionWord: 'Question',
    answerWord: 'Answer',
    flipRevealHint: 'Click card to flip and reveal answer',
    flipBackHint: 'Click card to flip back',
    previousBtn: 'Previous',
    nextCardBtn: 'Next Card',
    explainWithAiBtn: 'Explain with AI',
    nextBtn: 'Next',
    seeScoreBtn: 'See Score',
    bestStreakLabel: 'Best streak',
    perfectScoreMsg: 'Perfect score!',
    strongReadyMsg: 'Strong exam readiness.',
    reviewHintMsg: 'Flip through the flashcards to review.',
    tryAgainBtn: 'Try Again',
    reviewFlashcardsBtn: 'Review Flashcards',
    hallsTitle: 'Smart Lecture Hall Availability',
    hallsSubtitle: 'Live occupancy calculated from administrator timetable schedules',
    hallAvailable: 'Available',
    hallOccupied: 'Occupied',
    hallFilterAll: 'All Halls',
    hallNextFree: 'Next free',
    hallNextClass: 'Next class',
    hallFreeRestOfDay: 'Free rest of day',
    hallSearchPlaceholder: 'Search hall code, name, or building...',
    hallCheckDay: 'Check day',
    hallCheckTime: 'Check time',
    hallWeekendHint: 'Showing Monday schedule (weekend)',
    hallNoMatches: 'No lecture halls match your filter.',
    hallOpenInNavigator: 'View in Navigator',
    urgentAlertHeading: 'Urgent Deadline Alerts',
    overdueWord: 'Overdue',
    dueWithin24h: 'Due in <24h',
    upcomingConsultationsTitle: 'Upcoming Consultations',
    noUpcomingConsultations: 'No upcoming consultations scheduled.',
    autoDetectLabel: 'Auto-detect',
    detectedBadgePrefix: 'Detected',
    sourcesHeading: 'Verified Campus Sources',
    historyTabActive: 'Active',
    historyTabPast: 'History',
    historyTabAll: 'All',
    editBtn: 'Edit',
    saveChangesBtn: 'Save Changes',
    exportReportBtn: 'Export CSV Report',
    occupiedCountLabel: 'occupied',
    availableCountLabel: 'available',
    hallUtilization: 'booked',
    adminLocationsEdited: 'Location updated.',
    adminKbEdited: 'Knowledge base entry updated.',
    adminUserEdited: 'User account updated.',
    adminNoSlotsLeft: 'No slots found.',
    colLecturer: 'Lecturer',
    colSlotTime: 'Date & Time',
    colActions: 'Actions',
    acceptBtn: 'Accept',
    rejectBtn: 'Reject',
    cancelBookingBtn: 'Cancel',
    bookingUpdatedMsg: 'Consultation booking status updated.',
    slotsSummaryLabel: 'slots',
    openSlotsWord: 'open',
    publishExamBtn: 'Publish Exam Timetable',
    adminExamOnlyHint: 'Administrators publish and manage Exam timetable entries only.',
    editExamTitle: 'Edit Exam Schedule',
    lecturerClassOnlyHint: 'Exam timetable entries are published exclusively by Administrators.',
    upcomingExamsLabel: 'Upcoming Exams',
    staffNumberLabel: 'Staff ID Number',
    lecturerTitleLabel: 'Academic Title',
    officeLocationLabel: 'Office Location (optional)',
    specializationLabel: 'Specialization (optional)',
    createAccountTab: 'Create Account',
    registerLecturerTitle: 'Create Lecturer Account',
    registerLecturerSubtitle:
      'Register as a University of Vavuniya lecturer to manage classes and consultations.',
    createLecturerAccountBtn: 'Create Lecturer Account',
    approvalPendingStatus: 'Pending Approval',
    approvalApprovedStatus: 'Approved',
    approvalRejectedStatus: 'Rejected',
    confirmRejectBtn: 'Confirm Reject',
    pendingApprovalsLabel: 'Pending Approvals',
    allStatusesLabel: 'All',
    registerPendingBanner:
      'Your account request has been submitted and is waiting for administrator approval. You will be able to sign in once an admin accepts your account.',
    approvalPendingNotice:
      'Your account is pending administrator approval. Please wait for an admin to accept your request.',
    approvalRejectedNotice:
      'Your account registration was rejected by an administrator. You are not allowed to sign in.',
    approvalUpdatedAccepted: 'Account accepted. The user can now sign in.',
    approvalUpdatedRejected: 'Account rejected. Sign-in is now blocked.',
    noUsersMatchFilter: 'No accounts match this status filter.',
    rejectReasonPlaceholder: 'Optional rejection reason...',
    pendingRequestsWord: 'account request(s) waiting for admin approval',
    reviewNowBtn: 'Review requests',
    adminAccountNote: 'Always Approved',
  },
  ta: {
    quickQuizBtn: 'விரைவு வினாடி வினா',
    prepWithAi: 'AI உடன் தயாராகு',
    todayWord: 'இன்று',
    daysLeft: (n: number) => `${n} நாளில்`,
    daysAgo: (n: number) => `${n} நாள் முன்`,
    allFilter: (n: number) => `அனைத்தும் (${n})`,
    hoursSummary: (total: number, lec: number, lab: number, tut: number) =>
      `${total}மணி மொத்தம் · ${lec}மணி விரி · ${lab}மணி ஆய் · ${tut}மணி பயி`,
    searchTimetablePlaceholder: 'பாடம், மண்டபம், விரிவுரையாளர்...',
    searchTimetableAria: 'கால அட்டவணை தேடு',
    clearSearchAria: 'தேடலை அழி',
    ariaDayOfWeek: 'வார நாள்',
    ariaStartTime: 'தொடக்க நேரம்',
    ariaEndTime: 'முடிவு நேரம்',
    ariaSessionType: 'வகுப்பு வகை',
    ariaExamDate: 'தேர்வு திகதி',
    arenaTitle: 'ஊடாடும் திருப்புகை & வினாடி வினா',
    flashcardsTab: 'நினைவூட்ட அட்டைகள்',
    quickQuizTab: 'விரைவு வினாடி வினா',
    closeAria: 'மூடு',
    scoreLabel: 'மதிப்பெண்',
    questionWord: 'கேள்வி',
    answerWord: 'பதில்',
    flipRevealHint: 'பதிலைக் காண அட்டையைத் தட்டவும்',
    flipBackHint: 'மீண்டும் திருப்ப அட்டையைத் தட்டவும்',
    previousBtn: 'முந்தையது',
    nextCardBtn: 'அடுத்த அட்டை',
    explainWithAiBtn: 'AI மூலம் விளக்கு',
    nextBtn: 'அடுத்தது',
    seeScoreBtn: 'மதிப்பெண் பார்',
    bestStreakLabel: 'சிறந்த தொடர்',
    perfectScoreMsg: 'முழு மதிப்பெண்!',
    strongReadyMsg: 'சிறப்பான தேர்வுத் தயார்நிலை.',
    reviewHintMsg: 'மீள்பார்வை செய்ய அட்டைகளைப் புரட்டுங்கள்.',
    tryAgainBtn: 'மீண்டும் முயற்சி',
    reviewFlashcardsBtn: 'அட்டைகளைப் பார்',
    hallsTitle: 'விரிவுரை மண்டபங்களின் கிடைக்கும் நிலை',
    hallsSubtitle: 'கால அட்டவணையின் அடிப்படையில் நேரடி மண்டப நிலை',
    hallAvailable: 'கிடைக்கிறது',
    hallOccupied: 'பயன்பாட்டில்',
    hallFilterAll: 'அனைத்து மண்டபங்கள்',
    hallNextFree: 'அடுத்து கிடைக்கும் நேரம்',
    hallNextClass: 'அடுத்த வகுப்பு',
    hallFreeRestOfDay: 'இன்று முழுவதும் காலி',
    hallSearchPlaceholder: 'மண்டபக் குறியீடு, பெயர், கட்டிடம் தேடு...',
    hallCheckDay: 'நாள்',
    hallCheckTime: 'நேரம்',
    hallWeekendHint: 'வார இறுதி — திங்கள் அட்டவணை காட்டப்படுகிறது',
    hallNoMatches: 'பொருந்தும் மண்டபங்கள் இல்லை.',
    hallOpenInNavigator: 'வழிகாட்டியில் பார்',
    urgentAlertHeading: 'அவசர காலக்கெடு எச்சரிக்கைகள்',
    overdueWord: 'காலாவதியானது',
    dueWithin24h: '24 மணிக்குள் கடைசி நாள்',
    upcomingConsultationsTitle: 'வரவிருக்கும் ஆலோசனைகள்',
    noUpcomingConsultations: 'வரவிருக்கும் ஆலோசனைகள் இல்லை.',
    autoDetectLabel: 'தானியங்கி மொழி',
    detectedBadgePrefix: 'கண்டறியப்பட்டது',
    sourcesHeading: 'சரிபார்க்கப்பட்ட வளாக ஆதாரங்கள்',
    historyTabActive: 'செயலில்',
    historyTabPast: 'வரலாறு',
    historyTabAll: 'அனைத்தும்',
    editBtn: 'திருத்து',
    saveChangesBtn: 'மாற்றங்களைச் சேமி',
    exportReportBtn: 'CSV அறிக்கை பதிவிறக்கு',
    occupiedCountLabel: 'பயன்பாட்டில்',
    availableCountLabel: 'கிடைக்கின்றன',
    hallUtilization: 'முன்பதிவு',
    adminLocationsEdited: 'மண்டபத் தகவல் புதுப்பிக்கப்பட்டது.',
    adminKbEdited: 'அறிவுத் தளப் பதிவு புதுப்பிக்கப்பட்டது.',
    adminUserEdited: 'பயனர் கணக்கு புதுப்பிக்கப்பட்டது.',
    adminNoSlotsLeft: 'நேரங்கள் எதுவும் இல்லை.',
    colLecturer: 'விரிவுரையாளர்',
    colSlotTime: 'திகதி & நேரம்',
    colActions: 'செயல்கள்',
    acceptBtn: 'ஏற்றுக்கொள்',
    rejectBtn: 'நிராகரி',
    cancelBookingBtn: 'ரத்து செய்',
    bookingUpdatedMsg: 'ஆலோசனை முன்பதிவு நிலை புதுப்பிக்கப்பட்டது.',
    slotsSummaryLabel: 'நேரங்கள்',
    openSlotsWord: 'காலி',
    publishExamBtn: 'தேர்வு அட்டவணையை வெளியிடு',
    adminExamOnlyHint: 'நிர்வாகிகள் தேர்வு கால அட்டவணைகளை மட்டுமே வெளியிட்டு நிர்வகிக்க முடியும்.',
    editExamTitle: 'தேர்வு அட்டவணையைத் திருத்து',
    lecturerClassOnlyHint: 'தேர்வு அட்டவணைகள் நிர்வாகிகளால் மட்டுமே வெளியிடப்படுகின்றன.',
    upcomingExamsLabel: 'வரவிருக்கும் தேர்வுகள்',
    staffNumberLabel: 'பணியாளர் அடையாள எண்',
    lecturerTitleLabel: 'கல்விப் பதவி',
    officeLocationLabel: 'அலுவலக இடம் (விருப்பம்)',
    specializationLabel: 'சிறப்புத் துறை (விருப்பம்)',
    createAccountTab: 'கணக்கை உருவாக்கவும்',
    registerLecturerTitle: 'விரிவுரையாளர் கணக்கை உருவாக்கவும்',
    registerLecturerSubtitle:
      'வகுப்புகள் மற்றும் ஆலோசனைகளை நிர்வகிக்க வவுனியா பல்கலைக்கழக விரிவுரையாளராக பதிவு செய்யவும்.',
    createLecturerAccountBtn: 'விரிவுரையாளர் கணக்கை உருவாக்கவும்',
    approvalPendingStatus: 'ஒப்புதல் நிலுவையில்',
    approvalApprovedStatus: 'ஏற்றுக்கொள்ளப்பட்டது',
    approvalRejectedStatus: 'நிராகரிக்கப்பட்டது',
    confirmRejectBtn: 'நிராகரிப்பை உறுதிசெய்',
    pendingApprovalsLabel: 'நிலுவையிலுள்ள ஒப்புதல்கள்',
    allStatusesLabel: 'அனைத்தும்',
    registerPendingBanner:
      'உங்கள் கணக்குக் கோரிக்கை சமர்ப்பிக்கப்பட்டு நிர்வாகியின் ஒப்புதலுக்காகக் காத்திருக்கிறது. நிர்வாகி ஏற்றுக்கொண்டவுடன் உள்நுழையலாம்.',
    approvalPendingNotice:
      'உங்கள் கணக்கு நிர்வாகியின் ஒப்புதலுக்காகக் காத்திருக்கிறது. நிர்வாகி ஏற்றுக்கொள்ளும் வரை காத்திருக்கவும்.',
    approvalRejectedNotice:
      'உங்கள் கணக்குப் பதிவு நிர்வாகியால் நிராகரிக்கப்பட்டது. உங்களால் உள்நுழைய முடியாது.',
    approvalUpdatedAccepted: 'கணக்கு ஏற்றுக்கொள்ளப்பட்டது. பயனர் இப்போது உள்நுழையலாம்.',
    approvalUpdatedRejected: 'கணக்கு நிராகரிக்கப்பட்டது. உள்நுழைவு தடுக்கப்பட்டது.',
    noUsersMatchFilter: 'இந்த நிலை வடிகட்டியுடன் பொருந்தும் கணக்குகள் இல்லை.',
    rejectReasonPlaceholder: 'விருப்ப நிராகரிப்பு காரணம்...',
    pendingRequestsWord: 'கணக்குக் கோரிக்கை(கள்) நிர்வாக ஒப்புதலுக்காகக் காத்திருக்கின்றன',
    reviewNowBtn: 'கோரிக்கைகளைப் பார்வையிடு',
    adminAccountNote: 'எப்போதும் அங்கீகரிக்கப்பட்டது',
  },
  si: {
    quickQuizBtn: 'ක්ෂණික ප්‍රශ්නාවලිය',
    prepWithAi: 'AI සමඟ සූදානම් වන්න',
    todayWord: 'අද',
    daysLeft: (n: number) => `දින ${n}කින්`,
    daysAgo: (n: number) => `දින ${n}කට පෙර`,
    allFilter: (n: number) => `සියල්ල (${n})`,
    hoursSummary: (total: number, lec: number, lab: number, tut: number) =>
      `පැය ${total} මුළු · ${lec} දේ · ${lab} වි · ${tut} අ`,
    searchTimetablePlaceholder: 'පාඨමාලාව, ශාලාව, කථිකාචාර්ය...',
    searchTimetableAria: 'කාලසටහන සොයන්න',
    clearSearchAria: 'සෙවුම මකන්න',
    ariaDayOfWeek: 'සතියේ දිනය',
    ariaStartTime: 'ආරම්භක වේලාව',
    ariaEndTime: 'අවසන් වේලාව',
    ariaSessionType: 'සැසි වර්ගය',
    ariaExamDate: 'විභාග දිනය',
    arenaTitle: 'අන්තර්ක්‍රියාකාරී කාඩ්පත් සහ ප්‍රශ්නාවලිය',
    flashcardsTab: 'කාඩ්පත්',
    quickQuizTab: 'ක්ෂණික ප්‍රශ්නාවලිය',
    closeAria: 'වසන්න',
    scoreLabel: 'ලකුණු',
    questionWord: 'ප්‍රශ්නය',
    answerWord: 'පිළිතුර',
    flipRevealHint: 'පිළිතුර බැලීමට කාඩ්පත ක්ලික් කරන්න',
    flipBackHint: 'ආපසු හැරවීමට කාඩ්පත ක්ලික් කරන්න',
    previousBtn: 'පෙර',
    nextCardBtn: 'ඊළඟ කාඩ්පත',
    explainWithAiBtn: 'AI සමඟ පැහැදිලි කරන්න',
    nextBtn: 'ඊළඟ',
    seeScoreBtn: 'ලකුණු බලන්න',
    bestStreakLabel: 'හොඳම දාමය',
    perfectScoreMsg: 'විශිෂ්ටයි — සම්පූර්ණ ලකුණු!',
    strongReadyMsg: 'විභාගයට හොඳ සූදානමක්.',
    reviewHintMsg: 'නැවත බැලීමට කාඩ්පත් පෙරළන්න.',
    tryAgainBtn: 'නැවත උත්සාහ කරන්න',
    reviewFlashcardsBtn: 'කාඩ්පත් බලන්න',
    hallsTitle: 'දේශන ශාලා ලබා ගත හැකි බව',
    hallsSubtitle: 'පරිපාලක කාලසටහන මත පදනම් වූ සජීවී ශාලා තත්ත්වය',
    hallAvailable: 'ලබා ගත හැක',
    hallOccupied: 'භාවිතයේ පවතී',
    hallFilterAll: 'සියලුම ශාලා',
    hallNextFree: 'ඊළඟ නිදහස් වේලාව',
    hallNextClass: 'ඊළඟ දේශනය',
    hallFreeRestOfDay: 'අද ඉතිරි කාලය නිදහස්',
    hallSearchPlaceholder: 'ශාලා කේතය, නම හෝ ගොඩනැගිල්ල සොයන්න...',
    hallCheckDay: 'දිනය',
    hallCheckTime: 'වේලාව',
    hallWeekendHint: 'සති අන්තය — සඳුදා කාලසටහන පෙන්වයි',
    hallNoMatches: 'ගැලපෙන දේශන ශාලා නොමැත.',
    hallOpenInNavigator: 'මගපෙන්වන්නා තුළ බලන්න',
    urgentAlertHeading: 'හදිසි කාලසීමා අනතුරු ඇඟවීම්',
    overdueWord: 'කල් ඉකුත් වී ඇත',
    dueWithin24h: 'පැය 24කට අඩුයි',
    upcomingConsultationsTitle: 'ඉදිරි උපදේශන',
    noUpcomingConsultations: 'ඉදිරි උපදේශන නොමැත.',
    autoDetectLabel: 'ස්වයංක්‍රීය භාෂාව',
    detectedBadgePrefix: 'හඳුනාගත්තේ',
    sourcesHeading: 'සත්‍යාපිත විශ්වවිද්‍යාල මූලාශ්‍ර',
    historyTabActive: 'සක්‍රිය',
    historyTabPast: 'ඉතිහාසය',
    historyTabAll: 'සියල්ල',
    editBtn: 'සංස්කරණය',
    saveChangesBtn: 'වෙනස්කම් සුරකින්න',
    exportReportBtn: 'CSV වාර්තාව බාගන්න',
    occupiedCountLabel: 'භාවිතයේ',
    availableCountLabel: 'ලබා ගත හැක',
    hallUtilization: 'වෙන්කර ඇත',
    adminLocationsEdited: 'ස්ථානය යාවත්කාලීන කරන ලදී.',
    adminKbEdited: 'දැනුම් පදනම් සටහන යාවත්කාලීන කරන ලදී.',
    adminUserEdited: 'පරිශීලක ගිණුම යාවත්කාලීන කරන ලදී.',
    adminNoSlotsLeft: 'කාල පරාස නොමැත.',
    colLecturer: 'කථිකාචාර්ය',
    colSlotTime: 'දිනය සහ වේලාව',
    colActions: 'ක්‍රියා',
    acceptBtn: 'පිළිගන්න',
    rejectBtn: 'ප්‍රතික්ෂේප කරන්න',
    cancelBookingBtn: 'අවලංගු කරන්න',
    bookingUpdatedMsg: 'උපදේශන වෙන්කිරීමේ තත්ත්වය යාවත්කාලීන කරන ලදී.',
    slotsSummaryLabel: 'කාල පරාස',
    openSlotsWord: 'විවෘතයි',
    publishExamBtn: 'විභාග කාලසටහන ප්‍රකාශ කරන්න',
    adminExamOnlyHint: 'පරිපාලකයින්ට විභාග කාලසටහන් සටහන් පමණක් ප්‍රකාශ කර කළමනාකරණය කළ හැක.',
    editExamTitle: 'විභාග කාලසටහන සංස්කරණය කරන්න',
    lecturerClassOnlyHint: 'විභාග කාලසටහන් සටහන් ප්‍රකාශ කරනු ලබන්නේ පරිපාලකයින් විසින් පමණි.',
    upcomingExamsLabel: 'ඉදිරි විභාග',
    staffNumberLabel: 'කාර්ය මණ්ඩල හැඳුනුම් අංකය',
    lecturerTitleLabel: 'අධ්‍යයන තනතුර',
    officeLocationLabel: 'කාර්යාල ස්ථානය (විකල්ප)',
    specializationLabel: 'විශේෂීකරණය (විකල්ප)',
    createAccountTab: 'ගිණුම සාදන්න',
    registerLecturerTitle: 'කථිකාචාර්ය ගිණුමක් සාදන්න',
    registerLecturerSubtitle:
      'පන්ති සහ උපදේශන කළමනාකරණය කිරීමට වවුනියාව විශ්වවිද්‍යාල කථිකාචාර්යවරයෙකු ලෙස ලියාපදිංචි වන්න.',
    createLecturerAccountBtn: 'කථිකාචාර්ය ගිණුම සාදන්න',
    approvalPendingStatus: 'අනුමැතිය පොරොත්තුවෙන්',
    approvalApprovedStatus: 'අනුමතයි',
    approvalRejectedStatus: 'ප්‍රතික්ෂේපයි',
    confirmRejectBtn: 'ප්‍රතික්ෂේපය තහවුරු කරන්න',
    pendingApprovalsLabel: 'අනුමැතිය බලාපොරොත්තු වේ',
    allStatusesLabel: 'සියල්ල',
    registerPendingBanner:
      'ඔබගේ ගිණුම් ඉල්ලීම ඉදිරිපත් කර ඇති අතර පරිපාලක අනුමැතිය බලාපොරොත්තුවෙන් පවතී. පරිපාලකයා පිළිගත් පසු ඔබට පිවිසිය හැක.',
    approvalPendingNotice:
      'ඔබගේ ගිණුම පරිපාලක අනුමැතිය බලාපොරොත්තුවෙන් පවතී. කරුණාකර පරිපාලකයා පිළිගන්නා තෙක් රැඳී සිටින්න.',
    approvalRejectedNotice:
      'ඔබගේ ගිණුම් ලියාපදිංචිය පරිපාලකයෙකු විසින් ප්‍රතික්ෂේප කර ඇත. ඔබට පිවිසීමට අවසර නැත.',
    approvalUpdatedAccepted: 'ගිණුම පිළිගන්නා ලදී. පරිශීලකයාට දැන් පිවිසිය හැක.',
    approvalUpdatedRejected: 'ගිණුම ප්‍රතික්ෂේප කරන ලදී. පිවිසීම අවහිර කර ඇත.',
    noUsersMatchFilter: 'මෙම තත්ත්ව පෙරහනට ගැළපෙන ගිණුම් නොමැත.',
    rejectReasonPlaceholder: 'විකල්ප ප්‍රතික්ෂේප කිරීමේ හේතුව...',
    pendingRequestsWord: 'ගිණුම් ඉල්ලීම(ක්) පරිපාලක අනුමැතිය බලාපොරොත්තුවෙන් පවතී',
    reviewNowBtn: 'ඉල්ලීම් පරීක්ෂා කරන්න',
    adminAccountNote: 'සැමවිටම අනුමතයි',
  },
} as const;

const WEEKDAYS: Record<AppLanguage, readonly string[]> = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  ta: ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'],
  si: ['ඉරිදා', 'සඳුදා', 'අඟහරුවාදා', 'බදාදා', 'බ්‍රහස්පතින්දා', 'සිකුරාදා', 'සෙනසුරාදා'],
};

const MONTHS: Record<AppLanguage, readonly string[]> = {
  en: [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ],
  ta: [
    'ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்',
    'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்',
  ],
  si: [
    'ජනවාරි', 'පෙබරවාරි', 'මාර්තු', 'අප්‍රේල්', 'මැයි', 'ජූනි',
    'ජූලි', 'අගෝස්තු', 'සැප්තැම්බර්', 'ඔක්තෝබර්', 'නොවැම්බර්', 'දෙසැම්බර්',
  ],
};

export function formatLocalizedDate(date: Date, lang: AppLanguage): string {
  const weekday = WEEKDAYS[lang][date.getDay()];
  const month = MONTHS[lang][date.getMonth()];
  const day = date.getDate();
  const year = date.getFullYear();
  if (lang === 'en') {
    return `${weekday}, ${month} ${day}, ${year}`;
  }
  return `${weekday}, ${year} ${month} ${day}`;
}

