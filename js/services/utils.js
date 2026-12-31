window.Utils = {
  uid(prefix = "id") {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  },

  escapeHtml(str = "") {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  },

  // Normalize text for duplicate detection
  normalizeText(str = "") {
    return str
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  },

  // Jaccard token similarity (0 to 1)
  similarity(a, b) {
    const setA = new Set(this.normalizeText(a).split(" ").filter(w => w.length > 2));
    const setB = new Set(this.normalizeText(b).split(" ").filter(w => w.length > 2));
    if (!setA.size || !setB.size) return 0;
    let intersection = 0;
    setA.forEach(token => { if (setB.has(token)) intersection++; });
    return intersection / (setA.size + setB.size - intersection);
  },

  // Check if a question already exists in the bank
  findDuplicateQuestion(text, existingQuestions, threshold = 0.65) {
    let bestMatch = null;
    let bestScore = 0;
    for (const q of existingQuestions) {
      const score = this.similarity(text, q.text);
      if (score > bestScore) {
        bestScore = score;
        bestMatch = q;
      }
    }
    return bestScore >= threshold ? { question: bestMatch, score: bestScore } : null;
  },

  // Local fallback for merging missing bullet points from new content into existing content
  findMissingPointsLocal(existingPoints, newText) {
    const candidates = newText
      .split(/\n+|(?<=\.)\s+/)
      .map(s => s.replace(/^[-*•\d.)\s]+/, "").trim())
      .filter(s => s.length > 10);

    const missing = [];
    for (const point of candidates) {
      const isCovered = existingPoints.some(ep => this.similarity(ep, point) >= 0.55);
      if (!isCovered) missing.push(point);
    }
    return missing;
  },

  // Timer baseline math
  getMinutesPerQuestion(baseline) {
    const totalMin = Number(baseline.totalExamMinutes) || 180;
    const totalQ = Number(baseline.totalExamQuestions) || 65;
    return totalMin / totalQ;
  },

  calcMinutesForQuestions(count, baseline) {
    return Math.max(1, Math.round(count * this.getMinutesPerQuestion(baseline)));
  },

  calcQuestionsForMinutes(minutes, baseline) {
    return Math.max(1, Math.floor(minutes / this.getMinutesPerQuestion(baseline)));
  },

  formatClock(totalSeconds) {
    const s = Math.max(0, Math.floor(totalSeconds));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    if (hrs > 0) return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  },

  toast(msg, duration = 3000) {
    const existing = document.querySelector(".toast");
    if (existing) existing.remove();
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), duration);
  }
};
