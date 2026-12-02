/* =====================================================================
   Present demo, part 5: which screen each role sees for each section.
   ===================================================================== */
const STUDENT_VIEWS = { home: sHome, inbox: inboxView, subjects: sSubjects, quizzes: sQuizzes, exams: sExams, attendance: sAttendance, marks: sMarks, targets: sTargets, news: sNews, calendar: sCalendar, fees: sFees, requests: sRequests, feedback: sFeedback };
const TEACH_VIEWS = { classes: tClasses, library: tLibrary, quizzes: tQuizzes, marks: tMarks, myclass: tMyClass, exams: staffExams, records: recordsView, feedback: tFeedback, inbox: staffInboxView, announce: tAnnounce, setup: tSetup };
const VIEWS = {
  student: STUDENT_VIEWS, parent: STUDENT_VIEWS,
  teacher: TEACH_VIEWS,
  mentor: { mentees: mMentees, flags: mFlags, inbox: staffInboxView },
  hod: Object.assign({}, TEACH_VIEWS, { overview: hOverview, flags: hFlags, teachers: hTeachers, timetable: hTimetable, feedback: hFeedback }),
  principal: { college: pCollege, records: recordsView, fees: feesStaff, approvals: pApprovals, announce: tAnnounce, activity: function () { return '<div class="page-h"><div><h1>Activity</h1><p>Recent actions across the college (this browser).</p></div></div>' + activityList(DB.audit()); } },
  admin: { students: aRecords, arecords: recordsView, exams: staffExams, fees: feesStaff, breaks: aBreaks, acal: aCalendar, staff: aStaff, activity: function () { return '<div class="page-h"><div><h1>Activity</h1><p>Everything changed in this demo, newest first.</p></div></div>' + activityList(DB.audit()); } },
  accounts: { fees: feesStaff, activity: function () { return '<div class="page-h"><div><h1>Upload log</h1><p>Fee uploads and other actions in this demo.</p></div></div>' + activityList(DB.audit().filter(function (a) { return /fee/i.test(a.what); })); } }
};
