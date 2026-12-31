Views.submit = function () {
  const branches = Store.getBranches();
  const branchId = App.state.branchId;
  const subjects = Store.getSubjects(branchId);
  const subId = App.state.subjectId || (subjects[0] && subjects[0].id);
  const subject = Store.getSubject(subId);

  return `
    <div class="topbar">
      <div>
        <h2>Add Question (Screenshot OCR + Duplicate Check)</h2>
        <p>${Store.isAdmin() ? "As Admin, approved questions go straight to the live bank." : "Submitted questions go to the Admin Approval Queue before being added."}</p>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-title">1. Upload Question Screenshot (Optional)</div>
        <div class="card-sub">Uses Gemini Vision API key from Settings to auto-extract question text & options.</div>
        <input type="file" id="qImageInput" accept="image/*" onchange="Views.handleScreenshotUpload(event)" />
        <div id="ocrStatus" class="mt-1"></div>
        <img id="ocrPreview" style="max-width:100%; border-radius:8px; margin-top:10px; display:none" />
      </div>

      <div class="card">
        <div class="card-title">2. Question Details</div>
        <div class="grid-2">
          <div class="form-group">
            <label class="form-label">Branch</label>
            <select id="qBranch" onchange="App.setBranch(this.value)">
              ${branches.map(b => `<option value="${b.id}" ${b.id === branchId ? "selected" : ""}>${Utils.escapeHtml(b.name)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Subject</label>
            <select id="qSubject" onchange="App.state.subjectId=this.value; App.render()">
              ${subjects.map(s => `<option value="${s.id}" ${s.id === subId ? "selected" : ""}>${Utils.escapeHtml(s.name)}</option>`).join("")}
            </select>
          </div>
        </div>

        <div class="grid-3">
          <div class="form-group">
            <label class="form-label">Topic</label>
            <select id="qTopic">
              ${(subject ? subject.topics : ["General"]).map(t => `<option value="${Utils.escapeHtml(t)}">${Utils.escapeHtml(t)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Category</label>
            <select id="qCategory" onchange="document.getElementById('qYearWrap').style.display=this.value==='pyq'?'block':'none'">
              <option value="practice">Practice</option>
              <option value="pyq">PYQ</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Type</label>
            <select id="qType">
              <option value="MCQ">MCQ</option>
              <option value="MSQ">MSQ</option>
              <option value="NAT">NAT</option>
            </select>
          </div>
        </div>

        <div class="form-group" id="qYearWrap" style="display:none">
          <label class="form-label">PYQ Year</label>
          <input id="qYear" placeholder="e.g. 2024" />
        </div>

        <div class="form-group">
          <label class="form-label">Question Text</label>
          <textarea id="qText" placeholder="Paste or extract question text..."></textarea>
        </div>

        <div class="form-group">
          <label class="form-label">Options (one per line, leave empty for NAT)</label>
          <textarea id="qOptions" style="min-height:80px" placeholder="Option A&#10;Option B&#10;Option C&#10;Option D"></textarea>
        </div>

        <div class="grid-2">
          <div class="form-group">
            <label class="form-label">Correct Answer (A/B/C/D, e.g. A,C for MSQ, or number for NAT)</label>
            <input id="qAnswer" placeholder="e.g. B or A,C or 4" />
          </div>
          <div class="form-group">
            <label class="form-label">Video Solution URL (Optional)</label>
            <input id="qVideo" placeholder="https://youtube.com/..." />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Explanation</label>
          <textarea id="qExplanation" style="min-height:60px" placeholder="Short solution explanation..."></textarea>
        </div>

        <button class="btn btn-primary" onclick="Views.handleQuestionSubmit()">Check Duplicate & Submit</button>
        <div id="submitResult" class="mt-2"></div>
      </div>
    </div>
  `;
};

Views.handleScreenshotUpload = async function (event) {
  const file = event.target.files[0];
  if (!file) return;
  const statusEl = document.getElementById("ocrStatus");
  const imgEl = document.getElementById("ocrPreview");

  const reader = new FileReader();
  reader.onload = async (e) => {
    const dataUrl = e.target.result;
    imgEl.src = dataUrl;
    imgEl.style.display = "block";

    if (!AIService.getKey()) {
      statusEl.innerHTML = `<div class="alert alert-warning">Add your Gemini API key in Settings to auto-extract text from screenshots.</div>`;
      return;
    }
    statusEl.innerHTML = `<div class="alert alert-info">Reading screenshot with Gemini Vision...</div>`;
    try {
      const base64 = dataUrl.split(",")[1];
      const extracted = await AIService.extractQuestionFromImage(base64, file.type || "image/png");
      document.getElementById("qText").value = extracted.text || "";
      document.getElementById("qType").value = extracted.type || "MCQ";
      document.getElementById("qOptions").value = (extracted.options || []).join("\n");
      statusEl.innerHTML = `<div class="alert alert-success">Question extracted! Verify fields and click Submit.</div>`;
    } catch (err) {
      statusEl.innerHTML = `<div class="alert alert-danger">${Utils.escapeHtml(err.message)}</div>`;
    }
  };
  reader.readAsDataURL(file);
};

Views.handleQuestionSubmit = function (forceSubmit = false) {
  const text = document.getElementById("qText").value.trim();
  const resultEl = document.getElementById("submitResult");
  if (!text) return Utils.toast("Question text is required.");

  // Check duplicate against approved + pending (skip if user clicked "Submit Anyway")
  if (!forceSubmit) {
    const allExisting = [...Store.db.questions, ...Store.db.pendingQuestions];
    const dup = Utils.findDuplicateQuestion(text, allExisting, 0.65);
    if (dup) {
      resultEl.innerHTML = `<div class="alert alert-danger">
        <strong>Duplicate Detected!</strong> (${Math.round(dup.score * 100)}% match with an existing question):<br>
        <em>"${Utils.escapeHtml(dup.question.text.slice(0, 140))}..."</em><br>
        <div class="flex mt-1" style="gap:8px; flex-wrap:wrap">
          <button class="btn btn-primary btn-sm" onclick="Views.handleQuestionSubmit(true)">Submit Anyway</button>
          <button class="btn btn-outline btn-sm" onclick="document.getElementById('submitResult').innerHTML=''">Cancel</button>
        </div>
      </div>`;
      resultEl.scrollIntoView({ behavior: "smooth", block: "center" });
      Utils.toast("Duplicate detected! Click 'Submit Anyway' to add it anyway.");
      return;
    }
  }

  const type = document.getElementById("qType").value;
  const rawOptions = document.getElementById("qOptions").value.split("\n").map(s => s.trim()).filter(Boolean);
  const rawAns = document.getElementById("qAnswer").value.trim().toUpperCase();
  let correctAnswer = rawAns;
  if (type === "MCQ") correctAnswer = Math.max(0, rawAns.charCodeAt(0) - 65);
  if (type === "MSQ") correctAnswer = rawAns.split(",").map(s => s.trim().charCodeAt(0) - 65).filter(n => n >= 0);

  const res = Store.submitQuestion({
    branchId: document.getElementById("qBranch").value,
    subjectId: document.getElementById("qSubject").value,
    topic: document.getElementById("qTopic").value,
    category: document.getElementById("qCategory").value,
    year: document.getElementById("qYear").value.trim(),
    type,
    text,
    options: rawOptions,
    correctAnswer,
    explanation: document.getElementById("qExplanation").value.trim(),
    videoUrl: document.getElementById("qVideo").value.trim()
  });

  resultEl.innerHTML = `<div class="alert alert-success">${
    res.status === "approved"
      ? "Question added directly to the live question bank!"
      : "Submitted! Sent to Admin Approval Queue for review."
  }</div>`;
  document.getElementById("qText").value = "";
  document.getElementById("qOptions").value = "";
  document.getElementById("qAnswer").value = "";
  document.getElementById("qExplanation").value = "";
  document.getElementById("qVideo").value = "";
  Utils.toast("Submission saved!");
  App.updateBadges();
 };