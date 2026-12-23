Views.admin = function () {
  if (!Store.isAdmin()) {
    return `
      <div class="card">
        <div class="card-title">Admin Only</div>
        <div class="card-sub">Switch to the Admin role in the sidebar to review and approve pending submissions from friends/students.</div>
      </div>
    `;
  }
  const pQs = Store.db.pendingQuestions;
  const pNotes = Store.db.pendingNotes;

  return `
    <div class="topbar">
      <div>
        <h2>Admin Approval Queue</h2>
        <p>Nothing goes live until you review and approve it.</p>
      </div>
    </div>

    <h3 class="mb-1">Pending Questions (${pQs.length})</h3>
    ${pQs.map(q => `
      <div class="card mb-2">
        <div class="between mb-1">
          <div class="flex">
            <span class="badge badge-primary">${q.branchId} / ${q.subjectId}</span>
            <span class="badge">${Utils.escapeHtml(q.topic)}</span>
            <span class="badge badge-warning">${q.type} • ${q.category.toUpperCase()}</span>
          </div>
          <span class="badge">By ${Utils.escapeHtml(q.submittedBy)}</span>
        </div>
        <p style="margin:8px 0">${Utils.escapeHtml(q.text)}</p>
        <div class="flex mt-1">
          <button class="btn btn-success btn-sm" onclick="Store.approveQuestion('${q.id}'); Utils.toast('Question approved!'); App.render();">Approve & Add</button>
          <button class="btn btn-danger btn-sm" onclick="Store.rejectQuestion('${q.id}'); Utils.toast('Question rejected.'); App.render();">Reject</button>
        </div>
      </div>
    `).join("") || `<div class="card mb-2">No pending questions.</div>`}

    <h3 class="mb-1">Pending Note Merges (${pNotes.length})</h3>
    ${pNotes.map(n => `
      <div class="card mb-2">
        <div class="between mb-1">
          <strong>${Utils.escapeHtml(n.topic)} (${n.subjectId})</strong>
          <span class="badge">By ${Utils.escapeHtml(n.submittedBy)}</span>
        </div>
        <ul style="margin:8px 0 12px 18px">
          ${n.missingPoints.map(p => `<li>${Utils.escapeHtml(p)}</li>`).join("")}
        </ul>
        <div class="flex">
          <button class="btn btn-success btn-sm" onclick="Store.approveNote('${n.id}'); Utils.toast('Note merge approved!'); App.render();">Approve & Merge</button>
          <button class="btn btn-danger btn-sm" onclick="Store.rejectNote('${n.id}'); Utils.toast('Note merge rejected.'); App.render();">Reject</button>
        </div>
      </div>
    `).join("") || `<div class="card">No pending note merges.</div>`}
  `;
};
