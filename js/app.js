window.App = {
  state: {
    view: "dashboard",
    branchId: window.APP_CONFIG.DEFAULT_BRANCH,
    subjectId: null,
    practiceCategory: "all",
    activeTest: null
  },

  init() {
    Store.init();
    this.render();
  },

  navigate(view) {
    this.state.view = view;
    this.render();
    if (view === "test" && !this.state.activeTest && Views.updateTestPreview) {
      Views.updateTestPreview();
    }
  },

  setBranch(branchId) {
    this.state.branchId = branchId;
    this.state.subjectId = null;
    this.render();
  },

  openSubject(subjectId, targetView = "practice") {
    this.state.subjectId = subjectId;
    this.navigate(targetView);
  },

  toggleTheme() {
    const next = Store.settings.theme === "dark" ? "light" : "dark";
    Store.settings.theme = next;
    document.documentElement.setAttribute("data-theme", next);
    Store.save();
  },

  switchRole() {
    if (Store.isAdmin()) {
      Store.loginAs("student", "Friend / Student", "student@gatemarks.local");
      Utils.toast("Switched to Friend/Student role (submissions need approval).");
    } else {
      Store.loginAs("admin", "Varnit (Admin)", window.APP_CONFIG.ADMIN_EMAIL);
      Utils.toast("Switched to Admin role.");
    }
    this.render();
  },

  updateBadges() {
    const pending = Store.db.pendingQuestions.length + Store.db.pendingNotes.length;
    const badge = document.getElementById("pendingBadge");
    if (badge) {
      badge.textContent = pending;
      badge.style.display = pending > 0 ? "inline-block" : "none";
    }
  },

  showModal(title, htmlBody) {
    const el = document.getElementById("modalRoot");
    el.innerHTML = `
      <div class="modal-backdrop" onclick="if(event.target===this) this.remove()">
        <div class="modal">
          <div class="between mb-2">
            <h3>${Utils.escapeHtml(title)}</h3>
            <button class="btn btn-outline btn-sm" onclick="document.getElementById('modalRoot').innerHTML=''">✕</button>
          </div>
          ${htmlBody}
        </div>
      </div>
    `;
  },

  render() {
    document.querySelectorAll(".nav-btn[data-view]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.view === this.state.view);
    });
    const roleLabel = document.getElementById("roleLabel");
    if (roleLabel) roleLabel.textContent = Store.isAdmin() ? "Admin Mode" : "Friend Mode";

    this.updateBadges();
    const container = document.getElementById("viewContainer");
    const renderer = Views[this.state.view] || Views.dashboard;
    container.innerHTML = renderer();
  }
};

document.addEventListener("DOMContentLoaded", () => App.init());

async function askGateIQ(userPrompt) {
  try {
    const res = await fetch("/.netlify/functions/ask-gemini", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: userPrompt }),
    });

    const data = await res.json();
    return data.reply;
  } catch (error) {
    console.error("Error talking to Gemini:", error);
    return "Sorry, something went wrong.";
  }
}
const askBtn = document.getElementById("askBtn");
if (askBtn) {
  askBtn.addEventListener("click", async () => {
    const question = document.getElementById("questionInput").value;
    const answerBox = document.getElementById("answerBox");

    if (!question.trim()) {
      answerBox.textContent = "Please type a question first.";
      return;
    }

    answerBox.textContent = "Thinking...";
    const reply = await askGateIQ(question);
    answerBox.textContent = reply;
  });
}
// Mobile: Tap GateIQ logo to open/close navigation menu
document.addEventListener("DOMContentLoaded", () => {
  const sidebar = document.querySelector(".sidebar, aside");
  if (!sidebar) return;

  // Target the logo/brand container at the top of the sidebar
  const logoArea = sidebar.querySelector(".brand, .logo, .sidebar-header, img");
  if (logoArea) {
    logoArea.addEventListener("click", (e) => {
      if (window.innerWidth <= 768) {
        e.stopPropagation();
        sidebar.classList.toggle("mobile-open");
      }
    });
  }

  // Auto-close menu when user taps any nav item on mobile
  sidebar.addEventListener("click", (e) => {
    if (window.innerWidth <= 768 && e.target.closest("a, button, .nav-item")) {
      if (!e.target.closest(".brand, .logo, .sidebar-header")) {
        sidebar.classList.remove("mobile-open");
      }
    }
  });

  // Auto-close menu when user taps outside the sidebar
  document.addEventListener("click", (e) => {
    if (window.innerWidth <= 768 && !sidebar.contains(e.target)) {
      sidebar.classList.remove("mobile-open");
    }
  });
});