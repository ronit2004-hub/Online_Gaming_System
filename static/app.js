const API = {
  tokenKey: "arcadeverse_token",
  getToken: () => localStorage.getItem("arcadeverse_token"),
  setToken: (t) => localStorage.setItem("arcadeverse_token", t),
  clearToken: () => localStorage.removeItem("arcadeverse_token"),
};

function showToast(msg) {
  const box = document.getElementById("toastBox");
  box.textContent = msg;
  box.classList.remove("hidden");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => box.classList.add("hidden"), 3400);
}

async function apiFetch(url, options = {}) {
  const headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
  const token = API.getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(url, Object.assign({}, options, { headers }));
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || "Something went wrong!");
  return data;
}

function setAuthMode(mode) {
  const isLogin = mode === "login";
  document.getElementById("showLoginTab").classList.toggle("active", isLogin);
  document.getElementById("showRegisterTab").classList.toggle("active", !isLogin);
  document.getElementById("loginForm").classList.toggle("hidden", !isLogin);
  document.getElementById("registerForm").classList.toggle("hidden", isLogin);
}

function showDashboardUI(loggedIn) {
  document.getElementById("authSection").classList.toggle("hidden", loggedIn);
  document.getElementById("dashboardSection").classList.toggle("hidden", !loggedIn);
  document.getElementById("logoutBtn").classList.toggle("hidden", !loggedIn);
}

async function loadDashboard() {
  try {
    const data = await apiFetch("/api/gaming/dashboard");
    showDashboardUI(true);
    renderDashboard(data);
  } catch (err) {
    API.clearToken();
    showDashboardUI(false);
  }
}

function renderDashboard(data) {
  const { user, games, store, recent_scores, leaderboard } = data;
  document.getElementById("playerHeading").textContent = `Hi ${user.gamer_tag}! (${user.rank_title})`;
  document.getElementById("playerSubtext").textContent =
    `${user.full_name} · ${user.region} · Active Badge: ${user.equipped_badge}`;

  document.getElementById("kpiGrid").innerHTML = `
    <div class="kpi-card kpi-gold"><div class="kpi-label">🪙 Gold Coins</div><div class="kpi-value">${user.coins}</div></div>
    <div class="kpi-card kpi-purple"><div class="kpi-label">⚡ Level & XP</div><div class="kpi-value">Lv.${user.level} (${user.xp} XP)</div></div>
    <div class="kpi-card kpi-sky"><div class="kpi-label">🎮 Games Played</div><div class="kpi-value">${user.matches_played}</div></div>
    <div class="kpi-card kpi-mint"><div class="kpi-label">🏆 Total Wins</div><div class="kpi-value">${user.wins}</div></div>
    <div class="kpi-card kpi-coral"><div class="kpi-label">🎯 Win Rate</div><div class="kpi-value">${user.win_rate_pct}%</div></div>
  `;

  document.getElementById("gamesGrid").innerHTML = games
    .map(
      (g) => `
      <div class="game-card ${g.color || "card-sky"}">
        <div class="game-meta-row">
          <span class="game-tag">${g.category} · ${g.difficulty}</span>
          <span class="best-pill">⭐ Best: ${g.personal_best}</span>
        </div>
        <div class="game-emoji">${g.icon || "🎮"}</div>
        <div>
          <h3 style="font-size:1.15rem; margin-bottom:0.15rem; color:#0f172a;">${g.title}</h3>
          <p style="font-size:0.82rem; color:#334155; font-weight:700;">${g.players} · Win up to +${g.max_bonus} pts</p>
        </div>
        <button class="btn btn-primary btn-sm" onclick="openGame('${g.slug}', '${g.title}')">▶ Play Game</button>
      </div>
    `
    )
    .join("");

  document.getElementById("storeGrid").innerHTML = store
    .map((item) => {
      let actionBtn = "";
      if (item.equipped) {
        actionBtn = `<button class="btn btn-mint btn-sm" disabled>✅ Equipped</button>`;
      } else if (item.owned) {
        actionBtn = `<button class="btn btn-sky btn-sm" onclick="handleStore('${item.slug}', 'equip')">Wear Badge</button>`;
      } else {
        actionBtn = `<button class="btn btn-primary btn-sm" onclick="handleStore('${item.slug}', 'buy')">Unlock (${item.price} 🪙)</button>`;
      }
      return `
        <div class="store-item">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="game-tag" style="background:#e0f2fe;">${item.tag}</span>
            <span style="font-size:1.5rem;">${item.icon || "🏅"}</span>
          </div>
          <div>
            <strong style="font-size:1rem;color:#0f172a;">${item.name}</strong>
            <p style="font-size:0.8rem;color:#64748b;font-weight:700;">${item.owned ? "In Your Collection" : item.price + " Gold Coins"}</p>
          </div>
          ${actionBtn}
        </div>
      `;
    })
    .join("");

  document.getElementById("scoresBody").innerHTML = recent_scores.length
    ? recent_scores
        .map(
          (s) => `
        <tr>
          <td><strong>${s.game_title}</strong></td>
          <td>${s.score}</td>
          <td>${s.outcome}</td>
          <td style="color:#15803d;font-weight:800;">+${s.coins_earned}🪙 / +${s.xp_earned} XP</td>
        </tr>
      `
        )
        .join("")
    : `<tr><td colspan="4" style="color:var(--muted);">No games played yet. Pick any colorful game card above to start!</td></tr>`;

  document.getElementById("leaderboardBody").innerHTML = leaderboard
    .map(
      (p, idx) => `
      <tr>
        <td><strong>${idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : "#" + (idx + 1)}</strong></td>
        <td><strong>${p.gamer_tag}</strong></td>
        <td>Lv.${p.level}</td>
        <td>${p.xp}</td>
        <td>${p.wins}</td>
      </tr>
    `
    )
    .join("");
}

async function handleStore(itemSlug, action) {
  try {
    const res = await apiFetch("/api/store/action", {
      method: "POST",
      body: JSON.stringify({ item_slug: itemSlug, action }),
    });
    showToast(res.message);
    await loadDashboard();
  } catch (err) {
    showToast(err.message);
  }
}

async function recordGameScore(gameSlug, gameTitle, score, outcome = "Completed") {
  try {
    const res = await apiFetch("/api/games/score", {
      method: "POST",
      body: JSON.stringify({ game_slug: gameSlug, game_title: gameTitle, score, outcome }),
    });
    showToast(res.message);
    await loadDashboard();
  } catch (err) {
    showToast(err.message);
  }
}

document.getElementById("showLoginTab").addEventListener("click", () => setAuthMode("login"));
document.getElementById("showRegisterTab").addEventListener("click", () => setAuthMode("register"));

document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    const data = await apiFetch("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: document.getElementById("loginEmail").value,
        password: document.getElementById("loginPassword").value,
      }),
    });
    API.setToken(data.access_token);
    showToast(`Yay! Welcome back, ${data.user.gamer_tag}!`);
    await loadDashboard();
  } catch (err) {
    showToast(err.message);
  }
});

document.getElementById("registerForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    const data = await apiFetch("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        full_name: document.getElementById("regName").value,
        gamer_tag: document.getElementById("regTag").value,
        email: document.getElementById("regEmail").value,
        region: document.getElementById("regRegion").value,
        password: document.getElementById("regPassword").value,
      }),
    });
    API.setToken(data.access_token);
    showToast(`Woohoo! +${data.user.coins} Gold Coins added to your account!`);
    await loadDashboard();
  } catch (err) {
    showToast(err.message);
  }
});

document.getElementById("logoutBtn").addEventListener("click", () => {
  API.clearToken();
  showDashboardUI(false);
  showToast("See you soon! Logged out safely.");
});

document.getElementById("refreshBtn").addEventListener("click", loadDashboard);

if (API.getToken()) {
  loadDashboard();
} else {
  showDashboardUI(false);
}
