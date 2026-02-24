// ===== STATE =====
let tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
let currentFilter = 'all';

// ===== DOM REFS =====
const taskInput   = document.getElementById('taskInput');
const addBtn      = document.getElementById('addBtn');
const taskList    = document.getElementById('taskList');
const taskCount   = document.getElementById('taskCount');
const clearDoneBtn = document.getElementById('clearDoneBtn');
const tabs        = document.querySelectorAll('.tab');

// ===== INIT =====
render();

// ===== EVENT LISTENERS =====
addBtn.addEventListener('click', addTask);

taskInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addTask();
});

tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    tabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentFilter = tab.dataset.filter;
    render();
  });
});

clearDoneBtn.addEventListener('click', () => {
  tasks = tasks.filter(t => !t.done);
  save();
  render();
});

// ===== FUNCTIONS =====
function addTask() {
  const text = taskInput.value.trim();
  if (!text) {
    taskInput.focus();
    taskInput.classList.add('shake');
    setTimeout(() => taskInput.classList.remove('shake'), 400);
    return;
  }

  tasks.unshift({
    id: Date.now(),
    text,
    done: false,
    createdAt: new Date().toISOString()
  });

  taskInput.value = '';
  taskInput.focus();
  save();
  render();
}

function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (task) task.done = !task.done;
  save();
  render();
}

function deleteTask(id) {
  const el = document.querySelector(`[data-id="${id}"]`);
  if (el) {
    el.classList.add('removing');
    el.addEventListener('animationend', () => {
      tasks = tasks.filter(t => t.id !== id);
      save();
      render();
    }, { once: true });
  }
}

function getFiltered() {
  if (currentFilter === 'active') return tasks.filter(t => !t.done);
  if (currentFilter === 'done')   return tasks.filter(t => t.done);
  return tasks;
}

function render() {
  const filtered = getFiltered();

  // Update count
  const remaining = tasks.filter(t => !t.done).length;
  const total     = tasks.length;
  taskCount.textContent = total === 0
    ? 'No tasks yet'
    : `${remaining} of ${total} remaining`;

  // Show/hide clear button
  const hasDone = tasks.some(t => t.done);
  clearDoneBtn.style.display = hasDone ? 'block' : 'none';

  // Empty state
  if (filtered.length === 0) {
    const msgs = {
      all:    { icon: '📝', text: 'No tasks yet — add one above!' },
      active: { icon: '🎉', text: 'All tasks completed!' },
      done:   { icon: '🗂️', text: 'No completed tasks.' }
    };
    const { icon, text } = msgs[currentFilter];
    taskList.innerHTML = `
      <li class="empty-state">
        <span class="empty-icon">${icon}</span>
        <p>${text}</p>
      </li>`;
    return;
  }

  taskList.innerHTML = filtered.map(task => `
    <li class="task-item ${task.done ? 'done' : ''}" data-id="${task.id}">
      <input
        type="checkbox"
        class="task-checkbox"
        id="chk-${task.id}"
        ${task.done ? 'checked' : ''}
        aria-label="Mark task as ${task.done ? 'incomplete' : 'complete'}"
      />
      <label class="task-text" for="chk-${task.id}">${escapeHtml(task.text)}</label>
      <button class="delete-btn" aria-label="Delete task" title="Delete task">✕</button>
    </li>
  `).join('');

  // Attach events to newly rendered items
  taskList.querySelectorAll('.task-item').forEach(item => {
    const id = Number(item.dataset.id);

    item.querySelector('.task-checkbox').addEventListener('change', () => toggleTask(id));
    item.querySelector('.delete-btn').addEventListener('click', () => deleteTask(id));
  });
}

function save() {
  localStorage.setItem('tasks', JSON.stringify(tasks));
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}
