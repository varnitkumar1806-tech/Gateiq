Views.practice = function () {
  // If a specific question is selected, show the full-page quiz view
  if (App.state.activePracticeQId) {
    return Views.renderPracticeQuiz();
  }

  const subjects = Store.getSubjects(App.state.branchId);
  const selectedSubId = App.state.subjectId || (subjects[0] && subjects[0].id);
  const subject = Store.getSubject(selectedSubId);
  const category = App.state.practiceCategory || "all";

  // Reset topic filter if user switched to a different subject
  if (App.state.practiceTopicSubjectId !== selectedSubId) {
    App.state.practiceTopic = "all";
    App.state.practiceTopicSubjectId = selectedSubId;
  }
  const selectedTopic = App.state.practiceTopic || "all";

  // Get all questions for this subject & category, then filter by topic if selected
  let qs = Store.getQuestions({
    branchId: App.state.branchId,
    subjectId: selectedSubId,
    category
  });
  if (selectedTopic !== "all") {
    qs = qs.filter(q => (q.topic || "") === selectedTopic);
  }

  // Build topic list from the subject's saved topics + any topic already used on questions
  const topicSet = new Set((subject && subject.topics) ? subject.topics : []);
  Store.getQuestions({ branchId: App.state.branchId, subjectId: selectedSubId }).forEach(q => {
    if (q.topic) topicSet.add(q.topic);
  });
  const topics = Array.from(topicSet);

  return `
    <div class="topbar">
      <div>
        <h2>${subject ? Utils.escapeHtml(subject.name) : "Question Bank (Practice & PYQs)"}</h2>
        <p>Click any question to open it in interactive quiz mode with instant checking & AI doubt solving.</p>
      </div>
      <div class="flex" style="gap:10px; align-items:center; flex-wrap:wrap">
        ${Store.isAdmin() && subject ? `
          <button
            class="btn btn-outline"
            onclick="Views.openAddTopicModal('${subject.id}')"
            title="Add a new topic to ${Utils.escapeHtml(subject.name)}"
            style="height:40px; width:190px; padding:0 12px; font-size:14px; display:inline-flex; align-items:center; justify-content:center; box-sizing:border-box; margin:0"
          >
            + Add Topic
          </button>
        ` : ""}
        <select
          onchange="App.state.practiceTopic=this.value; App.render()"
          style="height:40px; width:190px; padding:0 12px; font-size:14px; box-sizing:border-box; margin:0"
        >
          <option value="all" ${selectedTopic === "all" ? "selected" : ""}>All Topics</option>
          ${topics.map(t => `<option value="${Utils.escapeHtml(t)}" ${t === selectedTopic ? "selected" : ""}>${Utils.escapeHtml(t)}</option>`).join("")}
        </select>
      </div>
    </div>

    <div class="tabs">
      <button class="tab-btn ${category === 'all' ? 'active' : ''}" onclick="App.state.practiceCategory='all'; App.render()">All Questions</button>
      <button class="tab-btn ${category === 'pyq' ? 'active' : ''}" onclick="App.state.practiceCategory='pyq'; App.render()">PYQs Only</button>
      <button class="tab-btn ${category === 'practice' ? 'active' : ''}" onclick="App.state.practiceCategory='practice'; App.render()">Practice Only</button>
    </div>

    ${qs.map((q, i) => `
      <div class="card mb-2" style="cursor:pointer" onclick="Views.openPracticeQuestion('${q.id}')">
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
        <div class="flex mt-1">
          <button class="btn btn-primary btn-sm" onclick="event.stopPropagation(); Views.openPracticeQuestion('${q.id}')">Solve Question →</button>
          <button class="btn btn-outline btn-sm" onclick="event.stopPropagation(); Views.openVideoModal('${Utils.escapeHtml(q.videoUrl || "")}')">
            ${q.videoUrl ? "▶ Watch Video" : "🎥 Video (Coming Soon)"}
          </button>
        </div>
      </div>
    `).join("") || `<div class="card">No questions found for this filter yet. Add some from "Add Question".</div>`}
  `;
};

Views.openAddTopicModal = function (subjectId) {
  const subject = Store.getSubject(subjectId);
  if (!subject) return;
  const body = `
    <div class="form-group">
      <label class="form-label">New Topic Name for ${Utils.escapeHtml(subject.name)}</label>
      <input id="newTopicInput" type="text" placeholder="e.g. Flow Control, Routing Algorithms" />
    </div>
    <div class="flex mt-2" style="gap:8px; justify-content:flex-end">
      <button class="btn btn-outline btn-sm" onclick="document.getElementById('modalRoot').innerHTML=''">Cancel</button>
      <button class="btn btn-primary btn-sm" onclick="Views.saveNewTopic('${subjectId}')">Add Topic</button>
    </div>
  `;
  App.showModal("Add Topic", body);
  setTimeout(() => {
    const inp = document.getElementById("newTopicInput");
    if (inp) inp.focus();
  }, 50);
};

Views.saveNewTopic = function (subjectId) {
  const input = document.getElementById("newTopicInput");
  const topicName = input ? input.value.trim() : "";
  if (!topicName) return Utils.toast("Please enter a topic name.");

  const subject = Store.getSubject(subjectId);
  if (!subject) return;

  subject.topics = Array.isArray(subject.topics) ? subject.topics : [];
  if (subject.topics.some(t => t.toLowerCase() === topicName.toLowerCase())) {
    return Utils.toast("That topic already exists.");
  }

  subject.topics.push(topicName);
  Store.save();
  document.getElementById("modalRoot").innerHTML = "";
  App.state.practiceTopic = topicName;
  Utils.toast(`Topic "${topicName}" added!`);
  App.render();
};

Views.openPracticeQuestion = function (qId) {
  App.state.activePracticeQId = qId;
  App.state.practiceAnswer = "";
  App.state.practiceSubmitted = false;
  App.state.practiceAiOpen = false;
  App.state.practiceAiReply = "";
  App.render();
  window.scrollTo({ top: 0, behavior: "smooth" });
};

Views.closePracticeQuestion = function () {
  App.state.activePracticeQId = null;
  App.state.practiceAnswer = "";
  App.state.practiceSubmitted = false;
  App.state.practiceAiOpen = false;
  App.state.practiceAiReply = "";
  App.render();
};

Views.selectPracticeOption = function (type, idx) {
  if (App.state.practiceSubmitted) return;
  if (type === "MCQ") {
    App.state.practiceAnswer = idx;
  } else if (type === "MSQ") {
    const arr = Array.isArray(App.state.practiceAnswer) ? [...App.state.practiceAnswer] : [];
    const pos = arr.indexOf(idx);
    if (pos === -1) arr.push(idx);
    else arr.splice(pos, 1);
    arr.sort((a, b) => a - b);
    App.state.practiceAnswer = arr;
  }
  App.render();
};

Views.submitPracticeAnswer = function () {
  const ans = App.state.practiceAnswer;
  if (ans === "" || ans === undefined || ans === null || (Array.isArray(ans) && !ans.length)) {
    return Utils.toast("Please enter or select an answer first.");
  }
  App.state.practiceSubmitted = true;
  App.render();
};

Views.renderPracticeQuiz = function () {
  const subjects = Store.getSubjects(App.state.branchId);
  const selectedSubId = App.state.subjectId || (subjects[0] && subjects[0].id);
  const category = App.state.practiceCategory || "all";
  let qs = Store.getQuestions({ branchId: App.state.branchId, subjectId: selectedSubId, category });
if (App.state.practiceTopic && App.state.practiceTopic !== "all") {
  qs = qs.filter(item => (item.topic || "") === App.state.practiceTopic);
}
  const currentIndex = qs.findIndex(item => item.id === App.state.activePracticeQId);
  const q = currentIndex >= 0 ? qs[currentIndex] : qs[0];

  if (!q) {
    return `<div class="card"><p>Question not found.</p><button class="btn btn-outline mt-1" onclick="Views.closePracticeQuestion()">← Back to Questions</button></div>`;
  }

  const nextQ = currentIndex >= 0 && currentIndex < qs.length - 1 ? qs[currentIndex + 1] : null;
  const submitted = App.state.practiceSubmitted;
  const userAns = App.state.practiceAnswer;

  let isCorrect = false;
  if (submitted) {
    if (q.type === "MCQ") {
      isCorrect = Number(userAns) === Number(q.correctAnswer);
    } else if (q.type === "MSQ") {
      const correctArr = Array.isArray(q.correctAnswer) ? [...q.correctAnswer].sort((a, b) => a - b) : [];
      const userArr = Array.isArray(userAns) ? [...userAns].sort((a, b) => a - b) : [];
      isCorrect = JSON.stringify(userArr) === JSON.stringify(correctArr);
    } else if (q.type === "NAT") {
      isCorrect = String(userAns).trim() === String(q.correctAnswer).trim();
    }
  }

  const formattedCorrect = Array.isArray(q.correctAnswer)
    ? q.correctAnswer.map(idx => String.fromCharCode(65 + Number(idx))).join(", ")
    : (q.type === "MCQ" ? String.fromCharCode(65 + Number(q.correctAnswer)) : Utils.escapeHtml(String(q.correctAnswer)));

  return `
    <div class="topbar">
      <div class="flex" style="gap:10px; align-items:center">
        <button class="btn btn-outline btn-sm" onclick="Views.closePracticeQuestion()">← Back</button>
        <div>
          <h2 style="margin:0">Question ${currentIndex + 1} of ${qs.length}</h2>
          <p style="margin:2px 0 0">${Utils.escapeHtml(q.topic)} • ${q.type}</p>
        </div>
      </div>
      <span class="badge ${q.category === 'pyq' ? 'badge-warning' : 'badge-success'}">
        ${q.category === 'pyq' ? `PYQ ${q.year || ""}` : "PRACTICE"}
      </span>
    </div>

    <div class="card" style="max-width:860px; margin:0 auto">
      <p style="font-size:17px; line-height:1.65; margin:6px 0 18px; white-space:pre-wrap">${Utils.escapeHtml(q.text)}</p>

      ${q.type === "NAT" ? `
        <div class="form-group" style="max-width:300px">
          <label class="form-label">Enter Numerical Answer</label>
          <input
            type="text"
            id="natPracticeInput"
            value="${Utils.escapeHtml(String(userAns || ""))}"
            placeholder="Type your numerical answer..."
            ${submitted ? "disabled" : ""}
            oninput="App.state.practiceAnswer = this.value"
          />
        </div>
      ` : (q.options || []).map((opt, idx) => {
        const isSelected = q.type === "MSQ"
          ? (Array.isArray(userAns) && userAns.includes(idx))
          : Number(userAns) === idx;
        return `
          <div
            class="option-item ${isSelected ? "selected" : ""}"
            style="cursor:${submitted ? "default" : "pointer"}"
            onclick="Views.selectPracticeOption('${q.type}', ${idx})"
          >
            <strong>${String.fromCharCode(65 + idx)}.</strong>
            <span>${Utils.escapeHtml(opt)}</span>
          </div>
        `;
      }).join("")}

      <div class="between mt-2" style="flex-wrap:wrap; gap:10px">
        <div class="flex" style="gap:8px">
          ${!submitted
            ? `<button class="btn btn-primary" onclick="Views.submitPracticeAnswer()">Submit Answer</button>`
            : `<button class="btn btn-outline" onclick="App.state.practiceAiOpen = !App.state.practiceAiOpen; App.render()">✨ Ask AI Doubt</button>`
          }
        </div>
        ${nextQ
          ? `<button class="btn btn-primary" onclick="Views.openPracticeQuestion('${nextQ.id}')">Next Question →</button>`
          : `<button class="btn btn-outline" onclick="Views.closePracticeQuestion()">Finish & Back to List</button>`
        }
      </div>

      ${submitted ? `
        <div class="alert ${isCorrect ? "alert-success" : "alert-danger"} mt-2">
          <strong>${isCorrect ? "Correct Answer!" : "Incorrect Answer."}</strong><br>
          <strong>Official Answer:</strong> ${formattedCorrect}
          ${q.explanation ? `
            <div style="margin-top:10px; padding-top:10px; border-top:1px solid rgba(255,255,255,0.18); white-space:pre-wrap; line-height:1.7">${Views.formatExplanation(q.explanation)}</div>
          ` : ""}
        </div>

        ${App.state.practiceAiOpen ? `
          <div class="card mt-2" style="border:1px solid var(--primary, #6366f1)">
            <div class="card-title" style="margin-bottom:6px">✨ Ask GateIQ AI</div>
            <p class="card-sub" style="margin-bottom:10px">Type your doubt about this question or solution and get an instant explanation.</p>
            <textarea id="aiDoubtInput" style="min-height:70px" placeholder="e.g. Why is step 2 dividing by 16 instead of 8?"></textarea>
            <div class="flex mt-1" style="gap:8px">
              <button class="btn btn-primary btn-sm" id="sendDoubtBtn" onclick="Views.askPracticeDoubt('${q.id}')">Ask AI</button>
              <button class="btn btn-outline btn-sm" onclick="App.state.practiceAiOpen=false; App.render()">Close</button>
            </div>
            <div id="aiDoubtReply" class="mt-2" style="white-space:pre-wrap; line-height:1.65; ${App.state.practiceAiReply ? "" : "display:none"}">${Utils.escapeHtml(App.state.practiceAiReply || "")}</div>
          </div>
        ` : ""}
      ` : ""}
    </div>
  `;
};

Views.askPracticeDoubt = async function (qId) {
  const input = document.getElementById("aiDoubtInput");
  const replyBox = document.getElementById("aiDoubtReply");
  const btn = document.getElementById("sendDoubtBtn");
  const doubt = input ? input.value.trim() : "";
  if (!doubt) return Utils.toast("Please type your doubt first.");

  const q = Store.db.questions.find(item => item.id === qId);
  if (!q) return;

  const formattedAns = Array.isArray(q.correctAnswer)
    ? q.correctAnswer.map(idx => String.fromCharCode(65 + Number(idx))).join(", ")
    : (q.type === "MCQ" ? String.fromCharCode(65 + Number(q.correctAnswer)) : String(q.correctAnswer));

  const prompt = [
    "You are GateIQ AI, a helpful GATE exam tutor.",
    `Question: ${q.text}`,
    q.options && q.options.length ? `Options:\n${q.options.map((o, i) => `${String.fromCharCode(65 + i)}. ${o}`).join("\n")}` : "",
    `Correct Answer: ${formattedAns}`,
    q.explanation ? `Official Explanation:\n${q.explanation}` : "",
    `Student's Doubt: ${doubt}`,
    "Explain clearly step-by-step line by line."
  ].filter(Boolean).join("\n\n");

  if (btn) btn.disabled = true;
  if (replyBox) {
    replyBox.style.display = "block";
    replyBox.className = "alert alert-info mt-2";
    replyBox.textContent = "Thinking...";
  }

  try {
    const reply = await askGateIQ(prompt);
    App.state.practiceAiReply = reply || "No reply received.";
    if (replyBox) {
      replyBox.className = "alert alert-success mt-2";
      replyBox.textContent = App.state.practiceAiReply;
    }
  } catch (err) {
    if (replyBox) {
      replyBox.className = "alert alert-danger mt-2";
      replyBox.textContent = "Error getting AI answer. Please check your Netlify GEMINI_API_KEY.";
    }
  } finally {
    if (btn) btn.disabled = false;
  }
};

Views.openVideoModal = function (url) {
  const body = url
    ? `<p class="mb-2">Video link:</p><a class="btn btn-primary" href="${url}" target="_blank" rel="noopener">Open Video Solution</a>`
    : `<p>No video solution attached to this question yet. You can add YouTube/Drive video URLs to each question as you build out solutions later.</p>`;
  App.showModal("Video Solution", body);
 };
 Views.formatExplanation = function (text) {
  if (!text) return "";
  return Utils.escapeHtml(text)
    .replace(/\r\n/g, "\n")
    // Put Step 1:, Step 2:, etc. on a new line if they are stuck together
    .replace(/\s*(Step\s*\d+\s*:)/gi, "\n$1")
    // Turn every line break into an HTML <br>
    .replace(/\n/g, "<br>");
};