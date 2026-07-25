const NONE_TAG = "无";
const UNCATEGORIZED_LIST = "未分类";
const dayNames = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

const state = {
  activeFilter: "week",
  activeList: null,
  activeTag: null,
  selectedDate: toDateKey(new Date()),
  selectedTaskId: 1,
  search: "",
  showDone: true,
  lists: ["工作", "个人"],
  tags: ["紧急", "阅读"],
  groupKind: null,
  tasks: []
};

const elements = {
  taskList: document.querySelector("#taskList"),
  taskCount: document.querySelector("#taskCount"),
  timelineHeader: document.querySelector("#timelineHeader"),
  timelineGrid: document.querySelector("#timelineGrid"),
  monthCalendar: document.querySelector("#monthCalendar"),
  listNav: document.querySelector("#listNav"),
  tagNav: document.querySelector("#tagNav"),
  searchInput: document.querySelector("#searchInput"),
  addButton: document.querySelector("#addButton"),
  taskModal: document.querySelector("#taskModal"),
  taskForm: document.querySelector("#taskForm"),
  taskTitle: document.querySelector("#taskTitle"),
  taskDate: document.querySelector("#taskDate"),
  taskListName: document.querySelector("#taskListName"),
  taskTag: document.querySelector("#taskTag"),
  groupModal: document.querySelector("#groupModal"),
  groupForm: document.querySelector("#groupForm"),
  groupModalTitle: document.querySelector("#groupModalTitle"),
  groupFieldLabel: document.querySelector("#groupFieldLabel"),
  groupName: document.querySelector("#groupName"),
  settingsButton: document.querySelector("#settingsButton"),
  settingsPanel: document.querySelector("#settingsPanel"),
  showDoneToggle: document.querySelector("#showDoneToggle"),
  compactToggle: document.querySelector("#compactToggle"),
  reminderButton: document.querySelector("#reminderButton"),
  filterButton: document.querySelector("#filterButton")
};

init();

function init() {
  state.tasks = createSeedTasks();
  elements.taskDate.value = state.selectedDate;
  bindEvents();
  render();
}

function bindEvents() {
  document.querySelectorAll("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      state.activeFilter = button.dataset.filter;
      if (state.activeFilter === "today") {
        state.selectedDate = toDateKey(new Date());
      }
      state.activeList = null;
      state.activeTag = null;
      render();
    });
  });

  document.querySelectorAll("[data-range]").forEach((button) => {
    button.addEventListener("click", () => {
      state.activeFilter = button.dataset.range;
      state.activeList = null;
      state.activeTag = null;
      render();
    });
  });

  elements.listNav.addEventListener("click", (event) => {
    const button = event.target.closest("[data-list]");
    if (!button) {
      return;
    }
    state.activeList = state.activeList === button.dataset.list ? null : button.dataset.list;
    state.activeTag = null;
    state.activeFilter = "week";
    render();
  });

  elements.tagNav.addEventListener("click", (event) => {
    const button = event.target.closest("[data-tag]");
    if (!button) {
      return;
    }
    state.activeTag = state.activeTag === button.dataset.tag ? null : button.dataset.tag;
    state.activeList = null;
    state.activeFilter = "week";
    render();
  });

  document.querySelectorAll("[data-add-kind]").forEach((button) => {
    button.addEventListener("click", () => openGroupModal(button.dataset.addKind));
  });

  document.querySelectorAll("[data-remove-kind]").forEach((button) => {
    button.addEventListener("click", () => removeSelectedGroup(button.dataset.removeKind));
  });

  elements.searchInput.addEventListener("input", (event) => {
    state.search = event.target.value.trim().toLowerCase();
    render();
  });

  elements.addButton.addEventListener("click", openTaskModal);
  elements.settingsButton.addEventListener("click", () => {
    elements.settingsPanel.classList.remove("hidden");
  });
  elements.showDoneToggle.addEventListener("change", (event) => {
    state.showDone = event.target.checked;
    render();
  });
  elements.compactToggle.addEventListener("change", (event) => {
    document.body.classList.toggle("compact", event.target.checked);
  });
  elements.reminderButton.addEventListener("click", () => {
    elements.reminderButton.classList.toggle("active");
  });
  elements.filterButton.addEventListener("click", () => {
    const firstTag = state.tags[0];
    state.activeTag = firstTag && state.activeTag !== firstTag ? firstTag : null;
    state.activeList = null;
    state.activeFilter = "week";
    render();
  });

  elements.taskForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const task = {
      id: Date.now(),
      title: elements.taskTitle.value.trim(),
      date: elements.taskDate.value,
      list: elements.taskListName.value || UNCATEGORIZED_LIST,
      tag: elements.taskTag.value || NONE_TAG,
      done: false
    };
    state.tasks.unshift(task);
    state.selectedTaskId = task.id;
    state.selectedDate = task.date;
    closeLayer("taskModal");
    elements.taskForm.reset();
    elements.taskDate.value = state.selectedDate;
    render();
  });

  elements.groupForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = elements.groupName.value.trim();
    if (!name) {
      return;
    }
    if (state.groupKind === "list" && !state.lists.includes(name)) {
      state.lists.push(name);
      state.activeList = name;
      state.activeTag = null;
      state.activeFilter = "week";
    }
    if (state.groupKind === "tag" && name !== NONE_TAG && !state.tags.includes(name)) {
      state.tags.push(name);
      state.activeTag = name;
      state.activeList = null;
      state.activeFilter = "week";
    }
    closeLayer("groupModal");
    elements.groupForm.reset();
    render();
  });

  document.querySelectorAll("[data-close]").forEach((button) => {
    button.addEventListener("click", () => closeLayer(button.dataset.close));
  });

}

function render() {
  renderSidebarGroups();
  renderTaskOptions();
  syncSidebarActive();
  syncRangeActive();

  const dates = getActiveDates();
  const tasks = getFilteredTasks(dates);
  renderTaskList(tasks);

  if (state.activeFilter === "month") {
    renderMonthCalendar(tasks);
    return;
  }

  renderTimelineHeader(dates);
  renderTimeline(tasks, dates);
}

function renderSidebarGroups() {
  elements.listNav.innerHTML = state.lists.map((name, index) => `
    <button class="nav-item" type="button" data-list="${escapeAttribute(name)}">
      <span class="dot" style="background: ${getAccentColor(index)}"></span>
      <span>${escapeHtml(name)}</span>
    </button>
  `).join("");

  elements.tagNav.innerHTML = state.tags.map((name, index) => `
    <button class="nav-item" type="button" data-tag="${escapeAttribute(name)}">
      <span class="tag-dot" style="background: ${getAccentColor(index + 2)}"></span>
      <span>${escapeHtml(name)}</span>
    </button>
  `).join("");
}

function renderTaskOptions() {
  const currentList = state.lists.includes(elements.taskListName.value) ? elements.taskListName.value : state.lists[0];
  const currentTag = state.tags.includes(elements.taskTag.value) || elements.taskTag.value === NONE_TAG
    ? elements.taskTag.value
    : NONE_TAG;

  elements.taskListName.innerHTML = state.lists.map((name) => `<option>${escapeHtml(name)}</option>`).join("");
  elements.taskTag.innerHTML = [NONE_TAG, ...state.tags].map((name) => `<option>${escapeHtml(name)}</option>`).join("");
  elements.taskListName.value = currentList || "";
  elements.taskTag.value = currentTag;
}

function syncSidebarActive() {
  document.querySelectorAll(".nav-item").forEach((item) => item.classList.remove("active"));
  if (state.activeTag) {
    [...document.querySelectorAll("[data-tag]")]
      .find((item) => item.dataset.tag === state.activeTag)
      ?.classList.add("active");
    return;
  }
  if (state.activeList) {
    [...document.querySelectorAll("[data-list]")]
      .find((item) => item.dataset.list === state.activeList)
      ?.classList.add("active");
    return;
  }
  document.querySelector(`[data-filter="${state.activeFilter}"]`)?.classList.add("active");
}

function syncRangeActive() {
  document.querySelectorAll("[data-range]").forEach((item) => {
    item.classList.toggle("active", item.dataset.range === state.activeFilter);
  });
}

function renderTaskList(tasks) {
  elements.taskCount.textContent = `${tasks.length} 项`;
  elements.taskList.innerHTML = "";

  if (tasks.length === 0) {
    elements.taskList.innerHTML = '<p class="empty-state">没有匹配的任务</p>';
    return;
  }

  tasks.forEach((task) => {
    const row = document.createElement("article");
    row.className = `task-row${task.id === state.selectedTaskId ? " active" : ""}${task.date === state.selectedDate ? " date-active" : ""}${task.done ? " done" : ""}`;
    row.tabIndex = 0;
    row.innerHTML = `
      <button class="complete-button${task.done ? " done" : ""}" type="button" aria-label="切换完成状态">${task.done ? "✓" : ""}</button>
      <div>
        <p class="task-title"></p>
        <div class="task-detail">
          <span class="task-meta">${formatShortDate(task.date)}</span>
          <span class="task-meta">${escapeHtml(task.list)}</span>
          ${task.tag !== NONE_TAG ? `<span class="task-tag">${escapeHtml(task.tag)}</span>` : ""}
        </div>
      </div>
    `;
    row.querySelector(".task-title").textContent = task.title;
    row.addEventListener("click", () => {
      state.selectedTaskId = task.id;
      state.selectedDate = task.date;
      render();
    });
    row.querySelector(".complete-button").addEventListener("click", (event) => {
      event.stopPropagation();
      task.done = !task.done;
      render();
    });
    elements.taskList.appendChild(row);
  });
}

function renderTimelineHeader(week) {
  elements.timelineHeader.classList.remove("hidden");
  elements.timelineGrid.classList.remove("hidden");
  elements.monthCalendar.classList.add("hidden");
  elements.timelineHeader.innerHTML = "";

  week.forEach((date, index) => {
    const key = toDateKey(date);
    const button = document.createElement("button");
    button.className = `date-cell${key === state.selectedDate ? " current" : ""}`;
    button.type = "button";
    button.innerHTML = `<span>${dayNames[index]}</span><strong>${date.getDate()}</strong>`;
    button.addEventListener("click", () => {
      state.selectedDate = key;
      render();
    });
    elements.timelineHeader.appendChild(button);
  });
}

function renderTimeline(tasks, week) {
  elements.timelineGrid.innerHTML = "";
  elements.timelineGrid.style.gridTemplateRows = `repeat(${Math.max(tasks.length, 1)}, 72px)`;

  if (tasks.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "时间线上暂无任务";
    empty.style.gridColumn = "1 / -1";
    elements.timelineGrid.appendChild(empty);
    renderTodayLine(week);
    return;
  }

  tasks.forEach((task, rowIndex) => {
    const column = week.findIndex((date) => toDateKey(date) === task.date) + 1;
    if (column > 0) {
      const marker = document.createElement("button");
      marker.className = task.id === state.selectedTaskId ? "timeline-bar" : "timeline-dot";
      marker.type = "button";
      marker.title = task.title;
      marker.style.gridColumn = `${column}`;
      marker.style.gridRow = `${rowIndex + 1}`;
      marker.addEventListener("click", () => {
        state.selectedTaskId = task.id;
        state.selectedDate = task.date;
        render();
      });
      elements.timelineGrid.appendChild(marker);
    }
  });

  renderTodayLine(week);
}

function renderMonthCalendar(tasks) {
  elements.timelineHeader.classList.add("hidden");
  elements.timelineGrid.classList.add("hidden");
  elements.monthCalendar.classList.remove("hidden");
  elements.monthCalendar.innerHTML = "";

  dayNames.forEach((name) => {
    const weekday = document.createElement("div");
    weekday.className = "month-weekday";
    weekday.textContent = name;
    elements.monthCalendar.appendChild(weekday);
  });

  const selectedMonth = parseDate(state.selectedDate).getMonth();
  getMonthGridDates().forEach((date) => {
    const key = toDateKey(date);
    const dayTasks = tasks.filter((task) => task.date === key);
    const day = document.createElement("button");
    day.className = `month-day${date.getMonth() !== selectedMonth ? " muted" : ""}${key === state.selectedDate ? " current" : ""}`;
    day.type = "button";
    day.innerHTML = `<strong>${date.getDate()}</strong>`;
    day.addEventListener("click", () => {
      state.selectedDate = key;
      render();
    });

    dayTasks.slice(0, 3).forEach((task) => {
      const chip = document.createElement("span");
      chip.className = "month-task";
      chip.textContent = task.title;
      day.appendChild(chip);
    });

    if (dayTasks.length > 3) {
      const more = document.createElement("span");
      more.className = "task-meta";
      more.textContent = `还有 ${dayTasks.length - 3} 项`;
      day.appendChild(more);
    }

    elements.monthCalendar.appendChild(day);
  });
}

function renderTodayLine(week) {
  const currentIndex = week.findIndex((date) => toDateKey(date) === state.selectedDate);
  if (currentIndex < 0) {
    return;
  }
  const line = document.createElement("span");
  line.className = "today-line";
  line.style.left = `calc((100% / 7) * ${currentIndex} + (100% / 14))`;
  elements.timelineGrid.appendChild(line);
}

function openTaskModal() {
  elements.taskModal.classList.remove("hidden");
  elements.taskDate.value = state.selectedDate;
  elements.taskTitle.focus();
}

function openGroupModal(kind) {
  state.groupKind = kind;
  const label = kind === "list" ? "清单" : "标签";
  elements.groupModalTitle.textContent = `新增${label}`;
  elements.groupFieldLabel.textContent = `${label}名称`;
  elements.groupName.placeholder = `输入${label}名称`;
  elements.groupModal.classList.remove("hidden");
  elements.groupName.focus();
}

function removeSelectedGroup(kind) {
  if (kind === "list" && state.activeList) {
    const removed = state.activeList;
    state.lists = state.lists.filter((name) => name !== removed);
    const fallback = state.lists[0] || UNCATEGORIZED_LIST;
    if (!state.lists.includes(fallback)) {
      state.lists.push(fallback);
    }
    state.tasks.forEach((task) => {
      if (task.list === removed) {
        task.list = fallback;
      }
    });
    state.activeList = null;
  }

  if (kind === "tag" && state.activeTag) {
    const removed = state.activeTag;
    state.tags = state.tags.filter((name) => name !== removed);
    state.tasks.forEach((task) => {
      if (task.tag === removed) {
        task.tag = NONE_TAG;
      }
    });
    state.activeTag = null;
  }

  state.activeFilter = "week";
  render();
}

function closeLayer(id) {
  document.querySelector(`#${id}`)?.classList.add("hidden");
}

function getFilteredTasks(dates) {
  const visibleKeys = new Set(dates.map(toDateKey));
  return state.tasks.filter((task) => {
    const inRange = state.activeFilter === "today" ? task.date === state.selectedDate : visibleKeys.has(task.date);
    const listMatches = !state.activeList || task.list === state.activeList;
    const tagMatches = !state.activeTag || task.tag === state.activeTag;
    const searchMatches = !state.search || task.title.toLowerCase().includes(state.search);
    const doneMatches = state.showDone || !task.done;
    return inRange && listMatches && tagMatches && searchMatches && doneMatches;
  });
}

function getActiveDates() {
  if (state.activeFilter === "today") {
    return [parseDate(state.selectedDate)];
  }
  if (state.activeFilter === "month") {
    return getMonthGridDates();
  }
  return getVisibleWeek();
}

function getVisibleWeek() {
  const base = parseDate(state.selectedDate);
  const day = base.getDay() || 7;
  const monday = addDays(base, 1 - day);
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

function getMonthGridDates() {
  const selected = parseDate(state.selectedDate);
  const firstOfMonth = new Date(selected.getFullYear(), selected.getMonth(), 1);
  const day = firstOfMonth.getDay() || 7;
  const gridStart = addDays(firstOfMonth, 1 - day);
  return Array.from({ length: 42 }, (_, index) => addDays(gridStart, index));
}

function createSeedTasks() {
  const today = new Date();
  const day = today.getDay() || 7;
  const monday = addDays(today, 1 - day);
  return [
    { id: 1, title: "整理周会材料", date: toDateKey(addDays(monday, 0)), list: "工作", tag: "紧急", done: false },
    { id: 2, title: "确认产品排期", date: toDateKey(addDays(monday, 1)), list: "工作", tag: NONE_TAG, done: true },
    { id: 3, title: "阅读设计复盘", date: toDateKey(addDays(monday, 2)), list: "个人", tag: "阅读", done: false },
    { id: 4, title: "准备客户演示", date: toDateKey(addDays(monday, 4)), list: "工作", tag: "紧急", done: false },
    { id: 5, title: "更新周末计划", date: toDateKey(addDays(monday, 5)), list: "个人", tag: NONE_TAG, done: false },
    { id: 6, title: "月度目标回顾", date: toDateKey(addDays(today, 8)), list: "工作", tag: "阅读", done: false }
  ];
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  next.setHours(0, 0, 0, 0);
  return next;
}

function toDateKey(date) {
  const normalized = new Date(date);
  normalized.setHours(0, 0, 0, 0);
  const year = normalized.getFullYear();
  const month = String(normalized.getMonth() + 1).padStart(2, "0");
  const day = String(normalized.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDate(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatShortDate(key) {
  const date = parseDate(key);
  return `${date.getMonth() + 1} 月 ${date.getDate()} 日`;
}

function getAccentColor(index) {
  const colors = ["#2563eb", "#19a974", "#e34b4b", "#c98514", "#7c3aed", "#0891b2"];
  return colors[index % colors.length];
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttribute(value) {
  return escapeHtml(value);
}
