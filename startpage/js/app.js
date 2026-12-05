/* =============================================
   START PAGE — app.js
   Features:
     - Greeting with time/date
     - Custom name in greeting        [CHALLENGE]
     - Light/Dark mode                [CHALLENGE]
     - Focus Timer with custom length [CHALLENGE]
     - To-Do List (add/edit/delete/done) with:
         - Prevent duplicate tasks    [CHALLENGE]
         - Sort tasks                 [CHALLENGE]
     - Quick Links saved to localStorage
   ============================================= */

'use strict';

/* --------------------------------------------------
   STORAGE HELPERS
-------------------------------------------------- */
const store = {
  get: (key, fallback = null) => {
    try {
      const val = localStorage.getItem(key);
      return val !== null ? JSON.parse(val) : fallback;
    } catch { return fallback; }
  },
  set: (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }
};

/* --------------------------------------------------
   THEME
-------------------------------------------------- */
const themeToggle = document.getElementById('theme-toggle');

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
  themeToggle.title = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
}

(function initTheme() {
  const saved = store.get('theme', 'dark');
  applyTheme(saved);
})();

themeToggle.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  store.set('theme', next);
  applyTheme(next);
});

/* --------------------------------------------------
   GREETING + DATE/TIME
-------------------------------------------------- */
const greetingEl = document.getElementById('greeting');
const datetimeEl = document.getElementById('datetime');

function getGreetingWord() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Good night';
}

function formatDate(d) {
  return d.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });
}

function formatTime(d) {
  return d.toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
}

function updateGreeting() {
  const name = store.get('userName', '');
  const suffix = name ? `, ${name}` : '';
  greetingEl.textContent = `${getGreetingWord()}${suffix} 👋`;
}

function updateDatetime() {
  const now = new Date();
  datetimeEl.textContent = `${formatDate(now)}  •  ${formatTime(now)}`;
}

updateGreeting();
updateDatetime();
setInterval(() => { updateDatetime(); updateGreeting(); }, 1000);

/* --------------------------------------------------
   CUSTOM NAME MODAL
-------------------------------------------------- */
const nameModal      = document.getElementById('name-modal');
const nameInput      = document.getElementById('name-input');
const nameSaveBtn    = document.getElementById('name-save-btn');
const nameCancelBtn  = document.getElementById('name-cancel-btn');
const editNameBtn    = document.getElementById('edit-name-btn');

function openNameModal() {
  nameInput.value = store.get('userName', '');
  nameModal.classList.remove('hidden');
  nameInput.focus();
}

function closeNameModal() {
  nameModal.classList.add('hidden');
}

editNameBtn.addEventListener('click', openNameModal);

nameSaveBtn.addEventListener('click', () => {
  const name = nameInput.value.trim();
  store.set('userName', name);
  updateGreeting();
  closeNameModal();
});

nameCancelBtn.addEventListener('click', closeNameModal);

nameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') nameSaveBtn.click();
  if (e.key === 'Escape') closeNameModal();
});

nameModal.addEventListener('click', (e) => {
  if (e.target === nameModal) closeNameModal();
});

// Show name modal on first visit
if (!store.get('userName') && store.get('userName') !== '') {
  openNameModal();
}

/* --------------------------------------------------
   FOCUS TIMER
-------------------------------------------------- */
const timerDisplay  = document.getElementById('timer-display');
const timerDuration = document.getElementById('timer-duration');
const startBtn      = document.getElementById('timer-start');
const stopBtn       = document.getElementById('timer-stop');
const resetBtn      = document.getElementById('timer-reset');

let timerInterval = null;
let secondsLeft   = 0;
let totalSeconds  = 0;

function getConfiguredSeconds() {
  const mins = Math.max(1, Math.min(120, parseInt(timerDuration.value, 10) || 25));
  timerDuration.value = mins;
  return mins * 60;
}

function formatTimer(secs) {
  const m = String(Math.floor(secs / 60)).padStart(2, '0');
  const s = String(secs % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function setTimerDisplay(secs, state = 'idle') {
  timerDisplay.textContent = formatTimer(secs);
  timerDisplay.className   = `timer-display ${state}`;
}

function stopTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  startBtn.disabled = false;
  stopBtn.disabled  = true;
  timerDuration.disabled = false;
}

function resetTimer() {
  stopTimer();
  secondsLeft  = getConfiguredSeconds();
  totalSeconds = secondsLeft;
  setTimerDisplay(secondsLeft, 'idle');
}

// Restore saved duration preference
(function initTimer() {
  const saved = store.get('timerDuration', 25);
  timerDuration.value = saved;
  resetTimer();
})();

startBtn.addEventListener('click', () => {
  if (timerInterval) return;
  if (secondsLeft <= 0) {
    secondsLeft  = getConfiguredSeconds();
    totalSeconds = secondsLeft;
  }
  store.set('timerDuration', parseInt(timerDuration.value, 10) || 25);
  startBtn.disabled = true;
  stopBtn.disabled  = false;
  timerDuration.disabled = true;

  timerInterval = setInterval(() => {
    secondsLeft--;
    setTimerDisplay(secondsLeft, 'running');
    if (secondsLeft <= 0) {
      stopTimer();
      setTimerDisplay(0, 'done');
      timerDisplay.textContent = '00:00';
      // Notify user
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Focus session complete! 🎉');
      } else {
        alert('⏰ Focus session complete!');
      }
    }
  }, 1000);

  setTimerDisplay(secondsLeft, 'running');
});

stopBtn.addEventListener('click', () => {
  stopTimer();
  setTimerDisplay(secondsLeft, 'idle');
});

resetBtn.addEventListener('click', resetTimer);

timerDuration.addEventListener('change', () => {
  if (!timerInterval) resetTimer();
});

// Request notification permission proactively
if ('Notification' in window && Notification.permission === 'default') {
  Notification.requestPermission();
}

/* --------------------------------------------------
   TO-DO LIST
-------------------------------------------------- */
const todoForm   = document.getElementById('todo-form');
const todoInput  = document.getElementById('todo-input');
const todoList   = document.getElementById('todo-list');
const sortSelect = document.getElementById('sort-select');

let todos = store.get('todos', []);

function saveTodos() { store.set('todos', todos); }

function sortedTodos() {
  const mode = sortSelect.value;
  const copy = [...todos];
  if (mode === 'az')   return copy.sort((a, b) => a.text.localeCompare(b.text));
  if (mode === 'za')   return copy.sort((a, b) => b.text.localeCompare(a.text));
  if (mode === 'done') return copy.sort((a, b) => Number(a.done) - Number(b.done));
  return copy; // default: insertion order
}

function renderTodos() {
  todoList.innerHTML = '';
  const list = sortedTodos();

  if (list.length === 0) {
    const empty = document.createElement('li');
    empty.style.cssText = 'text-align:center;color:var(--text-muted);font-size:0.85rem;padding:16px 0';
    empty.textContent = 'No tasks yet. Add one above!';
    todoList.appendChild(empty);
    return;
  }

  list.forEach(todo => {
    const li = document.createElement('li');
    li.className = `todo-item${todo.done ? ' done' : ''}`;
    li.dataset.id = todo.id;

    // Checkbox
    const checkbox = document.createElement('input');
    checkbox.type    = 'checkbox';
    checkbox.checked = todo.done;
    checkbox.addEventListener('change', () => toggleTodo(todo.id));

    // Text span
    const span = document.createElement('span');
    span.className   = 'todo-text';
    span.textContent = todo.text;

    // Actions
    const actions = document.createElement('div');
    actions.className = 'todo-actions';

    const editBtn = document.createElement('button');
    editBtn.className   = 'btn-todo';
    editBtn.textContent = '✏️';
    editBtn.title       = 'Edit';
    editBtn.addEventListener('click', () => startEdit(todo.id, li, span));

    const delBtn = document.createElement('button');
    delBtn.className   = 'btn-todo danger';
    delBtn.textContent = '🗑️';
    delBtn.title       = 'Delete';
    delBtn.addEventListener('click', () => deleteTodo(todo.id));

    actions.append(editBtn, delBtn);
    li.append(checkbox, span, actions);
    todoList.appendChild(li);
  });
}

function startEdit(id, li, span) {
  const todo = todos.find(t => t.id === id);
  if (!todo) return;

  const editInput = document.createElement('input');
  editInput.className = 'todo-edit-input';
  editInput.value = todo.text;

  const saveEdit = () => {
    const val = editInput.value.trim();
    if (!val) { editInput.focus(); return; }

    // Check duplicate (excluding self)
    const isDup = todos.some(t => t.id !== id &&
      t.text.toLowerCase() === val.toLowerCase());
    if (isDup) {
      editInput.style.borderColor = 'var(--danger)';
      editInput.title = 'Duplicate task!';
      editInput.focus();
      return;
    }
    todo.text = val;
    saveTodos();
    renderTodos();
  };

  editInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter')  saveEdit();
    if (e.key === 'Escape') renderTodos();
  });
  editInput.addEventListener('blur', saveEdit);

  span.replaceWith(editInput);
  editInput.focus();
  editInput.select();
}

function toggleTodo(id) {
  const todo = todos.find(t => t.id === id);
  if (todo) { todo.done = !todo.done; saveTodos(); renderTodos(); }
}

function deleteTodo(id) {
  todos = todos.filter(t => t.id !== id);
  saveTodos();
  renderTodos();
}

todoForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = todoInput.value.trim();
  if (!text) return;

  // Prevent duplicate tasks [CHALLENGE]
  const isDuplicate = todos.some(t => t.text.toLowerCase() === text.toLowerCase());
  if (isDuplicate) {
    todoInput.style.borderColor = 'var(--danger)';
    todoInput.title = 'This task already exists!';
    setTimeout(() => {
      todoInput.style.borderColor = '';
      todoInput.title = '';
    }, 2000);
    return;
  }

  todos.push({ id: Date.now(), text, done: false });
  saveTodos();
  renderTodos();
  todoInput.value = '';
  todoInput.style.borderColor = '';
});

todoInput.addEventListener('input', () => {
  todoInput.style.borderColor = '';
  todoInput.title = '';
});

sortSelect.addEventListener('change', renderTodos);

renderTodos();

/* --------------------------------------------------
   QUICK LINKS
-------------------------------------------------- */
const linkForm    = document.getElementById('link-form');
const linkLabel   = document.getElementById('link-label');
const linkUrl     = document.getElementById('link-url');
const linksGrid   = document.getElementById('links-grid');

let links = store.get('quickLinks', [
  { id: 1, label: 'Google',   url: 'https://google.com'   },
  { id: 2, label: 'GitHub',   url: 'https://github.com'   },
  { id: 3, label: 'YouTube',  url: 'https://youtube.com'  },
]);

function saveLinks() { store.set('quickLinks', links); }

function getFavicon(url) {
  try {
    const origin = new URL(url).origin;
    return `https://www.google.com/s2/favicons?sz=32&domain_url=${origin}`;
  } catch { return ''; }
}

function renderLinks() {
  linksGrid.innerHTML = '';
  links.forEach(link => {
    const item = document.createElement('div');
    item.className = 'link-item';

    const a = document.createElement('a');
    a.href   = link.url;
    a.target = '_blank';
    a.rel    = 'noopener noreferrer';

    const favicon = getFavicon(link.url);
    if (favicon) {
      const img = document.createElement('img');
      img.src   = favicon;
      img.alt   = '';
      img.onerror = () => img.remove();
      a.appendChild(img);
    }

    const labelSpan = document.createElement('span');
    labelSpan.textContent = link.label;
    a.appendChild(labelSpan);

    const delBtn = document.createElement('button');
    delBtn.className   = 'link-delete';
    delBtn.textContent = '✕';
    delBtn.title       = 'Remove link';
    delBtn.addEventListener('click', () => {
      links = links.filter(l => l.id !== link.id);
      saveLinks();
      renderLinks();
    });

    item.append(a, delBtn);
    linksGrid.appendChild(item);
  });
}

linkForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const label = linkLabel.value.trim() || new URL(linkUrl.value).hostname;
  let url = linkUrl.value.trim();

  if (!url) return;
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;

  try { new URL(url); } catch {
    linkUrl.style.borderColor = 'var(--danger)';
    setTimeout(() => { linkUrl.style.borderColor = ''; }, 2000);
    return;
  }

  links.push({ id: Date.now(), label, url });
  saveLinks();
  renderLinks();
  linkLabel.value = '';
  linkUrl.value   = '';
});

renderLinks();
