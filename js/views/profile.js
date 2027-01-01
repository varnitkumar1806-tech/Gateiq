Views.profile = function () {
  const user = Store.user || { name: "Student", email: "", role: "student" };
  const branches = Store.getBranches ? Store.getBranches() : [];
  const defaultBranch = user.targetBranch || (branches[0] && branches[0].id) || "CS";
  const targetYear = user.targetYear || "2027";
  const theme = (Store.settings && Store.settings.theme) || "dark";

  // Initials for avatar
  const initials = (user.name || "U")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join("") || "U";

  // Personal stats from Store
  const approvedQs = (Store.db.questions || []).filter(q => q.submittedBy === user.name);
  const pendingQs = (Store.db.pendingQuestions || []).filter(q => q.submittedBy === user.name);
  const mySubmissions = [
    ...approvedQs.map(q => ({ ...q, _status: "Approved" })),
    ...pendingQs.map(q => ({ ...q, _status: "Pending" }))
  ];
  const tests = Store.db.testHistory || [];
  const avgScore = tests.length
    ? Math.round(
        tests.reduce((sum, t) => sum + (Number(t.accuracy || t.percentage || 0)), 0) / tests.length
      )
    : 0;

  return `
    <div class="topbar">
      <div>
        <h2>My Profile</h2>
        <p>Manage your GATE target, personal preferences, and submission history.</p>
      </div>
      <span class="badge ${Store.isAdmin() ? "badge-warning" : "badge-primary"}">
        ${Store.isAdmin() ? "Admin" : "Student"}
      </span>
    </div>

    <!-- Profile Header & Editable Info -->
    <div class="card mb-2">
      <div class="flex" style="gap:16px; align-items:center; flex-wrap:wrap; margin-bottom:16px">
        <div style="width:64px; height:64px; border-radius:50%; overflow:hidden; background:var(--primary, #6366f1); color:#fff; display:flex; align-items:center; justify-content:center; font-size:22px; font-weight:700; flex-shrink:0; border:2px solid rgba(99,102,241,0.5)">
          ${user.avatarUrl
            ? `<img src="${Utils.escapeHtml(user.avatarUrl)}" alt="Profile" style="width:100%; height:100%; object-fit:cover" />`
            : Utils.escapeHtml(initials)
          }
        </div>
        <div>
          <h3 style="margin:0">${Utils.escapeHtml(user.name)}</h3>
          <p style="margin:4px 0 8px; opacity:0.75; font-size:14px">${Utils.escapeHtml(user.email || "No email set")}</p>
          <div class="flex" style="gap:8px; flex-wrap:wrap">
            <label class="btn btn-outline btn-sm" style="cursor:pointer; margin:0">
              📷 Upload Photo
              <input type="file" accept="image/*" style="display:none" onchange="Views.handleAvatarUpload(event)" />
            </label>
            ${user.avatarUrl ? `
              <button class="btn btn-outline btn-sm" onclick="Views.removeAvatar()">Remove</button>
            ` : ""}
          </div>
        </div>
      </div>

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px">
        <div class="form-group">
          <label class="form-label">Display Name</label>
          <input id="profName" type="text" value="${Utils.escapeHtml(user.name || "")}" placeholder="Your name" />
        </div>
        <div class="form-group">
          <label class="form-label">Email</label>
          <input id="profEmail" type="email" value="${Utils.escapeHtml(user.email || "")}" placeholder="you@example.com" />
        </div>
        <div class="form-group">
          <label class="form-label">Target Branch</label>
          <select id="profBranch">
            ${branches.map(b => `
              <option value="${Utils.escapeHtml(b.id)}" ${b.id === defaultBranch ? "selected" : ""}>
                ${Utils.escapeHtml(b.name)} (${Utils.escapeHtml(b.code)})
              </option>
            `).join("")}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Target GATE Year</label>
          <select id="profYear">
            ${["2027", "2028", "2029"].map(y => `
              <option value="${y}" ${String(targetYear) === y ? "selected" : ""}>GATE ${y}</option>
            `).join("")}
          </select>
        </div>
      </div>

      <div class="flex mt-2" style="gap:10px; flex-wrap:wrap">
        <button class="btn btn-primary btn-sm" onclick="Views.saveProfile()">Save Profile</button>
        <button class="btn btn-outline btn-sm" onclick="App.toggleTheme()">
          Theme: ${theme === "dark" ? "Dark" : "Light"} (Switch)
        </button>
      </div>
    </div>

    <!-- Personal Study Stats -->
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(160px, 1fr)); gap:12px; margin-bottom:16px">
      <div class="card">
        <div style="font-size:12px; opacity:0.75">APPROVED QS</div>
        <div style="font-size:26px; font-weight:700; margin-top:4px">${approvedQs.length}</div>
      </div>
      <div class="card">
        <div style="font-size:12px; opacity:0.75">PENDING QS</div>
        <div style="font-size:26px; font-weight:700; margin-top:4px">${pendingQs.length}</div>
      </div>
      <div class="card">
        <div style="font-size:12px; opacity:0.75">TESTS TAKEN</div>
        <div style="font-size:26px; font-weight:700; margin-top:4px">${tests.length}</div>
      </div>
      <div class="card">
        <div style="font-size:12px; opacity:0.75">AVG ACCURACY</div>
        <div style="font-size:26px; font-weight:700; margin-top:4px">${avgScore}%</div>
      </div>
    </div>

    <!-- My Submissions -->
    <div class="card">
      <div class="card-title" style="margin-bottom:10px">My Question Submissions (${mySubmissions.length})</div>
      ${mySubmissions.length ? mySubmissions.slice(0, 15).map(q => `
        <div style="padding:10px 0; border-top:1px solid rgba(255,255,255,0.08)">
          <div class="between" style="gap:8px; flex-wrap:wrap">
            <span style="font-size:14px">${Utils.escapeHtml((q.text || "").slice(0, 110))}${(q.text || "").length > 110 ? "..." : ""}</span>
            <span class="badge ${q._status === "Approved" ? "badge-success" : "badge-warning"}">${q._status}</span>
          </div>
          <div style="font-size:12px; opacity:0.65; margin-top:4px">
            ${Utils.escapeHtml(q.topic || "General")} • ${Utils.escapeHtml(q.type || "MCQ")} • ${Utils.escapeHtml(q.submittedAt || "")}
          </div>
        </div>
      `).join("") : `<p style="opacity:0.75; margin:0">You haven't submitted any questions yet. Add one from "Add Question".</p>`}
    </div>
  `;
};

Views.saveProfile = function () {
  const name = (document.getElementById("profName").value || "").trim();
  const email = (document.getElementById("profEmail").value || "").trim();
  const targetBranch = document.getElementById("profBranch").value;
  const targetYear = document.getElementById("profYear").value;

  if (!name) return Utils.toast("Display name cannot be empty.");

  Store.user = {
    ...Store.user,
    name,
    email,
    targetBranch,
    targetYear
  };
  App.state.branchId = targetBranch;
  Store.save();
  Utils.toast("Profile saved!");
  App.render();
};
Views.handleAvatarUpload = function (event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    const img = new Image();
    img.onload = function () {
      // Crop to a centered square and resize to a crisp 256x256 avatar
      const size = 256;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");

      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

      // High-quality JPEG keeps it sharp AND small enough for localStorage
      const dataUrl = canvas.toDataURL("image/jpeg", 0.92);

      Store.user = {
        ...Store.user,
        avatarUrl: dataUrl
      };
      Store.save();
      Utils.toast("Profile photo updated!");
      App.render();
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
};

Views.removeAvatar = function () {
  Store.user = {
    ...Store.user,
    avatarUrl: ""
  };
  Store.save();
  Utils.toast("Profile photo removed.");
  App.render();
};