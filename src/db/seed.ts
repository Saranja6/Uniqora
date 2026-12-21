import { count, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  announcements,
  assignments,
  campusInfo,
  campusLocations,
  consultationBookings,
  consultationSlots,
  courses,
  lecturers,
  notifications,
  students,
  timetables,
  usageLogs,
  users,
} from './schema.ts';
import { hashPassword } from '../lib/auth-security.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureDemoDataSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = runSeed().catch((err) => {
    seedPromise = null;
    console.error('Demo seed error:', err);
    throw err;
  });
  return seedPromise;
}

async function runSeed(): Promise<void> {
  const existingUsers = await db.select({ value: count() }).from(users);
  if ((existingUsers[0]?.value ?? 0) > 0) {
    return;
  }

  const studentPass = await hashPassword('Student@2026');
  const lecturerPass = await hashPassword('Lecturer@2026');
  const adminPass = await hashPassword('Admin@2026');

  // 1. Seed core demonstration accounts
  const [studentUser] = await db
    .insert(users)
    .values({
      uid: 'demo-student-001',
      email: 'student@campusmate.edu',
      passwordHash: studentPass,
      fullName: 'Ananya Krishnan',
      role: 'student',
      approvalStatus: 'approved',
      preferredLanguage: 'en',
      phone: '+94 77 412 8890',
      bio: 'B.Sc. Computer Science (Hons) undergraduate focusing on Distributed Systems & Applied AI.',
    })
    .returning();

  const [lecturerUser] = await db
    .insert(users)
    .values({
      uid: 'demo-lecturer-001',
      email: 'lecturer@campusmate.edu',
      passwordHash: lecturerPass,
      fullName: 'Dr. Kavinda Perera',
      role: 'lecturer',
      approvalStatus: 'approved',
      preferredLanguage: 'en',
      phone: '+94 11 258 4410',
      bio: 'Senior Lecturer in Machine Learning, Neural Architectures, and Distributed Computing.',
    })
    .returning();

  const [lecturer2User] = await db
    .insert(users)
    .values({
      uid: 'demo-lecturer-002',
      email: 'n.sivakumar@campusmate.edu',
      passwordHash: lecturerPass,
      fullName: 'Prof. Nithya Sivakumar',
      role: 'lecturer',
      approvalStatus: 'approved',
      preferredLanguage: 'ta',
      phone: '+94 11 258 4425',
      bio: 'Associate Professor of Software Engineering & Cloud Architecture.',
    })
    .returning();

  const [adminUser] = await db
    .insert(users)
    .values({
      uid: 'demo-admin-001',
      email: 'admin@campusmate.edu',
      passwordHash: adminPass,
      fullName: 'Meera Subramanian',
      role: 'admin',
      approvalStatus: 'approved',
      preferredLanguage: 'en',
      phone: '+94 11 258 1000',
      bio: 'University of Vavuniya Academic Registrar & UNIQORA Digital Campus Administrator.',
    })
    .returning();

  // 2. Seed student & lecturer profile records
  await db.insert(students).values({
    userId: studentUser.id,
    studentNumber: '2022/ICT/045',
    department: 'Information and Communication Technology',
    faculty: 'Faculty of Technological Studies',
    semester: 'Semester 5',
    gpa: '3.81',
    enrolledCredits: 18,
  });

  const [lec1] = await db
    .insert(lecturers)
    .values({
      userId: lecturerUser.id,
      staffNumber: 'FAC-CS-104',
      department: 'Computer Science',
      title: 'Senior Lecturer',
      officeLocation: 'Computing Tower · Room 402',
      specialization: 'Artificial Intelligence & Distributed Systems',
    })
    .returning();

  const [lec2] = await db
    .insert(lecturers)
    .values({
      userId: lecturer2User.id,
      staffNumber: 'FAC-SE-209',
      department: 'Software Engineering',
      title: 'Associate Professor',
      officeLocation: 'Engineering Block B · Room 215',
      specialization: 'Cloud Architecture & Formal Methods',
    })
    .returning();

  // 3. Seed courses
  const insertedCourses = await db
    .insert(courses)
    .values([
      {
        code: 'CS304',
        title: 'Artificial Intelligence & Reasoning',
        department: 'Computer Science',
        credits: 4,
        semester: 'Semester 5',
        lecturerId: lec1.id,
      },
      {
        code: 'CS301',
        title: 'Distributed Systems & Cloud Computing',
        department: 'Computer Science',
        credits: 4,
        semester: 'Semester 5',
        lecturerId: lec1.id,
      },
      {
        code: 'SE302',
        title: 'Software Architecture & Design Patterns',
        department: 'Software Engineering',
        credits: 3,
        semester: 'Semester 5',
        lecturerId: lec2.id,
      },
      {
        code: 'MA205',
        title: 'Linear Algebra & Stochastic Optimization',
        department: 'Mathematics',
        credits: 3,
        semester: 'Semester 5',
        lecturerId: lec2.id,
      },
      {
        code: 'ENG210',
        title: 'Technical Writing & Research Ethics',
        department: 'Academic Skills',
        credits: 2,
        semester: 'Semester 5',
        lecturerId: lec2.id,
      },
    ])
    .returning();

  const courseByCode = Object.fromEntries(insertedCourses.map((c) => [c.code, c]));

  // 4. Seed assignments relative to current date so Critical / High / Medium / Low always show cleanly
  const now = new Date();
  const addDays = (days: number) =>
    new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  await db.insert(assignments).values([
    {
      userId: studentUser.id,
      courseId: courseByCode['CS304']?.id ?? null,
      courseCode: 'CS304',
      title: 'A* Heuristic Search & Constraint Solver Lab',
      description: 'Implement admissible heuristics and forward checking in Python and submit benchmark report.',
      dueDate: addDays(1),
      status: 'pending',
      estimatedHours: 6,
      reminderEnabled: true,
      isGlobal: true,
    },
    {
      userId: studentUser.id,
      courseId: courseByCode['CS301']?.id ?? null,
      courseCode: 'CS301',
      title: 'Raft Consensus Protocol Simulation',
      description: 'Build leader election and log replication fault-tolerance tests for 5 nodes.',
      dueDate: addDays(3),
      status: 'pending',
      estimatedHours: 8,
      reminderEnabled: true,
      isGlobal: true,
    },
    {
      userId: studentUser.id,
      courseId: courseByCode['SE302']?.id ?? null,
      courseCode: 'SE302',
      title: 'Microservices Event-Driven Architecture ADR',
      description: 'Draft Architecture Decision Records covering idempotency, saga orchestration, and observability.',
      dueDate: addDays(6),
      status: 'pending',
      estimatedHours: 5,
      reminderEnabled: true,
      isGlobal: true,
    },
    {
      userId: studentUser.id,
      courseId: courseByCode['MA205']?.id ?? null,
      courseCode: 'MA205',
      title: 'Singular Value Decomposition Problem Set 4',
      description: 'Complete proofs for low-rank matrix approximation and PCA covariance diagonalization.',
      dueDate: addDays(11),
      status: 'pending',
      estimatedHours: 4,
      reminderEnabled: false,
      isGlobal: true,
    },
    {
      userId: studentUser.id,
      courseId: courseByCode['ENG210']?.id ?? null,
      courseCode: 'ENG210',
      title: 'Literature Review Abstract & Citation Audit',
      description: 'Submit annotated bibliography of 12 peer-reviewed IEEE/ACM papers.',
      dueDate: addDays(-2),
      status: 'completed',
      estimatedHours: 3,
      reminderEnabled: false,
      isGlobal: true,
    },
  ]);

  // 5. Seed timetable & upcoming exam schedule
  await db.insert(timetables).values([
    {
      courseId: courseByCode['CS304']?.id ?? null,
      courseCode: 'CS304',
      courseTitle: 'Artificial Intelligence & Reasoning',
      lecturerName: 'Dr. Kavinda Perera',
      dayOfWeek: 'Monday',
      startTime: '08:30',
      endTime: '10:30',
      hallCode: 'LH-A1',
      hallName: 'Main Lecture Hall A1',
      sessionType: 'Lecture',
      semester: 'Semester 5',
    },
    {
      courseId: courseByCode['CS301']?.id ?? null,
      courseCode: 'CS301',
      courseTitle: 'Distributed Systems & Cloud Computing',
      lecturerName: 'Dr. Kavinda Perera',
      dayOfWeek: 'Tuesday',
      startTime: '10:45',
      endTime: '12:45',
      hallCode: 'LAB-AI',
      hallName: 'AI & Systems Innovation Lab',
      sessionType: 'Lab',
      semester: 'Semester 5',
    },
    {
      courseId: courseByCode['SE302']?.id ?? null,
      courseCode: 'SE302',
      courseTitle: 'Software Architecture & Design Patterns',
      lecturerName: 'Prof. Nithya Sivakumar',
      dayOfWeek: 'Wednesday',
      startTime: '09:00',
      endTime: '11:00',
      hallCode: 'LH-B2',
      hallName: 'Engineering Auditorium B2',
      sessionType: 'Lecture',
      semester: 'Semester 5',
    },
    {
      courseId: courseByCode['MA205']?.id ?? null,
      courseCode: 'MA205',
      courseTitle: 'Linear Algebra & Stochastic Optimization',
      lecturerName: 'Prof. Nithya Sivakumar',
      dayOfWeek: 'Thursday',
      startTime: '13:30',
      endTime: '15:30',
      hallCode: 'LH-A1',
      hallName: 'Main Lecture Hall A1',
      sessionType: 'Tutorial',
      semester: 'Semester 5',
    },
    {
      courseId: courseByCode['ENG210']?.id ?? null,
      courseCode: 'ENG210',
      courseTitle: 'Technical Writing & Research Ethics',
      lecturerName: 'Prof. Nithya Sivakumar',
      dayOfWeek: 'Friday',
      startTime: '10:00',
      endTime: '12:00',
      hallCode: 'LIB-SR2',
      hallName: 'Main Library Seminar Room 2',
      sessionType: 'Lecture',
      semester: 'Semester 5',
    },
    // Upcoming Exams
    {
      courseId: courseByCode['CS304']?.id ?? null,
      courseCode: 'CS304',
      courseTitle: 'Artificial Intelligence & Reasoning (Midterm Exam)',
      lecturerName: 'Dr. Kavinda Perera',
      dayOfWeek: 'Monday',
      startTime: '09:00',
      endTime: '11:30',
      hallCode: 'EXAM-H1',
      hallName: 'Senate Examination Hall 1',
      sessionType: 'Exam',
      examDate: addDays(9).toISOString().slice(0, 10),
      semester: 'Semester 5',
    },
    {
      courseId: courseByCode['CS301']?.id ?? null,
      courseCode: 'CS301',
      courseTitle: 'Distributed Systems & Cloud Computing (Practical Exam)',
      lecturerName: 'Dr. Kavinda Perera',
      dayOfWeek: 'Wednesday',
      startTime: '14:00',
      endTime: '16:30',
      hallCode: 'LAB-AI',
      hallName: 'AI & Systems Innovation Lab',
      sessionType: 'Exam',
      examDate: addDays(14).toISOString().slice(0, 10),
      semester: 'Semester 5',
    },
    {
      courseId: courseByCode['SE302']?.id ?? null,
      courseCode: 'SE302',
      courseTitle: 'Software Architecture & Design Patterns (Written Exam)',
      lecturerName: 'Prof. Nithya Sivakumar',
      dayOfWeek: 'Friday',
      startTime: '09:00',
      endTime: '12:00',
      hallCode: 'EXAM-H1',
      hallName: 'Senate Examination Hall 1',
      sessionType: 'Exam',
      examDate: addDays(18).toISOString().slice(0, 10),
      semester: 'Semester 5',
    },
  ]);

  // 6. Seed multilingual announcements
  await db.insert(announcements).values([
    {
      authorId: adminUser.id,
      authorName: 'Meera Subramanian (Registrar)',
      title: 'Semester 5 Examination Admission Cards Released',
      content: 'Students must download and verify their Semester 5 examination admission cards from the Registrar Desk before December 24. Bring your physical university ID to all examination halls.',
      category: 'Examination',
      language: 'en',
      priority: 'urgent',
      isPinned: true,
    },
    {
      authorId: lecturerUser.id,
      authorName: 'Dr. Kavinda Perera',
      title: 'CS304 AI Lab Extended Computing Hours',
      content: 'The AI & Systems Innovation Lab (Floor 3) will remain open until 21:30 throughout this week to support final A* benchmark testing.',
      category: 'Academic',
      language: 'en',
      priority: 'normal',
      isPinned: false,
    },
    {
      authorId: adminUser.id,
      authorName: 'Meera Subramanian (பதிவாளர்)',
      title: '5-ஆம் பருவத் தேர்வு அனுமதி அட்டைகள் வெளியிடப்பட்டன',
      content: 'மாணவர்கள் தங்களது 5-ஆம் பருவத் தேர்வு அனுமதி அட்டைகளை டிசம்பர் 24-க்குள் பதிவிறக்கம் செய்து சரிபார்க்க வேண்டும். தேர்வு மண்டபத்திற்கு பல்கலைக்கழக அடையாள அட்டையைக் கட்டாயம் கொண்டு வரவும்.',
      category: 'Examination',
      language: 'ta',
      priority: 'urgent',
      isPinned: true,
    },
    {
      authorId: adminUser.id,
      authorName: 'Meera Subramanian (ලේඛකාධිකාරී)',
      title: '5 වන සමාසික විභාග ප්‍රවේශ පත්‍ර නිකුත් කර ඇත',
      content: 'සිසුන් දෙසැම්බර් 24 දිනට පෙර තම විභාග ප්‍රවේශ පත්‍ර බාගත කර පරීක්ෂා කළ යුතුය. සියලුම විභාග ශාලාවලට විශ්වවිද්‍යාල හැඳුනුම්පත රැගෙන එන්න.',
      category: 'Examination',
      language: 'si',
      priority: 'urgent',
      isPinned: true,
    },
  ]);

  // 7. Seed University of Vavuniya Knowledge Base entries (EN / TA / SI) using verified public facts
  await db.insert(campusInfo).values([
    {
      title: 'University of Vavuniya — Faculties & Academic Departments',
      content: 'The University of Vavuniya (Pampaimadu, Mannar Road, Vavuniya, Sri Lanka) has three faculties: (1) Faculty of Applied Sciences — Department of Bio-Science and Department of Physical Science; (2) Faculty of Business Studies — Department of Business Economics, Department of Finance and Accountancy, and Department of Management and Entrepreneurship; (3) Faculty of Technological Studies — Department of Information and Communication Technology (ICT). It also includes the Department of English Language Teaching (DELT). Official website: vau.ac.lk.',
      category: 'Departments',
      language: 'en',
      contactInfo: 'General Admin: +94 24 222 2265 · vau.ac.lk',
      locationRef: 'Pampaimadu Main Campus, Mannar Road',
      isKnowledgeBase: true,
    },
    {
      title: 'Pampaimadu University Library & OPAC Access',
      content: 'The University Library at Pampaimadu serves all three faculties with printed collections, online repositories, and the OPAC digital catalogue. Please contact the Library Desk or check vau.ac.lk for current opening hours and exam-period extensions.',
      category: 'Facilities',
      language: 'en',
      contactInfo: 'Desk: +94 24 222 8239 · Librarian: +94 24 222 0279 · librarian@vau.ac.lk',
      locationRef: 'University Library, Pampaimadu (LIB-01)',
      isKnowledgeBase: true,
    },
    {
      title: 'Vice Chancellor & Registrar Administration Contacts',
      content: 'Postal address: University of Vavuniya, Pampaimadu, Mannar Road, Vavuniya, Sri Lanka. General Administration Telephone/Fax: +94 24 222 2265. Vice Chancellor Office: +94 24 222 2264 (vc@vau.ac.lk). Registrar Office: registrar@vau.ac.lk. For official circulars, exam admission notices, and academic calendars, always verify at vau.ac.lk.',
      category: 'Contacts',
      language: 'en',
      contactInfo: 'vc@vau.ac.lk · registrar@vau.ac.lk · +94 24 222 2265',
      locationRef: 'Administration & Registrar Building (ADM-01)',
      isKnowledgeBase: true,
    },
    {
      title: 'Faculty of Technological Studies (ICT Department)',
      content: 'Located at the Pampaimadu campus, the Faculty of Technological Studies houses the Department of Information and Communication Technology (ICT), offering undergraduate technology programmes including BICT Honours. Confirm specific lab allocations and timetable updates with the department office or faculty noticeboard.',
      category: 'Academic',
      language: 'en',
      contactInfo: 'General Admin: +94 24 222 2265 · vau.ac.lk',
      locationRef: 'Faculty of Technological Studies (FTS-01)',
      isKnowledgeBase: true,
    },
    {
      title: 'Examination Circulars & Official Notices Guidance',
      content: 'For official examination timetables, admission cards, medical deferral forms, and attendance rules at the University of Vavuniya, students should consult official notices published on vau.ac.lk or contact the Registrar Office (registrar@vau.ac.lk). UNIQORA does not invent exam dates or deferral policies absent from official notices.',
      category: 'Examinations',
      language: 'en',
      contactInfo: 'registrar@vau.ac.lk · +94 24 222 2265',
      locationRef: 'Administration & Registrar Building (ADM-01)',
      isKnowledgeBase: true,
    },
    {
      title: 'Department of English Language Teaching (DELT)',
      content: 'DELT supports academic English proficiency and communication courses across the Faculty of Applied Sciences, Faculty of Business Studies, and Faculty of Technological Studies at the University of Vavuniya.',
      category: 'Student Services',
      language: 'en',
      contactInfo: 'General Admin: +94 24 222 2265 · vau.ac.lk',
      locationRef: 'Pampaimadu Main Campus',
      isKnowledgeBase: true,
    },
    {
      title: 'வவுனியா பல்கலைக்கழகம் — பீடங்கள் மற்றும் துறைகள்',
      content: 'வவுனியா பல்கலைக்கழகம் (பம்பைமடு, மன்னார் வீதி, வவுனியா) மூன்று பீடங்களைக் கொண்டுள்ளது: (1) பயன்பாட்டு அறிவியல் பீடம் — உயிரியல் அறிவியல், இயற்பியல் அறிவியல்; (2) வணிக ஆய்வுகள் பீடம் — வணிகப் பொருளியல், நிதி மற்றும் கணக்கியல், முகாமைத்துவம் மற்றும் தொழில்முனைவோர்; (3) தொழில்நுட்ப பீடம் — தகவல் மற்றும் தொடர்பாடல் தொழில்நுட்பம் (ICT). மேலும் ஆங்கில மொழி கற்பித்தல் துறை (DELT) இயங்குகிறது.',
      category: 'Departments',
      language: 'ta',
      contactInfo: 'பொது நிர்வாகம்: +94 24 222 2265 · vau.ac.lk',
      locationRef: 'பம்பைமடு பிரதான வளாகம்',
      isKnowledgeBase: true,
    },
    {
      title: 'பம்பைமடு பல்கலைக்கழக நூலகம் & தொடர்பு விவரங்கள்',
      content: 'வவுனியா பல்கலைக்கழக நூலகம் மூன்று பீட மாணவர்களுக்கும் நூல்கள், மின்னணு களஞ்சியங்கள் மற்றும் OPAC சேவைகளை வழங்குகிறது. தற்போதைய திறப்பு நேரங்களை உறுதிசெய்ய நூலக உதவி மேசை அல்லது vau.ac.lk இணையதளத்தைத் தொடர்பு கொள்ளவும்.',
      category: 'Facilities',
      language: 'ta',
      contactInfo: 'நூலக மேசை: +94 24 222 8239 · நூலகர்: +94 24 222 0279 · librarian@vau.ac.lk',
      locationRef: 'பல்கலைக்கழக நூலகம், பம்பைமடு (LIB-01)',
      isKnowledgeBase: true,
    },
    {
      title: 'துணைவேந்தர் & பதிவாளர் நிர்வாகத் தொடர்புகள்',
      content: 'அஞ்சல் முகவரி: வவுனியா பல்கலைக்கழகம், பம்பைமடு, மன்னார் வீதி, வவுனியா. பொது நிர்வாகம்: +94 24 222 2265. துணைவேந்தர் அலுவலகம்: +94 24 222 2264 (vc@vau.ac.lk). பதிவாளர் அலுவலகம்: registrar@vau.ac.lk. அதிகாரப்பூர்வ சுற்றறிக்கைகளுக்கு vau.ac.lk இணையதளத்தைப் பார்க்கவும்.',
      category: 'Contacts',
      language: 'ta',
      contactInfo: 'vc@vau.ac.lk · registrar@vau.ac.lk · +94 24 222 2265',
      locationRef: 'நிர்வாக மற்றும் பதிவாளர் கட்டிடம் (ADM-01)',
      isKnowledgeBase: true,
    },
    {
      title: 'தொழில்நுட்ப பீடம் (ICT துறை)',
      content: 'பம்பைமடு வளாகத்தில் அமைந்துள்ள தொழில்நுட்ப பீடம் தகவல் மற்றும் தொடர்பாடல் தொழில்நுட்பத் துறையைக் (ICT) கொண்டுள்ளது. ஆய்வக ஒதுக்கீடுகள் மற்றும் கால அட்டவணை மாற்றங்களைத் துறை அலுவலகத்தில் உறுதிசெய்யவும்.',
      category: 'Academic',
      language: 'ta',
      contactInfo: 'பொது நிர்வாகம்: +94 24 222 2265 · vau.ac.lk',
      locationRef: 'தொழில்நுட்ப பீடம் (FTS-01)',
      isKnowledgeBase: true,
    },
    {
      title: 'தேர்வு சுற்றறிக்கைகள் & அதிகாரப்பூர்வ அறிவிப்புகள்',
      content: 'தேர்வு கால அட்டவணைகள், அனுமதி அட்டைகள், மருத்துவ விடுமுறை விண்ணப்பங்கள் மற்றும் வருகை விதிகளுக்கு vau.ac.lk அல்லது பதிவாளர் அலுவலகத்தைத் (registrar@vau.ac.lk) தொடர்பு கொள்ளவும்.',
      category: 'Examinations',
      language: 'ta',
      contactInfo: 'registrar@vau.ac.lk · +94 24 222 2265',
      locationRef: 'நிர்வாக மற்றும் பதிவாளர் கட்டிடம் (ADM-01)',
      isKnowledgeBase: true,
    },
    {
      title: 'ஆங்கில மொழி கற்பித்தல் துறை (DELT)',
      content: 'பயன்பாட்டு அறிவியல், வணிக ஆய்வுகள் மற்றும் தொழில்நுட்ப பீட மாணவர்களுக்கு ஆங்கில மொழித் திறன் மற்றும் தொடர்பாடல் பாடங்களை DELT வழங்குகிறது.',
      category: 'Student Services',
      language: 'ta',
      contactInfo: 'பொது நிர்வாகம்: +94 24 222 2265 · vau.ac.lk',
      locationRef: 'பம்பைமடு பிரதான வளாகம்',
      isKnowledgeBase: true,
    },
    {
      title: 'වවුනියාව විශ්වවිද්‍යාලය — පීඨ සහ දෙපාර්තමේන්තු',
      content: 'වවුනියාව විශ්වවිද්‍යාලයේ (පම්පෛමඩු, මන්නාරම පාර, වවුනියාව) ප්‍රධාන පීඨ තුනකි: (1) ව්‍යවහාරික විද්‍යා පීඨය — ජෛව විද්‍යා, භෞතික විද්‍යා; (2) ව්‍යාපාර අධ්‍යයන පීඨය — ව්‍යාපාර ආර්ථික විද්‍යා, මූල්‍ය සහ ගිණුම්කරණ, කළමනාකරණ සහ ව්‍යවසායකත්ව; (3) තාක්ෂණ පීඨය — තොරතුරු හා සන්නිවේදන තාක්ෂණ (ICT). ඊට අමතරව ඉංග්‍රීසි භාෂා ඉගැන්වීමේ දෙපාර්තමේන්තුව (DELT) පිහිටා ඇත.',
      category: 'Departments',
      language: 'si',
      contactInfo: 'ප්‍රධාන පරිපාලනය: +94 24 222 2265 · vau.ac.lk',
      locationRef: 'පම්පෛමඩු ප්‍රධාන පරිශ්‍රය',
      isKnowledgeBase: true,
    },
    {
      title: 'පම්පෛමඩු විශ්වවිද්‍යාල පුස්තකාලය සහ නිල සම්බන්ධතා',
      content: 'වවුනියාව විශ්වවිද්‍යාල පුස්තකාලය පීඨ තුනෙහිම සිසුන් සඳහා පොත්පත්, ඩිජිටල් දත්ත සමුදායන් සහ OPAC පහසුකම් සපයයි. නිවැරදි විවෘත වේලාවන් සඳහා පුස්තකාල කවුළුව හෝ vau.ac.lk වෙබ් අඩවිය පරීක්ෂා කරන්න.',
      category: 'Facilities',
      language: 'si',
      contactInfo: 'පුස්තකාලය: +94 24 222 8239 · පුස්තකාලයාධිපති: +94 24 222 0279 · librarian@vau.ac.lk',
      locationRef: 'විශ්වවිද්‍යාල පුස්තකාලය, පම්පෛමඩු (LIB-01)',
      isKnowledgeBase: true,
    },
    {
      title: 'උපකුලපති සහ ලේඛකාධිකාරී පරිපාලන සම්බන්ධතා',
      content: 'තැපැල් ලිපිනය: වවුනියාව විශ්වවිද්‍යාලය, පම්පෛමඩු, මන්නාරම පාර, වවුනියාව. ප්‍රධාන පරිපාලනය: +94 24 222 2265. උපකුලපති කාර්යාලය: +94 24 222 2264 (vc@vau.ac.lk). ලේඛකාධිකාරී කාර්යාලය: registrar@vau.ac.lk. නිල චක්‍රලේඛ සඳහා vau.ac.lk පරීක්ෂා කරන්න.',
      category: 'Contacts',
      language: 'si',
      contactInfo: 'vc@vau.ac.lk · registrar@vau.ac.lk · +94 24 222 2265',
      locationRef: 'පරිපාලන සහ ලේඛකාධිකාරී ගොඩනැගිල්ල (ADM-01)',
      isKnowledgeBase: true,
    },
    {
      title: 'තාක්ෂණ පීඨය (ICT දෙපාර්තමේන්තුව)',
      content: 'පම්පෛමඩු පරිශ්‍රයේ පිහිටි තාක්ෂණ පීඨයේ තොරතුරු හා සන්නිවේදන තාක්ෂණ දෙපාර්තමේන්තුව (ICT) පිහිටා ඇත. විද්‍යාගාර වෙන්කිරීම් සහ කාලසටහන් යාවත්කාලීන කිරීම් දෙපාර්තමේන්තු කාර්යාලයෙන් තහවුරු කරන්න.',
      category: 'Academic',
      language: 'si',
      contactInfo: 'ප්‍රධාන පරිපාලනය: +94 24 222 2265 · vau.ac.lk',
      locationRef: 'තාක්ෂණ පීඨය (FTS-01)',
      isKnowledgeBase: true,
    },
    {
      title: 'විභාග චක්‍රලේඛ සහ නිල නිවේදන මාර්ගෝපදේශ',
      content: 'විභාග කාලසටහන්, ප්‍රවේශ පත්‍ර, වෛද්‍ය සහතික ඉදිරිපත් කිරීම සහ පැමිණීමේ නීති සඳහා vau.ac.lk වෙබ් අඩවිය හෝ ලේඛකාධිකාරී කාර්යාලය (registrar@vau.ac.lk) සම්බන්ධ කරගන්න.',
      category: 'Examinations',
      language: 'si',
      contactInfo: 'registrar@vau.ac.lk · +94 24 222 2265',
      locationRef: 'පරිපාලන සහ ලේඛකාධිකාරී ගොඩනැගිල්ල (ADM-01)',
      isKnowledgeBase: true,
    },
    {
      title: 'ඉංග්‍රීසි භාෂා ඉගැන්වීමේ දෙපාර්තමේන්තුව (DELT)',
      content: 'ව්‍යවහාරික විද්‍යා, ව්‍යාපාර අධ්‍යයන සහ තාක්ෂණ පීඨවල සිසුන් සඳහා අධ්‍යයන ඉංග්‍රීසි සහ සන්නිවේදන පාඨමාලා DELT මගින් පවත්වනු ලැබේ.',
      category: 'Student Services',
      language: 'si',
      contactInfo: 'ප්‍රධාන පරිපාලනය: +94 24 222 2265 · vau.ac.lk',
      locationRef: 'පම්පෛමඩු ප්‍රධාන පරිශ්‍රය',
      isKnowledgeBase: true,
    },
  ]);

  // 8. Seed consultation slots & bookings
  const [slot1, slot2, slot3] = await db
    .insert(consultationSlots)
    .values([
      {
        lecturerId: lec1.id,
        lecturerName: 'Dr. Kavinda Perera',
        department: 'Computer Science',
        slotDate: addDays(1).toISOString().slice(0, 10),
        startTime: '14:00',
        endTime: '14:30',
        location: 'Computing Tower · Room 402',
        mode: 'In-Person',
        isAvailable: false,
      },
      {
        lecturerId: lec1.id,
        lecturerName: 'Dr. Kavinda Perera',
        department: 'Computer Science',
        slotDate: addDays(2).toISOString().slice(0, 10),
        startTime: '15:00',
        endTime: '15:30',
        location: 'Computing Tower · Room 402',
        mode: 'In-Person',
        isAvailable: true,
      },
      {
        lecturerId: lec2.id,
        lecturerName: 'Prof. Nithya Sivakumar',
        department: 'Software Engineering',
        slotDate: addDays(3).toISOString().slice(0, 10),
        startTime: '11:00',
        endTime: '11:30',
        location: 'Virtual Meet Room B',
        mode: 'Online',
        isAvailable: true,
      },
      {
        lecturerId: lec2.id,
        lecturerName: 'Prof. Nithya Sivakumar',
        department: 'Software Engineering',
        slotDate: addDays(4).toISOString().slice(0, 10),
        startTime: '14:30',
        endTime: '15:00',
        location: 'Engineering Block B · Room 215',
        mode: 'In-Person',
        isAvailable: true,
      },
    ])
    .returning();

  await db.insert(consultationBookings).values({
    slotId: slot1.id,
    studentUserId: studentUser.id,
    studentName: studentUser.fullName,
    studentEmail: studentUser.email,
    topic: 'CS304 Heuristic Admissibility & Final Project Proposal',
    notes: 'Would like feedback on our Graph Neural Network pruning baseline.',
    status: 'pending',
  });

  // Keep reference so TypeScript doesn't flag unused variables
  void slot2;
  void slot3;

  // 9. Seed University of Vavuniya (Pampaimadu) Campus Navigator Locations
  await db.insert(campusLocations).values([
    {
      name: 'University Library (Pampaimadu)',
      code: 'LIB-01',
      category: 'Library',
      building: 'Central Library Building',
      floor: 'Pampaimadu Campus',
      capacity: 400,
      lat: 8.7580,
      lng: 80.3694,
      svgX: 28,
      svgY: 32,
      description: 'University of Vavuniya main library serving all three faculties with collections and OPAC access. Desk: +94 24 222 8239.',
      hours: 'Check vau.ac.lk',
    },
    {
      name: 'Faculty of Technological Studies (ICT)',
      code: 'FTS-01',
      category: 'Lecture Hall',
      building: 'Technological Studies Complex',
      floor: 'Pampaimadu Campus',
      capacity: 220,
      lat: 8.7586,
      lng: 80.3706,
      svgX: 54,
      svgY: 24,
      description: 'Home to the Department of Information and Communication Technology (ICT) and lecture halls.',
      hours: 'Weekday hours',
    },
    {
      name: 'Faculty of Applied Sciences',
      code: 'FAS-01',
      category: 'Laboratory',
      building: 'Applied Sciences Complex',
      floor: 'Pampaimadu Campus',
      capacity: 160,
      lat: 8.7583,
      lng: 80.3714,
      svgX: 68,
      svgY: 35,
      description: 'Houses the Department of Bio-Science and Department of Physical Science laboratories and lecture rooms.',
      hours: 'Weekday hours',
    },
    {
      name: 'Faculty of Business Studies',
      code: 'FBS-01',
      category: 'Lecture Hall',
      building: 'Business Studies Block',
      floor: 'Pampaimadu Campus',
      capacity: 200,
      lat: 8.7570,
      lng: 80.3712,
      svgX: 76,
      svgY: 64,
      description: 'Business Economics, Finance & Accountancy, and Management & Entrepreneurship departments.',
      hours: 'Weekday hours',
    },
    {
      name: 'Administration & Registrar Building',
      code: 'ADM-01',
      category: 'Admin Office',
      building: 'University Administration',
      floor: 'Mannar Road, Pampaimadu',
      capacity: 100,
      lat: 8.7571,
      lng: 80.3692,
      svgX: 22,
      svgY: 70,
      description: 'Vice Chancellor (+94 24 222 2264), Registrar (registrar@vau.ac.lk), and General Admin (+94 24 222 2265).',
      hours: 'Weekday hours',
    },
    {
      name: 'English Language Teaching (DELT) & Student Hub',
      code: 'DELT-01',
      category: 'Student Hub',
      building: 'Student & Academic Commons',
      floor: 'Pampaimadu Campus',
      capacity: 250,
      lat: 8.7577,
      lng: 80.3702,
      svgX: 48,
      svgY: 54,
      description: 'Department of English Language Teaching (DELT) supporting students across all three faculties.',
      hours: 'Weekday hours',
    },
  ]);

  // 10. Seed Notifications & Initial Usage Logs
  await db.insert(notifications).values([
    {
      userId: studentUser.id,
      title: 'Critical Deadline Tomorrow',
      message: 'CS304 A* Heuristic Search & Constraint Solver Lab is due in 1 day.',
      type: 'assignment',
      isRead: false,
    },
    {
      userId: studentUser.id,
      title: 'Exam Admission Cards Ready',
      message: 'Download your Semester 5 admission card from the Registrar portal before Dec 24.',
      type: 'announcement',
      isRead: false,
    },
    {
      userId: lecturerUser.id,
      title: 'New Consultation Request',
      message: 'Ananya Krishnan requested a slot for CS304 Heuristic Admissibility.',
      type: 'consultation',
      isRead: false,
    },
  ]);

  await db.insert(usageLogs).values([
    { userId: studentUser.id, module: 'ai_assistant', action: 'chat_query', language: 'en' },
    { userId: studentUser.id, module: 'document_intel', action: 'summarize_pdf', language: 'en' },
    { userId: studentUser.id, module: 'assignments', action: 'view_prioritized', language: 'ta' },
    { userId: lecturerUser.id, module: 'consultations', action: 'create_slot', language: 'en' },
    { userId: adminUser.id, module: 'announcements', action: 'publish_multilingual', language: 'si' },
    { userId: studentUser.id, module: 'campus_navigator', action: 'compute_route', language: 'en' },
  ]);

  // Ensure student user lookup doesn't trigger unused warning
  await db.select().from(users).where(eq(users.id, studentUser.id)).limit(1);
}
