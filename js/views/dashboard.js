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
    <button class="ask-gateiq-fab" onclick="Views.toggleAskGateIQ()" title="Ask GateIQ AI">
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

Views.askHistory = [];

Views.toggleAskGateIQ = function () {
  const existing = document.getElementById("askGateIQPanel");
  if (existing) {
    existing.remove();
    Views.askHistory = []; // Clears chat so the next open starts fresh
    return;
  }
  
  const panel = document.createElement("div");
  panel.id = "askGateIQPanel";
  panel.className = "ask-gateiq-panel";
  panel.innerHTML = `
    <div class="ask-gateiq-header">
      <div class="ask-gateiq-title">
        <svg class="ask-gateiq-sparkle" viewBox="0 0 24 24" aria-hidden="true">
          <defs>
            <linearGradient id="gateiqPanelGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#ea4335" />
              <stop offset="35%" stop-color="#fbbc05" />
              <stop offset="68%" stop-color="#4285f4" />
              <stop offset="100%" stop-color="#34a853" />
            </linearGradient>
          </defs>
          <path fill="url(#gateiqPanelGrad)" d="M12 2C12 7.5 16.5 12 22 12C16.5 12 12 16.5 12 22C12 16.5 7.5 12 2 12C7.5 12 12 7.5 12 2Z" />
        </svg>
        <span>Ask GateIQ</span>
      </div>
      <button class="ask-gateiq-close" onclick="Views.toggleAskGateIQ()" title="Close">&times;</button>
    </div>

    <div id="askGateIQMessages" class="ask-gateiq-messages"></div>

    <div class="ask-gateiq-input-row">
      <input
        id="askGateIQInput"
        type="text"
        placeholder="Ask any GATE doubt..."
        autocomplete="off"
        onkeydown="if (event.key === 'Enter') { event.preventDefault(); Views.sendAskGateIQ(); }"
      />
      <button id="askGateIQSendBtn" class="ask-gateiq-send" onclick="Views.sendAskGateIQ()" title="Send">➤</button>
    </div>
  `;

  document.body.appendChild(panel);
  Views.renderAskGateIQMessages();

  const inp = document.getElementById("askGateIQInput");
  if (inp) inp.focus();
};

Views.renderAskGateIQMessages = function () {
  const box = document.getElementById("askGateIQMessages");
  if (!box) return;

  if (!Views.askHistory.length) {
    box.innerHTML = `<div class="ask-msg ai">Hi! Ask me any GATE CS/IT doubt and press Enter.</div>`;
    return;
  }

  box.innerHTML = Views.askHistory
    .map(m => `<div class="ask-msg ${m.role}">${Utils.escapeHtml(m.text)}</div>`)
    .join("");

  box.scrollTop = box.scrollHeight;
};

Views.sendAskGateIQ = async function () {

  const input = document.getElementById("askGateIQInput");

  const btn = document.getElementById("askGateIQSendBtn");
  const prompt = input ? input.value.trim() : "";

  if (!prompt || (btn && btn.disabled)) return;

  Views.askHistory.push({ role: "user", text: prompt });
  input.value = "";
  Views.askHistory.push({ role: "ai", text: "Thinking..." });
  Views.renderAskGateIQMessages();

  if (btn) btn.disabled = true;

  try {
    let reply = "";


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
      reply = "No Gemini API key found. Add your key in Admin Settings first.";
    }

    Views.askHistory[Views.askHistory.length - 1] = { role: "ai", text: reply };
  } catch (err) {
    Views.askHistory[Views.askHistory.length - 1] = {
      role: "ai",
      text: `Error: ${err.message || String(err)}`
    };
  } finally {
    if (btn) btn.disabled = false;
    Views.renderAskGateIQMessages();
    if (input) input.focus();
  }
 };