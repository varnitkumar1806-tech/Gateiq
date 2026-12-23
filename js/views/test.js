Views.test = function () {
  if (App.state.activeTest) return Views.renderActiveTest();

  const subjects = Store.getSubjects(App.state.branchId);
  const baseline = Store.settings.timerBaseline;
  const mpq = Utils.getMinutesPerQuestion(baseline);

  return `
    <div class="topbar">
      <div>
        <h2>Custom GATE Test Builder</h2>
        <p>Baseline: <strong>${baseline.totalExamMinutes} min / ${baseline.totalExamQuestions} questions</strong> (${mpq.toFixed(2)} min/question)</p>
      </div>
    </div>

    <div class="card" style="max-width:760px">
      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">Subject Scope</label>
          <select id="tSubject">
            <option value="all">Full Test (All Subjects in ${App.state.branchId})</option>
            ${subjects.map(s => `<option value="${s.id}">${Utils.escapeHtml(s.name)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Question Pool</label>
          <select id="tCategory">
            <option value="all">Mixed (PYQs + Practice)</option>
            <option value="pyq">PYQs Only</option>
            <option value="practice">Practice Only</option>
          </select>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">Optional Topic Filter (exact topic name or leave blank)</label>
        <input id="tTopic" placeholder="e.g. Deadlocks" />
      </div>

      <div class="tabs mt-2">
        <button class="tab-btn active" id="modeQBtn" onclick="Views.setTestMode('questions')">Set by Question Count</button>
        <button class="tab-btn" id="modeTBtn" onclick="Views.setTestMode('time')">Set by Time Limit</button>
      </div>

      <div id="modeQuestionsBox" class="form-group">
        <label class="form-label">Number of Questions</label>
        <input id="tCount" type="number" min="1" max="100" value="15" oninput="Views.updateTestPreview()" />
      </div>

      <div id="modeTimeBox" class="form-group" style="display:none">
        <label class="form-label">Available Time (minutes)</label>
        <input id="tMinutes" type="number" min="1" max="300" value="45" oninput="Views.updateTestPreview()" />
      </div>

      <div id="testPreviewBox" class="alert alert-info"></div>
      <button class="btn btn-primary" onclick="Views.startCustomTest()">Start GATE CBT Test</button>
    </div>
  `;
};

Views._testMode = "questions";
Views.setTestMode = function (mode) {
  Views._testMode = mode;
  document.getElementById("modeQBtn").classList.toggle("active", mode === "questions");
  document.getElementById("modeTBtn").classList.toggle("active", mode === "time");
  document.getElementById("modeQuestionsBox").style.display = mode === "questions" ? "block" : "none";
  document.getElementById("modeTimeBox").style.display = mode === "time" ? "block" : "none";
  Views.updateTestPreview();
};

Views.updateTestPreview = function () {
  const box = document.getElementById("testPreviewBox");
  if (!box) return;
  const baseline = Store.settings.timerBaseline;
  if (Views._testMode === "questions") {
    const count = Number(document.getElementById("tCount").value) || 1;
    const mins = Utils.calcMinutesForQuestions(count, baseline);
    box.innerHTML = `Test setup: <strong>${count} questions</strong> → auto-calculated timer: <strong>${mins} min</strong>`;
  } else {
    const mins = Number(document.getElementById("tMinutes").value) || 1;
    const count = Utils.calcQuestionsForMinutes(mins, baseline);
    box.innerHTML = `Test setup: <strong>${mins} minutes</strong> → auto-selected: <strong>${count} questions</strong>`;
  }
};

Views.startCustomTest = function () {
  const subjectId = document.getElementById("tSubject").value;
  const category = document.getElementById("tCategory").value;
  const topic = document.getElementById("tTopic").value.trim();
  const baseline = Store.settings.timerBaseline;

  const pool = Store.getQuestions({
    branchId: App.state.branchId,
    subjectId: subjectId === "all" ? null : subjectId,
    category,
    topic: topic || null
  });

  if (!pool.length) return Utils.toast("No questions match that filter yet.");

  let targetCount, totalMinutes;
  if (Views._testMode === "questions") {
    targetCount = Math.min(pool.length, Number(document.getElementById("tCount").value) || 1);
    totalMinutes = Utils.calcMinutesForQuestions(targetCount, baseline);
  } else {
    totalMinutes = Number(document.getElementById("tMinutes").value) || 5;
    targetCount = Math.min(pool.length, Utils.calcQuestionsForMinutes(totalMinutes, baseline));
  }

  const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, targetCount);
  App.state.activeTest = {
    questions: shuffled,
    answers: {},
    currentIndex: 0,
    remainingSeconds: totalMinutes * 60,
    totalSeconds: totalMinutes * 60,
    label: subjectId === "all" ? `Full ${App.state.branchId} Test` : (Store.getSubject(subjectId)?.name || "Subject Test")
  };

  clearInterval(App._timerHandle);
  App._timerHandle = setInterval(() => {
    if (!App.state.activeTest) return clearInterval(App._timerHandle);
    App.state.activeTest.remainingSeconds--;
    const clock = document.getElementById("examClock");
    if (clock) clock.textContent = Utils.formatClock(App.state.activeTest.remainingSeconds);
    if (App.state.activeTest.remainingSeconds <= 0) {
      clearInterval(App._timerHandle);
      Views.finishTest();
    }
  }, 1000);

  App.render();
};

Views.renderActiveTest = function () {
  const t = App.state.activeTest;
  const q = t.questions[t.currentIndex];
  const ans = t.answers[q.id];

  return `
    <div class="exam-header">
      <div>
        <strong>${Utils.escapeHtml(t.label)}</strong>
        <div style="font-size:12px; color:var(--text-muted)">Question ${t.currentIndex + 1} of ${t.questions.length} • ${q.type}</div>
      </div>
      <div class="flex">
        <div id="examClock" class="timer-box">${Utils.formatClock(t.remainingSeconds)}</div>
        <button class="btn btn-danger btn-sm" onclick="Views.finishTest()">Submit Test</button>
      </div>
    </div>

    <div class="grid-3" style="grid-template-columns: 1fr 280px">
      <div class="card">
        <div class="flex mb-1">
          <span class="badge badge-primary">${q.type}</span>
          <span class="badge">${Utils.escapeHtml(q.topic)}</span>
          <span class="badge ${q.category === 'pyq' ? 'badge-warning' : 'badge-success'}">${q.category.toUpperCase()}</span>
        </div>
        <p style="font-size:16px; margin:14px 0">${Utils.escapeHtml(q.text)}</p>

        ${q.type === "NAT" ? `
          <div class="form-group" style="max-width:240px">
            <label class="form-label">Enter Numerical Value</label>
            <input type="text" value="${Utils.escapeHtml(ans || "")}" oninput="App.state.activeTest.answers['${q.id}']=this.value" placeholder="e.g. 4" />
          </div>
        ` : q.options.map((opt, idx) => {
          const isSelected = q.type === "MSQ"
            ? (Array.isArray(ans) && ans.includes(idx))
            : ans === idx;
          return `
            <div class="option-item ${isSelected ? "selected" : ""}" onclick="Views.selectOption('${q.id}', '${q.type}', ${idx})">
              <strong>${String.fromCharCode(65 + idx)}.</strong>
              <span>${Utils.escapeHtml(opt)}</span>
            </div>
          `;
        }).join("")}

        <div class="between mt-2">
          <button class="btn btn-outline" ${t.currentIndex === 0 ? "disabled" : ""} onclick="App.state.activeTest.currentIndex--; App.render()">← Previous</button>
          <button class="btn btn-primary" onclick="if(App.state.activeTest.currentIndex < ${t.questions.length - 1}){App.state.activeTest.currentIndex++; App.render();}else{Views.finishTest();}">
            ${t.currentIndex === t.questions.length - 1 ? "Finish & Submit" : "Save & Next →"}
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-title">Question Palette</div>
        <div class="palette-grid mt-1">
          ${t.questions.map((pq, i) => `
            <button class="palette-btn ${t.answers[pq.id] !== undefined && t.answers[pq.id] !== '' ? 'answered' : ''} ${i === t.currentIndex ? 'current' : ''}"
              onclick="App.state.activeTest.currentIndex=${i}; App.render()">${i + 1}</button>
          `).join("")}
        </div>
      </div>
    </div>
  `;
};

Views.selectOption = function (qId, type, idx) {
  const answers = App.state.activeTest.answers;
  if (type === "MCQ") {
    answers[qId] = idx;
  } else {
    const arr = Array.isArray(answers[qId]) ? [...answers[qId]] : [];
    const pos = arr.indexOf(idx);
    if (pos === -1) arr.push(idx); else arr.splice(pos, 1);
    arr.sort();
    answers[qId] = arr;
  }
  App.render();
};

Views.finishTest = function () {
  clearInterval(App._timerHandle);
  const t = App.state.activeTest;
  if (!t) return;

  let correct = 0;
  let attempted = 0;
  for (const q of t.questions) {
    const a = t.answers[q.id];
    if (a === undefined || a === "" || (Array.isArray(a) && !a.length)) continue;
    attempted++;
    if (q.type === "MCQ" && Number(a) === Number(q.correctAnswer)) correct++;
    else if (q.type === "MSQ" && JSON.stringify([...a].sort()) === JSON.stringify([...q.correctAnswer].sort())) correct++;
    else if (q.type === "NAT" && String(a).trim() === String(q.correctAnswer).trim()) correct++;
  }

  const accuracy = attempted ? Math.round((correct / attempted) * 100) : 0;
  Store.saveTestResult({
    label: t.label,
    total: t.questions.length,
    attempted,
    correct,
    accuracy,
    timeTakenSec: Math.max(1, t.totalSeconds - t.remainingSeconds)
  });

  App.state.activeTest = null;
  Utils.toast(`Test submitted! Score: ${correct}/${t.questions.length} (${accuracy}% accuracy)`);
  App.navigate("analytics");
};
