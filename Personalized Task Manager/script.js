/* ============================================================
   Task Manager — DAA Project | script.js
   Algorithms: Max-Heap, Greedy Scheduling, Composite Score Sort
   ============================================================ */

'use strict';

// ──────────────────────────────────────────────
//  STATE
// ──────────────────────────────────────────────
let tasks       = [];
let taskIdCtr   = 0;
let showDone    = true;
let currentSort = 'priority';

const today = new Date().toISOString().split('T')[0];
document.getElementById('inp-deadline').value = today;

// ──────────────────────────────────────────────
//  HELPERS
// ──────────────────────────────────────────────
function getDaysLeft(deadline) {
  if (!deadline) return 999;
  const diff = new Date(deadline) - new Date(today);
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

/**
 * Composite Priority Score
 * Score = (priority × 2) + urgency
 * Urgency is inversely proportional to days left
 */
function calcScore(task) {
  const dl = getDaysLeft(task.deadline);
  const urgency =
    dl < 0  ? 10 :
    dl === 0 ? 8  :
    dl <= 1  ? 7  :
    dl <= 3  ? 5  :
    dl <= 7  ? 3  : 1;
  return task.priority * 2 + urgency;
}

function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function daysFromToday(n) {
  return new Date(Date.now() + n * 86400000).toISOString().split('T')[0];
}

// ──────────────────────────────────────────────
//  DAA ALGORITHMS
// ──────────────────────────────────────────────

/**
 * ALGORITHM 1: Max-Heapify (core subroutine)
 * Maintains max-heap property at index i
 * Time Complexity: O(log n)
 */
function heapify(arr, n, i) {
  let largest = i;
  const l = 2 * i + 1;   // left child
  const r = 2 * i + 2;   // right child

  if (l < n && arr[l].priority > arr[largest].priority) largest = l;
  if (r < n && arr[r].priority > arr[largest].priority) largest = r;

  if (largest !== i) {
    [arr[i], arr[largest]] = [arr[largest], arr[i]];  // swap
    heapify(arr, n, largest);                          // recursive heapify
  }
}

/**
 * ALGORITHM 2: Heap Sort using Max-Heap
 * Builds max-heap, then extracts elements in sorted order
 * Time Complexity: O(n log n) | Space: O(1)
 */
function maxHeapSort(arr) {
  const a = [...arr];
  const n = a.length;

  // Phase 1: Build Max-Heap (bottom-up)
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    heapify(a, n, i);
  }

  // Phase 2: Extract elements from heap one by one
  for (let i = n - 1; i > 0; i--) {
    [a[0], a[i]] = [a[i], a[0]];  // move current root to end
    heapify(a, i, 0);              // heapify the reduced heap
  }

  return a.reverse(); // highest priority first
}

/**
 * ALGORITHM 3: Greedy Deadline-Based Scheduling
 * Sorts tasks by earliest deadline first (EDF policy)
 * Greedy choice: always process the task with nearest deadline
 * Time Complexity: O(n log n)
 */
function greedyDeadlineSort(arr) {
  return [...arr].sort((a, b) => {
    // Completed tasks always go to bottom
    if (a.done !== b.done) return a.done ? 1 : -1;
    const da = getDaysLeft(a.deadline);
    const db = getDaysLeft(b.deadline);
    // Greedy: pick task with smallest days left
    return da - db;
  });
}

/**
 * ALGORITHM 4: Composite Score Sort
 * Custom weighted scoring: score = priority*2 + urgency
 * Combines both priority and deadline urgency
 * Time Complexity: O(n log n)
 */
function scoreSort(arr) {
  return [...arr].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return calcScore(b) - calcScore(a);
  });
}

// ──────────────────────────────────────────────
//  ACTIONS
// ──────────────────────────────────────────────
function addTask() {
  const nameEl     = document.getElementById('inp-name');
  const name       = nameEl.value.trim();
  const priority   = parseInt(document.getElementById('inp-prio').value);
  const deadline   = document.getElementById('inp-deadline').value;

  if (!name) {
    nameEl.focus();
    nameEl.style.borderColor = '#ff7b7a';
    nameEl.style.boxShadow   = '0 0 0 3px rgba(226,75,74,0.18)';
    setTimeout(() => {
      nameEl.style.borderColor = '';
      nameEl.style.boxShadow   = '';
    }, 1200);
    return;
  }

  tasks.push({ id: taskIdCtr++, name, priority, deadline, done: false });
  nameEl.value = '';
  nameEl.focus();
  showToast(`Task added — P${priority} priority`);
  render();
}

// Enter key submits form
document.getElementById('inp-name').addEventListener('keydown', e => {
  if (e.key === 'Enter') addTask();
});

function sortBy(type, btnEl) {
  currentSort = type;

  // Update active button
  document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');

  const labels = {
    priority : 'algorithm: max-heap',
    deadline : 'algorithm: greedy (EDF)',
    score    : 'algorithm: composite score',
  };
  document.getElementById('sort-label').textContent = labels[type];
  render();
}

function toggleDone() {
  showDone = !showDone;
  const btn = document.getElementById('toggle-done');
  btn.textContent = showDone ? 'Hide Done' : 'Show Done';
  render();
}

function markDone(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.done = !task.done;
  showToast(task.done ? '✓ Marked as done' : '↩ Marked as pending');
  render();
}

function deleteTask(id) {
  const card = document.querySelector(`[data-id="${id}"]`);
  if (card) {
    card.style.animation = 'cardOut 0.3s ease forwards';
    setTimeout(() => {
      tasks = tasks.filter(t => t.id !== id);
      render();
    }, 280);
  } else {
    tasks = tasks.filter(t => t.id !== id);
    render();
  }
  showToast('Task deleted');
}

// ──────────────────────────────────────────────
//  TOAST NOTIFICATION
// ──────────────────────────────────────────────
let toastTimeout;
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('show'), 2200);
}

// ──────────────────────────────────────────────
//  RENDER
// ──────────────────────────────────────────────
function getSorted() {
  const pending = tasks.filter(t => !t.done);
  const done    = tasks.filter(t =>  t.done);

  if (currentSort === 'priority') return [...maxHeapSort(pending), ...done];
  if (currentSort === 'deadline') return greedyDeadlineSort(tasks);
  return scoreSort(tasks);
}

function render() {
  renderStats();
  renderHeap();
  renderTasks();
}

function renderStats() {
  const pending = tasks.filter(t => !t.done);
  const done    = tasks.filter(t =>  t.done);
  const overdue = pending.filter(t => getDaysLeft(t.deadline) < 0);

  animateNum('stat-total',   tasks.length);
  animateNum('stat-pending', pending.length);
  animateNum('stat-done',    done.length);
  animateNum('stat-overdue', overdue.length);
}

function animateNum(id, val) {
  const el = document.getElementById(id);
  el.style.transform = 'scale(1.2)';
  el.textContent = val;
  setTimeout(() => el.style.transform = '', 200);
}

function renderHeap() {
  const heapEl    = document.getElementById('heap-viz');
  const pending   = tasks.filter(t => !t.done);
  const heapItems = maxHeapSort(pending).slice(0, 8);

  if (heapItems.length === 0) {
    heapEl.innerHTML = '<span class="heap-empty">No pending tasks in heap</span>';
    return;
  }

  heapEl.innerHTML = heapItems.map((t, i) => {
    const delay = i * 0.04;
    return `<span class="heap-node prio-${t.priority}" style="animation-delay:${delay}s">
      [${i + 1}] ${escHtml(t.name)} · P${t.priority}
    </span>`;
  }).join('');
}

const PRIO_LABEL = { 5: 'Critical', 4: 'High', 3: 'Medium', 2: 'Low', 1: 'Minimal' };

function renderTasks() {
  const listEl = document.getElementById('tasks-list');
  let sorted   = getSorted();
  if (!showDone) sorted = sorted.filter(t => !t.done);

  if (sorted.length === 0) {
    listEl.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">📋</span>
        No tasks yet — add one above to get started!
      </div>`;
    return;
  }

  listEl.innerHTML = sorted.map((t, i) => {
    const dl      = getDaysLeft(t.deadline);
    const dlText  = dl < 0    ? `${Math.abs(dl)}d overdue`
                  : dl === 0  ? 'Due today'
                  : dl === 1  ? 'Due tomorrow'
                  :             `${dl}d left`;
    const dlClass = dl < 0    ? 'overdue-text'
                  : dl === 0  ? 'today-text'
                  : dl <= 2   ? 'soon-text'
                  :             '';

    const score   = calcScore(t);
    const dateStr = t.deadline
      ? new Date(t.deadline).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })
      : 'No deadline';

    const delay = Math.min(i * 0.05, 0.3);

    return `
      <div class="task-card ${t.done ? 'done' : ''} p${t.priority}"
           data-id="${t.id}"
           style="animation-delay:${delay}s">
        <div class="task-rank">#${i + 1}</div>
        <div class="task-info">
          <div class="task-name ${t.done ? 'done-text' : ''}">${escHtml(t.name)}</div>
          <div class="task-meta">
            <span class="prio-${t.priority}" style="padding:2px 7px;border-radius:5px;font-size:10px;border:0.5px solid transparent;">
              ${PRIO_LABEL[t.priority]}
            </span>
            <span class="meta-sep">·</span>
            <span>${dateStr}</span>
            <span class="meta-sep">·</span>
            <span class="${dlClass}">${dlText}</span>
          </div>
        </div>
        <div class="task-score">score: ${score}</div>
        <div class="task-actions">
          <button class="btn-sm btn-done" onclick="markDone(${t.id})">
            ${t.done ? '↩ Undo' : '✓ Done'}
          </button>
          <button class="btn-sm btn-del" onclick="deleteTask(${t.id})">✕ Del</button>
        </div>
      </div>`;
  }).join('');
}

// ──────────────────────────────────────────────
//  SEED DATA (sample tasks for demo)
// ──────────────────────────────────────────────
tasks = [
  { id: taskIdCtr++, name: 'DAA Assignment — Heap Sort Implementation',  priority: 5, deadline: today,              done: false },
  { id: taskIdCtr++, name: 'Falcon Agency — Client Pitch Deck',          priority: 5, deadline: daysFromToday(1),   done: false },
  { id: taskIdCtr++, name: 'OS Mid Semester Preparation',                priority: 4, deadline: daysFromToday(3),   done: false },
  { id: taskIdCtr++, name: 'YouTube Vlog Editing',                       priority: 3, deadline: daysFromToday(5),   done: false },
  { id: taskIdCtr++, name: 'AMCAT Exam Practice',                        priority: 2, deadline: daysFromToday(7),   done: true  },
  { id: taskIdCtr++, name: 'Discrete Mathematics Assignment',            priority: 3, deadline: daysFromToday(4),   done: false },
];

render();
