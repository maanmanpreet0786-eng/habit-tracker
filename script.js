const STORAGE_KEY = "habitly_state_v2";

const defaultState = {
  profile: { name: "Manpreet Singh", subtitle: "Personal workspace" },
  habits: [
    { id: 1, icon: "📖", name: "Read for 20 minutes", category: "Learning", done: true },
    { id: 2, icon: "💧", name: "Drink 8 glasses of water", category: "Health", done: true },
    { id: 3, icon: "🚶", name: "Go for a short walk", category: "Health", done: false },
    { id: 4, icon: "💻", name: "Practice coding", category: "Learning", done: false },
    { id: 5, icon: "🧘", name: "Meditate for 10 minutes", category: "Mindfulness", done: false }
  ],
  weekDays: [true, true, true, true, true, false, false]
};

const categoryEmoji = {
  Learning: "📚",
  Health: "💪",
  Mindfulness: "🧘",
  Personal: "✨"
};

const quotes = [
  "“Small steps every day<br>lead to big changes.”",
  "“Consistency beats<br>intensity every time.”",
  "“Your future self is built<br>by today's habits.”",
  "“Progress, not perfection,<br>is the real win.”"
];

const tips = [
  "Consistency over perfection. Even a small action counts toward the person you're becoming.",
  "Stack a new habit right after an existing one—like stretching right after brushing your teeth.",
  "Make it easy to start: commit to just 2 minutes on tough days to keep your streak alive.",
  "Track your wins daily. Checking off a box gives your brain a small reward that builds momentum."
];

let state = loadState();
let editingId = null;
let activeCategory = "All";
let weekMode = "this";
let quoteIdx = 0;
let tipIdx = 0;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.habits)) return parsed;
    }
  } catch (_) {}
  return JSON.parse(JSON.stringify(defaultState));
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function escapeHTML(str) {
  return String(str).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

function toast(msg) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => t.classList.remove("show"), 1900);
}

function switchView(viewName) {
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  const target = document.getElementById("view-" + viewName);
  if (target) target.classList.add("active");

  document.querySelectorAll(".nav a").forEach((a) => {
    a.classList.toggle("active", a.dataset.view === viewName);
  });

  if (viewName === "settings") {
    document.getElementById("settingsName").value = state.profile.name;
    document.getElementById("settingsSub").value = state.profile.subtitle;
  }
}

function renderProfile() {
  const name = state.profile.name.trim() || "Manpreet Singh";
  const firstName = name.split(" ")[0];
  document.getElementById("profileName").textContent = name;
  document.getElementById("profileSub").textContent = state.profile.subtitle || "Personal workspace";
  document.getElementById("avatarInitial").textContent = firstName.charAt(0).toUpperCase();

  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const icon = hour < 12 ? "☀️" : hour < 17 ? "🌤️" : "🌙";
  document.getElementById("greeting").textContent = `${greet}, ${firstName} ${icon}`;
}

function createHabitRow(h) {
  const el = document.createElement("div");
  el.className = "habit" + (h.done ? " done" : "");
  el.innerHTML = `
    <div class="habit-emoji">${escapeHTML(h.icon)}</div>
    <div class="habit-info">
      <b>${escapeHTML(h.name)}</b>
      <small>${escapeHTML(h.category)} · Daily</small>
    </div>
    <div class="habit-actions">
      <button class="icon-btn edit" data-id="${h.id}" title="Edit habit">✎</button>
      <button class="icon-btn del" data-id="${h.id}" title="Delete habit">🗑</button>
      <button class="check ${h.done ? "checked" : ""}" data-id="${h.id}" aria-label="Toggle completed">${h.done ? "✓" : ""}</button>
    </div>
  `;
  return el;
}

function renderWeek() {
  const weekEl = document.getElementById("week");
  weekEl.innerHTML = "";
  const days = ["S", "M", "T", "W", "T", "F", "S"];
  const todayIdx = new Date().getDay();
  const activeArr = weekMode === "this" ? state.weekDays : [true, true, false, true, true, false, false];

  days.forEach((d, i) => {
    const col = document.createElement("div");
    col.className = "day";
    const isDone = activeArr[i];
    const stateClass = isDone ? "done-day" : i === todayIdx && weekMode === "this" ? "today" : "future";
    const glyph = isDone ? "✓" : i === todayIdx && weekMode === "this" ? "•" : "○";
    col.innerHTML = `<span>${d}</span><i class="${stateClass}">${glyph}</i><small>${i + 12}</small>`;
    col.onclick = () => {
      if (weekMode !== "this") return;
      state.weekDays[i] = !state.weekDays[i];
      saveState();
      render();
      toast(state.weekDays[i] ? "Day marked active" : "Day unmarked");
    };
    weekEl.appendChild(col);
  });

  const activeCount = activeArr.filter(Boolean).length;
  document.getElementById("activeDays").textContent = `${activeCount}/7`;
  document.getElementById("weekFilterBtn").textContent = weekMode === "this" ? "This week ▾" : "Last week ▾";
  document.getElementById("weekDelta").textContent = weekMode === "this" ? "+12%" : "-4%";
  document.getElementById("weekDeltaLabel").textContent = weekMode === "this" ? "vs last week" : "vs prior week";
}

function render() {
  renderProfile();

  const list = document.getElementById("habitList");
  list.innerHTML = "";
  if (state.habits.length === 0) {
    list.innerHTML = `<div class="empty-state">No habits yet. Click <b>+ Add habit</b> to get started.</div>`;
  } else {
    state.habits.forEach((h) => list.appendChild(createHabitRow(h)));
  }

  const allList = document.getElementById("allHabitsList");
  allList.innerHTML = "";
  const filtered = activeCategory === "All"
    ? state.habits
    : state.habits.filter((h) => h.category === activeCategory);
  if (filtered.length === 0) {
    allList.innerHTML = `<div class="empty-state">No habits in <b>${escapeHTML(activeCategory)}</b>.</div>`;
  } else {
    filtered.forEach((h) => allList.appendChild(createHabitRow(h)));
  }

  const doneCount = state.habits.filter((h) => h.done).length;
  const totalCount = state.habits.length;
  const pct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;

  document.getElementById("countToday").textContent = doneCount;
  document.getElementById("totalToday").textContent = `/ ${totalCount}`;
  document.getElementById("rate").textContent = `${pct}%`;
  document.getElementById("bar").style.width = `${pct}%`;
  document.getElementById("progressText").textContent = `${doneCount} of ${totalCount} completed`;
  document.getElementById("progressPct").textContent = `${pct}%`;
  document.getElementById("weekRate").textContent = `${pct}%`;

  const streakCount = state.weekDays.filter(Boolean).length;
  document.getElementById("currentStreak").textContent = streakCount;
  document.getElementById("bestStreak").textContent = Math.max(14, streakCount);

  const cats = {};
  state.habits.forEach((h) => {
    if (!cats[h.category]) cats[h.category] = { total: 0, done: 0 };
    cats[h.category].total += 1;
    if (h.done) cats[h.category].done += 1;
  });

  document.getElementById("categories").innerHTML = Object.entries(cats)
    .map(([cat, v]) => {
      const catPct = v.total ? Math.round((v.done / v.total) * 100) : 0;
      return `
        <div class="category">
          <span class="cat-icon">${categoryEmoji[cat] || "✨"}</span>
          <div>
            <b>${escapeHTML(cat)}</b>
            <small>${v.total} habit${v.total === 1 ? "" : "s"}</small>
          </div>
          <span class="cat-percent">${catPct}%</span>
        </div>
      `;
    })
    .join("");

  // Analytics view
  document.getElementById("analyticsBars").innerHTML = Object.entries(cats)
    .map(([cat, v]) => {
      const catPct = v.total ? Math.round((v.done / v.total) * 100) : 0;
      return `
        <div>
          <div class="bar-row-head"><span>${categoryEmoji[cat] || "✨"} <b>${escapeHTML(cat)}</b></span><span>${v.done}/${v.total} (${catPct}%)</span></div>
          <div class="progressbar" style="margin-top:0;"><span style="width:${catPct}%"></span></div>
        </div>
      `;
    })
    .join("") || `<div class="empty-state">Add habits to see category stats.</div>`;

  document.getElementById("analyticsSummary").innerHTML = `
    <div><b>${doneCount}</b><small>Completed today</small></div>
    <div><b>${totalCount - doneCount}</b><small>Remaining</small></div>
    <div><b>${streakCount}/7</b><small>Active days</small></div>
  `;
  document.getElementById("analyticsTotalBar").style.width = `${pct}%`;
  document.getElementById("analyticsTotalPct").textContent = `${pct}%`;

  renderWeek();
  saveState();
}

// Sidebar navigation
document.querySelectorAll(".nav a").forEach((a) => {
  a.addEventListener("click", (e) => {
    e.preventDefault();
    switchView(a.dataset.view);
  });
});

document.getElementById("brandBtn").onclick = () => switchView("dashboard");
document.getElementById("profileBtn").onclick = () => switchView("settings");

// Quote & Tip rotation
document.getElementById("quoteBox").onclick = () => {
  quoteIdx = (quoteIdx + 1) % quotes.length;
  document.getElementById("quoteBox").innerHTML = quotes[quoteIdx];
};

document.getElementById("tipRefreshBtn").onclick = () => {
  tipIdx = (tipIdx + 1) % tips.length;
  document.getElementById("weeklyTipText").textContent = tips[tipIdx];
  toast("Tip updated");
};

// Week toggle button
document.getElementById("weekFilterBtn").onclick = () => {
  weekMode = weekMode === "this" ? "last" : "this";
  renderWeek();
};

// Category filter buttons
document.getElementById("catFilters").addEventListener("click", (e) => {
  const btn = e.target.closest(".chip");
  if (!btn) return;
  activeCategory = btn.dataset.cat;
  document.querySelectorAll("#catFilters .chip").forEach((c) => c.classList.toggle("active", c === btn));
  render();
});

// Delegated habit actions (check, edit, delete)
document.addEventListener("click", (e) => {
  const checkBtn = e.target.closest(".check");
  if (checkBtn) {
    const id = Number(checkBtn.dataset.id);
    const habit = state.habits.find((h) => h.id === id);
    if (habit) {
      habit.done = !habit.done;
      render();
      toast(habit.done ? "Habit completed!" : "Habit unchecked");
    }
    return;
  }

  const editBtn = e.target.closest(".icon-btn.edit");
  if (editBtn) {
    const id = Number(editBtn.dataset.id);
    const habit = state.habits.find((h) => h.id === id);
    if (habit) openModal(habit);
    return;
  }

  const delBtn = e.target.closest(".icon-btn.del");
  if (delBtn) {
    const id = Number(delBtn.dataset.id);
    state.habits = state.habits.filter((h) => h.id !== id);
    render();
    toast("Habit deleted");
  }
});

// Modal logic (Add / Edit)
const modal = document.getElementById("modal");
const nameInput = document.getElementById("habitName");
const catSelect = document.getElementById("habitCat");

function openModal(habit = null) {
  editingId = habit ? habit.id : null;
  document.getElementById("modalTitle").textContent = habit ? "Edit habit" : "Add a new habit";
  document.getElementById("modalSub").textContent = habit ? "Update your habit details." : "Choose something small that you can repeat.";
  document.getElementById("save").textContent = habit ? "Update habit" : "Save habit";
  nameInput.value = habit ? habit.name : "";
  catSelect.value = habit ? habit.category : "Learning";
  modal.classList.add("open");
  nameInput.focus();
}

document.getElementById("addBtn").onclick = () => openModal(null);
document.getElementById("close").onclick = () => modal.classList.remove("open");
modal.onclick = (e) => {
  if (e.target === modal) modal.classList.remove("open");
};

document.getElementById("save").onclick = () => {
  const name = nameInput.value.trim();
  if (!name) {
    toast("Please enter a habit name.");
    return;
  }
  const cat = catSelect.value;
  const icon = categoryEmoji[cat] || "✨";

  if (editingId !== null) {
    const habit = state.habits.find((h) => h.id === editingId);
    if (habit) {
      habit.name = name;
      habit.category = cat;
      habit.icon = icon;
      toast("Habit updated!");
    }
  } else {
    state.habits.push({ id: Date.now(), icon, name, category: cat, done: false });
    toast("New habit added!");
  }

  modal.classList.remove("open");
  render();
};

nameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") document.getElementById("save").click();
});

// Settings buttons
document.getElementById("saveProfileBtn").onclick = () => {
  const newName = document.getElementById("settingsName").value.trim();
  const newSub = document.getElementById("settingsSub").value.trim();
  if (!newName) {
    toast("Name cannot be empty");
    return;
  }
  state.profile.name = newName;
  state.profile.subtitle = newSub || "Personal workspace";
  render();
  toast("Profile saved!");
};

document.getElementById("resetTodayBtn").onclick = () => {
  state.habits.forEach((h) => (h.done = false));
  render();
  toast("Today's check-ins reset");
};

document.getElementById("exportDataBtn").onclick = () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "habitly-backup.json";
  a.click();
  URL.revokeObjectURL(url);
  toast("Backup downloaded!");
};

document.getElementById("resetDefaultsBtn").onclick = () => {
  state = JSON.parse(JSON.stringify(defaultState));
  render();
  toast("Default habits restored");
};

// Date labels
const now = new Date();
document.getElementById("dateLabel").textContent = now
  .toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })
  .toUpperCase();
document.getElementById("todayChip").textContent =
  "Today · " + now.toLocaleDateString("en-US", { month: "short", day: "numeric" });

render();
