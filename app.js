// ===== State =====
const STORAGE_KEY = 'tabungan_liquid_glass_v1';

let state = {
  transactions: [],
  goals: []
};

// ===== Helpers =====
function formatRupiah(num) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(num);
}

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      state = JSON.parse(raw);
      if (!Array.isArray(state.transactions)) state.transactions = [];
      if (!Array.isArray(state.goals)) state.goals = [];
    }
  } catch (e) {
    state = { transactions: [], goals: [] };
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ===== Calculations =====
function getTotals() {
  let income = 0;
  let expense = 0;
  state.transactions.forEach(tx => {
    if (tx.type === 'income') income += tx.amount;
    else expense += tx.amount;
  });
  return { income, expense, balance: income - expense };
}

// ===== Navigation =====
const PAGE_META = {
  dashboard: { title: 'Dashboard', subtitle: 'Ringkasan tabunganmu' },
  transactions: { title: 'Transaksi', subtitle: 'Riwayat pemasukan & pengeluaran' },
  goals: { title: 'Target', subtitle: 'Pantau progress tabungan' },
  stats: { title: 'Statistik', subtitle: 'Ringkasan data keuangan' }
};

function navigateTo(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById('page-' + page);
  if (target) target.classList.add('active');

  document.querySelectorAll('.nav-item[data-page]').forEach(item => {
    item.classList.toggle('active', item.dataset.page === page);
  });

  const meta = PAGE_META[page] || PAGE_META.dashboard;
  document.getElementById('page-title').textContent = meta.title;
  document.getElementById('page-subtitle').textContent = meta.subtitle;

  closeSidebar();
  render();
}

function openSidebar() {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebar-overlay').classList.add('open');
}

function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-overlay').classList.remove('open');
}

// ===== Render =====
function renderBalance() {
  const { income, expense, balance } = getTotals();
  document.getElementById('total-balance').textContent = formatRupiah(balance);
  document.getElementById('total-income').textContent = formatRupiah(income);
  document.getElementById('total-expense').textContent = formatRupiah(expense);
  document.getElementById('sidebar-balance').textContent = formatRupiah(balance);
}

function createTxCard(tx) {
  const card = document.createElement('div');
  card.className = 'tx-card glass';
  const sign = tx.type === 'income' ? '+' : '−';
  card.innerHTML = `
    <div class="tx-icon ${tx.type}">${tx.type === 'income' ? '↓' : '↑'}</div>
    <div class="tx-info">
      <div class="tx-note">${escapeHtml(tx.note || (tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran'))}</div>
      <div class="tx-date">${formatDate(tx.date)}</div>
    </div>
    <div class="tx-amount ${tx.type}">${sign}${formatRupiah(tx.amount)}</div>
  `;
  return card;
}

function createGoalCard(goal) {
  const current = goal.current || 0;
  const percent = Math.min(100, Math.round((current / goal.target) * 100));
  const remaining = Math.max(0, goal.target - current);

  const card = document.createElement('div');
  card.className = 'goal-card glass';
  card.innerHTML = `
    <div class="goal-header">
      <div>
        <div class="goal-name">${escapeHtml(goal.name)}</div>
        <div class="goal-amount">${formatRupiah(current)} / ${formatRupiah(goal.target)}</div>
      </div>
      <button class="goal-delete" data-id="${goal.id}" title="Hapus target">&times;</button>
    </div>
    <div class="progress-bar">
      <div class="progress-fill" style="width: ${percent}%"></div>
    </div>
    <div class="goal-footer">
      <span>${percent >= 100 ? '🎉 Tercapai!' : `Sisa ${formatRupiah(remaining)}`}</span>
      <span class="goal-percent">${percent}%</span>
    </div>
  `;
  return card;
}

function bindGoalDeletes(container) {
  container.querySelectorAll('.goal-delete').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      openConfirm(
        'Hapus Target?',
        'Target ini akan dihapus permanen.',
        () => {
          state.goals = state.goals.filter(g => g.id !== id);
          save();
          render();
          showToast('Target dihapus');
        }
      );
    });
  });
}

function renderTransactions() {
  const list = document.getElementById('transactions-list');
  const empty = document.getElementById('transactions-empty');
  list.innerHTML = '';

  if (state.transactions.length === 0) {
    empty.classList.add('visible');
    return;
  }
  empty.classList.remove('visible');

  const sorted = [...state.transactions].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.id.localeCompare(a.id);
  });

  sorted.forEach(tx => list.appendChild(createTxCard(tx)));
}

function renderRecent() {
  const list = document.getElementById('recent-list');
  const empty = document.getElementById('recent-empty');
  list.innerHTML = '';

  if (state.transactions.length === 0) {
    empty.classList.add('visible');
    return;
  }
  empty.classList.remove('visible');

  const sorted = [...state.transactions].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.id.localeCompare(a.id);
  }).slice(0, 5);

  sorted.forEach(tx => list.appendChild(createTxCard(tx)));
}

function renderGoals() {
  const list = document.getElementById('goals-list');
  const empty = document.getElementById('goals-empty');
  list.innerHTML = '';

  if (state.goals.length === 0) {
    empty.classList.add('visible');
  } else {
    empty.classList.remove('visible');
    state.goals.forEach(goal => list.appendChild(createGoalCard(goal)));
    bindGoalDeletes(list);
  }

  // Preview on dashboard
  const preview = document.getElementById('goals-preview');
  const previewEmpty = document.getElementById('goals-preview-empty');
  preview.innerHTML = '';

  if (state.goals.length === 0) {
    previewEmpty.classList.add('visible');
  } else {
    previewEmpty.classList.remove('visible');
    state.goals.slice(0, 3).forEach(goal => preview.appendChild(createGoalCard(goal)));
    bindGoalDeletes(preview);
  }
}

function renderStats() {
  const { income, expense } = getTotals();
  document.getElementById('stat-income').textContent = formatRupiah(income);
  document.getElementById('stat-expense').textContent = formatRupiah(expense);
  document.getElementById('stat-count').textContent = state.transactions.length;

  const achieved = state.goals.filter(g => (g.current || 0) >= g.target).length;
  document.getElementById('stat-goals').textContent = `${achieved} / ${state.goals.length}`;

  const summary = document.getElementById('stats-summary');
  if (state.transactions.length === 0) {
    summary.textContent = 'Belum ada data cukup untuk ringkasan. Mulai catat transaksi untuk melihat insight.';
  } else {
    const balance = income - expense;
    const ratio = income > 0 ? Math.round((expense / income) * 100) : 0;
    summary.innerHTML = `
      Kamu sudah mencatat <strong>${state.transactions.length}</strong> transaksi.
      Total pemasukan <strong style="color:var(--income)">${formatRupiah(income)}</strong>
      dan pengeluaran <strong style="color:var(--expense)">${formatRupiah(expense)}</strong>
      (${ratio}% dari pemasukan).
      Saldo saat ini <strong>${formatRupiah(balance)}</strong>.
      ${state.goals.length > 0 ? `Ada ${state.goals.length} target tabungan, ${achieved} di antaranya sudah tercapai.` : 'Belum ada target tabungan yang dibuat.'}
    `;
  }
}

function render() {
  renderBalance();
  renderRecent();
  renderTransactions();
  renderGoals();
  renderStats();
}

// ===== Toast =====
function showToast(msg) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 2200);
}

// ===== Modals =====
function openModal(id) {
  document.getElementById(id).classList.add('open');
}

function closeAllModals() {
  document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open'));
}

let confirmCallback = null;

function openConfirm(title, text, onConfirm) {
  document.getElementById('confirm-title').textContent = title;
  document.getElementById('confirm-text').textContent = text;
  confirmCallback = onConfirm;
  openModal('modal-confirm');
}

function openTxModal(type) {
  document.getElementById('modal-title').textContent = type === 'income' ? 'Tambah Tabungan' : 'Tarik Tabungan';
  document.getElementById('tx-type').value = type;
  document.getElementById('btn-submit-tx').textContent = type === 'income' ? 'Simpan Pemasukan' : 'Simpan Pengeluaran';
  document.getElementById('form-transaction').reset();
  document.getElementById('tx-date').value = today();
  openModal('modal-transaction');
}

// ===== Event Listeners =====
document.addEventListener('DOMContentLoaded', () => {
  load();
  render();
  document.getElementById('tx-date').value = today();

  // Sidebar
  document.getElementById('menu-toggle').addEventListener('click', openSidebar);
  document.getElementById('sidebar-close').addEventListener('click', closeSidebar);
  document.getElementById('sidebar-overlay').addEventListener('click', closeSidebar);

  // Navigation
  document.querySelectorAll('.nav-item[data-page]').forEach(item => {
    item.addEventListener('click', () => navigateTo(item.dataset.page));
  });

  document.querySelectorAll('[data-goto]').forEach(btn => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.goto));
  });

  // Quick add from header
  document.getElementById('btn-add-quick').addEventListener('click', () => openTxModal('income'));

  // Action buttons
  document.getElementById('btn-add-income').addEventListener('click', () => openTxModal('income'));
  document.getElementById('btn-add-expense').addEventListener('click', () => openTxModal('expense'));
  document.getElementById('btn-add-income-2').addEventListener('click', () => openTxModal('income'));
  document.getElementById('btn-add-expense-2').addEventListener('click', () => openTxModal('expense'));

  document.getElementById('btn-add-goal').addEventListener('click', () => {
    document.getElementById('form-goal').reset();
    openModal('modal-goal');
  });
  document.getElementById('btn-add-goal-2').addEventListener('click', () => {
    document.getElementById('form-goal').reset();
    openModal('modal-goal');
  });

  // Close modals
  document.querySelectorAll('.close-modal').forEach(btn => {
    btn.addEventListener('click', closeAllModals);
  });
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeAllModals();
    });
  });

  // Transaction form
  document.getElementById('form-transaction').addEventListener('submit', (e) => {
    e.preventDefault();
    const type = document.getElementById('tx-type').value;
    const amount = parseInt(document.getElementById('tx-amount').value, 10);
    const note = document.getElementById('tx-note').value.trim();
    const date = document.getElementById('tx-date').value;

    if (!amount || amount < 1) {
      showToast('Jumlah tidak valid');
      return;
    }

    if (type === 'expense') {
      const balance = getTotals().balance;
      if (amount > balance) {
        showToast('Saldo tidak cukup');
        return;
      }
    }

    state.transactions.push({
      id: generateId(),
      type,
      amount,
      note,
      date
    });

    save();
    render();
    closeAllModals();
    showToast(type === 'income' ? 'Tabungan ditambahkan ✨' : 'Pengeluaran dicatat');
  });

  // Goal form
  document.getElementById('form-goal').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('goal-name').value.trim();
    const target = parseInt(document.getElementById('goal-target').value, 10);
    const current = parseInt(document.getElementById('goal-current').value, 10) || 0;

    if (!name || !target || target < 1) {
      showToast('Data target tidak valid');
      return;
    }

    state.goals.push({
      id: generateId(),
      name,
      target,
      current: Math.min(current, target)
    });

    save();
    render();
    closeAllModals();
    showToast('Target dibuat 🎯');
  });

  // Confirm
  document.getElementById('btn-confirm').addEventListener('click', () => {
    if (typeof confirmCallback === 'function') {
      confirmCallback();
      confirmCallback = null;
    }
    closeAllModals();
  });

  // Clear history
  document.getElementById('btn-clear-history').addEventListener('click', () => {
    if (state.transactions.length === 0) {
      showToast('Tidak ada transaksi');
      return;
    }
    openConfirm(
      'Hapus Semua Transaksi?',
      'Semua riwayat transaksi akan dihapus. Saldo dan target tetap aman.',
      () => {
        state.transactions = [];
        save();
        render();
        showToast('Riwayat dihapus');
      }
    );
  });

  // Reset
  document.getElementById('btn-reset').addEventListener('click', () => {
    openConfirm(
      'Reset Semua Data?',
      'Semua transaksi dan target akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.',
      () => {
        state = { transactions: [], goals: [] };
        save();
        render();
        showToast('Data berhasil direset');
      }
    );
  });
});
