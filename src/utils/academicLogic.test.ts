import test from 'node:test';
import assert from 'node:assert/strict';
import { EXTRA_UI, localizeText } from '../i18n/localizeContent';
import {
  TRANSLATIONS,
  translateCategory,
  translateDay,
  translatePriority,
  translateRole,
  translateStatus,
} from '../i18n/translations';
import {
  buildTimetableIcs,
  calculateAssignmentStats,
  calculateCampusWalkingEstimate,
  calculateDaysRemaining,
  calculateHoursRemaining,
  computeAssignmentPriority,
  computeHallAvailability,
  detectInputLanguage,
  detectTimetableConflicts,
  filterCampusInfo,
  findConsultationSlotOverlap,
  findTimetableHallOrLecturerConflict,
  getCourseColorTone,
  getTimetableSessionHours,
  isAnnouncementVisibleToUser,
  parseSseFrames,
  retrieveRelevantKnowledgeSources,
  sortAnnouncementsByPinned,
  sortAssignmentsByUrgency,
  sortTimetableByTime,
  validateAnnouncementInput,
  validateAssignmentInput,
  validateRegistrationInput,
  validateTimetableInput,
} from './academicLogic';

const REF_NOW = new Date('2026-12-17T10:00:00Z');

test('calculateDaysRemaining computes accurate calendar day offsets', () => {
  assert.equal(calculateDaysRemaining('2026-12-17T23:59:00Z', REF_NOW), 0);
  assert.equal(calculateDaysRemaining('2026-12-18T12:00:00Z', REF_NOW), 1);
  assert.equal(calculateDaysRemaining('2026-12-20T12:00:00Z', REF_NOW), 3);
  assert.equal(calculateDaysRemaining('2026-12-15T12:00:00Z', REF_NOW), -2);
});

test('computeAssignmentPriority maps status and deadline proximity to 4 tiers (<24h, 1-2d, 3-5d, >5d)', () => {
  assert.equal(computeAssignmentPriority('2026-12-16T12:00:00Z', 'pending', REF_NOW), 'Critical'); // overdue
  assert.equal(computeAssignmentPriority('2026-12-18T06:00:00Z', 'pending', REF_NOW), 'Critical'); // 20h (<24h)
  assert.equal(computeAssignmentPriority('2026-12-18T12:00:00Z', 'pending', REF_NOW), 'High'); // 26h (1-2d)
  assert.equal(computeAssignmentPriority('2026-12-19T12:00:00Z', 'pending', REF_NOW), 'High'); // 2d
  assert.equal(computeAssignmentPriority('2026-12-22T12:00:00Z', 'pending', REF_NOW), 'Medium'); // 5d
  assert.equal(computeAssignmentPriority('2026-12-24T12:00:00Z', 'pending', REF_NOW), 'Low'); // 7d (>5d)
  assert.equal(computeAssignmentPriority('2026-12-17T12:00:00Z', 'completed', REF_NOW), 'Low');
  assert.equal(calculateHoursRemaining('2026-12-18T06:00:00Z', REF_NOW), 20);
});

test('sortAssignmentsByUrgency places pending Critical before High/Medium and completed last', () => {
  const list = [
    { id: 1, title: 'Done Early', courseCode: 'CS301', dueDate: '2026-12-18T06:00:00Z', status: 'completed' },
    { id: 2, title: 'Far Task', courseCode: 'CS302', dueDate: '2026-12-30T12:00:00Z', status: 'pending' },
    { id: 3, title: 'Urgent Lab', courseCode: 'CS303', dueDate: '2026-12-18T06:00:00Z', status: 'pending' },
    { id: 4, title: 'Medium Essay', courseCode: 'CS304', dueDate: '2026-12-22T12:00:00Z', status: 'pending' },
  ];
  const sorted = sortAssignmentsByUrgency(list, REF_NOW);
  assert.deepEqual(
    sorted.map((x) => x.id),
    [3, 4, 2, 1],
  );
  assert.equal(sorted[0].priority, 'Critical');
  assert.equal(sorted[0].isUrgent, true);
  assert.equal(sorted[3].isUrgent, false);
});

test('calculateAssignmentStats computes completion percentage and priority counts', () => {
  const stats = calculateAssignmentStats(
    [
      { id: 1, title: 'A1', courseCode: 'CS1', dueDate: '2026-12-18T06:00:00Z', status: 'pending' }, // Critical (20h)
      { id: 2, title: 'A2', courseCode: 'CS1', dueDate: '2026-12-19T12:00:00Z', status: 'pending' }, // High (2d)
      { id: 3, title: 'A3', courseCode: 'CS1', dueDate: '2026-12-20T12:00:00Z', status: 'completed' }, // Done
      { id: 4, title: 'A4', courseCode: 'CS1', dueDate: '2026-12-15T12:00:00Z', status: 'pending' }, // Overdue -> Critical
    ],
    REF_NOW,
  );
  assert.equal(stats.total, 4);
  assert.equal(stats.completed, 1);
  assert.equal(stats.pending, 3);
  assert.equal(stats.critical, 2);
  assert.equal(stats.high, 1);
  assert.equal(stats.overdue, 1);
  assert.equal(stats.completionRate, 25);
});

test('filterCampusInfo filters by query, category, and language', () => {
  const entries = [
    { id: 1, title: 'Main Library Hours', content: 'Open until 10pm', category: 'Facilities', language: 'en' },
    { id: 2, title: 'நூலக நேரங்கள்', content: 'இரவு 10 மணி வரை', category: 'Facilities', language: 'ta' },
    { id: 3, title: 'Exam Guidelines', content: 'Bring student ID', category: 'Examinations', language: 'en' },
  ];
  assert.equal(filterCampusInfo(entries, 'library', 'Facilities', 'en').length, 1);
  assert.equal(filterCampusInfo(entries, '', 'Facilities', 'all').length, 2);
  assert.equal(filterCampusInfo(entries, '', 'All', 'ta').length, 1);
});

test('validation helpers catch missing or malformed inputs', () => {
  assert.ok(validateRegistrationInput({
    fullName: 'A',
    email: 'bad',
    password: '123',
    studentNumber: '',
    department: '',
  }));
  assert.equal(
    validateRegistrationInput({
      fullName: 'Ananya Krishnan',
      email: 'ananya@campusmate.edu',
      password: 'Password123',
      studentNumber: 'CS202401',
      department: 'Computer Science',
    }),
    null,
  );
  assert.ok(validateAssignmentInput({ title: '', courseCode: 'CS', dueDate: 'invalid' }));
  assert.equal(
    validateAssignmentInput({ title: 'Neural Nets Lab', courseCode: 'CS402', dueDate: '2026-12-21' }),
    null,
  );
});

test('calculateCampusWalkingEstimate returns positive walking distance and minutes', () => {
  const est = calculateCampusWalkingEstimate(
    { lat: 8.7580, lng: 80.3694 },
    { lat: 8.7586, lng: 80.3714 },
  );
  assert.ok(est.distanceMeters > 200);
  assert.ok(est.walkingMinutes >= 3);
});

test('all translation bundles (en, ta, si) define non-empty keys across all views', () => {
  const checkObject = (obj: unknown, pathPrefix: string) => {
    assert.ok(obj && typeof obj === 'object', `Missing object at ${pathPrefix}`);
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      const nextPath = `${pathPrefix}.${k}`;
      if (typeof v === 'string') {
        assert.ok(v.trim().length > 0, `Empty translation string at ${nextPath}`);
      } else if (Array.isArray(v)) {
        assert.ok(v.length > 0, `Empty translation array at ${nextPath}`);
      } else {
        checkObject(v, nextPath);
      }
    }
  };

  for (const lang of ['en', 'ta', 'si'] as const) {
    checkObject(TRANSLATIONS[lang], lang);
    assert.notEqual(translateDay('Monday', lang), '');
    assert.notEqual(translatePriority('Critical', lang), '');
    assert.notEqual(translateStatus('pending', lang), '');
    assert.notEqual(translateCategory('Library', lang), '');
    assert.notEqual(translateRole('student', lang), '');
  }
  assert.notEqual(translateDay('Monday', 'ta'), 'Monday');
  assert.notEqual(translateDay('Monday', 'si'), 'Monday');
});

test('parseSseFrames incrementally parses complete events and preserves trailing remainder', () => {
  const chunk1 = 'data: {"type":"meta","id":1}\n\ndata: {"type":"delta","text":"Hel';
  const res1 = parseSseFrames<{ type: string; id?: number; text?: string }>(chunk1);
  assert.equal(res1.events.length, 1);
  assert.equal(res1.events[0].type, 'meta');

  const chunk2 = `${res1.remainder}lo"}\n\ndata: {"type":"done"}\n\n`;
  const res2 = parseSseFrames<{ type: string; text?: string }>(chunk2);
  assert.equal(res2.events.length, 2);
  assert.equal(res2.events[0].text, 'Hello');
  assert.equal(res2.events[1].type, 'done');
  assert.equal(res2.remainder, '');
});

test('validateAnnouncementInput enforces headline, content, and language rules', () => {
  assert.ok(validateAnnouncementInput({ title: 'A', content: 'Valid body text' }));
  assert.ok(validateAnnouncementInput({ title: 'Valid Title', content: 'Hi' }));
  assert.ok(
    validateAnnouncementInput({
      title: 'Valid Title',
      content: 'Valid body text',
      language: 'fr',
    }),
  );
  assert.equal(
    validateAnnouncementInput({
      title: 'Mid-Semester Exam Schedule',
      content: 'Exams commence next Monday in Hall A.',
      language: 'en',
    }),
    null,
  );
});

test('sortAnnouncementsByPinned orders pinned notices first and newest before older', () => {
  const sorted = sortAnnouncementsByPinned([
    { id: 1, isPinned: false, priority: 'normal', createdAt: '2026-12-18T08:00:00Z' },
    { id: 2, isPinned: true, priority: 'normal', createdAt: '2026-12-10T08:00:00Z' },
    { id: 3, isPinned: false, priority: 'urgent', createdAt: '2026-12-19T08:00:00Z' },
    { id: 4, isPinned: true, priority: 'urgent', createdAt: '2026-12-17T08:00:00Z' },
  ]);
  assert.deepEqual(
    sorted.map((a) => a.id),
    [4, 2, 3, 1],
  );
});

test('isAnnouncementVisibleToUser enforces everyone/student/lecturer audience rules', () => {
  const everyoneNotice = { targetAudience: 'everyone', authorId: 1 };
  const studentNotice = { targetAudience: 'student', authorId: 2 };
  const lecturerNotice = { targetAudience: 'lecturer', authorId: 1 };

  const student = { id: 10, role: 'student' };
  const otherLecturer = { id: 20, role: 'lecturer' };
  const authorLecturer = { id: 2, role: 'lecturer' };
  const admin = { id: 1, role: 'admin' };

  assert.equal(isAnnouncementVisibleToUser(everyoneNotice, student), true);
  assert.equal(isAnnouncementVisibleToUser(studentNotice, student), true);
  assert.equal(isAnnouncementVisibleToUser(lecturerNotice, student), false);

  assert.equal(isAnnouncementVisibleToUser(everyoneNotice, otherLecturer), true);
  assert.equal(isAnnouncementVisibleToUser(lecturerNotice, otherLecturer), true);
  assert.equal(isAnnouncementVisibleToUser(studentNotice, otherLecturer), false);
  // Author lecturer can always see their own student-targeted post
  assert.equal(isAnnouncementVisibleToUser(studentNotice, authorLecturer), true);

  // Admin sees everything
  assert.equal(isAnnouncementVisibleToUser(studentNotice, admin), true);
  assert.equal(isAnnouncementVisibleToUser(lecturerNotice, admin), true);

  assert.ok(
    validateAnnouncementInput({
      title: 'Valid Headline',
      content: 'Valid announcement body text.',
      targetAudience: 'parents',
    }),
  );
  assert.equal(
    validateAnnouncementInput({
      title: 'Valid Headline',
      content: 'Valid announcement body text.',
      targetAudience: 'student',
    }),
    null,
  );
});

test('validateTimetableInput enforces required fields and endTime after startTime', () => {
  assert.ok(
    validateTimetableInput({
      courseCode: 'CS',
      courseTitle: 'Algorithms',
      lecturerName: 'Dr. Perera',
      startTime: '11:00',
      endTime: '10:00',
    }),
  );
  assert.ok(
    validateTimetableInput({
      courseCode: 'CS304',
      courseTitle: 'Algorithms',
      lecturerName: 'Dr. Perera',
      dayOfWeek: 'Saturday',
      startTime: '09:00',
      endTime: '11:00',
    }),
  );
  assert.equal(
    validateTimetableInput({
      courseCode: 'TICT3153',
      courseTitle: 'Software Project Management',
      lecturerName: 'Dr. Kavinda Perera',
      dayOfWeek: 'Tuesday',
      startTime: '09:00',
      endTime: '11:00',
      sessionType: 'Lecture',
    }),
    null,
  );
});

test('sortTimetableByTime orders sessions chronologically', () => {
  const sorted = sortTimetableByTime([
    { id: 1, startTime: '14:00' },
    { id: 2, startTime: '08:30' },
    { id: 3, startTime: '10:45' },
  ]);
  assert.deepEqual(
    sorted.map((s) => s.id),
    [2, 3, 1],
  );
});

test('getCourseColorTone maps course codes deterministically into 0..4', () => {
  const codes = ['CS304', 'CS301', 'SE302', 'MA205', 'ENG210'];
  const tones = codes.map((code) => getCourseColorTone(code));
  for (const tone of tones) {
    assert.ok(Number.isInteger(tone) && tone >= 0 && tone <= 4);
  }
  assert.equal(getCourseColorTone('cs304'), getCourseColorTone('CS304'));
});

test('detectTimetableConflicts identifies overlapping same-day sessions and ignores exams', () => {
  const conflicts = detectTimetableConflicts([
    {
      id: 1,
      courseCode: 'CS304',
      dayOfWeek: 'Monday',
      startTime: '08:30',
      endTime: '10:30',
      sessionType: 'Lecture',
    },
    {
      id: 2,
      courseCode: 'SE302',
      dayOfWeek: 'Monday',
      startTime: '10:00',
      endTime: '12:00',
      sessionType: 'Lab',
    },
    {
      id: 3,
      courseCode: 'MA205',
      dayOfWeek: 'Monday',
      startTime: '09:00',
      endTime: '11:00',
      sessionType: 'Exam',
    },
  ]);
  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0].firstCode, 'CS304');
  assert.equal(conflicts[0].secondCode, 'SE302');
  assert.equal(conflicts[0].overlapWindow, '10:00–10:30');
});

test('buildTimetableIcs produces RFC 5545 calendar output for lectures and exams', () => {
  const ics = buildTimetableIcs(
    [
      {
        id: 1,
        courseCode: 'CS304',
        courseTitle: 'AI & Reasoning',
        lecturerName: 'Dr. Perera',
        dayOfWeek: 'Monday',
        startTime: '08:30',
        endTime: '10:30',
        hallCode: 'LH-A1',
        hallName: 'Main Hall A1',
        sessionType: 'Lecture',
      },
      {
        id: 2,
        courseCode: 'CS301',
        courseTitle: 'Distributed Systems',
        lecturerName: 'Dr. Perera',
        dayOfWeek: 'Friday',
        startTime: '14:00',
        endTime: '16:30',
        hallCode: 'LAB-AI',
        hallName: 'AI Lab',
        sessionType: 'Exam',
        examDate: '2027-01-01',
      },
    ],
    new Date('2026-12-19T00:00:00'),
  );
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('RRULE:FREQ=WEEKLY;BYDAY=MO;COUNT=15'));
  assert.ok(ics.includes('DTSTART:20270101T140000'));
  assert.ok(ics.includes('END:VCALENDAR'));
});

test('getTimetableSessionHours sums weekly non-exam durations accurately', () => {
  const hours = getTimetableSessionHours([
    { startTime: '08:30', endTime: '10:30', sessionType: 'Lecture' },
    { startTime: '10:45', endTime: '12:45', sessionType: 'Lab' },
    { startTime: '13:30', endTime: '15:00', sessionType: 'Tutorial' },
    { startTime: '09:00', endTime: '12:00', sessionType: 'Exam' },
  ]);
  assert.equal(hours.total, 5.5);
  assert.equal(hours.lecture, 2);
  assert.equal(hours.lab, 2);
  assert.equal(hours.tutorial, 1.5);
});

test('localizeText translates seeded academic content and dynamic semesters into Tamil and Sinhala', () => {
  assert.equal(
    localizeText('Artificial Intelligence & Reasoning', 'en'),
    'Artificial Intelligence & Reasoning',
  );
  assert.notEqual(
    localizeText('Artificial Intelligence & Reasoning', 'ta'),
    'Artificial Intelligence & Reasoning',
  );
  assert.notEqual(
    localizeText('Artificial Intelligence & Reasoning', 'si'),
    'Artificial Intelligence & Reasoning',
  );
  assert.equal(localizeText('Semester 5', 'ta'), 'பருவம் 5');
  assert.equal(localizeText('Semester 3', 'si'), 'අධ්‍යයන වාරය 3');
  assert.notEqual(EXTRA_UI.ta.quickQuizBtn, EXTRA_UI.en.quickQuizBtn);
  assert.notEqual(EXTRA_UI.si.quickQuizBtn, EXTRA_UI.en.quickQuizBtn);
});

test('computeHallAvailability chains back-to-back classes and reports occupied vs available halls', () => {
  const halls = computeHallAvailability(
    [
      { id: 1, name: 'Main Lecture Hall A1', code: 'LH-A1', category: 'Lecture Hall', building: 'Main', floor: 'Ground', capacity: 120 },
      { id: 2, name: 'AI Systems Lab', code: 'LAB-AI', category: 'Laboratory', building: 'IT', floor: 'Floor 3', capacity: 50 },
    ],
    [
      { id: 10, courseCode: 'CS304', courseTitle: 'AI', lecturerName: 'Dr. Perera', dayOfWeek: 'Monday', startTime: '08:30', endTime: '10:30', hallCode: 'LH-A1', hallName: 'Main Lecture Hall A1', sessionType: 'Lecture' },
      { id: 11, courseCode: 'CS305', courseTitle: 'NLP', lecturerName: 'Dr. Perera', dayOfWeek: 'Monday', startTime: '10:30', endTime: '12:00', hallCode: 'LH-A1', hallName: 'Main Lecture Hall A1', sessionType: 'Tutorial' },
    ],
    REF_NOW,
    'Monday',
    '09:00',
  );
  const a1 = halls.find((h) => h.hallCode === 'LH-A1')!;
  const lab = halls.find((h) => h.hallCode === 'LAB-AI')!;
  assert.equal(a1.status, 'occupied');
  assert.equal(a1.nextAvailableTime, '12:00');
  assert.equal(lab.status, 'available');
  assert.equal(lab.nextAvailableTime, 'Now');
});

test('findTimetableHallOrLecturerConflict detects hall and lecturer overlaps and honors excludeId', () => {
  const existing = [
    { id: 1, courseCode: 'CS304', courseTitle: 'AI', lecturerName: 'Dr. Kavinda Perera', dayOfWeek: 'Monday', startTime: '08:30', endTime: '10:30', hallCode: 'LH-A1', hallName: 'Main Hall', sessionType: 'Lecture' },
  ];
  const hallClash = findTimetableHallOrLecturerConflict(existing, {
    dayOfWeek: 'Monday', startTime: '09:30', endTime: '11:00', hallCode: 'lh-a1', lecturerName: 'Other Lecturer', sessionType: 'Lab',
  });
  assert.equal(hallClash?.kind, 'hall');

  const lecClash = findTimetableHallOrLecturerConflict(existing, {
    dayOfWeek: 'Monday', startTime: '10:00', endTime: '11:30', hallCode: 'LH-B2', lecturerName: 'dr. kavinda perera', sessionType: 'Tutorial',
  });
  assert.equal(lecClash?.kind, 'lecturer');

  const selfEdit = findTimetableHallOrLecturerConflict(existing, {
    dayOfWeek: 'Monday', startTime: '08:30', endTime: '10:30', hallCode: 'LH-A1', lecturerName: 'Dr. Kavinda Perera', sessionType: 'Lecture',
  }, 1);
  assert.equal(selfEdit, null);
});

test('findConsultationSlotOverlap blocks overlapping slots for same lecturer & date', () => {
  const existing = [
    { id: 1, lecturerId: 5, slotDate: '2026-12-22', startTime: '14:00', endTime: '14:30' },
  ];
  assert.equal(
    findConsultationSlotOverlap(existing, { lecturerId: 5, slotDate: '2026-12-22', startTime: '14:15', endTime: '14:45' }),
    true,
  );
  assert.equal(
    findConsultationSlotOverlap(existing, { lecturerId: 5, slotDate: '2026-12-22', startTime: '14:30', endTime: '15:00' }),
    false,
  );
});

test('detectInputLanguage accurately detects Tamil, Sinhala, and English messages', () => {
  assert.equal(detectInputLanguage('வவுனியா பல்கலைக்கழக நூலக நேரம் என்ன?'), 'ta');
  assert.equal(detectInputLanguage('වවුනියාව විශ්වවිද්‍යාලයේ පුස්තකාලය කොහෙද?'), 'si');
  assert.equal(detectInputLanguage('What time is the CS304 lecture?'), 'en');
});

test('retrieveRelevantKnowledgeSources returns grounded DB citations matching user query', () => {
  const sources = retrieveRelevantKnowledgeSources('Where is Dr. Kavinda and the AI Lab?', {
    kbItems: [{ title: 'IT Centre Guide', content: 'Open daily', category: 'Facilities', contactInfo: 'it@vau.ac.lk' }],
    announcements: [{ title: 'CS304 AI Lab Extended Hours', content: 'Open until 21:30', category: 'Academic' }],
    courses: [{ code: 'CS304', title: 'Artificial Intelligence', department: 'CS' }],
    lecturers: [{ fullName: 'Dr. Kavinda Perera', department: 'CS', officeLocation: 'Room 402', specialization: 'AI' }],
    timetables: [{ courseCode: 'CS304', courseTitle: 'AI', dayOfWeek: 'Monday', startTime: '08:30', endTime: '10:30', hallCode: 'LH-A1', sessionType: 'Lecture' }],
    locations: [{ code: 'LAB-AI', name: 'AI & Systems Innovation Lab', category: 'Laboratory', building: 'Computing Tower', hours: '08:00-21:30' }],
  });
  assert.ok(sources.length >= 2);
  assert.ok(sources.some((s) => s.type === 'Lecturer' && s.title.includes('Kavinda')));
  assert.ok(sources.some((s) => s.type === 'Facility' && s.title.includes('LAB-AI')));
});

