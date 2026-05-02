"use strict";

const STORAGE_KEY = "pulse-tasks-v1";

const state = {
  tasks: loadTasks(),
  filter: "all",
  query: "",
};

const elements = {
  form: document.getElementById("task-form"),
  taskInput: document.getElementById("task-input"),
  searchInput: document.getElementById("search-input"),
  taskList: document.getElementById("task-list"),
  itemsLeft: document.getElementById("items-left"),
  clearCompleted: document.getElementById("clear-completed"),
  today: document.getElementById("today"),
  template: document.getElementById("task-template"),
  filterButtons: [...document.querySelectorAll(".filter-btn")],
};

init();

function init() {
  renderToday();
  bindEvents();
  render();
}

function bindEvents() {
  elements.form.addEventListener("submit", handleAddTask);
  elements.searchInput.addEventListener("input", (event) => {
    state.query = event.target.value.trim().toLowerCase();
    render();
  });
  elements.clearCompleted.addEventListener("click", clearCompletedTasks);
  elements.taskList.addEventListener("click", onTaskListClick);
  elements.taskList.addEventListener("change", onTaskToggle);
  elements.filterButtons.forEach((button) => {
    button.addEventListener("click", () => setFilter(button.dataset.filter));
  });
}

function renderToday() {
  const formatter = new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  elements.today.textContent = formatter.format(new Date());
}

function handleAddTask(event) {
  event.preventDefault();
  const title = elements.taskInput.value.trim();
  if (!title) return;

  state.tasks.unshift({
    id: crypto.randomUUID(),
    title,
    completed: false,
    createdAt: Date.now(),
  });

  elements.taskInput.value = "";
  saveTasks();
  render();
}

function onTaskListClick(event) {
  const target = event.target;
  const taskItem = target.closest(".task-item");
  if (!taskItem) return;

  const taskId = taskItem.dataset.id;
  if (target.classList.contains("delete-btn")) {
    deleteTask(taskId);
    return;
  }

  if (target.classList.contains("edit-btn")) {
    editTask(taskId);
  }
}

function onTaskToggle(event) {
  const target = event.target;
  if (!target.classList.contains("toggle-task")) return;

  const taskItem = target.closest(".task-item");
  const task = state.tasks.find((item) => item.id === taskItem.dataset.id);
  if (!task) return;

  task.completed = target.checked;
  saveTasks();
  render();
}

function setFilter(filter) {
  state.filter = filter;
  elements.filterButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.filter === filter);
  });
  render();
}

function deleteTask(taskId) {
  state.tasks = state.tasks.filter((task) => task.id !== taskId);
  saveTasks();
  render();
}

function editTask(taskId) {
  const task = state.tasks.find((item) => item.id === taskId);
  if (!task) return;

  const updated = window.prompt("Update task", task.title);
  if (updated === null) return;

  const nextTitle = updated.trim();
  if (!nextTitle) {
    deleteTask(taskId);
    return;
  }

  task.title = nextTitle;
  saveTasks();
  render();
}

function clearCompletedTasks() {
  const hasCompleted = state.tasks.some((task) => task.completed);
  if (!hasCompleted) return;
  state.tasks = state.tasks.filter((task) => !task.completed);
  saveTasks();
  render();
}

function getVisibleTasks() {
  return state.tasks.filter((task) => {
    const matchesFilter =
      state.filter === "all" ||
      (state.filter === "active" && !task.completed) ||
      (state.filter === "completed" && task.completed);
    const matchesSearch =
      state.query.length === 0 || task.title.toLowerCase().includes(state.query);
    return matchesFilter && matchesSearch;
  });
}

function render() {
  const visibleTasks = getVisibleTasks();
  elements.taskList.innerHTML = "";

  if (visibleTasks.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent =
      state.tasks.length === 0
        ? "No tasks yet. Add your first task."
        : "No tasks match this view.";
    elements.taskList.append(empty);
  } else {
    const fragment = document.createDocumentFragment();
    visibleTasks.forEach((task) => fragment.append(createTaskNode(task)));
    elements.taskList.append(fragment);
  }

  const activeCount = state.tasks.filter((task) => !task.completed).length;
  elements.itemsLeft.textContent = `${activeCount} item${activeCount === 1 ? "" : "s"} left`;
  elements.clearCompleted.disabled = !state.tasks.some((task) => task.completed);
}

function createTaskNode(task) {
  const taskNode = elements.template.content.firstElementChild.cloneNode(true);
  taskNode.dataset.id = task.id;
  taskNode.classList.toggle("is-completed", task.completed);

  const checkbox = taskNode.querySelector(".toggle-task");
  checkbox.checked = task.completed;
  checkbox.setAttribute("aria-label", `Mark "${task.title}" as complete`);

  taskNode.querySelector(".task-text").textContent = task.title;
  return taskNode;
}

function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn("Could not load tasks from storage.", error);
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
}
