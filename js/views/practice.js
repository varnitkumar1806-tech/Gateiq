Views.practice = function () {
  const subjects = Store.getSubjects(App.state.branchId);
  const selectedSubId = App.state.subjectId || (subjects[0] && subjects[0].id);
  const category = App.state.practiceCategory || "all";
  const qs = Store.getQuestions({ branchId: App.state.branchId, subjectId: selectedSubId, category });

  return `
    <div class="topbar">
      <div>
        <h2>Question Bank (Practice & PYQs)</h2>
        <p>Every subject separates Practice questions from Previous Year Questions (PYQs).</p>
      </div>
      <select onchange="App.state.subjectId=this.value; App.render()" style="width:auto">
        ${subjects.map(s => `<option value="${s.id}" ${s.id === selectedSubId ? "selected" : ""}>${Utils.escapeHtml(s.name)}</option>`).join("")}
      </select>
    </div>

    <div class="tabs">
      <button class="tab-btn ${category === 'all' ? 'active' : ''}" onclick="App.state.practiceCategory='all'; App.render()">All Questions</button>
      <button class="tab-btn ${category === 'pyq' ? 'active' : ''}" onclick="App.state.practiceCategory='pyq'; App.render()">PYQs Only</button>
      <button class="tab-btn ${category === 'practice' ? 'active' : ''}" onclick="App.state.practiceCategory='practice'; App.render()">Practice Only</button>
    </div>

    ${qs.map((q, i) => `
      <div class="card mb-2">
        <div class="between mb-1">
          <div class="flex">
            <span class="badge ${q.category === 'pyq' ? 'badge-warning' : 'badge-success'}">
              ${q.category === 'pyq' ? `PYQ ${q.year || ""}` : "PRACTICE"}
            </span>
            <span class="badge badge-primary">${q.type}</span>
            <span class="badge">${Utils.escapeHtml(q.topic)}</span>
          </div>
          <span class="badge">#${i + 1}</span>
        </div>
        <p style="font-size:15px; margin:10px 0">${Utils.escapeHtml(q.text)}</p>
        ${q.options && q.options.length ? `
          <ul style="margin:8px 0 12px 20px; color:var(--text-muted)">
            ${q.options.map((o, idx) => `<li>${String.fromCharCode(65 + idx)}. ${Utils.escapeHtml(o)}</li>`).join("")}
          </ul>
        ` : ""}
        <div class="flex mt-1">
          <button class="btn btn-outline btn-sm" onclick="const el=document.getElementById('sol_${q.id}'); el.style.display=el.style.display==='none'?'block':'none';" style="cursor:pointer">Show Answer</button>
          <button class="btn btn-outline btn-sm" onclick="Views.openVideoModal('${Utils.escapeHtml(q.videoUrl || "")}')">
            ${q.videoUrl ? "▶ Watch Video Solution" : "🎥 Video Solution (Coming Soon)"}
          </button>
        </div>
        <div id="sol_${q.id}" class="alert alert-success mt-1" style="display:none">
          <strong>Answer:</strong> ${Array.isArray(q.correctAnswer)
            ? q.correctAnswer.map(idx => String.fromCharCode(65 + idx)).join(", ")
            : (q.type === "MCQ" ? String.fromCharCode(65 + Number(q.correctAnswer)) : Utils.escapeHtml(String(q.correctAnswer)))}
          <br>${Utils.escapeHtml(q.explanation || "")}
        </div>
      </div>
    `).join("") || `<div class="card">No questions in this filter yet. Add some from "Add Question".</div>`}
  `;
};

Views.openVideoModal = function (url) {
  const body = url
    ? `<p class="mb-2">Video link:</p><a class="btn btn-primary" href="${url}" target="_blank" rel="noopener">Open Video Solution</a>`
    : `<p>No video solution attached to this question yet. You can add YouTube/Drive video URLs to each question as you build out solutions later.</p>`;
  App.showModal("Video Solution", body);
};
