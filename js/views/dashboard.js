window.Views = window.Views || {};

Views.dashboard = function () {
  const branches = Store.getBranches();
  const activeBranch = App.state.branchId;
  const subjects = Store.getSubjects(activeBranch);
  const allQs = Store.getQuestions({ branchId: activeBranch });
  const pyqCount = allQs.filter(q => q.category === "pyq").length;
  const practiceCount = allQs.filter(q => q.category === "practice").length;
  const pendingCount = Store.db.pendingQuestions.length + Store.db.pendingNotes.length;
  const mpq = Utils.getMinutesPerQuestion(Store.settings.timerBaseline).toFixed(2);

  return `
    <div class="topbar">
      <div>
        <h2>Welcome back, ${Utils.escapeHtml(Store.user.name)}</h2>
        <p>Collaborative GATE prep • ${activeBranch} Branch • Baseline: ${mpq} min/question</p>
      </div>
      <div class="flex">
        <select onchange="App.setBranch(this.value)" style="width:auto">
          ${branches.map(b => `<option value="${b.id}" ${b.id === activeBranch ? "selected" : ""}>${Utils.escapeHtml(b.name)} (${b.code})</option>`).join("")}
        </select>
        <button
  class="profile-avatar-btn"
  onclick="App.navigate('profile')"
  title="My Profile"
>
  <span class="profile-avatar-inner">
    ${Store.user && Store.user.avatarUrl
      ? `<img src="${Utils.escapeHtml(Store.user.avatarUrl)}" alt="Profile" />`
      : Utils.escapeHtml(((Store.user && Store.user.name) || "U").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join("") || "U")
    }
  </span>
  
</button>
      </div>
    </div>

    <div class="grid-4 mb-2">
      <div class="card">
        <div class="stat-label">Subjects (${activeBranch})</div>
        <div class="stat-value">${subjects.length}</div>
      </div>
      <div class="card">
        <div class="stat-label">PYQs Available</div>
        <div class="stat-value">${pyqCount}</div>
      </div>
      <div class="card">
        <div class="stat-label">Practice Qs</div>
        <div class="stat-value">${practiceCount}</div>
      </div>
      <div class="card">
        <div class="stat-label">Pending Approval</div>
        <div class="stat-value">${pendingCount}</div>
      </div>
    </div>

    <div class="between mb-1">
      <h3>Subjects in ${activeBranch}</h3>
      <button class="btn btn-outline btn-sm" onclick="App.navigate('settings')">+ Add Branch / Subject</button>
    </div>
    <div class="grid-3">
      ${subjects.map(s => {
        const sQs = allQs.filter(q => q.subjectId === s.id);
        const sNotes = Store.getNotes(s.id).length;
        return `
          <div class="card subject-card" onclick="App.openSubject('${s.id}')">
            <div class="between mb-1">
              <span class="badge badge-primary">${s.topics.length} Topics</span>
              <span class="badge badge-purple">${sNotes} Note Sets</span>
            </div>
            <div class="card-title">${Utils.escapeHtml(s.name)}</div>
            <div class="card-sub">${sQs.filter(q => q.category === "pyq").length} PYQs • ${sQs.filter(q => q.category === "practice").length} Practice</div>
            <div class="flex">
              <button class="btn btn-outline btn-sm" onclick="event.stopPropagation(); App.openSubject('${s.id}', 'practice')">Practice</button>
              <button class="btn btn-outline btn-sm" onclick="event.stopPropagation(); App.openSubject('${s.id}', 'notes')">Notes</button>
            </div>
          </div>
        `;
      }).join("") || `<div class="card">No subjects added for this branch yet.</div>`}
    </div>
    <button class="ask-gateiq-fab" onclick="Views.openAskGateIQModal()" title="Ask GateIQ AI">
      <svg class="ask-gateiq-sparkle" viewBox="0 0 24 24" aria-hidden="true">
        <defs>
          <linearGradient id="gateiqSparkleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ea4335" />
            <stop offset="35%" stop-color="#fbbc05" />
            <stop offset="68%" stop-color="#4285f4" />
            <stop offset="100%" stop-color="#34a853" />
          </linearGradient>
        </defs>
        <path fill="url(#gateiqSparkleGrad)" d="M12 2C12 7.5 16.5 12 22 12C16.5 12 12 16.5 12 22C12 16.5 7.5 12 2 12C7.5 12 12 7.5 12 2Z" />
      </svg>
      <span>Ask GateIQ</span>
    </button>
  `;
};
Views.openAskGateIQModal = function () {
  const body = `
    <div class="form-group">
      <label class="form-label">Ask any GATE doubt</label>
      <textarea id="askGateIQInput" rows="3" placeholder="e.g. Explain thrashing in Operating Systems in simple steps..."></textarea>
    </div>
    <div class="flex mt-2" style="gap:8px; justify-content:flex-end">
      <button class="btn btn-outline btn-sm" onclick="document.getElementById('modalRoot').innerHTML=''">Close</button>
      <button id="askGateIQSendBtn" class="btn btn-primary btn-sm" onclick="Views.submitAskGateIQ()">Ask Gemini</button>
    </div>
    <div id="askGateIQOutput"></div>
  `;
  App.showModal("Ask GateIQ", body);
  setTimeout(() => {
    const inp = document.getElementById("askGateIQInput");
    if (inp) inp.focus();
  }, 50);
};

Views.submitAskGateIQ = async function () {
  const input = document.getElementById("askGateIQInput");
  const out = document.getElementById("askGateIQOutput");
  const btn = document.getElementById("askGateIQSendBtn");
  const prompt = input ? input.value.trim() : "";

  if (!prompt) return Utils.toast("Please type a question first.");

  btn.disabled = true;
  btn.textContent = "Thinking...";
  out.innerHTML = `<div class="ask-gateiq-answer">Thinking...</div>`;

  try {
    let reply = "";

    // Reuse your existing AIService if available
    if (window.AI && typeof AI.ask === "function") {
      reply = await AI.ask(prompt);
    } else if (window.Store && Store.settings && Store.settings.geminiApiKey) {
      const apiKey = Store.settings.geminiApiKey.trim();
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `You are GateIQ, a concise GATE CS/IT tutor. Answer clearly:\n\n${prompt}` }] }]
          })
        }
      );
      const data = await res.json();
      reply =
        data &&
        data.candidates &&
        data.candidates[0] &&
        data.candidates[0].content &&
        data.candidates[0].content.parts &&
        data.candidates[0].content.parts[0]
          ? data.candidates[0].content.parts[0].text
          : (data.error ? `Error: ${data.error.message}` : "No response received.");
    } else {
      reply = "No Gemini API key found. Add your key in Admin Settings to enable direct Gemini answers on GitHub Pages.";
    }

    out.innerHTML = `<div class="ask-gateiq-answer">${Utils.escapeHtml(reply)}</div>`;
  } catch (err) {
    out.innerHTML = `<div class="ask-gateiq-answer">Error getting answer: ${Utils.escapeHtml(err.message || String(err))}</div>`;
  } finally {
    btn.disabled = false;
    btn.textContent = "Ask Gemini";
  }
};
