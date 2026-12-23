Views.settings = function () {
  const s = Store.settings;
  const branches = Store.getBranches();

  return `
    <div class="topbar">
      <div>
        <h2>Settings, API Key & Branches</h2>
        <p>Configure your Gemini API plugin, GATE timer baseline, and add new branches/subjects.</p>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-title">Gemini AI Plugin Key</div>
        <div class="card-sub">Stored locally in your browser. Powers smart note merging & screenshot-to-question OCR.</div>
        <div class="form-group">
          <input id="apiKeyInput" type="password" value="${Utils.escapeHtml(s.geminiApiKey || "")}" placeholder="Paste AIzaSy... Gemini API key" />
        </div>
        <button class="btn btn-primary" onclick="Store.settings.geminiApiKey=document.getElementById('apiKeyInput').value.trim(); Store.save(); Utils.toast('API key saved locally!')">Save API Key</button>
      </div>

      <div class="card">
        <div class="card-title">GATE Timer Baseline</div>
        <div class="card-sub">Default is 180 minutes / 65 questions. Adjust anytime.</div>
        <div class="grid-2">
          <div class="form-group">
            <label class="form-label">Total Exam Minutes</label>
            <input id="baseMin" type="number" value="${s.timerBaseline.totalExamMinutes}" />
          </div>
          <div class="form-group">
            <label class="form-label">Total Exam Questions</label>
            <input id="baseQ" type="number" value="${s.timerBaseline.totalExamQuestions}" />
          </div>
        </div>
        <button class="btn btn-primary" onclick="Store.settings.timerBaseline={totalExamMinutes:Number(document.getElementById('baseMin').value)||180,totalExamQuestions:Number(document.getElementById('baseQ').value)||65}; Store.save(); Utils.toast('Timer baseline updated!')">Update Baseline</button>
      </div>

      <div class="card">
        <div class="card-title">Add New GATE Branch</div>
        <div class="form-group">
          <label class="form-label">Branch Name</label>
          <input id="newBranchName" placeholder="e.g. Mechanical Engineering" />
        </div>
        <div class="form-group">
          <label class="form-label">Branch Code</label>
          <input id="newBranchCode" placeholder="e.g. ME" />
        </div>
        <button class="btn btn-outline" onclick="Views.handleAddBranch()">+ Add Branch</button>
      </div>

      <div class="card">
        <div class="card-title">Add New Subject</div>
        <div class="form-group">
          <label class="form-label">Branch</label>
          <select id="newSubBranch">
            ${branches.map(b => `<option value="${b.id}">${Utils.escapeHtml(b.name)} (${b.code})</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Subject Name</label>
          <input id="newSubName" placeholder="e.g. Computer Organization" />
        </div>
        <div class="form-group">
          <label class="form-label">Topics (comma-separated)</label>
          <input id="newSubTopics" placeholder="Cache Memory, Pipelining, ALU" />
        </div>
        <button class="btn btn-outline" onclick="Views.handleAddSubject()">+ Add Subject</button>
      </div>
    </div>

    <div class="card mt-2">
      <div class="between">
        <div>
          <strong>Theme & Data</strong>
          <div style="font-size:12px; color:var(--text-muted)">Toggle light/dark mode or reset demo data.</div>
        </div>
        <div class="flex">
          <button class="btn btn-outline" onclick="App.toggleTheme()">Toggle Theme</button>
          <button class="btn btn-danger" onclick="if(confirm('Reset all local data to defaults?')){Store.resetDemoData(); App.render();}">Reset Demo Data</button>
        </div>
      </div>
    </div>
  `;
};

Views.handleAddBranch = function () {
  const name = document.getElementById("newBranchName").value.trim();
  const code = document.getElementById("newBranchCode").value.trim();
  if (!name || !code) return Utils.toast("Enter both name and code.");
  if (Store.addBranch(name, code)) {
    Utils.toast(`Branch ${code} added!`);
    App.render();
  } else {
    Utils.toast("Branch code already exists.");
  }
};

Views.handleAddSubject = function () {
  const branchId = document.getElementById("newSubBranch").value;
  const name = document.getElementById("newSubName").value.trim();
  const topics = document.getElementById("newSubTopics").value.split(",").map(s => s.trim()).filter(Boolean);
  if (!name) return Utils.toast("Enter subject name.");
  Store.addSubject(branchId, name, topics.length ? topics : ["General"]);
  Utils.toast(`Subject "${name}" added!`);
  App.render();
};
