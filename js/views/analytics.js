Views.analytics = function () {
  const hist = Store.db.testHistory || [];
  const totalTests = hist.length;
  const avgAcc = totalTests ? Math.round(hist.reduce((s, h) => s + h.accuracy, 0) / totalTests) : 0;

  return `
    <div class="topbar">
      <div>
        <h2>Performance Analytics</h2>
        <p>Track accuracy, scores, and time efficiency across every test.</p>
      </div>
    </div>

    <div class="grid-3 mb-2">
      <div class="card"><div class="stat-label">Tests Taken</div><div class="stat-value">${totalTests}</div></div>
      <div class="card"><div class="stat-label">Average Accuracy</div><div class="stat-value">${avgAcc}%</div></div>
      <div class="card"><div class="stat-label">Branch</div><div class="stat-value">${App.state.branchId}</div></div>
    </div>

    <div class="card">
      <div class="card-title mb-1">Test History</div>
      ${hist.map(h => `
        <div class="between" style="padding:12px 0; border-bottom:1px solid var(--border)">
          <div>
            <strong>${Utils.escapeHtml(h.label)}</strong>
            <div style="font-size:12px; color:var(--text-muted)">${h.date} • Time: ${Utils.formatClock(h.timeTakenSec)}</div>
          </div>
          <div class="flex">
            <span class="badge badge-primary">${h.correct} / ${h.total} Correct</span>
            <span class="badge ${h.accuracy >= 70 ? 'badge-success' : 'badge-warning'}">${h.accuracy}% Accuracy</span>
          </div>
        </div>
      `).join("") || `<p style="color:var(--text-muted)">No tests taken yet. Head to "Test Builder" to start your first timed GATE test.</p>`}
    </div>
  `;
};
