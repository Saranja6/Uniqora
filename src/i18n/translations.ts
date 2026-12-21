import type { AppLanguage } from '../utils/academicLogic';

export interface TranslationBundle {
  brandName: string;
  tagline: string;
  theme: {
    light: string;
    dark: string;
    switchToLight: string;
    switchToDark: string;
  };
  nav: {
    dashboard: string;
    aiAssistant: string;
    docIntel: string;
    assignments: string;
    timetable: string;
    campusInfo: string;
    announcements: string;
    consultations: string;
    navigator: string;
    lecturerHub: string;
    adminPanel: string;
    profile: string;
  };
  days: {
    Sunday: string;
    Monday: string;
    Tuesday: string;
    Wednesday: string;
    Thursday: string;
    Friday: string;
    Saturday: string;
    monToFri: string;
  };
  priorities: {
    Critical: string;
    High: string;
    Medium: string;
    Low: string;
    Done: string;
  };
  statuses: {
    pending: string;
    completed: string;
    accepted: string;
    rejected: string;
    cancelled: string;
    normal: string;
    urgent: string;
    open: string;
    booked: string;
    reserved: string;
  };
  roles: {
    student: string;
    lecturer: string;
    admin: string;
  };
  auth: {
    heroSummary: string;
    featureTutorTitle: string;
    featureTutorDesc: string;
    featurePdfTitle: string;
    featurePdfDesc: string;
    featureNavTitle: string;
    featureNavDesc: string;
    signInTitle: string;
    signInSubtitle: string;
    registerTitle: string;
    registerSubtitle: string;
    forgotTitle: string;
    forgotSubtitle: string;
    emailLabel: string;
    passwordLabel: string;
    fullNameLabel: string;
    studentNumberLabel: string;
    departmentLabel: string;
    signInBtn: string;
    registerBtn: string;
    googleBtn: string;
    orDivider: string;
    demoHeading: string;
    demoTag: string;
    demoStudent: string;
    demoLecturer: string;
    demoAdmin: string;
    forgotLink: string;
    backToSignIn: string;
    resetCodeLabel: string;
    resetCodePlaceholder: string;
    newPasswordLabel: string;
    minCharsHint: string;
    sendCodeBtn: string;
    updatePasswordBtn: string;
    verificationCodePrefix: string;
    departments: string[];
  };
  dashboard: {
    welcomeBack: string;
    criticalSummaryPrefix: string;
    criticalSummaryMid: string;
    criticalSummarySuffix: string;
    onTrackSummaryPrefix: string;
    onTrackSummaryMid: string;
    onTrackSummarySuffix: string;
    todaySchedule: string;
    urgentAssignments: string;
    upcomingExams: string;
    announcements: string;
    academicProgress: string;
    recentActivity: string;
    quickAccess: string;
    openAiTutor: string;
    noClassesToday: string;
    noAssignmentsYet: string;
    completionRate: string;
    activeCourses: string;
    pendingTasks: string;
    gpaLabel: string;
    portalRole: string;
    semesterLabel: string;
    creditsWord: string;
    sessionsTodayWord: string;
    criticalHighSummary: string;
    deliveredWord: string;
    ofWord: string;
    viewAll: string;
    weeklyGrid: string;
    infoCentre: string;
    urgentNotice: string;
    weeklyActivityLabel: string;
    completedLabel: string;
    dueToday: string;
    daysOverdue: string;
    daysRemaining: string;
    tbd: string;
    shortcutBook: string;
    shortcutNav: string;
    shortcutChat: string;
    shortcutDoc: string;
  };
  assignments: {
    title: string;
    subtitle: string;
    addBtn: string;
    closeFormBtn: string;
    criticalCard: string;
    highCard: string;
    mediumCard: string;
    completedCard: string;
    createTitle: string;
    titleLabel: string;
    titlePlaceholder: string;
    courseLabel: string;
    dueDateLabel: string;
    effortLabel: string;
    reminderLabel: string;
    notesLabel: string;
    notesPlaceholder: string;
    saveBtn: string;
    savingBtn: string;
    filterAll: string;
    filterPending: string;
    filterUrgent: string;
    filterCompleted: string;
    searchPlaceholder: string;
    emptyTitle: string;
    emptyDesc: string;
    duePrefix: string;
    estSuffix: string;
    daysLeftSuffix: string;
    daysOverdueSuffix: string;
    dueToday: string;
    reminderOn: string;
    reminderMuted: string;
  };
  timetable: {
    title: string;
    subtitle: string;
    weeklyTab: string;
    dailyTab: string;
    examsTab: string;
    addScheduleBtn: string;
    formTitle: string;
    courseCodePlaceholder: string;
    courseTitlePlaceholder: string;
    lecturerPlaceholder: string;
    hallCodePlaceholder: string;
    hallNamePlaceholder: string;
    saveEntryBtn: string;
    noSessions: string;
    scheduleSuffix: string;
    noLecturesOnDay: string;
    examsHeading: string;
    noExams: string;
    colCourse: string;
    colExam: string;
    colDate: string;
    colTime: string;
    colHall: string;
    colLecturer: string;
    registeredCourses: string;
    creditsWord: string;
    editFormTitle: string;
    updateEntryBtn: string;
    semesterPlaceholder: string;
    quickCourseLabel: string;
    editAction: string;
    deleteAction: string;
    addedToast: string;
    updatedToast: string;
    deletedToast: string;
    manageTimetableBtn: string;
    exportIcsBtn: string;
    printBtn: string;
    exportedToast: string;
    conflictWarning: string;
    formClashWarning: string;
    sessionTypes: {
      Lecture: string;
      Lab: string;
      Tutorial: string;
      Exam: string;
    };
  };
  campusInfo: {
    kicker: string;
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allLanguages: string;
    emptyTitle: string;
    emptyDesc: string;
    urgentNotice: string;
    standardNotice: string;
    categories: Record<string, string>;
  };
  aiTutor: {
    newConversation: string;
    historyTitle: string;
    loadingThreads: string;
    emptyThreads: string;
    title: string;
    subtitle: string;
    emptyStateTitle: string;
    emptyStateDesc: string;
    thinking: string;
    defaultSource: string;
    inputPlaceholder: string;
    sendBtn: string;
  };
  docIntel: {
    title: string;
    subtitle: string;
    uploadBtn: string;
    extractingBtn: string;
    pasteBtn: string;
    closePasteBtn: string;
    pasteTitle: string;
    pasteTitlePlaceholder: string;
    pasteBodyPlaceholder: string;
    extractSaveBtn: string;
    uploadedHeading: string;
    loadingDocs: string;
    emptyTitle: string;
    emptyDesc: string;
    wordsExtracted: string;
    sourcePreview: string;
    selectTitle: string;
    selectDesc: string;
    analyzePrefix: string;
    analyzeSubtitle: string;
    toolSummary: string;
    toolSummarizing: string;
    toolMcq: string;
    toolGenerating: string;
    toolShortAnswer: string;
    toolExplain: string;
    toolExplaining: string;
    toolTranslateTa: string;
    toolTranslateSi: string;
    toolTranslating: string;
    qaPlaceholder: string;
    askBtn: string;
    answeringBtn: string;
    emptyAnalysisHint: string;
    modelAnswer: string;
  };
  consultations: {
    title: string;
    subtitle: string;
    allLecturers: string;
    requestTitlePrefix: string;
    closeBtn: string;
    topicLabel: string;
    topicPlaceholder: string;
    notesLabel: string;
    notesPlaceholder: string;
    confirmBtn: string;
    submittingBtn: string;
    submittedSuccess: string;
    availableSlotsHeading: string;
    noSlots: string;
    requestBtn: string;
    yourAppointments: string;
    noBookings: string;
    lecturerNotePrefix: string;
    cancelPending: string;
    modeInPerson: string;
    modeOnline: string;
  };
  navigator: {
    title: string;
    subtitle: string;
    googleMapsBtn: string;
    blueprintBtn: string;
    originLabel: string;
    destLabel: string;
    walkingRoute: string;
    selectTwoHint: string;
    searchPlaceholder: string;
    loadingLocations: string;
    noLocations: string;
    blueprintTitle: string;
    configuredCoords: string;
    blueprintHint: string;
    mapsKeyHint: string;
    hoursLabel: string;
    capacityLabel: string;
    seatsWord: string;
    navigateHere: string;
    categories: Record<string, string>;
  };
  lecturer: {
    title: string;
    subtitle: string;
    pendingRequests: string;
    totalAppointments: string;
    publishedSlots: string;
    requestsHeading: string;
    loadingRequests: string;
    noRequests: string;
    notePlaceholder: string;
    acceptBtn: string;
    rejectBtn: string;
    createSlotTitle: string;
    locationPlaceholder: string;
    publishSlotBtn: string;
    slotPublishedMsg: string;
    publishNoticeTitle: string;
    headlinePlaceholder: string;
    noticeBodyPlaceholder: string;
    publishNoticeBtn: string;
    totalWord: string;
    noticePublishedMsg: string;
    appointmentUpdatedPrefix: string;
  };
  admin: {
    title: string;
    subtitle: string;
    tabs: {
      analytics: string;
      users: string;
      knowledge: string;
      locations: string;
      announcements: string;
      consultations: string;
    };
    kpis: {
      students: string;
      lecturers: string;
      assignments: string;
      timetableSlots: string;
      docsAnalyzed: string;
      aiMessages: string;
    };
    moduleUsageTitle: string;
    eventsWord: string;
    langDistTitle: string;
    actionsWord: string;
    activityLogTitle: string;
    colModule: string;
    colAction: string;
    colLanguage: string;
    colTimestamp: string;
    addUserTitle: string;
    namePlaceholder: string;
    emailPlaceholder: string;
    idPlaceholder: string;
    deptPlaceholder: string;
    passwordPlaceholder: string;
    createAccountBtn: string;
    directoryTitle: string;
    addKbTitle: string;
    kbTitlePlaceholder: string;
    kbContactPlaceholder: string;
    kbContentPlaceholder: string;
    saveKbBtn: string;
    kbRecordsTitle: string;
    addLocTitle: string;
    locNamePlaceholder: string;
    locCodePlaceholder: string;
    locBuildingPlaceholder: string;
    locFloorPlaceholder: string;
    saveLocBtn: string;
    registeredLocsTitle: string;
    addNoticeTitle: string;
    noticeHeadlinePlaceholder: string;
    noticeBodyPlaceholder: string;
    publishNoticeBtn: string;
    activeNoticesTitle: string;
    allBookingsTitle: string;
    noBookings: string;
    colStudent: string;
    colTopic: string;
    colStatus: string;
    colSubmitted: string;
  };
  profile: {
    title: string;
    subtitle: string;
    fullNameLabel: string;
    preferredLangLabel: string;
    phoneLabel: string;
    departmentLabel: string;
    studentNumberLabel: string;
    semesterLabel: string;
    officeLabel: string;
    specializationLabel: string;
    bioLabel: string;
    saveBtn: string;
    savingBtn: string;
    savedNotice: string;
    assignedFallback: string;
  };
  common: {
    searchPlaceholder: string;
    save: string;
    cancel: string;
    delete: string;
    add: string;
    loading: string;
    loadingWorkspace: string;
    signOut: string;
    notifications: string;
    noNotifications: string;
    markAllRead: string;
    copy: string;
    copied: string;
    languageLabel: string;
  };
  interactive: {
    quickSearchBtn: string;
    quickSearchPlaceholder: string;
    quickSearchHint: string;
    askAiPromptPrefix: string;
    askAiAbout: string;
    noResults: string;
    sectionPages: string;
    sectionAssignments: string;
    sectionAnnouncements: string;
    sectionActions: string;
    toggleThemeAction: string;
    timerTitle: string;
    timerFocus: string;
    timerBreak: string;
    timerStart: string;
    timerPause: string;
    timerReset: string;
    timerSelectTask: string;
    timerDoneMessage: string;
    savedTab: string;
    saveBookmark: string;
    removeBookmark: string;
    savedToast: string;
    removedToast: string;
    copiedToast: string;
    resetFilters: string;
    showingRecords: string;
    closeModal: string;
    openDetails: string;
    viewList: string;
    viewBoard: string;
    moveToPending: string;
    moveToDone: string;
    clickBarHint: string;
    scheduledOnDay: string;
    noClassesDay: string;
    studyPlanBtn: string;
    openNavigator: string;
    nextClassLabel: string;
  };
  announcementsPage: {
    title: string;
    subtitleStaff: string;
    subtitleStudent: string;
    newBtn: string;
    editTitle: string;
    publishTitle: string;
    headlineLabel: string;
    headlinePlaceholder: string;
    bodyLabel: string;
    bodyPlaceholder: string;
    categoryLabel: string;
    languageLabel: string;
    priorityLabel: string;
    pinLabel: string;
    publishBtn: string;
    saveBtn: string;
    publishingBtn: string;
    allLanguages: string;
    filterAll: string;
    filterUrgent: string;
    filterPinned: string;
    searchPlaceholder: string;
    statTotal: string;
    statPinned: string;
    statUrgent: string;
    statMine: string;
    pinnedBadge: string;
    pinAction: string;
    unpinAction: string;
    editAction: string;
    deleteAction: string;
    emptyTitle: string;
    emptyDesc: string;
    publishedToast: string;
    updatedToast: string;
    deletedToast: string;
    pinnedToast: string;
    unpinnedToast: string;
    postedBy: string;
    manageBtn: string;
    viewAllBtn: string;
    audienceLabel: string;
    audienceEveryone: string;
    audienceStudent: string;
    audienceLecturer: string;
    audienceAllFilter: string;
  };
  expo: {
    openTourBtn: string;
    modalTitle: string;
    modalSubtitle: string;
    openFeatureBtn: string;
    closeBtn: string;
    stackTitle: string;
    steps: {
      trilingualTitle: string;
      trilingualDesc: string;
      aiTutorTitle: string;
      aiTutorDesc: string;
      pdfIntelTitle: string;
      pdfIntelDesc: string;
      timetableTitle: string;
      timetableDesc: string;
      announcementsTitle: string;
      announcementsDesc: string;
      navigatorTitle: string;
      navigatorDesc: string;
    };
  };
}

export const TRANSLATIONS: Record<AppLanguage, TranslationBundle> = {
  en: {
    brandName: 'UNIQORA',
    tagline: 'University of Vavuniya AI Campus Assistant',
    theme: {
      light: 'Light',
      dark: 'Dark',
      switchToLight: 'Switch to high-contrast light theme',
      switchToDark: 'Switch to high-contrast dark theme',
    },
    nav: {
      dashboard: 'Dashboard',
      aiAssistant: 'AI Academic Tutor',
      docIntel: 'Document Intelligence',
      assignments: 'Assignments',
      timetable: 'Timetable & Exams',
      campusInfo: 'Campus Info Centre',
      announcements: 'Announcements',
      consultations: 'Consultations',
      navigator: 'Campus Navigator',
      lecturerHub: 'Lecturer Console',
      adminPanel: 'Admin Console',
      profile: 'Profile',
    },
    days: {
      Sunday: 'Sunday',
      Monday: 'Monday',
      Tuesday: 'Tuesday',
      Wednesday: 'Wednesday',
      Thursday: 'Thursday',
      Friday: 'Friday',
      Saturday: 'Saturday',
      monToFri: 'Mon – Fri',
    },
    priorities: {
      Critical: 'Critical',
      High: 'High',
      Medium: 'Medium',
      Low: 'Low',
      Done: 'Done',
    },
    statuses: {
      pending: 'Pending',
      completed: 'Completed',
      accepted: 'Accepted',
      rejected: 'Rejected',
      cancelled: 'Cancelled',
      normal: 'Normal',
      urgent: 'Urgent',
      open: 'Open',
      booked: 'Booked',
      reserved: 'Reserved',
    },
    roles: {
      student: 'Student',
      lecturer: 'Lecturer',
      admin: 'Admin',
    },
    auth: {
      heroSummary:
        'A trilingual (Tamil, Sinhala, English) AI campus assistant for University of Vavuniya students at Pampaimadu — unifying timetables, smart assignments, PDF study tools, consultations, and campus navigation.',
      featureTutorTitle: 'AI Academic Tutor',
      featureTutorDesc:
        'Grounded in University of Vavuniya info with 3-language explanations.',
      featurePdfTitle: 'PDF Intelligence',
      featurePdfDesc:
        'Summaries, MCQs, Q&A, and translations from lecture notes.',
      featureNavTitle: 'Pampaimadu Map',
      featureNavDesc:
        'Explore faculties, library, labs, and walking routes at UoV.',
      signInTitle: 'Sign in to UNIQORA',
      signInSubtitle:
        'University of Vavuniya portal — select your role and sign in.',
      registerTitle: 'Create Student Account',
      registerSubtitle:
        'Register as a University of Vavuniya student to access your academic workspace.',
      forgotTitle: 'Reset Password',
      forgotSubtitle:
        'Enter your registered email to receive a password reset verification code.',
      emailLabel: 'University Email',
      passwordLabel: 'Password',
      fullNameLabel: 'Full Name',
      studentNumberLabel: 'Student Registration ID',
      departmentLabel: 'Academic Department',
      signInBtn: 'Sign In',
      registerBtn: 'Create Student Account',
      googleBtn: 'Continue with Google',
      orDivider: 'or',
      demoHeading: 'Instant Demo Workspaces',
      demoTag: 'Demo Data',
      demoStudent: 'Student Demo',
      demoLecturer: 'Lecturer Demo',
      demoAdmin: 'Admin Demo',
      forgotLink: 'Forgot password?',
      backToSignIn: 'Back to Sign In',
      resetCodeLabel: 'Reset Verification Code',
      resetCodePlaceholder: '6-character code',
      newPasswordLabel: 'New Password',
      minCharsHint: 'Minimum 6 characters',
      sendCodeBtn: 'Send Verification Code',
      updatePasswordBtn: 'Update Password',
      verificationCodePrefix: 'Verification code:',
      departments: [
        'Bio-Science (Applied Sciences)',
        'Physical Science (Applied Sciences)',
        'Business Economics (Business Studies)',
        'Finance & Accountancy (Business Studies)',
        'Management & Entrepreneurship (Business Studies)',
        'ICT (Technological Studies)',
        'English Language Teaching (DELT)',
      ],
    },
    dashboard: {
      welcomeBack: 'Welcome back',
      criticalSummaryPrefix: 'You have',
      criticalSummaryMid: 'critical assignment deadline(s) approaching and',
      criticalSummarySuffix: 'scheduled class(es) today.',
      onTrackSummaryPrefix: 'Your academic schedule is on track with',
      onTrackSummaryMid: 'pending task(s) and',
      onTrackSummarySuffix: 'upcoming exam(s).',
      todaySchedule: "Today's Timetable",
      urgentAssignments: 'Priority Assignments',
      upcomingExams: 'Upcoming Examinations',
      announcements: 'University Announcements',
      academicProgress: 'Academic Progress & Workload',
      recentActivity: 'Recent Activity',
      quickAccess: 'Quick Access',
      openAiTutor: 'Ask AI Academic Tutor',
      noClassesToday:
        'No lectures scheduled for today — great time to review notes or book a consultation.',
      noAssignmentsYet: 'No assignments logged yet.',
      completionRate: 'Completion Rate',
      activeCourses: 'Enrolled Courses',
      pendingTasks: 'Pending Tasks',
      gpaLabel: 'Cumulative GPA',
      portalRole: 'Portal Role',
      semesterLabel: 'Semester',
      creditsWord: 'credits',
      sessionsTodayWord: 'session(s) today',
      criticalHighSummary: '{critical} critical · {high} high priority',
      deliveredWord: 'delivered',
      ofWord: 'of',
      viewAll: 'View all',
      weeklyGrid: 'Weekly grid',
      infoCentre: 'Info Centre',
      urgentNotice: 'Urgent Notice',
      weeklyActivityLabel: 'Weekly Academic Activity (hrs)',
      completedLabel: 'Completed',
      dueToday: 'Due today',
      daysOverdue: 'd overdue',
      daysRemaining: 'd remaining',
      tbd: 'TBD',
      shortcutBook: 'Book Consultation',
      shortcutNav: 'Campus Navigator',
      shortcutChat: 'Multilingual AI Chat',
      shortcutDoc: 'Analyze Lecture PDF',
    },
    assignments: {
      title: 'Smart Assignment Management',
      subtitle:
        'Automatically prioritized by deadline proximity and completion status.',
      addBtn: 'Add Assignment',
      closeFormBtn: 'Close Form',
      criticalCard: 'Critical (≤ 1 day)',
      highCard: 'High (2–3 days)',
      mediumCard: 'Medium (4–7 days)',
      completedCard: 'Completed',
      createTitle: 'Create New Assignment',
      titleLabel: 'Assignment Title',
      titlePlaceholder: 'e.g., Distributed Snapshot Algorithm Implementation',
      courseLabel: 'Course Code',
      dueDateLabel: 'Deadline Date',
      effortLabel: 'Estimated Effort (hrs)',
      reminderLabel: 'Enable deadline reminder',
      notesLabel: 'Deliverable Notes',
      notesPlaceholder: 'Key requirements, submission portal, or rubric notes...',
      saveBtn: 'Save Assignment',
      savingBtn: 'Saving...',
      filterAll: 'All',
      filterPending: 'Pending',
      filterUrgent: 'Urgent',
      filterCompleted: 'Completed',
      searchPlaceholder: 'Filter by title or course...',
      emptyTitle: 'No matching assignments found',
      emptyDesc:
        'Adjust your filter or add a new assignment deadline to begin tracking.',
      duePrefix: 'Due',
      estSuffix: 'h est.',
      daysLeftSuffix: 'd left',
      daysOverdueSuffix: 'd overdue',
      dueToday: 'Due today',
      reminderOn: 'Reminder enabled',
      reminderMuted: 'Reminder muted',
    },
    timetable: {
      title: 'Smart Timetable & Examinations',
      subtitle:
        'Daily lectures, labs, hall assignments, lecturers, and upcoming exam schedule.',
      weeklyTab: 'Weekly Grid',
      dailyTab: 'Daily View',
      examsTab: 'Exams',
      addScheduleBtn: 'Add Schedule',
      formTitle: 'Add Timetable or Examination Slot',
      courseCodePlaceholder: 'Course Code (e.g. CS304)',
      courseTitlePlaceholder: 'Course / Exam Title',
      lecturerPlaceholder: 'Lecturer Name',
      hallCodePlaceholder: 'Hall Code',
      hallNamePlaceholder: 'Hall Name',
      saveEntryBtn: 'Save Schedule Entry',
      noSessions: 'No sessions',
      scheduleSuffix: 'Schedule',
      noLecturesOnDay: 'No lectures or labs scheduled on this day.',
      examsHeading: 'Upcoming Examination Timetable',
      noExams: 'No upcoming examinations published yet.',
      colCourse: 'Course',
      colExam: 'Examination',
      colDate: 'Date',
      colTime: 'Time',
      colHall: 'Hall',
      colLecturer: 'Invigilator / Lecturer',
      registeredCourses: 'Registered Courses',
      creditsWord: 'credits',
      editFormTitle: 'Edit Timetable or Examination Slot',
      updateEntryBtn: 'Update Schedule Entry',
      semesterPlaceholder: 'Semester (e.g. Semester 5)',
      quickCourseLabel: 'Quick-fill from course (optional)',
      editAction: 'Edit',
      deleteAction: 'Delete',
      addedToast: 'Timetable entry added.',
      updatedToast: 'Timetable entry updated.',
      deletedToast: 'Timetable entry removed.',
      manageTimetableBtn: 'Add / Manage Timetable',
      exportIcsBtn: 'Export .ics',
      printBtn: 'Print',
      exportedToast: 'Timetable exported as calendar (.ics) file.',
      conflictWarning: 'Schedule clash detected',
      formClashWarning: 'Warning: overlaps with another session on the same day',
      sessionTypes: {
        Lecture: 'Lecture',
        Lab: 'Lab',
        Tutorial: 'Tutorial',
        Exam: 'Exam',
      },
    },
    campusInfo: {
      kicker: 'Official University Directory & Knowledge Centre',
      title: 'Campus Information Centre',
      subtitle:
        'Search verified academic policies, examination guidelines, department offices, student services, campus facilities, and emergency contacts across English, Tamil, and Sinhala.',
      searchPlaceholder:
        'Search academic rules, library hours, contacts, exams...',
      allLanguages: 'All Languages',
      emptyTitle: 'No matching campus records found',
      emptyDesc:
        'Try clearing the language filter or searching with another keyword.',
      urgentNotice: 'Urgent University Notice',
      standardNotice: 'University Noticeboard',
      categories: {
        All: 'All',
        Academic: 'Academic',
        Announcements: 'Announcements',
        Announcement: 'Announcements',
        Examinations: 'Examinations',
        Examination: 'Examinations',
        Departments: 'Departments',
        Department: 'Departments',
        'Student Services': 'Student Services',
        Facilities: 'Facilities',
        Contacts: 'Contacts',
      },
    },
    aiTutor: {
      newConversation: 'New Conversation',
      historyTitle: 'Conversation History',
      loadingThreads: 'Loading threads...',
      emptyThreads:
        'No saved chats yet. Start by asking an academic or campus question.',
      title: 'UNIQORA AI Academic Tutor',
      subtitle:
        'University of Vavuniya assistant · Tamil, Sinhala & English',
      emptyStateTitle: 'Ask anything about your courses or University of Vavuniya',
      emptyStateDesc:
        'Request simple concept breakdowns in Tamil, Sinhala, or English, or check University of Vavuniya faculties, library contacts, and campus offices from the knowledge base.',
      thinking: 'Thinking and checking University of Vavuniya knowledge base...',
      defaultSource: 'UNIQORA AI Tutor',
      inputPlaceholder:
        'Ask an academic concept or University of Vavuniya question...',
      sendBtn: 'Send',
    },
    docIntel: {
      title: 'AI Document Intelligence',
      subtitle:
        'Upload PDF lecture notes to extract text, summarize, generate MCQs & short answers, and translate into Tamil or Sinhala.',
      uploadBtn: 'Upload PDF / Notes',
      extractingBtn: 'Extracting...',
      pasteBtn: 'Paste Lecture Text',
      closePasteBtn: 'Close Text Input',
      pasteTitle: 'Import Lecture Notes Text',
      pasteTitlePlaceholder:
        'Document title (e.g., Week 6 Distributed Consensus Notes)',
      pasteBodyPlaceholder:
        'Paste lecture slide text, textbook excerpts, or study notes here...',
      extractSaveBtn: 'Extract & Save',
      uploadedHeading: 'Uploaded Lecture Documents',
      loadingDocs: 'Loading documents...',
      emptyTitle: 'No lecture files uploaded yet',
      emptyDesc:
        'Upload a PDF or paste lecture notes to unlock AI summaries, practice quizzes, and Tamil/Sinhala translations.',
      wordsExtracted: 'words extracted',
      sourcePreview: 'Extracted Source Preview',
      selectTitle: 'Select or Upload a Document',
      selectDesc:
        'All summaries, questions, quizzes, and translations are grounded exclusively in your uploaded lecture material.',
      analyzePrefix: 'Analyze',
      analyzeSubtitle: 'Choose output language and an AI study tool',
      toolSummary: 'Summarize Notes',
      toolSummarizing: 'Summarizing...',
      toolMcq: 'Generate MCQs',
      toolGenerating: 'Generating...',
      toolShortAnswer: 'Short-Answer Qs',
      toolExplain: 'Explain Hard Topics',
      toolExplaining: 'Explaining...',
      toolTranslateTa: 'Translate → தமிழ்',
      toolTranslateSi: 'Translate → සිංහල',
      toolTranslating: 'Translating...',
      qaPlaceholder: 'Ask a specific question about this uploaded document...',
      askBtn: 'Ask Document',
      answeringBtn: 'Answering...',
      emptyAnalysisHint:
        'Click any study tool above (Summarize, Generate MCQs, Short Answers, or Translate) to analyze',
      modelAnswer: 'Model Answer:',
    },
    consultations: {
      title: 'Lecturer Consultation Booking',
      subtitle:
        'Browse faculty office hours, request 1-on-1 academic consultations, and track approval status.',
      allLecturers: 'All Lecturers',
      requestTitlePrefix: 'Request Consultation with',
      closeBtn: 'Close',
      topicLabel: 'Consultation Topic / Course',
      topicPlaceholder: 'e.g., CS304 Final Project Methodology Review',
      notesLabel: 'Questions or Context (optional)',
      notesPlaceholder: 'Briefly describe what you would like to discuss...',
      confirmBtn: 'Confirm Request',
      submittingBtn: 'Submitting...',
      submittedSuccess: 'Consultation request submitted to lecturer.',
      availableSlotsHeading: 'Available Lecturer Consultation Slots',
      noSlots: 'No consultation slots published for this filter yet.',
      requestBtn: 'Request Appointment',
      yourAppointments: 'Your Appointments',
      noBookings:
        'You have not requested any consultations yet. Select an available slot to book an appointment.',
      lecturerNotePrefix: 'Lecturer note:',
      cancelPending: 'Cancel Pending Request',
      modeInPerson: 'In-Person',
      modeOnline: 'Online',
    },
    navigator: {
      title: 'Interactive Campus Navigator',
      subtitle:
        'Search lecture halls, labs, library wings, and offices with walking directions between campus buildings.',
      googleMapsBtn: 'Google Maps View',
      blueprintBtn: 'Campus Blueprint',
      originLabel: 'Starting Building / Hall',
      destLabel: 'Destination',
      walkingRoute: 'Walking Route',
      selectTwoHint: 'Select two distinct locations to compute route',
      searchPlaceholder: 'Search halls, labs, offices...',
      loadingLocations: 'Loading locations...',
      noLocations: 'No campus locations match your search.',
      blueprintTitle: 'Interactive Campus Blueprint Map',
      configuredCoords: 'Configured University Coordinates',
      blueprintHint: 'Click any building pin to inspect floor & hours',
      mapsKeyHint:
        'Configure VITE_GOOGLE_MAPS_API_KEY to switch to live map tiles',
      hoursLabel: 'Hours:',
      capacityLabel: 'Capacity:',
      seatsWord: 'seats',
      navigateHere: 'Navigate Here',
      categories: {
        All: 'All',
        'Lecture Hall': 'Lecture Hall',
        Library: 'Library',
        Laboratory: 'Laboratory',
        'Admin Office': 'Admin Office',
        'Student Hub': 'Student Hub',
      },
    },
    lecturer: {
      title: 'Lecturer Console',
      subtitle:
        'Review student consultation requests, manage office-hour schedules, and publish course announcements.',
      pendingRequests: 'Pending Requests',
      totalAppointments: 'Total Appointments',
      publishedSlots: 'Published Slots',
      requestsHeading: 'Student Consultation Requests',
      loadingRequests: 'Loading requests...',
      noRequests: 'No student consultation requests yet.',
      notePlaceholder: 'Optional note or meeting link for student...',
      acceptBtn: 'Accept',
      rejectBtn: 'Reject',
      createSlotTitle: 'Create Consultation Slot',
      locationPlaceholder: 'Office room or online meeting link',
      publishSlotBtn: 'Publish Consultation Slot',
      slotPublishedMsg: 'Consultation slot published for students.',
      publishNoticeTitle: 'Publish Announcement',
      headlinePlaceholder: 'Announcement headline',
      noticeBodyPlaceholder: 'Write clear instructions for students...',
      publishNoticeBtn: 'Publish Notice',
      totalWord: 'total',
      noticePublishedMsg: 'Announcement published to university feed.',
      appointmentUpdatedPrefix: 'Appointment',
    },
    admin: {
      title: 'Administrator Operations Console',
      subtitle:
        'Manage students, lecturers, timetables, lecture halls, AI knowledge base records, and platform usage analytics.',
      tabs: {
        analytics: 'Analytics & Reports',
        users: 'Students & Lecturers',
        knowledge: 'Campus Info & AI KB',
        locations: 'Halls & Locations',
        announcements: 'Announcements',
        consultations: 'Consultations',
      },
      kpis: {
        students: 'Students',
        lecturers: 'Lecturers',
        assignments: 'Assignments',
        timetableSlots: 'Timetable Slots',
        docsAnalyzed: 'Docs Analyzed',
        aiMessages: 'AI Messages',
      },
      moduleUsageTitle: 'Platform Module Usage Activity',
      eventsWord: 'events',
      langDistTitle: 'Language Distribution',
      actionsWord: 'actions',
      activityLogTitle: 'Recent Activity Log',
      colModule: 'Module',
      colAction: 'Action',
      colLanguage: 'Language',
      colTimestamp: 'Timestamp',
      addUserTitle: 'Add Student or Lecturer',
      namePlaceholder: 'Full Name',
      emailPlaceholder: 'University Email',
      idPlaceholder: 'ID / Staff Code',
      deptPlaceholder: 'Department',
      passwordPlaceholder: 'Initial Password',
      createAccountBtn: 'Create Account',
      directoryTitle: 'University Directory',
      addKbTitle: 'Add Campus Info & AI Knowledge Base Entry',
      kbTitlePlaceholder: 'Entry title',
      kbContactPlaceholder: 'Official email / extension (optional)',
      kbContentPlaceholder:
        'Verified policy or university detail used by Campus Info & Gemini AI...',
      saveKbBtn: 'Save to Knowledge Base',
      kbRecordsTitle: 'Knowledge Base Records',
      addLocTitle: 'Add Lecture Hall / Building',
      locNamePlaceholder: 'Hall or Facility Name',
      locCodePlaceholder: 'Code (e.g. LH-C3)',
      locBuildingPlaceholder: 'Building Name',
      locFloorPlaceholder: 'Floor',
      saveLocBtn: 'Save Campus Location',
      registeredLocsTitle: 'Registered Campus Halls & Buildings',
      addNoticeTitle: 'Publish Official Announcement',
      noticeHeadlinePlaceholder: 'Headline',
      noticeBodyPlaceholder: 'Announcement body...',
      publishNoticeBtn: 'Publish Notice',
      activeNoticesTitle: 'Active Announcements',
      allBookingsTitle: 'Campus-Wide Consultation Bookings',
      noBookings: 'No consultation bookings recorded.',
      colStudent: 'Student',
      colTopic: 'Topic',
      colStatus: 'Status',
      colSubmitted: 'Submitted',
    },
    profile: {
      title: 'Profile & Account Settings',
      subtitle:
        'Update your university profile, preferred AI language, and academic contact details.',
      fullNameLabel: 'Full Name',
      preferredLangLabel: 'Preferred Interface & AI Language',
      phoneLabel: 'Phone Number',
      departmentLabel: 'Department',
      studentNumberLabel: 'Student Registration Number',
      semesterLabel: 'Current Semester',
      officeLabel: 'Office Location',
      specializationLabel: 'Research Specialization',
      bioLabel: 'Academic Bio',
      saveBtn: 'Save Profile',
      savingBtn: 'Saving...',
      savedNotice: 'Profile preferences saved.',
      assignedFallback: 'Assigned',
    },
    common: {
      searchPlaceholder: 'Search courses, policies, offices...',
      save: 'Save Changes',
      cancel: 'Cancel',
      delete: 'Delete',
      add: 'Add',
      loading: 'Loading...',
      loadingWorkspace: 'Loading UNIQORA workspace...',
      signOut: 'Sign Out',
      notifications: 'Notifications',
      noNotifications: 'No notifications yet.',
      markAllRead: 'Mark all read',
      copy: 'Copy',
      copied: 'Copied',
      languageLabel: 'Language',
    },
    interactive: {
      quickSearchBtn: 'Quick Search',
      quickSearchPlaceholder: 'Jump to page, search tasks, or ask AI...',
      quickSearchHint: 'Use ↑↓ to navigate, Enter to select, Esc to close',
      askAiPromptPrefix: 'Ask UNIQORA AI:',
      askAiAbout: 'Ask AI about this',
      noResults: 'No matching pages or items found.',
      sectionPages: 'Pages',
      sectionAssignments: 'Assignments',
      sectionAnnouncements: 'Announcements',
      sectionActions: 'Quick Actions',
      toggleThemeAction: 'Switch Light / Dark Theme',
      timerTitle: 'Focus Study Timer',
      timerFocus: 'Focus 25m',
      timerBreak: 'Break 5m',
      timerStart: 'Start',
      timerPause: 'Pause',
      timerReset: 'Reset',
      timerSelectTask: 'Optional task to focus on',
      timerDoneMessage: 'Session complete! Great work.',
      savedTab: 'Saved',
      saveBookmark: 'Save',
      removeBookmark: 'Saved',
      savedToast: 'Saved to your bookmarks',
      removedToast: 'Removed from bookmarks',
      copiedToast: 'Copied to clipboard',
      resetFilters: 'Reset filters',
      showingRecords: 'Showing',
      closeModal: 'Close',
      openDetails: 'Details',
      viewList: 'List',
      viewBoard: 'Board',
      moveToPending: 'Mark Pending',
      moveToDone: 'Complete',
      clickBarHint: 'Click any day bar to preview classes',
      scheduledOnDay: 'Scheduled on',
      noClassesDay: 'No regular classes scheduled.',
      studyPlanBtn: 'Ask AI Study Plan',
      openNavigator: 'Find on Map',
      nextClassLabel: 'Next class',
    },
    announcementsPage: {
      title: 'University Announcements',
      subtitleStaff:
        'Publish, pin, edit, and manage official notices for University of Vavuniya students and staff.',
      subtitleStudent:
        'Stay up to date with official notices from University of Vavuniya lecturers and administration.',
      newBtn: 'New Announcement',
      editTitle: 'Edit Announcement',
      publishTitle: 'Publish New Announcement',
      headlineLabel: 'Headline',
      headlinePlaceholder: 'e.g., Mid-Semester ICT Practical Rescheduled',
      bodyLabel: 'Announcement Details',
      bodyPlaceholder: 'Write clear instructions, dates, halls, or links...',
      categoryLabel: 'Category',
      languageLabel: 'Language',
      priorityLabel: 'Priority',
      pinLabel: 'Pin to top',
      publishBtn: 'Publish & Notify All',
      saveBtn: 'Save Changes',
      publishingBtn: 'Saving...',
      allLanguages: 'All Languages',
      filterAll: 'All',
      filterUrgent: 'Urgent',
      filterPinned: 'Pinned',
      searchPlaceholder: 'Search announcements, authors, or topics...',
      statTotal: 'Total Notices',
      statPinned: 'Pinned',
      statUrgent: 'Urgent',
      statMine: 'Published by You',
      pinnedBadge: 'Pinned',
      pinAction: 'Pin',
      unpinAction: 'Unpin',
      editAction: 'Edit',
      deleteAction: 'Delete',
      emptyTitle: 'No announcements match your filters',
      emptyDesc: 'Try switching languages or resetting filters to view all notices.',
      publishedToast: 'Announcement published and users notified.',
      updatedToast: 'Announcement updated.',
      deletedToast: 'Announcement deleted.',
      pinnedToast: 'Announcement pinned to top.',
      unpinnedToast: 'Announcement unpinned.',
      postedBy: 'Posted by',
      manageBtn: 'Post / Manage',
      viewAllBtn: 'View All',
      audienceLabel: 'Publish To',
      audienceEveryone: 'Everyone',
      audienceStudent: 'Students',
      audienceLecturer: 'Lecturers',
      audienceAllFilter: 'All Audiences',
    },
    expo: {
      openTourBtn: 'Expo Guide',
      modalTitle: 'UNIQORA · ICT Expo Interactive Showcase',
      modalSubtitle:
        'Explore the key innovations built for University of Vavuniya students, lecturers, and administrators.',
      openFeatureBtn: 'Open Live Feature',
      closeBtn: 'Close Guide',
      stackTitle:
        'Built with React, TypeScript, Express, PostgreSQL, Gemini AI & Google Maps',
      steps: {
        trilingualTitle: 'Trilingual Portal (EN / தமிழ் / සිංහල)',
        trilingualDesc:
          'Switch the entire workspace, announcements, and AI responses instantly across English, Tamil, and Sinhala.',
        aiTutorTitle: 'Grounded AI Academic Tutor',
        aiTutorDesc:
          'Streaming AI tutoring grounded in real University of Vavuniya courses, timetables, notices, and campus guides.',
        pdfIntelTitle: 'PDF Document Intelligence',
        pdfIntelDesc:
          'Upload lecture notes to generate summaries, MCQs, Q&A explanations, and trilingual translations in seconds.',
        timetableTitle: 'Smart Color-Coded Timetable',
        timetableDesc:
          'Lecture, lab, tutorial, and exam color coding with live clash detection, one-click .ics calendar export, and print view.',
        announcementsTitle: 'Targeted Campus Announcements',
        announcementsDesc:
          'Role-gated publishing by lecturers and admins targeted directly to Students, Lecturers, or Everyone.',
        navigatorTitle: 'Pampaimadu Campus Navigator',
        navigatorDesc:
          'Interactive campus map showing lecture halls, laboratories, library, walking distances, and time estimates.',
      },
    },
  },
  ta: {
    brandName: 'UNIQORA',
    tagline: 'வவுனியா பல்கலைக்கழக AI வளாக உதவியாளர்',
    theme: {
      light: 'ஒளி',
      dark: 'இருள்',
      switchToLight: 'உயர்-மாறுபாடு ஒளி நிறத்திற்கு மாறவும்',
      switchToDark: 'உயர்-மாறுபாடு இருள் நிறத்திற்கு மாறவும்',
    },
    nav: {
      dashboard: 'முகப்புப் பலகை',
      aiAssistant: 'AI கல்வி உதவியாளர்',
      docIntel: 'ஆவண நுண்ணறிவு',
      assignments: 'ஒப்படைகள்',
      timetable: 'கால அட்டவணை & தேர்வுகள்',
      campusInfo: 'வளாகத் தகவல் மையம்',
      announcements: 'அறிவிப்புகள்',
      consultations: 'விரிவுரையாளர் சந்திப்பு',
      navigator: 'வளாக வழிகாட்டி',
      lecturerHub: 'விரிவுரையாளர் பிரிவு',
      adminPanel: 'நிர்வாகப் பிரிவு',
      profile: 'சுயவிவரம்',
    },
    days: {
      Sunday: 'ஞாயிறு',
      Monday: 'திங்கள்',
      Tuesday: 'செவ்வாய்',
      Wednesday: 'புதன்',
      Thursday: 'வியாழன்',
      Friday: 'வெள்ளி',
      Saturday: 'சனி',
      monToFri: 'திங்கள் – வெள்ளி',
    },
    priorities: {
      Critical: 'அவசரம்',
      High: 'உயர்',
      Medium: 'நடுத்தர',
      Low: 'குறைந்த',
      Done: 'முடிந்தது',
    },
    statuses: {
      pending: 'நிலுவையில்',
      completed: 'நிறைவடைந்தது',
      accepted: 'ஏற்கப்பட்டது',
      rejected: 'நிராகரிக்கப்பட்டது',
      cancelled: 'ரத்து செய்யப்பட்டது',
      normal: 'சாதாரண',
      urgent: 'அவசர',
      open: 'திறந்துள்ளது',
      booked: 'முன்பதிவு செய்யப்பட்டது',
      reserved: 'ஒதுக்கப்பட்டது',
    },
    roles: {
      student: 'மாணவர்',
      lecturer: 'விரிவுரையாளர்',
      admin: 'நிர்வாகி',
    },
    auth: {
      heroSummary:
        'வவுனியா பல்கலைக்கழக (பம்பைமடு) மாணவர்களுக்கான தமிழ், சிங்களம் மற்றும் ஆங்கில AI வளாக உதவியாளர் — கால அட்டவணை, ஒப்படைகள், PDF பகுப்பாய்வு, சந்திப்புகள் மற்றும் வளாக வழிகாட்டி ஒரே இடத்தில்.',
      featureTutorTitle: 'AI கல்வி வழிகாட்டி',
      featureTutorDesc:
        'வவுனியா பல்கலைக்கழக தகவல்கள் மற்றும் 3-மொழி விளக்கங்கள்.',
      featurePdfTitle: 'PDF ஆவண நுண்ணறிவு',
      featurePdfDesc:
        'விரிவுரை குறிப்புகளிலிருந்து சுருக்கங்கள், MCQ மற்றும் மொழிபெயர்ப்புகள்.',
      featureNavTitle: 'பம்பைமடு வரைபடம்',
      featureNavDesc:
        'பீடங்கள், நூலகம், ஆய்வகங்கள் மற்றும் நடைபாதை வழிகாட்டல்.',
      signInTitle: 'UNIQORA-இல் உள்நுழையவும்',
      signInSubtitle:
        'வவுனியா பல்கலைக்கழக இணையவழி — உங்கள் பங்கைத் தேர்ந்தெடுத்து உள்நுழையவும்.',
      registerTitle: 'மாணவர் கணக்கை உருவாக்கவும்',
      registerSubtitle:
        'உங்கள் கல்விப் பணியிடத்தைப் பெற வவுனியா பல்கலைக்கழக மாணவராகப் பதிவு செய்யவும்.',
      forgotTitle: 'கடவுச்சொல்லை மீட்டமைக்கவும்',
      forgotSubtitle:
        'கடவுச்சொல் மீட்டமைப்புக் குறியீட்டைப் பெற உங்கள் மின்னஞ்சலை உள்ளிடவும்.',
      emailLabel: 'பல்கலைக்கழக மின்னஞ்சல்',
      passwordLabel: 'கடவுச்சொல்',
      fullNameLabel: 'முழுப் பெயர்',
      studentNumberLabel: 'மாணவர் பதிவு எண்',
      departmentLabel: 'கல்வித் துறை',
      signInBtn: 'உள்நுழையவும்',
      registerBtn: 'மாணவர் கணக்கை உருவாக்கவும்',
      googleBtn: 'Google உடன் தொடரவும்',
      orDivider: 'அல்லது',
      demoHeading: 'உடனடி மாதிரி பணியிடங்கள்',
      demoTag: 'மாதிரித் தரவு',
      demoStudent: 'மாணவர் மாதிரி',
      demoLecturer: 'விரிவுரையாளர் மாதிரி',
      demoAdmin: 'நிர்வாகி மாதிரி',
      forgotLink: 'கடவுச்சொல் மறந்ததா?',
      backToSignIn: 'உள்நுழைவுக்குத் திரும்பவும்',
      resetCodeLabel: 'சரிபார்ப்புக் குறியீடு',
      resetCodePlaceholder: '6-எழுத்துக் குறியீடு',
      newPasswordLabel: 'புதிய கடவுச்சொல்',
      minCharsHint: 'குறைந்தது 6 எழுத்துகள்',
      sendCodeBtn: 'சரிபார்ப்புக் குறியீட்டை அனுப்பு',
      updatePasswordBtn: 'கடவுச்சொல்லைப் புதுப்பி',
      verificationCodePrefix: 'சரிபார்ப்புக் குறியீடு:',
      departments: [
        'உயிரியல் அறிவியல் (பயன்பாட்டு அறிவியல் பீடம்)',
        'இயற்பியல் அறிவியல் (பயன்பாட்டு அறிவியல் பீடம்)',
        'வணிகப் பொருளியல் (வணிக ஆய்வுகள் பீடம்)',
        'நிதி & கணக்கியல் (வணிக ஆய்வுகள் பீடம்)',
        'முகாமைத்துவம் & தொழில்முனைவோர் (வணிக ஆய்வுகள் பீடம்)',
        'தகவல் & தொடர்பாடல் தொழில்நுட்பம் (தொழில்நுட்ப பீடம்)',
        'ஆங்கில மொழி கற்பித்தல் (DELT)',
      ],
    },
    dashboard: {
      welcomeBack: 'நல்வரவு',
      criticalSummaryPrefix: 'உங்களுக்கு',
      criticalSummaryMid: 'அவசர ஒப்படை காலக்கெடு நெருங்குகிறது மற்றும் இன்று',
      criticalSummarySuffix: 'வகுப்பு(கள்) உள்ளன.',
      onTrackSummaryPrefix: 'உங்கள் கல்வி அட்டவணை சீராக உள்ளது:',
      onTrackSummaryMid: 'நிலுவைப் பணிகள் மற்றும்',
      onTrackSummarySuffix: 'வரவிருக்கும் தேர்வுகள்.',
      todaySchedule: 'இன்றைய கால அட்டவணை',
      urgentAssignments: 'முக்கிய ஒப்படைகள்',
      upcomingExams: 'வரவிருக்கும் தேர்வுகள்',
      announcements: 'பல்கலைக்கழக அறிவிப்புகள்',
      academicProgress: 'கல்வி முன்னேற்றம் & பணிச்சுமை',
      recentActivity: 'சமீபத்திய செயல்பாடுகள்',
      quickAccess: 'விரைவு அணுகல்',
      openAiTutor: 'AI ஆசிரியரிடம் கேளுங்கள்',
      noClassesToday:
        'இன்று வகுப்புகள் இல்லை — குறிப்புகளைப் படிக்க அல்லது சந்திப்பு முன்பதிவு செய்ய சிறந்த நேரம்.',
      noAssignmentsYet: 'இன்னும் ஒப்படைகள் எதுவும் சேர்க்கப்படவில்லை.',
      completionRate: 'நிறைவு விகிதம்',
      activeCourses: 'பாடநெறிகள்',
      pendingTasks: 'நிலுவையில் உள்ளவை',
      gpaLabel: 'மொத்த GPA',
      portalRole: 'பயனர் பங்கு',
      semesterLabel: 'பருவம்',
      creditsWord: 'புள்ளிகள்',
      sessionsTodayWord: 'இன்றைய வகுப்புகள்',
      criticalHighSummary: '{critical} அவசரம் · {high} உயர் முன்னுரிமை',
      deliveredWord: 'நிறைவு',
      ofWord: '/',
      viewAll: 'அனைத்தையும் பார்',
      weeklyGrid: 'வார அட்டவணை',
      infoCentre: 'தகவல் மையம்',
      urgentNotice: 'அவசர அறிவிப்பு',
      weeklyActivityLabel: 'வாராந்திர கல்விச் செயல்பாடு (மணி)',
      completedLabel: 'நிறைவடைந்தது',
      dueToday: 'இன்று கடைசி நாள்',
      daysOverdue: 'நா. தாமதம்',
      daysRemaining: 'நா. மீதம்',
      tbd: 'அறிவிக்கப்படும்',
      shortcutBook: 'சந்திப்பு முன்பதிவு',
      shortcutNav: 'வளாக வழிகாட்டி',
      shortcutChat: 'பன்மொழி AI அரட்டை',
      shortcutDoc: 'விரிவுரை PDF பகுப்பாய்வு',
    },
    assignments: {
      title: 'நுண்ணறிவு ஒப்படை மேலாண்மை',
      subtitle:
        'காலக்கெடு நெருக்கம் மற்றும் நிறைவு நிலை அடிப்படையில் தானாக முன்னுரிமைப்படுத்தப்படும்.',
      addBtn: 'ஒப்படை சேர்',
      closeFormBtn: 'படிவத்தை மூடு',
      criticalCard: 'அவசரம் (≤ 1 நாள்)',
      highCard: 'உயர் (2–3 நாட்கள்)',
      mediumCard: 'நடுத்தர (4–7 நாட்கள்)',
      completedCard: 'நிறைவடைந்தது',
      createTitle: 'புதிய ஒப்படையை உருவாக்கு',
      titleLabel: 'ஒப்படைத் தலைப்பு',
      titlePlaceholder: 'எ.கா., Distributed Snapshot Algorithm Implementation',
      courseLabel: 'பாடக் குறியீடு',
      dueDateLabel: 'கடைசித் தேதி',
      effortLabel: 'மதிப்பிடப்பட்ட நேரம் (மணி)',
      reminderLabel: 'காலக்கெடு நினைவூட்டலை இயக்கு',
      notesLabel: 'குறிப்புகள்',
      notesPlaceholder: 'முக்கிய தேவைகள் அல்லது சமர்ப்பிப்பு விவரங்கள்...',
      saveBtn: 'ஒப்படையைச் சேமி',
      savingBtn: 'சேமிக்கிறது...',
      filterAll: 'அனைத்தும்',
      filterPending: 'நிலுவை',
      filterUrgent: 'அவசரம்',
      filterCompleted: 'நிறைவு',
      searchPlaceholder: 'தலைப்பு அல்லது பாடத்தால் தேடுங்கள்...',
      emptyTitle: 'பொருத்தமான ஒப்படைகள் எதுவும் இல்லை',
      emptyDesc:
        'வடிப்பானை மாற்றவும் அல்லது கண்காணிக்க புதிய ஒப்படையைச் சேர்க்கவும்.',
      duePrefix: 'கெடு',
      estSuffix: 'மணி மதிப்பீடு',
      daysLeftSuffix: 'நா. மீதம்',
      daysOverdueSuffix: 'நா. தாமதம்',
      dueToday: 'இன்று கடைசி நாள்',
      reminderOn: 'நினைவூட்டல் இயக்கப்பட்டது',
      reminderMuted: 'நினைவூட்டல் நிறுத்தப்பட்டது',
    },
    timetable: {
      title: 'கால அட்டவணை & தேர்வுகள்',
      subtitle:
        'தினசரி விரிவுரைகள், ஆய்வகங்கள், விரிவுரை கூடங்கள் மற்றும் தேர்வு அட்டவணை.',
      weeklyTab: 'வார அட்டவணை',
      dailyTab: 'தினசரி பார்வை',
      examsTab: 'தேர்வுகள்',
      addScheduleBtn: 'அட்டவணை சேர்',
      formTitle: 'புதிய கால அட்டவணை அல்லது தேர்வு சேர்க்கவும்',
      courseCodePlaceholder: 'பாடக் குறியீடு (எ.கா. CS304)',
      courseTitlePlaceholder: 'பாடம் / தேர்வுத் தலைப்பு',
      lecturerPlaceholder: 'விரிவுரையாளர் பெயர்',
      hallCodePlaceholder: 'கூடக் குறியீடு',
      hallNamePlaceholder: 'கூடத்தின் பெயர்',
      saveEntryBtn: 'அட்டவணையைச் சேமி',
      noSessions: 'வகுப்புகள் இல்லை',
      scheduleSuffix: 'அட்டவணை',
      noLecturesOnDay: 'இந்த நாளில் விரிவுரைகள் அல்லது ஆய்வகங்கள் இல்லை.',
      examsHeading: 'வரவிருக்கும் தேர்வு அட்டவணை',
      noExams: 'வரவிருக்கும் தேர்வுகள் எதுவும் இன்னும் வெளியிடப்படவில்லை.',
      colCourse: 'பாடம்',
      colExam: 'தேர்வு',
      colDate: 'தேதி',
      colTime: 'நேரம்',
      colHall: 'கூடம்',
      colLecturer: 'கண்காணிப்பாளர் / விரிவுரையாளர்',
      registeredCourses: 'பதிவுசெய்த பாடநெறிகள்',
      creditsWord: 'புள்ளிகள்',
      editFormTitle: 'கால அட்டவணை அல்லது தேர்வைத் திருத்து',
      updateEntryBtn: 'அட்டவணையைப் புதுப்பி',
      semesterPlaceholder: 'பருவம் (எ.கா. Semester 5)',
      quickCourseLabel: 'பாடநெறியிலிருந்து நிரப்பு (விருப்பத்தேர்வு)',
      editAction: 'திருத்து',
      deleteAction: 'அழி',
      addedToast: 'கால அட்டவணை சேர்க்கப்பட்டது.',
      updatedToast: 'கால அட்டவணை புதுப்பிக்கப்பட்டது.',
      deletedToast: 'கால அட்டவணை நீக்கப்பட்டது.',
      manageTimetableBtn: 'அட்டவணை சேர் / நிர்வகி',
      exportIcsBtn: '.ics ஏற்றுமதி',
      printBtn: 'அச்சிடு',
      exportedToast: 'கால அட்டவணை .ics கோப்பாக பதிவிறக்கப்பட்டது.',
      conflictWarning: 'நேர முரண்பாடு கண்டறியப்பட்டது',
      formClashWarning: 'எச்சரிக்கை: இதே நாளில் மற்றொரு வகுப்புடன் நேரம் மோதுகிறது',
      sessionTypes: {
        Lecture: 'விரிவுரை',
        Lab: 'ஆய்வகம்',
        Tutorial: 'பயிற்சி',
        Exam: 'தேர்வு',
      },
    },
    campusInfo: {
      kicker: 'அதிகாரப்பூர்வ பல்கலைக்கழக தகவல் & அறிவு மையம்',
      title: 'வளாகத் தகவல் மையம்',
      subtitle:
        'சரிபார்க்கப்பட்ட கல்வி விதிகள், தேர்வு வழிகாட்டிகள், துறை அலுவலகங்கள், மாணவர் சேவைகள் மற்றும் அவசர தொடர்புகளைத் தமிழ், ஆங்கிலம், சிங்களத்தில் தேடுங்கள்.',
      searchPlaceholder:
        'கல்வி விதிகள், நூலக நேரம், தொடர்புகள், தேர்வுகளைத் தேடுங்கள்...',
      allLanguages: 'அனைத்து மொழிகளும்',
      emptyTitle: 'பொருத்தமான வளாகத் தகவல்கள் இல்லை',
      emptyDesc:
        'மொழி வடிப்பானை நீக்கவும் அல்லது வேறு சொல்லால் தேடவும்.',
      urgentNotice: 'அவசர பல்கலைக்கழக அறிவிப்பு',
      standardNotice: 'பல்கலைக்கழக அறிவிப்புப் பலகை',
      categories: {
        All: 'அனைத்தும்',
        Academic: 'கல்வி',
        Announcements: 'அறிவிப்புகள்',
        Announcement: 'அறிவிப்புகள்',
        Examinations: 'தேர்வுகள்',
        Examination: 'தேர்வுகள்',
        Departments: 'துறைகள்',
        Department: 'துறைகள்',
        'Student Services': 'மாணவர் சேவைகள்',
        Facilities: 'வசதிகள்',
        Contacts: 'தொடர்புகள்',
      },
    },
    aiTutor: {
      newConversation: 'புதிய உரையாடல்',
      historyTitle: 'உரையாடல் வரலாறு',
      loadingThreads: 'உரையாடல்கள் ஏற்றப்படுகின்றன...',
      emptyThreads:
        'சேமிக்கப்பட்ட உரையாடல்கள் இல்லை. ஒரு கல்வி அல்லது வளாகக் கேள்வியைக் கேட்டுத் தொடங்குங்கள்.',
      title: 'UNIQORA AI கல்வி வழிகாட்டி',
      subtitle:
        'வவுனியா பல்கலைக்கழக உதவியாளர் · தமிழ், சிங்களம் & ஆங்கிலம்',
      emptyStateTitle:
        'உங்கள் பாடப்பிரிவு அல்லது வவுனியா பல்கலைக்கழகம் பற்றி எதையும் கேளுங்கள்',
      emptyStateDesc:
        'தமிழ், சிங்களம் அல்லது ஆங்கிலத்தில் எளிய விளக்கங்களைப் பெறுங்கள்; பீடங்கள், நூலகத் தொடர்பு மற்றும் வளாக அலுவலக விவரங்களைச் சரிபார்க்கவும்.',
      thinking: 'சிந்தித்து வவுனியா பல்கலைக்கழக அறிவுத் தளத்தைச் சரிபார்க்கிறது...',
      defaultSource: 'UNIQORA AI வழிகாட்டி',
      inputPlaceholder:
        'உங்கள் கல்வி அல்லது வவுனியா பல்கலைக்கழகக் கேள்வியைத் தட்டச்சு செய்யவும்...',
      sendBtn: 'அனுப்பு',
    },
    docIntel: {
      title: 'AI ஆவண நுண்ணறிவு',
      subtitle:
        'விரிவுரை PDF குறிப்புகளைப் பதிவேற்றி உரை பிரித்தெடுக்கவும், சுருக்கவும், MCQ & குறு வினாக்கள் உருவாக்கவும் மற்றும் தமிழ்/சிங்களத்தில் மொழிபெயர்க்கவும்.',
      uploadBtn: 'PDF / குறிப்பு பதிவேற்று',
      extractingBtn: 'பிரித்தெடுக்கிறது...',
      pasteBtn: 'உரையை ஒட்டு',
      closePasteBtn: 'உரைப் பெட்டியை மூடு',
      pasteTitle: 'விரிவுரை உரையை இறக்குமதி செய்',
      pasteTitlePlaceholder: 'ஆவணத் தலைப்பு (எ.கா., வாரம் 6 குறிப்புகள்)',
      pasteBodyPlaceholder:
        'விரிவுரை ஸ்லைடு உரை அல்லது பாடக் குறிப்புகளை இங்கே ஒட்டவும்...',
      extractSaveBtn: 'பிரித்தெடுத்துச் சேமி',
      uploadedHeading: 'பதிவேற்றிய விரிவுரை ஆவணங்கள்',
      loadingDocs: 'ஆவணங்கள் ஏற்றப்படுகின்றன...',
      emptyTitle: 'விரிவுரைக் கோப்புகள் எதுவும் பதிவேற்றப்படவில்லை',
      emptyDesc:
        'AI சுருக்கங்கள், வினாடி வினாக்கள் மற்றும் மொழிபெயர்ப்புகளைப் பெற PDF அல்லது குறிப்புகளைப் பதிவேற்றவும்.',
      wordsExtracted: 'சொற்கள் பிரித்தெடுக்கப்பட்டன',
      sourcePreview: 'பிரித்தெடுத்த மூல முன்னோட்டம்',
      selectTitle: 'ஆவணத்தைத் தேர்ந்தெடுக்கவும் அல்லது பதிவேற்றவும்',
      selectDesc:
        'அனைத்து சுருக்கங்களும், வினாக்களும், மொழிபெயர்ப்புகளும் உங்கள் பதிவேற்றிய விரிவுரைப் பாடத்தை மட்டுமே அடிப்படையாகக் கொண்டவை.',
      analyzePrefix: 'பகுப்பாய்வு:',
      analyzeSubtitle: 'வெளியீட்டு மொழி மற்றும் AI ஆய்வுக் கருவியைத் தேர்ந்தெடுக்கவும்',
      toolSummary: 'குறிப்புகளைச் சுருக்கு',
      toolSummarizing: 'சுருக்குகிறது...',
      toolMcq: 'MCQ வினாக்கள் உருவாக்கு',
      toolGenerating: 'உருவாக்குகிறது...',
      toolShortAnswer: 'குறு-விடை வினாக்கள்',
      toolExplain: 'கடின தலைப்புகளை விளக்கு',
      toolExplaining: 'விளக்குகிறது...',
      toolTranslateTa: 'மொழிபெயர் → தமிழ்',
      toolTranslateSi: 'மொழிபெயர் → සිංහල',
      toolTranslating: 'மொழிபெயர்க்கிறது...',
      qaPlaceholder: 'இந்த ஆவணம் தொடர்பாக குறிப்பிட்ட கேள்வியைக் கேளுங்கள்...',
      askBtn: 'ஆவணத்திடம் கேள்',
      answeringBtn: 'பதிலளிக்கிறது...',
      emptyAnalysisHint:
        'பகுப்பாய்வு செய்ய மேலுள்ள எந்த AI கருவியையும் (சுருக்கம், MCQ, குறு விடை அல்லது மொழிபெயர்ப்பு) கிளிக் செய்யவும்:',
      modelAnswer: 'மாதிரி விடை:',
    },
    consultations: {
      title: 'விரிவுரையாளர் சந்திப்பு முன்பதிவு',
      subtitle:
        'விரிவுரையாளர் அலுவலக நேரங்களைப் பார்த்து, 1-க்கு-1 கல்வி சந்திப்புகளை முன்பதிவு செய்யுங்கள்.',
      allLecturers: 'அனைத்து விரிவுரையாளர்களும்',
      requestTitlePrefix: 'சந்திப்புக் கோரிக்கை:',
      closeBtn: 'மூடு',
      topicLabel: 'சந்திப்புத் தலைப்பு / பாடம்',
      topicPlaceholder: 'எ.கா., CS304 இறுதித் திட்ட மதிப்பாய்வு',
      notesLabel: 'கேள்விகள் அல்லது விவரம் (விருப்பம்)',
      notesPlaceholder: 'நீங்கள் விவாதிக்க விரும்புவதைச் சுருக்கமாக எழுதவும்...',
      confirmBtn: 'கோரிக்கையை உறுதிப்படுத்து',
      submittingBtn: 'சமர்ப்பிக்கிறது...',
      submittedSuccess: 'சந்திப்புக் கோரிக்கை விரிவுரையாளருக்கு அனுப்பப்பட்டது.',
      availableSlotsHeading: 'கிடைக்கும் விரிவுரையாளர் நேரங்கள்',
      noSlots: 'இந்த வடிப்பானுக்கு இன்னும் சந்திப்பு நேரங்கள் இல்லை.',
      requestBtn: 'சந்திப்புக் கோரு',
      yourAppointments: 'உங்கள் சந்திப்புகள்',
      noBookings:
        'நீங்கள் இன்னும் சந்திப்புகளை முன்பதிவு செய்யவில்லை. கிடைக்கும் நேரத்தைத் தேர்ந்தெடுக்கவும்.',
      lecturerNotePrefix: 'விரிவுரையாளர் குறிப்பு:',
      cancelPending: 'நிலுவைக் கோரிக்கையை ரத்து செய்',
      modeInPerson: 'நேரில்',
      modeOnline: 'ஆன்லைன்',
    },
    navigator: {
      title: 'ஊடாடும் வளாக வழிகாட்டி',
      subtitle:
        'விரிவுரை கூடங்கள், ஆய்வகங்கள், நூலகம் மற்றும் அலுவலகங்களைத் தேடி வளாக நடைபாதை வழிகாட்டலைப் பெறுங்கள்.',
      googleMapsBtn: 'Google Maps காட்சி',
      blueprintBtn: 'வளாக வரைபடம்',
      originLabel: 'தொடக்கக் கட்டிடம் / கூடம்',
      destLabel: 'சேருமிடம்',
      walkingRoute: 'நடைபாதை வழி',
      selectTwoHint: 'வழியைக் கணக்கிட இரு வேறு இடங்களைத் தேர்ந்தெடுக்கவும்',
      searchPlaceholder: 'கூடங்கள், ஆய்வகங்கள், அலுவலகங்களைத் தேடுங்கள்...',
      loadingLocations: 'இடங்கள் ஏற்றப்படுகின்றன...',
      noLocations: 'உங்கள் தேடலுக்குப் பொருந்தும் வளாக இடங்கள் இல்லை.',
      blueprintTitle: 'ஊடாடும் வளாக வரைபடம்',
      configuredCoords: 'கட்டமைக்கப்பட்ட பல்கலைக்கழக ஆயத்தொலைவுகள்',
      blueprintHint: 'தளம் மற்றும் நேரத்தைப் பார்க்க எந்தக் கட்டிடத்தையும் கிளிக் செய்யவும்',
      mapsKeyHint:
        'நேரடி வரைபடத்திற்கு VITE_GOOGLE_MAPS_API_KEY அமைக்கவும்',
      hoursLabel: 'நேரம்:',
      capacityLabel: 'கொள்ளளவு:',
      seatsWord: 'இருக்கைகள்',
      navigateHere: 'இங்கே வழிநடத்து',
      categories: {
        All: 'அனைத்தும்',
        'Lecture Hall': 'விரிவுரை கூடம்',
        Library: 'நூலகம்',
        Laboratory: 'ஆய்வகம்',
        'Admin Office': 'நிர்வாக அலுவலகம்',
        'Student Hub': 'மாணவர் மையம்',
      },
    },
    lecturer: {
      title: 'விரிவுரையாளர் கட்டுப்பாட்டுப் பலகை',
      subtitle:
        'மாணவர் சந்திப்புக் கோரிக்கைகளை மதிப்பாய்வு செய்யவும், அலுவலக நேரங்களை உருவாக்கவும் மற்றும் அறிவிப்புகளை வெளியிடவும்.',
      pendingRequests: 'நிலுவைக் கோரிக்கைகள்',
      totalAppointments: 'மொத்த சந்திப்புகள்',
      publishedSlots: 'வெளியிடப்பட்ட நேரங்கள்',
      requestsHeading: 'மாணவர் சந்திப்புக் கோரிக்கைகள்',
      loadingRequests: 'கோரிக்கைகள் ஏற்றப்படுகின்றன...',
      noRequests: 'மாணவர் சந்திப்புக் கோரிக்கைகள் இன்னும் இல்லை.',
      notePlaceholder: 'மாணவருக்கான விருப்பக் குறிப்பு அல்லது சந்திப்பு இணைப்பு...',
      acceptBtn: 'ஏற்றுக்கொள்',
      rejectBtn: 'நிராகரி',
      createSlotTitle: 'புதிய சந்திப்பு நேரத்தை உருவாக்கு',
      locationPlaceholder: 'அலுவலக அறை அல்லது ஆன்லைன் இணைப்பு',
      publishSlotBtn: 'சந்திப்பு நேரத்தை வெளியிடு',
      slotPublishedMsg: 'மாணவர்களுக்காக சந்திப்பு நேரம் வெளியிடப்பட்டது.',
      publishNoticeTitle: 'அறிவிப்பை வெளியிடு',
      headlinePlaceholder: 'அறிவிப்புத் தலைப்பு',
      noticeBodyPlaceholder: 'மாணவர்களுக்கான தெளிவான வழிமுறைகளை எழுதவும்...',
      publishNoticeBtn: 'அறிவிப்பை வெளியிடு',
      totalWord: 'மொத்தம்',
      noticePublishedMsg: 'அறிவிப்பு பல்கலைக்கழக ஓடையில் வெளியிடப்பட்டது.',
      appointmentUpdatedPrefix: 'சந்திப்பு நிலை:',
    },
    admin: {
      title: 'நிர்வாக இயக்கப் பலகை',
      subtitle:
        'மாணவர்கள், விரிவுரையாளர்கள், கால அட்டவணை, கூடங்கள், AI அறிவுத் தளம் மற்றும் பயன்பாட்டுப் பகுப்பாய்வுகளை நிர்வகிக்கவும்.',
      tabs: {
        analytics: 'பகுப்பாய்வு & அறிக்கைகள்',
        users: 'மாணவர் & விரிவுரையாளர்',
        knowledge: 'வளாகத் தகவல் & AI தளம்',
        locations: 'கூடங்கள் & இடங்கள்',
        announcements: 'அறிவிப்புகள்',
        consultations: 'சந்திப்புகள்',
      },
      kpis: {
        students: 'மாணவர்கள்',
        lecturers: 'விரிவுரையாளர்கள்',
        assignments: 'ஒப்படைகள்',
        timetableSlots: 'அட்டவணை நேரங்கள்',
        docsAnalyzed: 'பகுப்பாய்வு ஆவணங்கள்',
        aiMessages: 'AI செய்திகள்',
      },
      moduleUsageTitle: 'தளப் பிரிவு பயன்பாட்டுச் செயல்பாடு',
      eventsWord: 'நிகழ்வுகள்',
      langDistTitle: 'மொழிப் பயன்பாட்டுப் பகிர்வு',
      actionsWord: 'செயல்கள்',
      activityLogTitle: 'சமீபத்திய செயல்பாட்டுப் பதிவு',
      colModule: 'பிரிவு',
      colAction: 'செயல்',
      colLanguage: 'மொழி',
      colTimestamp: 'நேரம்',
      addUserTitle: 'மாணவர் அல்லது விரிவுரையாளரைச் சேர்',
      namePlaceholder: 'முழுப் பெயர்',
      emailPlaceholder: 'பல்கலைக்கழக மின்னஞ்சல்',
      idPlaceholder: 'பதிவு / பணியாளர் எண்',
      deptPlaceholder: 'துறை',
      passwordPlaceholder: 'ஆரம்பக் கடவுச்சொல்',
      createAccountBtn: 'கணக்கை உருவாக்கு',
      directoryTitle: 'பல்கலைக்கழகப் பயனர் பட்டியல்',
      addKbTitle: 'வளாகத் தகவல் & AI அறிவுத் தளத்தில் சேர்',
      kbTitlePlaceholder: 'தலைப்பு',
      kbContactPlaceholder: 'அதிகாரப்பூர்வ மின்னஞ்சல் / தொலைபேசி (விருப்பம்)',
      kbContentPlaceholder:
        'வளாகத் தகவல் & Gemini AI பயன்படுத்தும் சரிபார்க்கப்பட்ட விவரம்...',
      saveKbBtn: 'அறிவுத் தளத்தில் சேமி',
      kbRecordsTitle: 'அறிவுத் தளப் பதிவுகள்',
      addLocTitle: 'விரிவுரை கூடம் / கட்டிடம் சேர்',
      locNamePlaceholder: 'கூடம் அல்லது வசதியின் பெயர்',
      locCodePlaceholder: 'குறியீடு (எ.கா. LH-C3)',
      locBuildingPlaceholder: 'கட்டிடத்தின் பெயர்',
      locFloorPlaceholder: 'தளம்',
      saveLocBtn: 'வளாக இடத்தைச் சேமி',
      registeredLocsTitle: 'பதிவுசெய்யப்பட்ட கூடங்கள் & கட்டிடங்கள்',
      addNoticeTitle: 'அதிகாரப்பூர்வ அறிவிப்பை வெளியிடு',
      noticeHeadlinePlaceholder: 'தலைப்பு',
      noticeBodyPlaceholder: 'அறிவிப்பு உள்ளடக்கம்...',
      publishNoticeBtn: 'அறிவிப்பை வெளியிடு',
      activeNoticesTitle: 'நடப்பு அறிவிப்புகள்',
      allBookingsTitle: 'வளாக அளவிலான சந்திப்பு முன்பதிவுகள்',
      noBookings: 'சந்திப்பு முன்பதிவுகள் எதுவும் பதிவுசெய்யப்படவில்லை.',
      colStudent: 'மாணவர்',
      colTopic: 'தலைப்பு',
      colStatus: 'நிலை',
      colSubmitted: 'சமர்ப்பித்த தேதி',
    },
    profile: {
      title: 'சுயவிவரம் & கணக்கு அமைப்புகள்',
      subtitle:
        'உங்கள் பல்கலைக்கழக சுயவிவரம், விருப்ப AI மொழி மற்றும் கல்வித் தொடர்பு விவரங்களைப் புதுப்பிக்கவும்.',
      fullNameLabel: 'முழுப் பெயர்',
      preferredLangLabel: 'விருப்ப இடைமுகம் & AI மொழி',
      phoneLabel: 'தொலைபேசி எண்',
      departmentLabel: 'கல்வித் துறை',
      studentNumberLabel: 'மாணவர் பதிவு எண்',
      semesterLabel: 'நடப்புப் பருவம்',
      officeLabel: 'அலுவலக இடம்',
      specializationLabel: 'ஆய்வுத் துறை',
      bioLabel: 'கல்வி அறிமுகம்',
      saveBtn: 'சுயவிவரத்தைச் சேமி',
      savingBtn: 'சேமிக்கிறது...',
      savedNotice: 'சுயவிவர விருப்பங்கள் சேமிக்கப்பட்டன.',
      assignedFallback: 'ஒதுக்கப்பட்டது',
    },
    common: {
      searchPlaceholder: 'பாடங்கள், விதிகள், அலுவலகங்களைத் தேடுங்கள்...',
      save: 'சேமிக்கவும்',
      cancel: 'ரத்து செய்',
      delete: 'நீக்கு',
      add: 'சேர்',
      loading: 'ஏற்றுகிறது...',
      loadingWorkspace: 'UNIQORA பணியிடம் ஏற்றப்படுகிறது...',
      signOut: 'வெளியேறு',
      notifications: 'அறிவிப்புகள்',
      noNotifications: 'அறிவிப்புகள் எதுவும் இல்லை.',
      markAllRead: 'அனைத்தையும் படித்ததாகக் குறி',
      copy: 'நகலெடு',
      copied: 'நகலெடுக்கப்பட்டது',
      languageLabel: 'மொழி',
    },
    interactive: {
      quickSearchBtn: 'விரைவு தேடல்',
      quickSearchPlaceholder: 'பக்கத்தைத் திற, பணியைத் தேடு, அல்லது AI-ஐக் கேள்...',
      quickSearchHint: '↑↓ நகரவும், Enter தேர்வு செய்ய, Esc மூட',
      askAiPromptPrefix: 'UNIQORA AI-ஐக் கேள்:',
      askAiAbout: 'இதைப் பற்றி AI-ஐக் கேளுங்கள்',
      noResults: 'பொருத்தமான பக்கங்கள் அல்லது பதிவுகள் இல்லை.',
      sectionPages: 'பக்கங்கள்',
      sectionAssignments: 'ஒப்படைகள்',
      sectionAnnouncements: 'அறிவிப்புகள்',
      sectionActions: 'விரைவுச் செயல்கள்',
      toggleThemeAction: 'ஒளி / இருள் நிறத்தை மாற்று',
      timerTitle: 'கவனப் படிப்பு நேரம்',
      timerFocus: 'கவனம் 25நி',
      timerBreak: 'ஓய்வு 5நி',
      timerStart: 'தொடங்கு',
      timerPause: 'இடைநிறுத்து',
      timerReset: 'மீட்டமை',
      timerSelectTask: 'கவனம் செலுத்த ஒரு பணி (விருப்பம்)',
      timerDoneMessage: 'படிப்பு அமர்வு முடிந்தது! நன்று.',
      savedTab: 'சேமித்தவை',
      saveBookmark: 'சேமி',
      removeBookmark: 'சேமிக்கப்பட்டது',
      savedToast: 'புத்தகக்குறியில் சேமிக்கப்பட்டது',
      removedToast: 'புத்தகக்குறியிலிருந்து நீக்கப்பட்டது',
      copiedToast: 'நகலெடுக்கப்பட்டது',
      resetFilters: 'வடிப்பான்களை மீட்டமை',
      showingRecords: 'காட்டுகிறது:',
      closeModal: 'மூடு',
      openDetails: 'விவரம்',
      viewList: 'பட்டியல்',
      viewBoard: 'பலகை',
      moveToPending: 'நிலுவைக்கு மாற்று',
      moveToDone: 'முடிந்தது',
      clickBarHint: 'வகுப்புகளைப் பார்க்க ஒரு நாளைக் கிளிக் செய்க',
      scheduledOnDay: 'திட்டமிடப்பட்ட வகுப்புகள்:',
      noClassesDay: 'வழக்கமான வகுப்புகள் இல்லை.',
      studyPlanBtn: 'AI படிப்புத் திட்டம்',
      openNavigator: 'வரைபடத்தில் பார்',
      nextClassLabel: 'அடுத்த வகுப்பு',
    },
    announcementsPage: {
      title: 'பல்கலைக்கழக அறிவிப்புகள்',
      subtitleStaff:
        'வவுனியா பல்கலைக்கழக மாணவர்கள் மற்றும் ஊழியர்களுக்கான அதிகாரப்பூர்வ அறிவிப்புகளை வெளியிடவும், பின் செய்யவும் மற்றும் திருத்தவும்.',
      subtitleStudent:
        'விரிவுரையாளர்கள் மற்றும் நிர்வாகத்திடமிருந்து வரும் அதிகாரப்பூர்வ அறிவிப்புகளைப் பார்வையிடவும்.',
      newBtn: 'புதிய அறிவிப்பு',
      editTitle: 'அறிவிப்பைத் திருத்து',
      publishTitle: 'புதிய அறிவிப்பை வெளியிடு',
      headlineLabel: 'தலைப்பு',
      headlinePlaceholder: 'எ.கா., இடைப்பருவ செய்முறைத் தேர்வு மாற்றம்',
      bodyLabel: 'அறிவிப்பு விவரம்',
      bodyPlaceholder: 'தெளிவான அறிவுறுத்தல்கள், திகதி, மண்டபம் அல்லது இணைப்புகளை எழுதவும்...',
      categoryLabel: 'வகை',
      languageLabel: 'மொழி',
      priorityLabel: 'முக்கியத்துவம்',
      pinLabel: 'மேலே பொருத்து',
      publishBtn: 'வெளியிட்டு அனைவருக்கும் அறிவி',
      saveBtn: 'மாற்றங்களைச் சேமி',
      publishingBtn: 'சேமிக்கிறது...',
      allLanguages: 'அனைத்து மொழிகளும்',
      filterAll: 'அனைத்தும்',
      filterUrgent: 'அவசரம்',
      filterPinned: 'பொருத்தப்பட்டவை',
      searchPlaceholder: 'அறிவிப்புகள், ஆசிரியர் அல்லது தலைப்பைத் தேடுக...',
      statTotal: 'மொத்த அறிவிப்புகள்',
      statPinned: 'பொருத்தப்பட்டவை',
      statUrgent: 'அவசரமானவை',
      statMine: 'நீங்கள் வெளியிட்டவை',
      pinnedBadge: 'பொருத்தப்பட்டது',
      pinAction: 'பொருத்து',
      unpinAction: 'நீக்கு',
      editAction: 'திருத்து',
      deleteAction: 'அழி',
      emptyTitle: 'பொருந்தும் அறிவிப்புகள் இல்லை',
      emptyDesc: 'வேறு மொழி அல்லது வடிப்பானைத் தேர்ந்தெடுத்துப் பார்க்கவும்.',
      publishedToast: 'அறிவிப்பு வெளியிடப்பட்டு அனைவருக்கும் தெரிவிக்கப்பட்டது.',
      updatedToast: 'அறிவிப்பு புதுப்பிக்கப்பட்டது.',
      deletedToast: 'அறிவிப்பு அழிக்கப்பட்டது.',
      pinnedToast: 'அறிவிப்பு மேலே பொருத்தப்பட்டது.',
      unpinnedToast: 'அறிவிப்பு அகற்றப்பட்டது.',
      postedBy: 'வெளியிட்டவர்',
      manageBtn: 'வெளியிடு / நிர்வகி',
      viewAllBtn: 'அனைத்தையும் பார்',
      audienceLabel: 'யாருக்கு வெளியிடுவது',
      audienceEveryone: 'அனைவரும்',
      audienceStudent: 'மாணவர்கள்',
      audienceLecturer: 'விரிவுரையாளர்கள்',
      audienceAllFilter: 'அனைத்துப் பிரிவுகள்',
    },
    expo: {
      openTourBtn: 'கண்காட்சி வழிகாட்டி',
      modalTitle: 'UNIQORA · ICT கண்காட்சி நேரடி அறிமுகம்',
      modalSubtitle:
        'வவுனியா பல்கலைக்கழக மாணவர்கள், விரிவுரையாளர்கள் மற்றும் நிர்வாகத்திற்கான முக்கிய அம்சங்களைப் பாருங்கள்.',
      openFeatureBtn: 'நேரடியாகத் திற',
      closeBtn: 'மூடு',
      stackTitle:
        'React, TypeScript, Express, PostgreSQL, Gemini AI & Google Maps மூலம் உருவாக்கப்பட்டது',
      steps: {
        trilingualTitle: 'மும்மொழி தளம் (EN / தமிழ் / සිංහල)',
        trilingualDesc:
          'ஆங்கிலம், தமிழ் மற்றும் சிங்களம் ஆகிய மூன்று மொழிகளிலும் உடனடியாக மாறலாம்.',
        aiTutorTitle: 'AI கல்வி உதவியாளர்',
        aiTutorDesc:
          'பல்கலைக்கழக பாடங்கள், அட்டவணை மற்றும் அறிவிப்புகளின் அடிப்படையில் நேரடி AI வழிகாட்டல்.',
        pdfIntelTitle: 'PDF ஆவண நுண்ணறிவு',
        pdfIntelDesc:
          'விரிவுரைக் குறிப்புகளைச் சுருக்கம், MCQ மற்றும் மும்மொழி மொழிபெயர்ப்பாக மாற்றலாம்.',
        timetableTitle: 'நிறக் குறியீட்டுக் கால அட்டவணை',
        timetableDesc:
          'நேர முரண்பாடு கண்டறிதல், .ics நாட்காட்டி ஏற்றுமதி மற்றும் அச்சுப் பார்வை.',
        announcementsTitle: 'இலக்கு வளாக அறிவிப்புகள்',
        announcementsDesc:
          'மாணவர்கள், விரிவுரையாளர்கள் அல்லது அனைவருக்கும் நேரடியாக அறிவிப்புகளை வெளியிடும் வசதி.',
        navigatorTitle: 'பம்பைமடு வளாக வழிகாட்டி',
        navigatorDesc:
          'வகுப்பறைகள், ஆய்வகங்கள் மற்றும் நூலகங்களுக்கான நேரடி வரைபடம் மற்றும் நடை தூரம்.',
      },
    },
  },
  si: {
    brandName: 'UNIQORA',
    tagline: 'වවුනියාව විශ්වවිද්‍යාල AI පරිශ්‍ර සහායක',
    theme: {
      light: 'ආලෝක',
      dark: 'අඳුරු',
      switchToLight: 'ඉහළ-වෙනස සහිත ආලෝක තේමාවට මාරු වන්න',
      switchToDark: 'ඉහළ-වෙනස සහිත අඳුරු තේමාවට මාරු වන්න',
    },
    nav: {
      dashboard: 'ප්‍රධාන පුවරුව',
      aiAssistant: 'AI අධ්‍යයන සහායක',
      docIntel: 'ලේඛන බුද්ධි මධ්‍යස්ථානය',
      assignments: 'පැවරුම් කළමනාකරණය',
      timetable: 'කාලසටහන සහ විභාග',
      campusInfo: 'විශ්වවිද්‍යාල තොරතුරු',
      announcements: 'නිවේදන',
      consultations: 'උපදේශන වෙන්කරවා ගැනීම්',
      navigator: 'පරිශ්‍ර සිතියම් මගපෙන්වීම',
      lecturerHub: 'කථිකාචාර්ය පුවරුව',
      adminPanel: 'පරිපාලන පුවරුව',
      profile: 'පැතිකඩ',
    },
    days: {
      Sunday: 'ඉරිදා',
      Monday: 'සඳුදා',
      Tuesday: 'අඟහරුවාදා',
      Wednesday: 'බදාදා',
      Thursday: 'බ්‍රහස්පතින්දා',
      Friday: 'සිකුරාදා',
      Saturday: 'සෙනසුරාදා',
      monToFri: 'සඳුදා – සිකුරාදා',
    },
    priorities: {
      Critical: 'තීරණාත්මක',
      High: 'ඉහළ',
      Medium: 'මධ්‍යම',
      Low: 'අඩු',
      Done: 'අවසන්',
    },
    statuses: {
      pending: 'පොරොත්තු',
      completed: 'සම්පූර්ණයි',
      accepted: 'අනුමතයි',
      rejected: 'ප්‍රතික්ෂේපිතයි',
      cancelled: 'අවලංගුයි',
      normal: 'සාමාන්‍ය',
      urgent: 'හදිසි',
      open: 'විවෘතයි',
      booked: 'වෙන්කර ඇත',
      reserved: 'වෙන්කර ඇත',
    },
    roles: {
      student: 'ශිෂ්‍ය',
      lecturer: 'කථිකාචාර්ය',
      admin: 'පරිපාලක',
    },
    auth: {
      heroSummary:
        'වවුනියාව විශ්වවිද්‍යාලයේ (පම්පෛමඩු) සිසුන් සඳහා දෙමළ, සිංහල සහ ඉංග්‍රීසි ත්‍රෛභාෂා AI පරිශ්‍ර සහායක — කාලසටහන්, පැවරුම්, PDF විශ්ලේෂණය, උපදේශන සහ පරිශ්‍ර සිතියම් මගපෙන්වීම එකම තැනක.',
      featureTutorTitle: 'AI අධ්‍යයන උපදේශක',
      featureTutorDesc:
        'වවුනියාව විශ්වවිද්‍යාල තොරතුරු සහ ත්‍රෛභාෂා පැහැදිලි කිරීම්.',
      featurePdfTitle: 'PDF ලේඛන බුද්ධිය',
      featurePdfDesc:
        'දේශන සටහන්වලින් සාරාංශ, MCQ, ප්‍රශ්නෝත්තර සහ පරිවර්තන.',
      featureNavTitle: 'පම්පෛමඩු සිතියම',
      featureNavDesc:
        'පීඨ, පුස්තකාලය, විද්‍යාගාර සහ ඇවිදීමේ මාර්ග පෙන්වීම.',
      signInTitle: 'UNIQORA වෙත පිවිසෙන්න',
      signInSubtitle:
        'වවුනියාව විශ්වවිද්‍යාල ද්වාරය — ඔබේ භූමිකාව තෝරා පිවිසෙන්න.',
      registerTitle: 'ශිෂ්‍ය ගිණුමක් සාදන්න',
      registerSubtitle:
        'ඔබේ අධ්‍යයන පුවරුව විවෘත කිරීමට වවුනියාව විශ්වවිද්‍යාල ශිෂ්‍යයෙකු ලෙස ලියාපදිංචි වන්න.',
      forgotTitle: 'මුරපදය යළි සකසන්න',
      forgotSubtitle:
        'මුරපදය යළි සැකසීමේ කේතය ලබා ගැනීමට ඔබේ විද්‍යුත් තැපෑල ඇතුළත් කරන්න.',
      emailLabel: 'විශ්වවිද්‍යාල විද්‍යුත් තැපෑල',
      passwordLabel: 'මුරපදය',
      fullNameLabel: 'සම්පූර්ණ නම',
      studentNumberLabel: 'ශිෂ්‍ය ලියාපදිංචි අංකය',
      departmentLabel: 'අධ්‍යයන දෙපාර්තමේන්තුව',
      signInBtn: 'පිවිසෙන්න',
      registerBtn: 'ශිෂ්‍ය ගිණුම සාදන්න',
      googleBtn: 'Google සමඟ ඉදිරියට යන්න',
      orDivider: 'හෝ',
      demoHeading: 'ක්ෂණික ආදර්ශන පිවිසුම්',
      demoTag: 'ආදර්ශන දත්ත',
      demoStudent: 'ශිෂ්‍ය ආදර්ශනය',
      demoLecturer: 'කථිකාචාර්ය ආදර්ශනය',
      demoAdmin: 'පරිපාලක ආදර්ශනය',
      forgotLink: 'මුරපදය අමතකද?',
      backToSignIn: 'පිවිසුමට ආපසු යන්න',
      resetCodeLabel: 'තහවුරු කිරීමේ කේතය',
      resetCodePlaceholder: 'අක්ෂර 6 කේතය',
      newPasswordLabel: 'නව මුරපදය',
      minCharsHint: 'අවම වශයෙන් අක්ෂර 6ක්',
      sendCodeBtn: 'තහවුරු කිරීමේ කේතය යවන්න',
      updatePasswordBtn: 'මුරපදය යාවත්කාලීන කරන්න',
      verificationCodePrefix: 'තහවුරු කිරීමේ කේතය:',
      departments: [
        'ජෛව විද්‍යා (ව්‍යවහාරික විද්‍යා පීඨය)',
        'භෞතික විද්‍යා (ව්‍යවහාරික විද්‍යා පීඨය)',
        'ව්‍යාපාර ආර්ථික විද්‍යා (ව්‍යාපාර අධ්‍යයන පීඨය)',
        'මූල්‍ය සහ ගිණුම්කරණ (ව්‍යාපාර අධ්‍යයන පීඨය)',
        'කළමනාකරණ සහ ව්‍යවසායකත්ව (ව්‍යාපාර අධ්‍යයන පීඨය)',
        'තොරතුරු හා සන්නිවේදන තාක්ෂණ (තාක්ෂණ පීඨය)',
        'ඉංග්‍රීසි භාෂා ඉගැන්වීම (DELT)',
      ],
    },
    dashboard: {
      welcomeBack: 'සාදරයෙන් පිළිගනිමු',
      criticalSummaryPrefix: 'ඔබට තීරණාත්මක පැවරුම්',
      criticalSummaryMid: 'ක් ළඟා වෙමින් පවතින අතර අද දේශන',
      criticalSummarySuffix: 'ක් ඇත.',
      onTrackSummaryPrefix: 'ඔබේ අධ්‍යයන කාලසටහන සාර්ථකව ක්‍රියාත්මක වේ: බාකි කාර්යයන්',
      onTrackSummaryMid: 'ක් සහ ඉදිරි විභාග',
      onTrackSummarySuffix: 'ක් ඇත.',
      todaySchedule: 'අද කාලසටහන',
      urgentAssignments: 'ප්‍රමුඛ පැවරුම්',
      upcomingExams: 'ඉදිරි විභාග',
      announcements: 'විශ්වවිද්‍යාල නිවේදන',
      academicProgress: 'අධ්‍යයන ප්‍රගතිය සහ කාර්යභාරය',
      recentActivity: 'මෑත ක්‍රියාකාරකම්',
      quickAccess: 'ක්ෂණික ප්‍රවේශය',
      openAiTutor: 'AI සහායකගෙන් අසන්න',
      noClassesToday:
        'අද දින දේශන නොමැත — සටහන් පුනරීක්ෂණය කිරීමට හොඳම වේලාවයි.',
      noAssignmentsYet: 'තවමත් පැවරුම් එක් කර නොමැත.',
      completionRate: 'සම්පූර්ණ කිරීමේ අනුපාතය',
      activeCourses: 'ලියාපදිංචි පාඨමාලා',
      pendingTasks: 'බාකි පැවරුම්',
      gpaLabel: 'සමස්ත GPA',
      portalRole: 'පරිශීලක භූමිකාව',
      semesterLabel: 'අධ්‍යයන වාරය',
      creditsWord: 'සම්මාන ඒකක',
      sessionsTodayWord: 'අද සැසි',
      criticalHighSummary: '{critical} තීරණාත්මක · {high} ඉහළ ප්‍රමුඛතාව',
      deliveredWord: 'සම්පූර්ණයි',
      ofWord: '/',
      viewAll: 'සියල්ල බලන්න',
      weeklyGrid: 'සතිපතා කාලසටහන',
      infoCentre: 'තොරතුරු මධ්‍යස්ථානය',
      urgentNotice: 'හදිසි නිවේදනය',
      weeklyActivityLabel: 'සතිපතා අධ්‍යයන ක්‍රියාකාරකම් (පැය)',
      completedLabel: 'සම්පූර්ණයි',
      dueToday: 'අද අවසන් දිනයයි',
      daysOverdue: 'දින ප්‍රමාදයි',
      daysRemaining: 'දින ඉතිරියි',
      tbd: 'පසුව දැනුම් දේ',
      shortcutBook: 'උපදේශන වෙන්කරන්න',
      shortcutNav: 'පරිශ්‍ර මගපෙන්වීම',
      shortcutChat: 'බහුභාෂා AI කතාබහ',
      shortcutDoc: 'දේශන PDF විශ්ලේෂණය',
    },
    assignments: {
      title: 'බුද්ධිමත් පැවරුම් කළමනාකරණය',
      subtitle:
        'අවසන් දිනයේ ආසන්නතාවය සහ සම්පූර්ණ කිරීමේ තත්ත්වය අනුව ස්වයංක්‍රීයව ප්‍රමුඛතාව සකසයි.',
      addBtn: 'පැවරුමක් එක් කරන්න',
      closeFormBtn: 'පෝරමය වසන්න',
      criticalCard: 'තීරණාත්මක (≤ දින 1)',
      highCard: 'ඉහළ (දින 2–3)',
      mediumCard: 'මධ්‍යම (දින 4–7)',
      completedCard: 'සම්පූර්ණයි',
      createTitle: 'නව පැවරුමක් සාදන්න',
      titleLabel: 'පැවරුම් මාතෘකාව',
      titlePlaceholder: 'උදා., Distributed Snapshot Algorithm Implementation',
      courseLabel: 'පාඨමාලා කේතය',
      dueDateLabel: 'අවසන් දිනය',
      effortLabel: 'ඇස්තමේන්තු කාලය (පැය)',
      reminderLabel: 'අවසන් දින සිහිකැඳවීම සක්‍රීය කරන්න',
      notesLabel: 'විස්තර සටහන්',
      notesPlaceholder: 'ප්‍රධාන අවශ්‍යතා හෝ භාරදීමේ උපදෙස්...',
      saveBtn: 'පැවරුම සුරකින්න',
      savingBtn: 'සුරකිමින්...',
      filterAll: 'සියල්ල',
      filterPending: 'පොරොත්තු',
      filterUrgent: 'හදිසි',
      filterCompleted: 'සම්පූර්ණයි',
      searchPlaceholder: 'මාතෘකාව හෝ පාඨමාලාවෙන් සොයන්න...',
      emptyTitle: 'ගැළපෙන පැවරුම් හමු නොවීය',
      emptyDesc:
        'පෙරහන වෙනස් කරන්න හෝ නිරීක්ෂණය කිරීමට නව පැවරුමක් එක් කරන්න.',
      duePrefix: 'අවසන් දිනය',
      estSuffix: 'පැය ඇස්ත.',
      daysLeftSuffix: 'දින ඉතිරියි',
      daysOverdueSuffix: 'දින ප්‍රමාදයි',
      dueToday: 'අද අවසන් දිනයයි',
      reminderOn: 'සිහිකැඳවීම සක්‍රීයයි',
      reminderMuted: 'සිහිකැඳවීම නිහඬයි',
    },
    timetable: {
      title: 'කාලසටහන සහ විභාග',
      subtitle:
        'දෛනික දේශන, රසායනාගාර, ශාලා පැවරුම්, කථිකාචාර්යවරුන් සහ ඉදිරි විභාග කාලසටහන.',
      weeklyTab: 'සතිපතා පුවරුව',
      dailyTab: 'දෛනික දසුන',
      examsTab: 'විභාග',
      addScheduleBtn: 'කාලසටහන් එක් කරන්න',
      formTitle: 'නව කාලසටහන් හෝ විභාග වාරයක් එක් කරන්න',
      courseCodePlaceholder: 'පාඨමාලා කේතය (උදා. CS304)',
      courseTitlePlaceholder: 'පාඨමාලා / විභාග මාතෘකාව',
      lecturerPlaceholder: 'කථිකාචාර්ය නම',
      hallCodePlaceholder: 'ශාලා කේතය',
      hallNamePlaceholder: 'ශාලාවේ නම',
      saveEntryBtn: 'කාලසටහන සුරකින්න',
      noSessions: 'සැසි නොමැත',
      scheduleSuffix: 'කාලසටහන',
      noLecturesOnDay: 'මෙම දිනයේ දේශන හෝ රසායනාගාර සැසි නොමැත.',
      examsHeading: 'ඉදිරි විභාග කාලසටහන',
      noExams: 'තවමත් ඉදිරි විභාග කාලසටහන් ප්‍රකාශයට පත් කර නොමැත.',
      colCourse: 'පාඨමාලාව',
      colExam: 'විභාගය',
      colDate: 'දිනය',
      colTime: 'වේලාව',
      colHall: 'ශාලාව',
      colLecturer: 'නිරීක්ෂක / කථිකාචාර්ය',
      registeredCourses: 'ලියාපදිංචි පාඨමාලා',
      creditsWord: 'ඒකක',
      editFormTitle: 'කාලසටහන් හෝ විභාග වාරය සංස්කරණය කරන්න',
      updateEntryBtn: 'කාලසටහන යාවත්කාලීන කරන්න',
      semesterPlaceholder: 'සමාසිකය (උදා. Semester 5)',
      quickCourseLabel: 'පාඨමාලාවෙන් පුරවන්න (විකල්ප)',
      editAction: 'සංස්කරණය',
      deleteAction: 'මකන්න',
      addedToast: 'කාලසටහන එක් කරන ලදී.',
      updatedToast: 'කාලසටහන යාවත්කාලීන කරන ලදී.',
      deletedToast: 'කාලසටහන ඉවත් කරන ලදී.',
      manageTimetableBtn: 'කාලසටහන් එක් කරන්න / කළමනාකරණය',
      exportIcsBtn: '.ics නිර්යාතය',
      printBtn: 'මුද්‍රණය',
      exportedToast: 'කාලසටහන .ics ගොනුවක් ලෙස බාගත විය.',
      conflictWarning: 'කාලසටහන් ගැටුමක් හඳුනා ගන්නා ලදී',
      formClashWarning: 'අවවාදයයි: එම දිනයේ වෙනත් පන්තියක් සමඟ කාලය ගැටේ',
      sessionTypes: {
        Lecture: 'දේශනය',
        Lab: 'රසායනාගාර',
        Tutorial: 'නිබන්ධන',
        Exam: 'විභාගය',
      },
    },
    campusInfo: {
      kicker: 'නිල විශ්වවිද්‍යාල නාමාවලිය සහ දැනුම් මධ්‍යස්ථානය',
      title: 'විශ්වවිද්‍යාල තොරතුරු මධ්‍යස්ථානය',
      subtitle:
        'තහවුරු කළ අධ්‍යයන ප්‍රතිපත්ති, විභාග උපදෙස්, දෙපාර්තමේන්තු කාර්යාල, ශිෂ්‍ය සේවා සහ හදිසි ඇමතුම් සිංහල, දෙමළ හා ඉංග්‍රීසි භාෂාවලින් සොයන්න.',
      searchPlaceholder:
        'අධ්‍යයන නීති, පුස්තකාල වේලාවන්, දුරකථන, විභාග සොයන්න...',
      allLanguages: 'සියලුම භාෂා',
      emptyTitle: 'ගැළපෙන විශ්වවිද්‍යාල වාර්තා හමු නොවීය',
      emptyDesc: 'භාෂා පෙරහන ඉවත් කර හෝ වෙනත් වචනයකින් සොයන්න.',
      urgentNotice: 'හදිසි විශ්වවිද්‍යාල නිවේදනය',
      standardNotice: 'විශ්වවිද්‍යාල දැන්වීම් පුවරුව',
      categories: {
        All: 'සියල්ල',
        Academic: 'අධ්‍යයන',
        Announcements: 'නිවේදන',
        Announcement: 'නිවේදන',
        Examinations: 'විභාග',
        Examination: 'විභාග',
        Departments: 'දෙපාර්තමේන්තු',
        Department: 'දෙපාර්තමේන්තු',
        'Student Services': 'ශිෂ්‍ය සේවා',
        Facilities: 'පහසුකම්',
        Contacts: 'සම්බන්ධතා',
      },
    },
    aiTutor: {
      newConversation: 'නව සංවාදයක්',
      historyTitle: 'සංවාද ඉතිහාසය',
      loadingThreads: 'සංවාද පූරණය වෙමින්...',
      emptyThreads:
        'සුරැකි සංවාද තවම නොමැත. අධ්‍යයන හෝ විශ්වවිද්‍යාල ප්‍රශ්නයක් අසා ආරම්භ කරන්න.',
      title: 'UNIQORA AI අධ්‍යයන උපදේශක',
      subtitle:
        'වවුනියාව විශ්වවිද්‍යාල සහායක · දෙමළ, සිංහල සහ ඉංග්‍රීසි',
      emptyStateTitle:
        'ඔබේ පාඨමාලා හෝ වවුනියාව විශ්වවිද්‍යාලය ගැන ඕනෑම දෙයක් අසන්න',
      emptyStateDesc:
        'දෙමළ, සිංහල හෝ ඉංග්‍රීසි භාෂාවෙන් සරල පැහැදිලි කිරීම් ලබා ගන්න; පීඨ, පුස්තකාල සම්බන්ධතා සහ කාර්යාල තොරතුරු පරීක්ෂා කරන්න.',
      thinking: 'වවුනියාව විශ්වවිද්‍යාල දැනුම් පදනම පරීක්ෂා කරමින්...',
      defaultSource: 'UNIQORA AI උපදේශක',
      inputPlaceholder:
        'ඔබේ අධ්‍යයන හෝ වවුනියාව විශ්වවිද්‍යාල ප්‍රශ්නය මෙහි ටයිප් කරන්න...',
      sendBtn: 'යවන්න',
    },
    docIntel: {
      title: 'AI ලේඛන බුද්ධි මධ්‍යස්ථානය',
      subtitle:
        'PDF දේශන සටහන් උඩුගත කර පෙළ උපුටා ගැනීම, සාරාංශ කිරීම, MCQ සහ කෙටි පිළිතුරු සැදීම සහ දෙමළ හෝ සිංහලට පරිවර්තනය කිරීම.',
      uploadBtn: 'PDF / සටහන් උඩුගත කරන්න',
      extractingBtn: 'උපුටා ගනිමින්...',
      pasteBtn: 'දේශන පෙළ අලවන්න',
      closePasteBtn: 'පෙළ කොටුව වසන්න',
      pasteTitle: 'දේශන සටහන් පෙළ ඇතුළත් කරන්න',
      pasteTitlePlaceholder: 'ලේඛන මාතෘකාව (උදා., සතිය 6 දේශන සටහන්)',
      pasteBodyPlaceholder:
        'දේශන ස්ලයිඩ් පෙළ හෝ අධ්‍යයන සටහන් මෙහි අලවන්න...',
      extractSaveBtn: 'උපුටා ගෙන සුරකින්න',
      uploadedHeading: 'උඩුගත කළ දේශන ලේඛන',
      loadingDocs: 'ලේඛන පූරණය වෙමින්...',
      emptyTitle: 'දේශන ගොනු කිසිවක් උඩුගත කර නොමැත',
      emptyDesc:
        'AI සාරාංශ, පුහුණු ප්‍රශ්න සහ දෙමළ/සිංහල පරිවර්තන ලබා ගැනීමට PDF හෝ සටහන් උඩුගත කරන්න.',
      wordsExtracted: 'වචන උපුටා ගන්නා ලදී',
      sourcePreview: 'උපුටා ගත් මූලාශ්‍ර පෙරදසුන',
      selectTitle: 'ලේඛනයක් තෝරන්න හෝ උඩුගත කරන්න',
      selectDesc:
        'සියලුම සාරාංශ, ප්‍රශ්න සහ පරිවර්තන ඔබ උඩුගත කළ දේශන ද්‍රව්‍ය මත පමණක් පදනම් වේ.',
      analyzePrefix: 'විශ්ලේෂණය:',
      analyzeSubtitle: 'ප්‍රතිදාන භාෂාව සහ AI අධ්‍යයන මෙවලමක් තෝරන්න',
      toolSummary: 'සටහන් සාරාංශ කරන්න',
      toolSummarizing: 'සාරාංශ කරමින්...',
      toolMcq: 'MCQ ප්‍රශ්න සාදන්න',
      toolGenerating: 'සාදමින්...',
      toolShortAnswer: 'කෙටි පිළිතුරු ප්‍රශ්න',
      toolExplain: 'දුෂ්කර කරුණු පැහැදිලි කරන්න',
      toolExplaining: 'පැහැදිලි කරමින්...',
      toolTranslateTa: 'පරිවර්තනය → தமிழ்',
      toolTranslateSi: 'පරිවර්තනය → සිංහල',
      toolTranslating: 'පරිවර්තනය කරමින්...',
      qaPlaceholder: 'මෙම ලේඛනය පිළිබඳ නිශ්චිත ප්‍රශ්නයක් අසන්න...',
      askBtn: 'ලේඛනයෙන් අසන්න',
      answeringBtn: 'පිළිතුරු දෙමින්...',
      emptyAnalysisHint:
        'විශ්ලේෂණය කිරීමට ඉහත ඕනෑම AI මෙවලමක් (සාරාංශ, MCQ, කෙටි පිළිතුරු හෝ පරිවර්තනය) ක්ලික් කරන්න:',
      modelAnswer: 'ආදර්ශ පිළිතුර:',
    },
    consultations: {
      title: 'කථිකාචාර්ය උපදේශන වෙන්කරවා ගැනීම්',
      subtitle:
        'කථිකාචාර්ය කාර්යාල වේලාවන් බලා 1-ට-1 අධ්‍යයන උපදේශන සඳහා වේලාවක් ඉල්ලුම් කරන්න.',
      allLecturers: 'සියලුම කථිකාචාර්යවරු',
      requestTitlePrefix: 'උපදේශන ඉල්ලීම:',
      closeBtn: 'වසන්න',
      topicLabel: 'උපදේශන මාතෘකාව / පාඨමාලාව',
      topicPlaceholder: 'උදා., CS304 අවසන් ව්‍යාපෘති සමාලෝචනය',
      notesLabel: 'ප්‍රශ්න හෝ පසුබිම (විකල්ප)',
      notesPlaceholder: 'ඔබ සාකච්ඡා කිරීමට කැමති දේ කෙටියෙන් ලියන්න...',
      confirmBtn: 'ඉල්ලීම තහවුරු කරන්න',
      submittingBtn: 'යොමු කරමින්...',
      submittedSuccess: 'උපදේශන ඉල්ලීම කථිකාචාර්යවරයා වෙත යොමු කරන ලදී.',
      availableSlotsHeading: 'ලබාගත හැකි උපදේශන වේලාවන්',
      noSlots: 'මෙම පෙරහන සඳහා උපදේශන වේලාවන් තවම ප්‍රකාශයට පත් කර නොමැත.',
      requestBtn: 'හමුවීම ඉල්ලන්න',
      yourAppointments: 'ඔබගේ හමුවීම්',
      noBookings:
        'ඔබ තවමත් උපදේශනයක් ඉල්ලුම් කර නොමැත. ලබාගත හැකි වේලාවක් තෝරන්න.',
      lecturerNotePrefix: 'කථිකාචාර්ය සටහන:',
      cancelPending: 'පොරොත්තු ඉල්ලීම අවලංගු කරන්න',
      modeInPerson: 'පෞද්ගලිකව',
      modeOnline: 'මාර්ගගතව',
    },
    navigator: {
      title: 'අන්තර්ක්‍රියාකාරී පරිශ්‍ර මගපෙන්වීම',
      subtitle:
        'දේශන ශාලා, රසායනාගාර, පුස්තකාල සහ කාර්යාල සොයා ගොඩනැගිලි අතර ඇවිදීමේ මාර්ග බලන්න.',
      googleMapsBtn: 'Google Maps දසුන',
      blueprintBtn: 'පරිශ්‍ර සැලැස්ම',
      originLabel: 'ආරම්භක ගොඩනැගිල්ල / ශාලාව',
      destLabel: 'ගමනාන්තය',
      walkingRoute: 'ඇවිදීමේ මාර්ගය',
      selectTwoHint: 'මාර්ගය ගණනය කිරීමට වෙනස් ස්ථාන දෙකක් තෝරන්න',
      searchPlaceholder: 'ශාලා, රසායනාගාර, කාර්යාල සොයන්න...',
      loadingLocations: 'ස්ථාන පූරණය වෙමින්...',
      noLocations: 'ඔබේ සෙවීමට ගැළපෙන ස්ථාන හමු නොවීය.',
      blueprintTitle: 'අන්තර්ක්‍රියාකාරී පරිශ්‍ර සැලැස්ම',
      configuredCoords: 'වින්‍යාස කළ විශ්වවිද්‍යාල ඛණ්ඩාංක',
      blueprintHint: 'මහල සහ වේලාවන් බැලීමට ඕනෑම ගොඩනැගිල්ලක් ක්ලික් කරන්න',
      mapsKeyHint:
        'සජීවී සිතියම් සඳහා VITE_GOOGLE_MAPS_API_KEY වින්‍යාස කරන්න',
      hoursLabel: 'වේලාවන්:',
      capacityLabel: 'ධාරිතාව:',
      seatsWord: 'ආසන',
      navigateHere: 'මෙතැනට මගපෙන්වන්න',
      categories: {
        All: 'සියල්ල',
        'Lecture Hall': 'දේශන ශාලාව',
        Library: 'පුස්තකාලය',
        Laboratory: 'රසායනාගාරය',
        'Admin Office': 'පරිපාලන කාර්යාලය',
        'Student Hub': 'ශිෂ්‍ය මධ්‍යස්ථානය',
      },
    },
    lecturer: {
      title: 'කථිකාචාර්ය පාලක පුවරුව',
      subtitle:
        'ශිෂ්‍ය උපදේශන ඉල්ලීම් සමාලෝචනය කරන්න, කාර්යාල වේලාවන් කළමනාකරණය කරන්න සහ නිවේදන පළ කරන්න.',
      pendingRequests: 'පොරොත්තු ඉල්ලීම්',
      totalAppointments: 'මුළු හමුවීම්',
      publishedSlots: 'ප්‍රකාශිත වේලාවන්',
      requestsHeading: 'ශිෂ්‍ය උපදේශන ඉල්ලීම්',
      loadingRequests: 'ඉල්ලීම් පූරණය වෙමින්...',
      noRequests: 'ශිෂ්‍ය උපදේශන ඉල්ලීම් තවම නොමැත.',
      notePlaceholder: 'ශිෂ්‍යයා සඳහා විකල්ප සටහනක් හෝ රැස්වීම් සබැඳියක්...',
      acceptBtn: 'අනුමත කරන්න',
      rejectBtn: 'ප්‍රතික්ෂේප කරන්න',
      createSlotTitle: 'උපදේශන වේලාවක් සාදන්න',
      locationPlaceholder: 'කාර්යාල කාමරය හෝ මාර්ගගත සබැඳිය',
      publishSlotBtn: 'උපදේශන වේලාව පළ කරන්න',
      slotPublishedMsg: 'ශිෂ්‍යයන් සඳහා උපදේශන වේලාව ප්‍රකාශයට පත් කරන ලදී.',
      publishNoticeTitle: 'නිවේදනයක් පළ කරන්න',
      headlinePlaceholder: 'නිවේදන සිරස්තලය',
      noticeBodyPlaceholder: 'ශිෂ්‍යයන් සඳහා පැහැදිලි උපදෙස් ලියන්න...',
      publishNoticeBtn: 'නිවේදනය පළ කරන්න',
      totalWord: 'මුළු',
      noticePublishedMsg: 'නිවේදනය විශ්වවිද්‍යාල පුවරුවේ පළ කරන ලදී.',
      appointmentUpdatedPrefix: 'හමුවීමේ තත්ත්වය:',
    },
    admin: {
      title: 'පරිපාලක මෙහෙයුම් පුවරුව',
      subtitle:
        'ශිෂ්‍යයන්, කථිකාචාර්යවරුන්, කාලසටහන්, ශාලා, AI දැනුම් පදනම සහ භාවිත විශ්ලේෂණ කළමනාකරණය කරන්න.',
      tabs: {
        analytics: 'විශ්ලේෂණ සහ වාර්තා',
        users: 'ශිෂ්‍ය සහ කථිකාචාර්ය',
        knowledge: 'තොරතුරු සහ AI දැනුම් පදනම',
        locations: 'ශාලා සහ ස්ථාන',
        announcements: 'නිවේදන',
        consultations: 'උපදේශන',
      },
      kpis: {
        students: 'ශිෂ්‍යයන්',
        lecturers: 'කථිකාචාර්යවරු',
        assignments: 'පැවරුම්',
        timetableSlots: 'කාලසටහන් සැසි',
        docsAnalyzed: 'විශ්ලේෂිත ලේඛන',
        aiMessages: 'AI පණිවිඩ',
      },
      moduleUsageTitle: 'පද්ධති මොඩියුල භාවිත ක්‍රියාකාරිත්වය',
      eventsWord: 'සිදුවීම්',
      langDistTitle: 'භාෂා ව්‍යාප්තිය',
      actionsWord: 'ක්‍රියා',
      activityLogTitle: 'මෑත ක්‍රියාකාරකම් ලොගය',
      colModule: 'මොඩියුලය',
      colAction: 'ක්‍රියාව',
      colLanguage: 'භාෂාව',
      colTimestamp: 'වේලාව',
      addUserTitle: 'ශිෂ්‍යයෙකු හෝ කථිකාචාර්යවරයෙකු එක් කරන්න',
      namePlaceholder: 'සම්පූර්ණ නම',
      emailPlaceholder: 'විශ්වවිද්‍යාල විද්‍යුත් තැපෑල',
      idPlaceholder: 'හැඳුනුම් / කාර්ය මණ්ඩල කේතය',
      deptPlaceholder: 'දෙපාර්තමේන්තුව',
      passwordPlaceholder: 'ආරම්භක මුරපදය',
      createAccountBtn: 'ගිණුම සාදන්න',
      directoryTitle: 'විශ්වවිද්‍යාල නාමාවලිය',
      addKbTitle: 'තොරතුරු සහ AI දැනුම් පදනමට එක් කරන්න',
      kbTitlePlaceholder: 'මාතෘකාව',
      kbContactPlaceholder: 'නිල විද්‍යුත් තැපෑල / දුරකථන (විකල්ප)',
      kbContentPlaceholder:
        'තොරතුරු මධ්‍යස්ථානය සහ Gemini AI භාවිත කරන තහවුරු කළ විස්තර...',
      saveKbBtn: 'දැනුම් පදනමට සුරකින්න',
      kbRecordsTitle: 'දැනුම් පදනම් වාර්තා',
      addLocTitle: 'දේශන ශාලාව / ගොඩනැගිල්ල එක් කරන්න',
      locNamePlaceholder: 'ශාලාවේ හෝ පහසුකමේ නම',
      locCodePlaceholder: 'කේතය (උදා. LH-C3)',
      locBuildingPlaceholder: 'ගොඩනැගිල්ලේ නම',
      locFloorPlaceholder: 'මහල',
      saveLocBtn: 'පරිශ්‍ර ස්ථානය සුරකින්න',
      registeredLocsTitle: 'ලියාපදිංචි ශාලා සහ ගොඩනැගිලි',
      addNoticeTitle: 'නිල නිවේදනයක් පළ කරන්න',
      noticeHeadlinePlaceholder: 'සිරස්තලය',
      noticeBodyPlaceholder: 'නිවේදන අන්තර්ගතය...',
      publishNoticeBtn: 'නිවේදනය පළ කරන්න',
      activeNoticesTitle: 'ක්‍රියාකාරී නිවේදන',
      allBookingsTitle: 'සමස්ත උපදේශන වෙන්කරවා ගැනීම්',
      noBookings: 'උපදේශන වෙන්කරවා ගැනීම් වාර්තා වී නොමැත.',
      colStudent: 'ශිෂ්‍යයා',
      colTopic: 'මාතෘකාව',
      colStatus: 'තත්ත්වය',
      colSubmitted: 'යොමු කළ දිනය',
    },
    profile: {
      title: 'පැතිකඩ සහ ගිණුම් සැකසුම්',
      subtitle:
        'ඔබගේ විශ්වවිද්‍යාල පැතිකඩ, කැමති AI භාෂාව සහ අධ්‍යයන සම්බන්ධතා විස්තර යාවත්කාලීන කරන්න.',
      fullNameLabel: 'සම්පූර්ණ නම',
      preferredLangLabel: 'කැමති අතුරුමුහුණත සහ AI භාෂාව',
      phoneLabel: 'දුරකථන අංකය',
      departmentLabel: 'දෙපාර්තමේන්තුව',
      studentNumberLabel: 'ශිෂ්‍ය ලියාපදිංචි අංකය',
      semesterLabel: 'වත්මන් අධ්‍යයන වාරය',
      officeLabel: 'කාර්යාල ස්ථානය',
      specializationLabel: 'පර්යේෂණ විශේෂීකරණය',
      bioLabel: 'අධ්‍යයන විස්තරය',
      saveBtn: 'පැතිකඩ සුරකින්න',
      savingBtn: 'සුරකිමින්...',
      savedNotice: 'පැතිකඩ සැකසුම් සුරකින ලදී.',
      assignedFallback: 'පවරා ඇත',
    },
    common: {
      searchPlaceholder: 'පාඨමාලා, නීති, කාර්යාල සොයන්න...',
      save: 'සුරකින්න',
      cancel: 'අවලංගු කරන්න',
      delete: 'මකන්න',
      add: 'එක් කරන්න',
      loading: 'පූරණය වෙමින්...',
      loadingWorkspace: 'UNIQORA වැඩබිම පූරණය වෙමින්...',
      signOut: 'පිටවන්න',
      notifications: 'දැනුම්දීම්',
      noNotifications: 'තවමත් දැනුම්දීම් නොමැත.',
      markAllRead: 'සියල්ල කියවූ ලෙස සලකුණු කරන්න',
      copy: 'පිටපත් කරන්න',
      copied: 'පිටපත් කරන ලදී',
      languageLabel: 'භාෂාව',
    },
    interactive: {
      quickSearchBtn: 'ඉක්මන් සෙවුම',
      quickSearchPlaceholder: 'පිටුවකට යන්න, පැවරුම් සොයන්න, නැතහොත් AI වෙතින් අසන්න...',
      quickSearchHint: '↑↓ සංචලනයට, Enter තේරීමට, Esc වැසීමට',
      askAiPromptPrefix: 'UNIQORA AI වෙතින් අසන්න:',
      askAiAbout: 'මේ ගැන AI වෙතින් අසන්න',
      noResults: 'ගැළපෙන පිටු හෝ අයිතම හමු නොවීය.',
      sectionPages: 'පිටු',
      sectionAssignments: 'පැවරුම්',
      sectionAnnouncements: 'නිවේදන',
      sectionActions: 'ඉක්මන් ක්‍රියා',
      toggleThemeAction: 'ආලෝක / අඳුරු තේමාව මාරු කරන්න',
      timerTitle: 'අධ්‍යයන කාල ගණකය',
      timerFocus: 'අවධානය 25මි',
      timerBreak: 'විවේකය 5මි',
      timerStart: 'ආරම්භ කරන්න',
      timerPause: 'නවතන්න',
      timerReset: 'යළි පිහිටුවන්න',
      timerSelectTask: 'අවධානය යොමු කරන පැවරුම (විකල්ප)',
      timerDoneMessage: 'සැසිය අවසන්! විශිෂ්ටයි.',
      savedTab: 'සුරැකි',
      saveBookmark: 'සුරකින්න',
      removeBookmark: 'සුරැකි',
      savedToast: 'පිටුසන් වෙත සුරකින ලදී',
      removedToast: 'පිටුසන් වෙතින් ඉවත් කරන ලදී',
      copiedToast: 'පිටපත් කරන ලදී',
      resetFilters: 'පෙරහන් යළි පිහිටුවන්න',
      showingRecords: 'පෙන්වන්නේ:',
      closeModal: 'වසන්න',
      openDetails: 'විස්තර',
      viewList: 'ලැයිස්තුව',
      viewBoard: 'පුවරුව',
      moveToPending: 'පොරොත්තු ලෙස',
      moveToDone: 'සම්පූර්ණයි',
      clickBarHint: 'දේශන බැලීමට ඕනෑම දිනයක් ක්ලික් කරන්න',
      scheduledOnDay: 'සැලසුම් කළ දේශන:',
      noClassesDay: 'සාමාන්‍ය දේශන නොමැත.',
      studyPlanBtn: 'AI අධ්‍යයන සැලැස්ම',
      openNavigator: 'සිතියමේ බලන්න',
      nextClassLabel: 'ඊළඟ දේශනය',
    },
    announcementsPage: {
      title: 'විශ්වවිද්‍යාල නිවේදන',
      subtitleStaff:
        'වවුනියාව විශ්වවිද්‍යාල සිසුන් සහ කාර්ය මණ්ඩලය සඳහා නිල නිවේදන පළ කිරීම, පින් කිරීම සහ සංස්කරණය කිරීම.',
      subtitleStudent:
        'කථිකාචාර්යවරුන් සහ පරිපාලනය විසින් නිකුත් කරන ලද නවතම නිල නිවේදන බලන්න.',
      newBtn: 'නව නිවේදනයක්',
      editTitle: 'නිවේදනය සංස්කරණය කරන්න',
      publishTitle: 'නව නිවේදනයක් පළ කරන්න',
      headlineLabel: 'ශීර්ෂ පාඨය',
      headlinePlaceholder: 'උදා: මධ්‍ය-වාරික ප්‍රායෝගික පරීක්ෂණය වෙනස් කිරීම',
      bodyLabel: 'නිවේදන විස්තර',
      bodyPlaceholder: 'පැහැදිලි උපදෙස්, දින, ශාලා හෝ සබැඳි ලියන්න...',
      categoryLabel: 'කාණ්ඩය',
      languageLabel: 'භාෂාව',
      priorityLabel: 'ප්‍රමුඛතාව',
      pinLabel: 'ඉහළින්ම පින් කරන්න',
      publishBtn: 'පළ කර සැමට දන්වන්න',
      saveBtn: 'වෙනස්කම් සුරකින්න',
      publishingBtn: 'සුරකිමින්...',
      allLanguages: 'සියලුම භාෂා',
      filterAll: 'සියල්ල',
      filterUrgent: 'හදිසි',
      filterPinned: 'පින් කළ',
      searchPlaceholder: 'නිවේදන, කර්තෘ හෝ මාතෘකා සොයන්න...',
      statTotal: 'මුළු නිවේදන',
      statPinned: 'පින් කළ',
      statUrgent: 'හදිසි',
      statMine: 'ඔබ පළ කළ',
      pinnedBadge: 'පින් කළා',
      pinAction: 'පින් කරන්න',
      unpinAction: 'ඉවත් කරන්න',
      editAction: 'සංස්කරණය',
      deleteAction: 'මකන්න',
      emptyTitle: 'පෙරහන් වලට ගැලපෙන නිවේදන නොමැත',
      emptyDesc: 'සියලුම නිවේදන බැලීමට භාෂාව හෝ පෙරහන් වෙනස් කරන්න.',
      publishedToast: 'නිවේදනය පළ කර පරිශීලකයින්ට දැනුම් දෙන ලදී.',
      updatedToast: 'නිවේදනය යාවත්කාලීන කරන ලදී.',
      deletedToast: 'නිවේදනය මකා දමන ලදී.',
      pinnedToast: 'නිවේදනය ඉහළට පින් කරන ලදී.',
      unpinnedToast: 'පින් කිරීම ඉවත් කරන ලදී.',
      postedBy: 'පළ කළේ',
      manageBtn: 'පළ කරන්න / කළමනාකරණය',
      viewAllBtn: 'සියල්ල බලන්න',
      audienceLabel: 'පළ කළ යුත්තේ කාටද',
      audienceEveryone: 'සැමට',
      audienceStudent: 'සිසුන්',
      audienceLecturer: 'කථිකාචාර්යවරුන්',
      audienceAllFilter: 'සියලුම පාර්ශව',
    },
    expo: {
      openTourBtn: 'ප්‍රදර්ශන මාර්ගෝපදේශය',
      modalTitle: 'UNIQORA · ICT ප්‍රදර්ශන සජීවී හඳුන්වාදීම',
      modalSubtitle:
        'වවුනියාව විශ්වවිද්‍යාල සිසුන්, කථිකාචාර්යවරුන් සහ පරිපාලනය සඳහා නිර්මාණය කළ ප්‍රධාන විශේෂාංග.',
      openFeatureBtn: 'විශේෂාංගය විවෘත කරන්න',
      closeBtn: 'වසන්න',
      stackTitle:
        'React, TypeScript, Express, PostgreSQL, Gemini AI සහ Google Maps සමඟ ගොඩනගා ඇත',
      steps: {
        trilingualTitle: 'ත්‍රිභාෂා වේදිකාව (EN / தமிழ் / සිංහල)',
        trilingualDesc:
          'ඉංග්‍රීසි, දෙමළ සහ සිංහල භාෂා තුනෙන්ම ක්ෂණිකව භාවිත කළ හැක.',
        aiTutorTitle: 'AI අධ්‍යයන සහායක',
        aiTutorDesc:
          'විශ්වවිද්‍යාල පාඨමාලා සහ දත්ත මත පදනම් වූ සජීවී AI මගපෙන්වීම.',
        pdfIntelTitle: 'PDF ලේඛන බුද්ධිය',
        pdfIntelDesc:
          'දේශන සටහන් සාරාංශ, බහුවරණ ප්‍රශ්න සහ ත්‍රිභාෂා පරිවර්තන බවට පත් කරන්න.',
        timetableTitle: 'වර්ණවත් කාලසටහන',
        timetableDesc:
          'ගැටුම් හඳුනාගැනීම, .ics දින දර්ශන නිර්යාතය සහ මුද්‍රණ පහසුකම.',
        announcementsTitle: 'ඉලක්කගත පරිශ්‍ර නිවේදන',
        announcementsDesc:
          'සිසුන්, කථිකාචාර්යවරුන් හෝ සැමට නිවේදන පළ කිරීමේ පහසුකම.',
        navigatorTitle: 'පම්පමඩු පරිශ්‍ර සිතියම',
        navigatorDesc:
          'දේශන ශාලා, විද්‍යාගාර සහ පුස්තකාලය වෙත ඇවිදින දුර සහ මාර්ග පෙන්වයි.',
      },
    },
  },
};

export function getDateLocale(lang: AppLanguage): string {
  return lang === 'ta' ? 'ta-LK' : lang === 'si' ? 'si-LK' : 'en-US';
}

export function translateDay(day: string, lang: AppLanguage): string {
  const days = TRANSLATIONS[lang].days as Record<string, string>;
  return days[day] || day;
}

export function translatePriority(priority: string, lang: AppLanguage): string {
  const map = TRANSLATIONS[lang].priorities as Record<string, string>;
  return map[priority] || priority;
}

export function translateStatus(status: string, lang: AppLanguage): string {
  const map = TRANSLATIONS[lang].statuses as Record<string, string>;
  return map[status.toLowerCase()] || status;
}

export function translateCategory(category: string, lang: AppLanguage): string {
  return (
    TRANSLATIONS[lang].campusInfo.categories[category] ??
    TRANSLATIONS[lang].navigator.categories[category] ??
    category
  );
}

export function translateRole(role: string, lang: AppLanguage): string {
  const map = TRANSLATIONS[lang].roles as Record<string, string>;
  return map[role.toLowerCase()] || role;
}
