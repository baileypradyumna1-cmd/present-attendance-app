# Present: attendance, marks and targets

Present has two parts:

| Page | What it is |
|---|---|
| `index.html`: **Present portal** | The new multi-role app for Students, Teachers, Mentors, the HOD and the Principal. It currently runs as a **demo with made-up sample data**. |
| `tracker.html`: **Personal tracker** | The original single-student tracker (hour-wise attendance, marks, CGPA targets, calendar, timetable editor, export). Unchanged, and linked from the portal. |

## What the portal does (demo)

- **Student**: a live "Today" timeline with the current class highlighted, a **bunk runway** per subject (how many of the remaining classes you can miss and still finish at 85%), a calendar, published marks, and target sliders (external marks needed for a target CGPA, and a "what if" projection).
- **Teacher**: today's classes; **tap-the-seat** attendance (everyone starts unmarked → *Mark all present* → tap absentees → publish); marks entry per section.
- **Mentor**: mentees sorted worst-first with weekly trend sparklines, per-subject detail and private notes.
- **HOD**: section × subject **heatmap** (tap a square to see students below 85% and download the list), student roster, **Excel/CSV import** (sensitive columns such as Aadhaar, address and parent details are dropped automatically), and the timetable flow: edit or upload CSV → preview changes → send to the Principal.
- **Principal**: department × semester heatmap, approvals inbox for timetables, activity log.
- **Credits**: an animated closing screen (footer → *Credits*).

A **demo clock** in the header lets you change the time of day to see the "now" highlights move. *Reset demo data* in the footer clears everything you did.

### Important: it is a demo

- All people, USNs and numbers are fictional. Staff and student names are made up.
- Everything you do (attendance taken, marks, notes, imports, approvals) is stored **only in your own browser** (`localStorage`). Nothing is sent anywhere, and other people do not see your changes.
- Students pick a demo account. Teachers, mentors, the HOD and the Principal sign in with a demo email and password (shown on the sign-in screen, e.g. `hod@present.demo` / `Hod@123`, `maths.teacher@present.demo` / `Teacher@123`). These are checked inside the page, so they are **not secure**: real logins need a backend (see below).
- Only *AI & ML semester 1* is backed by sample student records; other departments on the Principal's heatmap are illustrative numbers.
- **Do not put real student data into the demo or into this repository.**

## Change the credits

Open `portal/app.js` and edit the `CREDITS` block at the top (your name, the line above it, extra sections and the closing line), then run `python build.py` to rebuild `index.html`.

## Files

```
index.html          portal page, built from the files below (python build.py), works on its own
portal/portal.css   portal design (light + dark)
portal/data.js      sample data + data layer (the part to swap for a real database later)
portal/app.js       portal screens
src/core.js         shared calendar, timetable and attendance/marks maths (used by both apps)
src/*.js, src/*.css source of the personal tracker
portal/shell.html   template for index.html
build.py            rebuilds index.html and tracker.html after editing the sources
test/core.test.js   maths tests:   node test/core.test.js
test/portal.e2e.js  browser test:  python3 -m http.server 8765, then node test/portal.e2e.js
```

## Going live later (not done yet)

The screens talk only to the `DB` object in `portal/data.js`. To run Present for real, those functions get replaced by calls to a hosted database with logins and per-role access rules (for example Supabase with Row Level Security). Before real students use it: get college approval, move the site to a host whose terms allow logins (GitHub Pages says it should not be used for sensitive transactions like passwords), and never commit secret keys or student files to GitHub.

## Publish with GitHub Pages

Settings → Pages → *Deploy from a branch* → branch **main**, folder **/(root)**. Both `index.html` and `tracker.html` are static and need no server.
