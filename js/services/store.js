// Unified storage service (localStorage by default; Firebase-ready hooks included)
const STORAGE_KEY = "gatemarks_db_v1";
const USER_KEY = "gatemarks_user_v1";
const SETTINGS_KEY = "gatemarks_settings_v1";

window.Store = {
  db: null,
  user: null,
  settings: null,

init() {
    const saved = localStorage.getItem(STORAGE_KEY);
    this.db = saved ? JSON.parse(saved) : JSON.parse(JSON.stringify(window.SEED_DATA));

    const savedUser = localStorage.getItem(USER_KEY);
    this.user = savedUser
      ? JSON.parse(savedUser)
      : { name: "Varnit (Admin)", email: window.APP_CONFIG.ADMIN_EMAIL, role: "admin" };

    const savedSettings = localStorage.getItem(SETTINGS_KEY);
    this.settings = savedSettings
      ? JSON.parse(savedSettings)
      : {
          geminiApiKey: "",
          theme: "dark",
          timerBaseline: { ...window.APP_CONFIG.DEFAULT_TIMER_BASELINE }
        };

    document.documentElement.setAttribute("data-theme", this.settings.theme || "dark");

    // Connect to Firebase Firestore if enabled in js/config.js
    if (window.APP_CONFIG.USE_FIREBASE && window.firebase) {
      try {
        if (!firebase.apps.length) {
          firebase.initializeApp(window.APP_CONFIG.firebaseConfig);
        }
        this._fs = firebase.firestore();
        this._fsDoc = this._fs.collection("gatemarks_app").doc("main");

        // Real-time listener keeps Netlify & GitHub Pages in sync automatically
        this._fsDoc.onSnapshot((snap) => {
          if (snap.exists) {
            this.db = snap.data();
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.db));
            if (window.App && typeof App.render === "function") {
              App.render();
              if (typeof App.updateBadges === "function") App.updateBadges();
            }
          } else {
            // Only initialize Firestore if the document does not exist yet
            this._fsDoc.set(this.db);
          }
        }, (err) => console.error("Firestore sync error:", err));
      } catch (err) {
        console.error("Firebase init error:", err);
      }
    }
 },

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.db));
    localStorage.setItem(USER_KEY, JSON.stringify(this.user));
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));

    // Also save shared data to Firestore (API key stays in localStorage only)
    if (this._fsDoc) {
      this._fsDoc.set(this.db).catch((err) => console.error("Firestore save error:", err));
    }
  },

  resetDemoData() {
    this.db = JSON.parse(JSON.stringify(window.SEED_DATA));
    this.save();
  },

  isAdmin() {
    return this.user && this.user.role === "admin";
  },

  loginAs(role, name, email) {
    this.user = {
      name: name || (role === "admin" ? "Varnit (Admin)" : "Friend / Student"),
      email: email || (role === "admin" ? window.APP_CONFIG.ADMIN_EMAIL : "student@gatemarks.local"),
      role
    };
    this.save();
  },

  // Getters
  getBranches() { return this.db.branches; },
  getSubjects(branchId) {
    return branchId ? this.db.subjects.filter(s => s.branchId === branchId) : this.db.subjects;
  },
  getSubject(id) { return this.db.subjects.find(s => s.id === id); },
  getQuestions(filter = {}) {
    return this.db.questions.filter(q => {
      if (q.status && q.status !== "approved") return false;
      if (filter.branchId && q.branchId !== filter.branchId) return false;
      if (filter.subjectId && q.subjectId !== filter.subjectId) return false;
      if (filter.topic && q.topic !== filter.topic) return false;
      if (filter.category && filter.category !== "all" && q.category !== filter.category) return false;
      return true;
    });
  },
  getNotes(subjectId, topic) {
    return this.db.notes.filter(n => {
      if (subjectId && n.subjectId !== subjectId) return false;
      if (topic && n.topic !== topic) return false;
      return true;
    });
  },

  // Branch & Subject management
  addBranch(name, code) {
    const id = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (this.db.branches.some(b => b.id === id)) return false;
    this.db.branches.push({ id, name, code: code.toUpperCase() });
    this.save();
    return true;
  },
  addSubject(branchId, name, topicsArray) {
    const id = Utils.uid("sub");
    this.db.subjects.push({ id, branchId, name, topics: topicsArray });
    this.save();
    return true;
  },

  // Question submission & approval
  submitQuestion(q) {
    const record = {
      ...q,
      id: Utils.uid("q"),
      submittedBy: this.user.name,
      submittedAt: new Date().toISOString().slice(0, 10)
    };
    if (this.isAdmin()) {
      record.status = "approved";
      this.db.questions.push(record);
      this.save();
      return { status: "approved", record };
    } else {
      record.status = "pending";
      this.db.pendingQuestions.push(record);
      this.save();
      return { status: "pending", record };
    }
  },
  approveQuestion(id) {
    const idx = this.db.pendingQuestions.findIndex(q => q.id === id);
    if (idx === -1) return;
    const [q] = this.db.pendingQuestions.splice(idx, 1);
    q.status = "approved";
    this.db.questions.push(q);
    this.save();
  },
  rejectQuestion(id) {
    this.db.pendingQuestions = this.db.pendingQuestions.filter(q => q.id !== id);
    this.save();
  },

  // Note submission & smart merge approval
  submitNoteMerge({ branchId, subjectId, topic, missingPoints }) {
    if (this.isAdmin()) {
      this.applyNoteMerge({ branchId, subjectId, topic, missingPoints, author: this.user.name });
      return "approved";
    } else {
      this.db.pendingNotes.push({
        id: Utils.uid("pnote"),
        branchId,
        subjectId,
        topic,
        missingPoints,
        submittedBy: this.user.name,
        submittedAt: new Date().toISOString().slice(0, 10)
      });
      this.save();
      return "pending";
    }
  },
  applyNoteMerge({ branchId, subjectId, topic, missingPoints, author }) {
    let existing = this.db.notes.find(n => n.subjectId === subjectId && n.topic === topic);
    if (existing) {
      existing.points.push(...missingPoints);
      existing.updatedBy = author || this.user.name;
      existing.updatedAt = new Date().toISOString().slice(0, 10);
    } else {
      this.db.notes.push({
        id: Utils.uid("note"),
        branchId,
        subjectId,
        topic,
        points: [...missingPoints],
        updatedBy: author || this.user.name,
        updatedAt: new Date().toISOString().slice(0, 10)
      });
    }
    this.save();
  },
  approveNote(id) {
    const idx = this.db.pendingNotes.findIndex(n => n.id === id);
    if (idx === -1) return;
    const [n] = this.db.pendingNotes.splice(idx, 1);
    this.applyNoteMerge({ ...n, author: n.submittedBy });
  },
  rejectNote(id) {
    this.db.pendingNotes = this.db.pendingNotes.filter(n => n.id !== id);
    this.save();
  },

  saveTestResult(result) {
    this.db.testHistory.unshift({ ...result, id: Utils.uid("test"), date: new Date().toLocaleString() });
    this.save();
  }
};
