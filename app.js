// ===== CATEGORY CONFIG =====
const CATEGORIES = {
    blue: { label: 'Work', color: '#1a237e' },
    orange: { label: 'Home', color: '#f57c00' },
    pink: { label: 'Personal', color: '#e91e8c' },
    red: { label: 'Important', color: '#e53935' },
    teal: { label: 'Health', color: '#00897b' },
    purple: { label: 'Fun', color: '#7b1fa2' },
};

// ===== STATE =====
let tasks = JSON.parse(localStorage.getItem('tasks_v2') || '[]');
let currentFilter = 'all';

// ===== DOM REFS =====
const taskList = document.getElementById('taskList');
const taskCount = document.getElementById('taskCount');
const clearDoneBtn = document.getElementById('clearDoneBtn');

// Add row / modal triggers
const openModalBtn = document.getElementById('openModalBtn');
const modalOverlay = document.getElementById('modalOverlay');
const modalClose = document.getElementById('modalClose');
const doneBtn = document.getElementById('doneBtn');

// Modal fields
const taskDesc = document.getElementById('taskDesc');
const taskCategory = document.getElementById('taskCategory');
const taskDate = document.getElementById('taskDate');
const taskTime = document.getElementById('taskTime');
const taskImportant = document.getElementById('taskImportant');
const catDotPreview = document.getElementById('catDotPreview');

// Filter chips
const chips = document.querySelectorAll('.chip');

// ===== INIT =====
updateCatDot();
render();

// ===== EVENTS =====
openModalBtn.addEventListener('click', openModal);

modalClose.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeModal();
});

doneBtn.addEventListener('click', addTask);

taskCategory.addEventListener('change', updateCatDot);

chips.forEach(chip => {
    chip.addEventListener('click', () => {
        chips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        currentFilter = chip.dataset.filter;
        render();
    });
});

clearDoneBtn.addEventListener('click', () => {
    tasks = tasks.filter(t => !t.done);
    save();
    render();
});

// Keyboard shortcut: Escape closes modal
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
});

// ===== MODAL =====
function openModal() {
    taskDesc.value = '';
    taskDate.value = '';
    taskTime.value = '';
    taskImportant.checked = false;
    taskCategory.value = 'blue';
    updateCatDot();
    modalOverlay.classList.add('open');
    modalOverlay.setAttribute('aria-hidden', 'false');
    setTimeout(() => taskDesc.focus(), 350);
}

function closeModal() {
    modalOverlay.classList.remove('open');
    modalOverlay.setAttribute('aria-hidden', 'true');
}

function updateCatDot() {
    const cat = CATEGORIES[taskCategory.value];
    catDotPreview.style.background = cat ? cat.color : '#1a237e';
}

// ===== ADD TASK =====
function addTask() {
    const text = taskDesc.value.trim();
    if (!text) {
        taskDesc.focus();
        taskDesc.classList.add('shake');
        setTimeout(() => taskDesc.classList.remove('shake'), 400);
        return;
    }

    tasks.unshift({
        id: Date.now(),
        text,
        category: taskCategory.value,
        date: taskDate.value,
        time: taskTime.value,
        important: taskImportant.checked,
        done: false,
    });

    closeModal();
    save();
    render();
}

// ===== TOGGLE / DELETE =====
function toggleTask(id) {
    const t = tasks.find(t => t.id === id);
    if (t) t.done = !t.done;
    save();
    render();
}

function deleteTask(id) {
    const el = taskList.querySelector(`[data-id="${id}"]`);
    if (el) {
        el.classList.add('removing');
        el.addEventListener('animationend', () => {
            tasks = tasks.filter(t => t.id !== id);
            save();
            render();
        }, { once: true });
    }
}

// ===== RENDER =====
function getFiltered() {
    if (currentFilter === 'active') return tasks.filter(t => !t.done);
    if (currentFilter === 'done') return tasks.filter(t => t.done);
    return tasks;
}

function render() {
    const filtered = getFiltered();

    // Header count
    const remaining = tasks.filter(t => !t.done).length;
    taskCount.textContent = tasks.length === 0
        ? '0 items'
        : `${remaining} of ${tasks.length} item${tasks.length !== 1 ? 's' : ''} remaining`;

    // Clear button
    clearDoneBtn.style.display = tasks.some(t => t.done) ? 'block' : 'none';

    // Empty state
    if (filtered.length === 0) {
        const msgs = {
            all: { icon: '📝', text: 'No tasks yet — tap + to add one!' },
            active: { icon: '🎉', text: 'All tasks completed!' },
            done: { icon: '🗂️', text: 'No completed tasks yet.' },
        };
        const { icon, text } = msgs[currentFilter];
        taskList.innerHTML = `
      <li class="empty-state">
        <span class="ei">${icon}</span>
        <p>${text}</p>
      </li>`;
        return;
    }

    taskList.innerHTML = filtered.map(task => {
        const cat = CATEGORIES[task.category] || CATEGORIES.blue;
        const meta = buildMeta(task);

        return `
    <li class="task-item ${task.done ? 'done' : ''}" data-id="${task.id}">
      <span class="task-dot" style="background:${cat.color};" title="${cat.label}"></span>
      <div class="task-body">
        <span class="task-name">${escHtml(task.text)}</span>
        ${meta ? `<div class="task-meta">${meta}</div>` : ''}
      </div>
      <button class="task-del" aria-label="Delete task" title="Delete">✕</button>
      <input
        type="checkbox"
        class="task-check"
        ${task.done ? 'checked' : ''}
        aria-label="Mark as ${task.done ? 'incomplete' : 'complete'}"
      />
    </li>`;
    }).join('');

    // Attach events
    taskList.querySelectorAll('.task-item').forEach(item => {
        const id = Number(item.dataset.id);
        item.querySelector('.task-check').addEventListener('change', () => toggleTask(id));
        item.querySelector('.task-del').addEventListener('click', () => deleteTask(id));
    });
}

function buildMeta(task) {
    const cat = CATEGORIES[task.category] || CATEGORIES.blue;
    const parts = [];

    if (task.date) {
        const d = new Date(task.date + 'T00:00:00');
        parts.push(d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }));
    }
    if (task.time) {
        parts.push(task.time);
    }
    if (!task.date && !task.time) {
        parts.push(`<span class="badge" style="color:${cat.color}">${cat.label}</span>`);
    }
    if (task.important) {
        parts.push('<span class="badge important">Important</span>');
    }

    return parts.join(' &middot; ');
}

// ===== UTILS =====
function save() {
    localStorage.setItem('tasks_v2', JSON.stringify(tasks));
}

function escHtml(str) {
    const d = document.createElement('div');
    d.appendChild(document.createTextNode(str));
    return d.innerHTML;
}
