# Present: attendance, notes, marks and announcements

Present has two parts:

| Page | What it is |
|---|---|
| `index.html`: **Present** | The college web app for Students, Parents, Teachers, HODs, the Principal and the college admin. It currently runs as a **demo with made-up sample data** for "Demo Institute of Technology". |
| `tracker.html`: **Personal tracker** | The original single-student tracker (hour-wise attendance, marks, CGPA targets, calendar, timetable editor, export). Linked from Present. |

## How to present the demo

Open the site, pick a role on the home page and sign in with one of the demo accounts listed beside the form.

| Role | How they sign in (demo) |
|---|---|
| Student | USN + 4-digit PIN. Set-up accounts use PIN **1234**; accounts marked "new" let you try the first-time flow (set a PIN and a hint) |
| Parent | Ward's USN + a separate parent PIN (demo **1234**) |
| Teacher | e.g. `neha.kulkarni@dit.demo` / `Teacher@123` (class teacher of CSE 5A) |
| Mentor | the same teacher accounts, picked under **Mentor** (e.g. `kavya.shetty@dit.demo` / `Teacher@123`); a teacher can also switch from the menu |
| HOD | `hod.cse@dit.demo` or `hod.ece@dit.demo` / `Hod@123` |
| Principal | `principal@dit.demo` / `Principal@123` |
| College admin | `admin@dit.demo` / `Admin@123` (link under the role cards) |
| Accounts office | `accounts@dit.demo` / `Accounts@123` (link under the role cards) |

The **clock** at the top changes the time of day, so you can show the live timeline and the absence batches (10:25, 1:15 and the end of the day). Changes made in one role (taking attendance, uploading notes, posting an announcement) show up straight away in the others. **Reset demo data** in the footer restores the starting data before the next meeting.

## What's in the demo

- **Students and parents** (same data, parent sees "Parent of …"): today's classes as a live timeline, the bunk runway, the subject library (Modules 1–5 notes and question banks, assignments, projects, New badges, search, save for offline), attendance per subject and day by day, marks, SGPA/CGPA targets, announcements, calendar and timetable, and an **inbox** with who sent each item, when it was created and when it was delivered.
- **Notifications**: absences are batched at the end of each break (10:25, 1:15) and the end of the day; announcements and everything else arrive at once. Study material and assignments can be muted; attendance and urgent announcements can't. On a phone with notifications allowed, the demo shows real notifications when something is delivered.
- **PINs**: 5 wrong tries lock for 15 minutes; the hint shows only after a wrong try and can't contain the PIN; only the college admin can reset a PIN; each side sees when and where the other account was set up; devices stay signed in for 90 days.
- **Teachers**: pick their subjects and sections on first sign-in (HOD can correct), tap-the-seat attendance (corrections until the day's last batch), uploads to any of their sections at once (replace updates all), assignments with due dates (reminders at 6 PM the day before and 8 AM on the day), marks entry, announcements to their own sections, "Seen by" counts, and a **My class** view for class teachers.
- **Mentors** (each teacher looks after 30 students outside their own class): mentees worst first with attendance, internal marks and a weekly trend; a page per student with plain-language insights, attendance and internal performance tables, staff-only notes, and **flags** to the student's class teacher and the HOD. The class teacher (in *My class*) and the HOD (in *Flags*) can acknowledge, reply and resolve; the mentor sees every step.
- **HOD**: department heatmap, flags from mentors, teachers' subject lists, timetable changes sent to the Principal, plus everything a teacher has.
- **Principal**: college heatmap by branch, semester and section, announcements to anyone, timetable approvals, activity.
- **College admin**: students and PIN resets, Excel/CSV import (Aadhaar, address and parent details are dropped automatically), break and batch times per weekday, academic calendar.
- **Setup guide**: runs on the first sign-in on each device (iPhone or Android steps for Add to Home Screen, turning on notifications, PIN, a quick tour). Later sign-ins ask "Show the setup guide?". Replay it from the menu.
- **Credits**: footer → *Credits*.

### Important: it is a demo

- All people, USNs and numbers are fictional. Credits per subject and the grade table are placeholders until the college sends its scheme. The minimum attendance is 85%.
- Everything you do is stored **only in your own browser** (`localStorage`). Nothing is sent anywhere, and other people's devices don't see your changes.
- Demo passwords and PINs are checked inside the page, so they are **not secure**. Real logins need the database step below.
- **Do not put real student data into the demo or into this repository.**

### Added in the latest spec update

- **Attendance rules**: minimum **85%** in every subject, counted up to each internal test (the bunk runway counts classes until the next test). Teachers can edit any past class; every edit is recorded with who, when, old and new value and a reason. The HOD, Principal or admin can excuse absences on humanitarian grounds, with a reason that is also recorded (*Attendance records*).
- **Quizzes and tests** (practice, aptitude, placement; separate from CIE): teachers and HODs import questions as text (`Q:` / `A)`… / `Ans:` / `Topic:`), single, multiple and number answers, optional photos, shuffled per student, duration timer with auto-submit, start window (default 10 min), negative marking, sections, and results after the window or on submit. Students' answers save as they go and resume after a reload; tab switches are logged. Reports show topic averages, ranking, questions most students got wrong, and a CSV export. Two sample 20-question quizzes are included.
- **Fees**: uploaded by the Accounts office or admin from a CSV, matched by USN and fee head with a preview; students and parents see each head with paid, balance and due date; "Fee recorded" notices and reminders 7 days and 1 day before the due date.
- **Exams**: the class teacher or admin publishes the exam timetable and hall tickets / seats (CSV import); priority notifications that can't be muted, showing what changed.
- **Leave notes** (teacher confirms; no effect on attendance), **doubts** with photos (to teachers of the student's own section), **anonymous feedback** (HOD opens and closes the window), and **one inbox** for teachers, HODs and mentors.
- **Navigation**: grouped sections in a sidebar on computers; a bottom bar and a *More* page on phones; one-tap shortcuts on the student Home.

## Change the credits

Open `portal/app-core.js`, edit the `CREDITS` block at the top, then run `python build.py` to rebuild `index.html`.

## Files

```
index.html             the app, built from the files below (python build.py); works on its own
manifest.webmanifest   lets phones add Present to the Home Screen
sw.js                  service worker: offline use, saved files, notification taps
icons/                 app icons (Home Screen, notifications)
portal/shell.html      template for index.html
portal/portal.css      design (light + dark)
portal/data.js         sample college + data layer (the part to swap for a real database)
portal/app-core.js     sign-in, app shell, setup guide, inbox, credits
portal/app-student.js  student and parent screens
portal/app-staff.js    teacher, mentor, HOD, Principal and admin screens
portal/app-features.js quizzes, exams, fees, leave notes, doubts, feedback, records, staff inbox
portal/app-routes.js   which screen each role sees
portal/app-events.js   clicks, forms, live updates
src/core.js            shared calendar and attendance/marks maths (used by both apps)
src/*.js, src/*.css    source of the personal tracker
build.py               rebuilds index.html and tracker.html after editing the sources
test/core.test.js      maths tests:   node test/core.test.js
test/portal.e2e.js     browser test:  python3 -m http.server 8765, then node test/portal.e2e.js
```

When uploading by hand, upload `index.html`, `manifest.webmanifest`, `sw.js` and the `icons` folder together, so Add to Home Screen and notifications work.

## Going live later (not done yet)

The screens talk only to the `DB` object in `portal/data.js`. To run Present for real, those functions get replaced by calls to a hosted database with logins and per-role access rules (for example Supabase with Row Level Security), and push notifications get sent from the server (for example Firebase Cloud Messaging). Before real students use it: get college approval, move the site to a host whose terms allow logins (GitHub Pages says it should not be used for sensitive transactions like passwords), and never commit secret keys or student files to GitHub.

## Publish with GitHub Pages

Settings → Pages → *Deploy from a branch* → branch **main**, folder **/(root)**. Everything is static and needs no server.
