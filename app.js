/*
  Task Management Web Application (Vanilla JS)
  Features: CRUD, filter by category, sort, search, completion state,
  high-priority notifications (3–5s), dark/light theme, validation,
  responsive UI. Data persists using localStorage.
*/

/* ==========
   OOP MODELS
========== */

class Task {
  constructor({ id, title, description, priority, category, completed = false, createdAt = Date.now() }) {
    this.id = id ?? crypto.randomUUID();
    this.title = title.trim();
    this.description = description.trim();
    this.priority = priority;   // low | medium | high
    this.category = category;   // Personal | Work | Urgent | Other
    this.completed = completed;
    this.createdAt = createdAt;
  }

  toggleComplete() {
    this.completed = !this.completed;
  }

  update({ title, description, priority, category }) {
    this.title = title.trim();
    this.description = description.trim();
    this.priority = priority;
    this.category = category;
  }
}

class TaskManager {
  constructor(storageKey = "tm_tasks_v1") {
    this.storageKey = storageKey;
    this.tasks = [];
  }

  load() {
    const raw = localStorage.getItem(this.storageKey);
    if (!raw) return;
    try {
      const data = JSON.parse(raw);
      this.tasks = data.map(t => new Task(t));
    } catch (e) {
      console.error("Failed to parse tasks:", e);
      this.tasks = [];
    }
  }

  save() {
    localStorage.setItem(this.storageKey, JSON.stringify(this.tasks));
  }

  add(taskData) {
    const task = new Task(taskData);
    this.tasks.unshift(task);
    this.save();
    return task;
  }

  delete(id) {
    this.tasks = this.tasks.filter(t => t.id !== id);
    this.save();
  }

  getById(id) {
    return this.tasks.find(t => t.id === id);
  }

  update(id, updates) {
    const task = this.getById(id);
    if (!task) return null;
    task.update(updates);
    this.save();
    return task;
  }

  toggleComplete(id) {
    const task = this.getById(id);
    if (!task) return null;
    task.toggleComplete();
    this.save();
    return task;
  }

  categories(defaults = ["Personal", "Work", "Urgent", "Other"]) {
    const fromTasks = [...new Set(this.tasks.map(t => t.category))];
    return [...new Set([...defaults, ...fromTasks])];
  }

  query({ search = "", category = "all", sort = "createdDesc" }) {
    const s = search.trim().toLowerCase();

    let result = [...this.tasks];

    // Filter by category
    if (category !== "all") {
      result = result.filter(t => t.category === category);
    }

    // Search title/description
    if (s) {
      result = result.filter(t =>
        t.title.toLowerCase().includes(s) || t.description.toLowerCase().includes(s)
      );
    }

    // Sorting
    const priorityWeight = { low: 1, medium: 2, high: 3 };

    switch (sort) {
      case "createdAsc":
        result.sort((a, b) => a.createdAt - b.createdAt);
        break;
      case "priorityDesc":
        result.sort((a, b) => priorityWeight[b.priority] - priorityWeight[a.priority]);
        break;
      case "priorityAsc":
        result.sort((a, b) => priorityWeight[a.priority] - priorityWeight[b.priority]);
        break;
      default: // createdDesc
        result.sort((a, b) => b.createdAt - a.createdAt);
    }

    return result;
  }
}

/* ==========
   UI LOGIC
========== */

const manager = new TaskManager();
manager.load();

/** Elements */
const taskForm = document.getElementById("taskForm");
const formTitle = document.getElementById("formTitle");
const titleInput = document.getElementById("titleInput");
const descInput = document.getElementById("descInput");
const priorityInput = document.getElementById("priorityInput");
const categoryInput = document.getElementById("categoryInput");
const saveBtn = document.getElementById("saveBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");

const titleError = document.getElementById("titleError");
const descError = document.getElementById("descError");

const taskList = document.getElementById("taskList");
const emptyState = document.getElementById("emptyState");
const taskCount = document.getElementById("taskCount");

const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const sortSelect = document.getElementById("sortSelect");

const toastContainer = document.getElementById("toastContainer");
const themeToggle = document.getElementById("themeToggle");

/** State */
let editingTaskId = null;

/* ==========
   THEME
========== */
function initTheme() {
  const saved = localStorage.getItem("tm_theme");
  const systemPrefersLight = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;

  const useLight = saved ? saved === "light" : systemPrefersLight;
  document.body.classList.toggle("light", useLight);
  updateThemeButton();
}

function updateThemeButton() {
  const isLight = document.body.classList.contains("light");
  themeToggle.textContent = isLight ? "🌙 Dark" : "☀️ Light";
}

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("light");
  const isLight = document.body.classList.contains("light");
  localStorage.setItem("tm_theme", isLight ? "light" : "dark");
  updateThemeButton();
});

/* ==========
   TOASTS
========== */
function toast({ title, message, type = "info", duration = 4000 }) {
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.innerHTML = `<strong>${escapeHtml(title)}</strong><small>${escapeHtml(message)}</small>`;
  toastContainer.appendChild(el);

  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transition = "opacity .2s ease";
    setTimeout(() => el.remove(), 220);
  }, duration);
}

/* ==========
   VALIDATION
========== */
function clearErrors() {
  titleError.textContent = "";
  descError.textContent = "";
}

function validateForm() {
  clearErrors();
  let ok = true;

  const title = titleInput.value.trim();
  const desc = descInput.value.trim();

  if (!title) {
    titleError.textContent = "Title is required.";
    ok = false;
  }

  if (!desc) {
    descError.textContent = "Description is required.";
    ok = false;
  } else if (desc.length < 5) {
    descError.textContent = "Description must be at least 5 characters.";
    ok = false;
  }

  return ok;
}

/* ==========
   RENDERING
========== */
function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderCategoryFilter() {
  const current = categoryFilter.value || "all";
  const cats = manager.categories();

  categoryFilter.innerHTML = `<option value="all">All</option>` + cats
    .map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
    .join("");

  categoryFilter.value = cats.includes(current) ? current : "all";
}

function formatDate(ms) {
  const d = new Date(ms);
  return d.toLocaleString([], {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function render() {
  renderCategoryFilter();

  const list = manager.query({
    search: searchInput.value,
    category: categoryFilter.value,
    sort: sortSelect.value
  });

  taskCount.textContent = list.length;
  taskList.innerHTML = "";

  if (list.length === 0) {
    emptyState.style.display = "block";
    return;
  }
  emptyState.style.display = "none";

  for (const t of list) {
    const li = document.createElement("li");
    li.className = `task ${t.completed ? "completed" : ""}`;
    li.dataset.id = t.id;

    li.innerHTML = `
      <div class="task-top">
        <div>
          <p class="task-title">${escapeHtml(t.title)}</p>
          <div class="task-meta">
            <span class="badge ${t.priority}">${escapeHtml(t.priority.toUpperCase())}</span>
            <span class="badge">${escapeHtml(t.category)}</span>
            <span class="badge">Created: ${escapeHtml(formatDate(t.createdAt))}</span>
            ${t.completed ? `<span class="badge">✅ Completed</span>` : ``}
          </div>
        </div>
      </div>

      <p class="task-desc">${escapeHtml(t.description)}</p>

      <div class="task-actions">
        <button class="btn secondary" data-action="toggle">${t.completed ? "↩️ Undo" : "✅ Complete"}</button>
        <button class="btn secondary" data-action="edit">✏️ Edit</button>
        <button class="btn danger" data-action="delete">🗑️ Delete</button>
      </div>
    `;

    taskList.appendChild(li);
  }
}

/* ==========
   FORM MODE
========== */
function setEditMode(task) {
  editingTaskId = task.id;
  formTitle.textContent = "Edit Task";
  saveBtn.textContent = "💾 Save Changes";
  cancelEditBtn.classList.remove("hidden");

  titleInput.value = task.title;
  descInput.value = task.description;
  priorityInput.value = task.priority;
  categoryInput.value = task.category;

  titleInput.focus();
}

function resetForm() {
  editingTaskId = null;
  formTitle.textContent = "Add Task";
  saveBtn.textContent = "➕ Add Task";
  cancelEditBtn.classList.add("hidden");
  taskForm.reset();
  priorityInput.value = "medium";
  categoryInput.value = "Work";
  clearErrors();
}

/* ==========
   EVENTS
========== */
taskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!validateForm()) return;

  const payload = {
    title: titleInput.value,
    description: descInput.value,
    priority: priorityInput.value,
    category: categoryInput.value
  };

  // EDIT
  if (editingTaskId) {
    const updated = manager.update(editingTaskId, payload);

    if (updated?.priority === "high") {
      toast({
        title: "High Priority Updated",
        message: `Updated: "${updated.title}"`,
        type: "high",
        duration: 4000
      });
    } else {
      toast({ title: "Task Updated", message: "Saved changes.", type: "success", duration: 3500 });
    }

    resetForm();
    render();
    return;
  }

  // ADD
  const created = manager.add(payload);

  if (created.priority === "high") {
    toast({
      title: "High Priority Task Added",
      message: `"${created.title}" was added.`,
      type: "high",
      duration: 4000
    });
  } else {
    toast({ title: "Task Added", message: `"${created.title}" created.`, type: "success", duration: 3500 });
  }

  resetForm();
  render();
});

cancelEditBtn.addEventListener("click", resetForm);

// Event delegation for task actions

taskList.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  const li = e.target.closest(".task");
  const id = li?.dataset.id;
  if (!id) return;

  const action = btn.dataset.action;

  if (action === "delete") {
    manager.delete(id);
    toast({ title: "Task Deleted", message: "Removed from list.", type: "info", duration: 3000 });
    render();
    return;
  }

  if (action === "edit") {
    const task = manager.getById(id);
    if (task) setEditMode(task);
    return;
  }

  if (action === "toggle") {
    const task = manager.toggleComplete(id);
    if (!task) return;

    if (task.priority === "high") {
      toast({
        title: "High Priority Completed",
        message: `"${task.title}" marked as ${task.completed ? "completed" : "not completed"}.`,
        type: "high",
        duration: 4000
      });
    } else {
      toast({ title: "Updated", message: "Completion state changed.", type: "success", duration: 3000 });
    }

    render();
  }
});

// Live filtering
[searchInput, categoryFilter, sortSelect].forEach(el => {
  el.addEventListener("input", render);
  el.addEventListener("change", render);
});

/* ==========
   INIT
========== */
initTheme();
render();
