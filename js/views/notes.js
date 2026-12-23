Views.notes = function () {
  const subjects = Store.getSubjects(App.state.branchId);
  const selectedSubId = App.state.subjectId || (subjects[0] && subjects[0].id);
  const subject = Store.getSubject(selectedSubId);
  const notes = subject ? Store.getNotes(subject.id) : [];

  return `
    <div class="topbar">
      <div>
        <h2>Smart Notes & Collaborative Merge</h2>
        <p>Add new content — the app reads existing notes and merges only missing topics/points.</p>
      </div>
      <select onchange="App.state.subjectId=this.value; App.render()" style="width:auto">
        ${subjects.map(s => `<option value="${s.id}" ${s.id === selectedSubId ? "selected" : ""}>${Utils.escapeHtml(s.name)}</option>`).join("")}
      </select>
    </div>

    ${subject ? `
    <div class="grid-2">
      <div class="card">
        <div class="card-title">Merge / Update Notes</div>
        <div class="card-sub">${AIService.getKey() ? "Gemini AI semantic merge active." : "Using built-in local merge (add Gemini API key in Settings for smarter AI merging)."}</div>
        <div class="form-group">
          <label class="form-label">Topic</label>
          <select id="noteTopic">
            ${subject.topics.map(t => `<option value="${Utils.escapeHtml(t)}">${Utils.escapeHtml(t)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Paste New Notes / Key Points</label>
          <textarea id="noteContent" placeholder="Paste bullets, formulas, or paragraphs from your friend or textbook..."></textarea>
        </div>
        <button class="btn btn-primary" onclick="Views.handleNoteMerge('${subject.branchId}', '${subject.id}')">
          Scan & Find Missing Points
        </button>
        <div id="mergePreview" class="mt-2"></div>
      </div>

      <div class="card">
        <div class="card-title">Existing Notes — ${Utils.escapeHtml(subject.name)}</div>
        <div class="card-sub">${notes.length} topic note set(s) saved</div>
        ${notes.map(n => `
          <div class="mb-2">
            <div class="between mb-1">
              <strong>${Utils.escapeHtml(n.topic)}</strong>
              <span class="badge">Updated by ${Utils.escapeHtml(n.updatedBy || "Admin")} • ${n.updatedAt || ""}</span>
            </div>
            ${n.points.map(p => `<div class="note-point">${Utils.escapeHtml(p)}</div>`).join("")}
          </div>
        `).join("") || `<div class="alert alert-info">No notes saved yet for this subject. Add the first set on the left!</div>`}
      </div>
    </div>
    ` : `<div class="card">Select or add a subject first.</div>`}
  `;
};

Views.handleNoteMerge = async function (branchId, subjectId) {
  const topic = document.getElementById("noteTopic").value;
  const content = document.getElementById("noteContent").value.trim();
  const preview = document.getElementById("mergePreview");
  if (!content) return Utils.toast("Please paste some note content first.");

  const existing = Store.getNotes(subjectId, topic)[0];
  const existingPoints = existing ? existing.points : [];

  preview.innerHTML = `<div class="alert alert-info">Scanning content for missing points...</div>`;
  try {
    const result = await AIService.findMissingNotePoints(existingPoints, content);
    if (!result.points.length) {
      preview.innerHTML = `<div class="alert alert-success">Everything you pasted is already covered in the existing notes! Nothing new to add.</div>`;
      return;
    }
    window._pendingMerge = { branchId, subjectId, topic, missingPoints: result.points };
    preview.innerHTML = `
      <div class="alert alert-warning">
        Found <strong>${result.points.length} new point(s)</strong> not in existing notes (via ${result.source}):
        <ul style="margin:8px 0 12px 18px">
          ${result.points.map(p => `<li>${Utils.escapeHtml(p)}</li>`).join("")}
        </ul>
        <button class="btn btn-success btn-sm" onclick="Views.confirmNoteMerge()">
          ${Store.isAdmin() ? "Merge Into Notes Now" : "Submit to Admin for Approval"}
        </button>
      </div>
    `;
  } catch (err) {
    preview.innerHTML = `<div class="alert alert-danger">${Utils.escapeHtml(err.message)}</div>`;
  }
};

Views.confirmNoteMerge = function () {
  if (!window._pendingMerge) return;
  const status = Store.submitNoteMerge(window._pendingMerge);
  window._pendingMerge = null;
  Utils.toast(status === "approved" ? "Notes updated with new points!" : "Submitted to Admin Approval Queue!");
  App.render();
};
