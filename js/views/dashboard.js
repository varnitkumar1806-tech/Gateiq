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
  <span class="profile-avatar-dot"></span>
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
  `;
};
