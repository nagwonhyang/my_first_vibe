const STORAGE_KEY = 'today-todos-v1';
const THEME_KEY = 'today-theme';

const state = {
  todos: [],
  filter: 'all',
};

function formatDate(date) {
  const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const day = dayNames[date.getDay()];
  return `${m}월 ${d}일 (${day})`;
}

function formatTime(date) {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function loadTheme() {
  const stored = localStorage.getItem(THEME_KEY);
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = stored || (prefersDark ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme', theme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem(THEME_KEY, next);
}

function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    state.todos = parsed;
  } catch {
    // ignore parse errors
  }
}

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.todos));
}

function addTodo(text, important) {
  const trimmed = text.trim();
  if (!trimmed) return;
  const now = new Date();
  const todo = {
    id: `${now.getTime()}-${Math.random().toString(16).slice(2, 8)}`,
    text: trimmed,
    completed: false,
    important: Boolean(important),
    createdAt: now.toISOString(),
  };
  state.todos.unshift(todo);
  saveTodos();
  render();
}

function updateTodo(id, partial) {
  const idx = state.todos.findIndex((t) => t.id === id);
  if (idx === -1) return;
  state.todos[idx] = { ...state.todos[idx], ...partial };
  saveTodos();
  render();
}

function removeTodo(id) {
  state.todos = state.todos.filter((t) => t.id !== id);
  saveTodos();
  render();
}

function clearCompleted() {
  state.todos = state.todos.filter((t) => !t.completed);
  saveTodos();
  render();
}

function clearAll() {
  if (!state.todos.length) return;
  const confirmed = window.confirm('모든 할 일을 삭제할까요? 이 작업은 되돌릴 수 없습니다.');
  if (!confirmed) return;
  state.todos = [];
  saveTodos();
  render();
}

function setFilter(filter) {
  state.filter = filter;
  render();
}

function getFilteredTodos() {
  if (state.filter === 'active') {
    return state.todos.filter((t) => !t.completed);
  }
  if (state.filter === 'completed') {
    return state.todos.filter((t) => t.completed);
  }
  return state.todos;
}

function updateCounter() {
  const counterEl = document.getElementById('todoCounter');
  if (!counterEl) return;
  const remaining = state.todos.filter((t) => !t.completed).length;
  counterEl.textContent = remaining ? `${remaining}개 남음` : '모든 일을 마쳤어요';
}

function createTodoElement(todo) {
  const li = document.createElement('li');
  li.className = 'todo-item';
  li.dataset.id = todo.id;
  if (todo.completed) {
    li.classList.add('completed');
  }

  const check = document.createElement('button');
  check.className = 'todo-check';
  check.type = 'button';
  check.setAttribute('aria-label', '완료 전환');

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = todo.completed;

  if (todo.completed) {
    check.classList.add('checked');
  }

  check.appendChild(checkbox);

  check.addEventListener('click', () => {
    updateTodo(todo.id, { completed: !todo.completed });
  });

  const content = document.createElement('div');
  content.className = 'todo-content';

  const title = document.createElement('p');
  title.className = 'todo-title';
  title.textContent = todo.text;

  const metaRow = document.createElement('div');
  metaRow.className = 'todo-meta-row';

  const created = new Date(todo.createdAt);
  const time = document.createElement('span');
  time.className = 'todo-time';
  time.textContent = formatTime(created);

  metaRow.appendChild(time);

  if (todo.important) {
    const badge = document.createElement('span');
    badge.className = 'todo-badge important';
    badge.textContent = '중요';
    metaRow.appendChild(badge);
  }

  content.appendChild(title);
  content.appendChild(metaRow);

  const actions = document.createElement('div');
  actions.className = 'todo-actions';

  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'icon-button danger';
  deleteBtn.type = 'button';
  deleteBtn.setAttribute('aria-label', '삭제');
  deleteBtn.innerHTML =
    '<svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M6.5 2.5h3a1 1 0 0 1 .99.86l.14 1.14h2.37a.75.75 0 0 1 0 1.5h-.57l-.45 6.1A1.75 1.75 0 0 1 10.29 15H6.2a1.75 1.75 0 0 1-1.72-1.9l-.45-6.1h-.57a.75.75 0 0 1 0-1.5h2.37l.14-1.14A1 1 0 0 1 6.5 2.5Zm1.25 3.5a.75.75 0 0 0-.75.75v4a.75.75 0 0 0 1.5 0v-4a.75.75 0 0 0-.75-.75Zm2.5 0a.75.75 0 0 0-.75.75v4a.75.75 0 0 0 1.5 0v-4a.75.75 0 0 0-.75-.75Z"/></svg>';

  deleteBtn.addEventListener('click', () => {
    removeTodo(todo.id);
  });

  actions.appendChild(deleteBtn);

  li.appendChild(check);
  li.appendChild(content);
  li.appendChild(actions);

  return li;
}

function render() {
  const listEl = document.getElementById('todoList');
  if (!listEl) return;
  listEl.innerHTML = '';

  const filtered = getFilteredTodos();
  filtered.forEach((todo) => {
    listEl.appendChild(createTodoElement(todo));
  });

  updateCounter();

  const chips = document.querySelectorAll('.filter-group .chip');
  chips.forEach((chip) => {
    const value = chip.getAttribute('data-filter');
    if (value === state.filter) {
      chip.classList.add('chip-active');
    } else {
      chip.classList.remove('chip-active');
    }
  });
}

function bindEvents() {
  const form = document.getElementById('todoForm');
  const input = document.getElementById('todoInput');
  const importantToggle = document.getElementById('importantToggle');
  const themeToggle = document.getElementById('themeToggle');
  const clearCompletedBtn = document.getElementById('clearCompleted');
  const clearAllBtn = document.getElementById('clearAll');

  if (form && input) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      addTodo(input.value, importantToggle && importantToggle.checked);
      input.value = '';
      if (importantToggle) importantToggle.checked = false;
      input.focus();
    });
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', toggleTheme);
  }

  document.querySelectorAll('.filter-group .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const filter = chip.getAttribute('data-filter');
      if (!filter) return;
      setFilter(filter);
    });
  });

  if (clearCompletedBtn) {
    clearCompletedBtn.addEventListener('click', clearCompleted);
  }

  if (clearAllBtn) {
    clearAllBtn.addEventListener('click', clearAll);
  }
}

function init() {
  const todayEl = document.getElementById('today');
  if (todayEl) {
    todayEl.textContent = formatDate(new Date());
  }

  loadTheme();
  loadTodos();
  bindEvents();
  render();
}

document.addEventListener('DOMContentLoaded', init);

