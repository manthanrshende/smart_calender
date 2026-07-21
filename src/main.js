const STORAGE_KEY = 'study-compass-tasks';

const defaultTasks = [
  {
    id: crypto.randomUUID(),
    name: 'Calculus problem set',
    course: 'MATH 221',
    dueDate: offsetDate(2),
    effortHours: 4,
    energyLevel: 3,
  },
  {
    id: crypto.randomUUID(),
    name: 'History reading notes',
    course: 'HIST 110',
    dueDate: offsetDate(5),
    effortHours: 2,
    energyLevel: 1,
  },
  {
    id: crypto.randomUUID(),
    name: 'Chemistry quiz prep',
    course: 'CHEM 102',
    dueDate: offsetDate(1),
    effortHours: 3,
    energyLevel: 2,
  },
];

const taskForm = document.querySelector('#taskForm');
const taskList = document.querySelector('#taskList');
const nextTask = document.querySelector('#nextTask');
const nextTaskMeta = document.querySelector('#nextTaskMeta');
const resetDemo = document.querySelector('#resetDemo');

let tasks = loadTasks();
render();

taskForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const formTask = {
    id: crypto.randomUUID(),
    name: document.querySelector('#taskName').value.trim(),
    course: document.querySelector('#courseName').value.trim(),
    dueDate: document.querySelector('#dueDate').value,
    effortHours: Number(document.querySelector('#effortHours').value),
    energyLevel: Number(document.querySelector('#energyLevel').value),
  };

  tasks = [...tasks, formTask];
  saveTasks();
  taskForm.reset();
  document.querySelector('#effortHours').value = 3;
  render();
});

resetDemo.addEventListener('click', () => {
  tasks = defaultTasks;
  saveTasks();
  render();
});

taskList.addEventListener('click', (event) => {
  const deleteButton = event.target.closest('[data-delete-task]');

  if (!deleteButton) {
    return;
  }

  tasks = tasks.filter((task) => task.id !== deleteButton.dataset.deleteTask);
  saveTasks();
  render();
});

function loadTasks() {
  const savedTasks = localStorage.getItem(STORAGE_KEY);
  return savedTasks ? JSON.parse(savedTasks) : defaultTasks;
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function render() {
  const prioritizedTasks = [...tasks].sort((first, second) => scoreTask(second) - scoreTask(first));

  taskList.innerHTML = prioritizedTasks.length
    ? prioritizedTasks.map((task, index) => taskTemplate(task, index)).join('')
    : emptyStateTemplate();

  const [topTask] = prioritizedTasks;
  nextTask.textContent = topTask ? topTask.name : 'Add your first assignment';
  nextTaskMeta.textContent = topTask
    ? `${topTask.course} • ${daysUntil(topTask.dueDate)} • ${suggestBlocks(topTask.effortHours)} focus blocks`
    : 'We’ll prioritize it by due date, effort, and energy.';
}

function taskTemplate(task, index) {
  const blocks = suggestBlocks(task.effortHours);
  const urgency = daysUntil(task.dueDate);
  const energyLabel = ['Light review', 'Medium focus', 'Deep focus'][task.energyLevel - 1];

  return `
    <article class="task-card ${index === 0 ? 'top-task' : ''}">
      <div class="rank">${index + 1}</div>
      <div>
        <div class="task-header">
          <div>
            <h3>${escapeHtml(task.name)}</h3>
            <p>${escapeHtml(task.course)} • ${urgency}</p>
          </div>
          <button class="delete-button" data-delete-task="${task.id}" aria-label="Delete ${escapeHtml(task.name)}">×</button>
        </div>
        <div class="chips">
          <span>${blocks} focus blocks</span>
          <span>${energyLabel}</span>
          <span>${task.effortHours}h total</span>
        </div>
        <p class="recommendation">${recommendation(task)}</p>
      </div>
    </article>
  `;
}

function emptyStateTemplate() {
  return `
    <div class="empty-state">
      <h3>Your compass is clear.</h3>
      <p>Add an assignment to generate a priority plan.</p>
    </div>
  `;
}

function scoreTask(task) {
  const days = Math.max(0, differenceInDays(task.dueDate));
  const urgencyScore = 20 / (days + 1);
  return urgencyScore + task.effortHours * 1.4 + task.energyLevel * 2;
}

function recommendation(task) {
  const blocks = suggestBlocks(task.effortHours);

  if (differenceInDays(task.dueDate) <= 1) {
    return `Start with one 45-minute block today, then use a 15-minute recap to lock in progress.`;
  }

  if (task.energyLevel === 3) {
    return `Schedule ${Math.min(2, blocks)} deep-work block${blocks > 1 ? 's' : ''} before lunch while your attention is fresh.`;
  }

  return `Pair this with a lighter class day and finish one block at a time.`;
}

function suggestBlocks(hours) {
  return Math.max(1, Math.ceil((hours * 60) / 45));
}

function daysUntil(date) {
  const days = differenceInDays(date);

  if (days < 0) {
    return 'past due';
  }

  if (days === 0) {
    return 'due today';
  }

  if (days === 1) {
    return 'due tomorrow';
  }

  return `due in ${days} days`;
}

function differenceInDays(date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const due = new Date(`${date}T00:00:00`);
  return Math.round((due - today) / 86_400_000);
}

function offsetDate(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function escapeHtml(value) {
  return value.replace(/[&<>'"]/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;',
    };

    return entities[character];
  });
}
