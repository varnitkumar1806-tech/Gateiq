# GateMarks — Collaborative GATE Preparation Platform

A **MARKS-app-inspired**, modular web application for GATE preparation featuring:
- **Multi-Branch & Subject Hierarchy** (pre-loaded with CS & IT, easily expandable to ME, EE, ECE, CE, DA, etc.)
- **Smart Note Merging (AI-assisted + Built-in fallback)**: Compare existing notes with newly added content to detect and append *only missing points/topics*.
- **Screenshot-to-Question OCR & Duplicate Detection**: Upload a question screenshot, extract text & options via **Gemini API** (plug-in key in Settings), check for duplicates against the existing bank, and submit for approval.
- **Admin Approval Queue**: Any logged-in user/friend can submit notes or questions. Submissions stay in `pending` state until the **Admin** reviews and approves or rejects them.
- **Practice vs. PYQ Separation**: Every subject separates **Practice Questions** from **Previous Year Questions (PYQs)**, with year tags.
- **Bidirectional GATE Timer Test Engine**:
  - Supports **MCQ** (single choice), **MSQ** (multiple choice), and **NAT** (numerical value).
  - *Baseline formula*: Editable `totalExamMinutes / totalExamQuestions` (default `180 / 65 ≈ 2.77 min/question`).
  - **By Question Count**: Pick number of questions → auto-calculates test duration.
  - **By Time Limit**: Pick minutes → auto-calculates number of questions.
  - Supports **Topic-wise**, **Subject-wise**, and **Full Mock** tests.
- **Video Solution Ready**: Every question schema includes `videoUrl` so you can attach YouTube/Drive video solutions later.
- **Performance Analytics**: Tracks test history, accuracy, average time per question, and weak subjects.

---

## Quick Start (Local / Netlify)

### Option A: Zero-Backend Local Mode (Works Immediately)
Open `index.html` in a browser (or deploy directly to **Netlify**). Data persists in `localStorage`.
- **Default Admin Login** (Local Mode): click **Login** → choose **Admin** (or any email matching `ADMIN_EMAIL` in `js/config.js`).

### Option B: Connect Firebase (For Real Multi-User Sync)
1. Create a project in [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication** (Email/Password and/or Google).
3. Enable **Cloud Firestore**.
4. Open `js/config.js` and paste your `firebaseConfig` object, then set `USE_FIREBASE = true`.
5. Add your Netlify domain (e.g., `your-site.netlify.app`) to **Firebase Console → Authentication → Settings → Authorized domains**.

### Enable AI Features (Smart Note Merge & Screenshot OCR)
1. Get a free-tier API key from [Google AI Studio](https://aistudio.google.com/).
2. Inside the web app, open **Settings**, paste your **Gemini API Key**, and click **Save Key**.
   *(Keys are stored only in your browser's `localStorage`.)*

### Deploy to Netlify
1. Extract this ZIP.
2. Go to [Netlify Drop](https://app.netlify.com/drop) or connect your GitHub repo.
3. Drag & drop the extracted folder (no build command needed; `netlify.toml` is already configured).

---

## Architecture (Easy to Update Later)
```
gate_marks_app/
├── index.html              # App shell & navigation
├── netlify.toml            # Netlify SPA routing config
├── css/
│   └── style.css           # Dark/Light theme, MARKS-inspired UI
└── js/
    ├── config.js           # Admin email, GATE timer defaults, Firebase config
    ├── data/
    │   └── seed.js         # Pre-loaded CS & IT branches, subjects, notes, PYQs & practice Qs
    ├── services/
    │   ├── store.js        # Unified storage layer (localStorage + optional Firebase hooks)
    │   ├── ai.js           # Gemini API plugin (smart note diff/merge + screenshot OCR)
    │   └── utils.js        # Similarity/dedup checker, timer math, helpers
    ├── views/
    │   ├── dashboard.js    # Home dashboard, branch/subject cards
    │   ├── notes.js        # Notes viewer + smart merge submission
    │   ├── practice.js     # Practice vs PYQ question bank + video solution modal
    │   ├── submit.js       # Add Question (with Screenshot OCR & Dedup) + Add Notes
    │   ├── admin.js        # Admin approval queue (approve/reject pending notes & Qs)
    │   ├── test.js         # Test builder (by count or by time) + live CBT exam engine
    │   ├── analytics.js    # Performance history & accuracy breakdown
    │   └── settings.js     # Gemini API key, GATE timer baseline, Branch/Subject manager
    └── app.js              # Router & global UI bindings
```
