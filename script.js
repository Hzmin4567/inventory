// -------------------------
// Inventory Spreadsheet App
// -------------------------
const LS_KEY = 'inv_data_v2';
let items = [];

// Helpers
const fmt = n => '₱' + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = v => { const n = parseFloat(String(v).replace(/,/g,'')); return isNaN(n) ? 0 : n; }

// DOM refs
const tbody = document.getElementById('tbody');
const btnAdd = document.getElementById('btnAdd');
const btnAdd10 = document.getElementById('btnAdd10');
const btnCreate = document.getElementById('btnCreate');
const btnReset = document.getElementById('btnReset');
const fileImport = document.getElementById('fileImport');
const btnExport = document.getElementById('btnExport');
const search = document.getElementById('search');
const helpPanel = document.getElementById('helpPanel');
const btnHelp = document.getElementById('btnHelp');

// Dashboard cells
const kItems = document.getElementById('kItems');
const kQty = document.getElementById('kQty');
const kRev = document.getElementById('kRev');
const kProfit = document.getElementById('kProfit');
const totalQtyCell = document.getElementById('totalQtyCell');
const totalCostCell = document.getElementById('totalCostCell');
const totalRevCell = document.getElementById('totalRevCell');
const totalProfitCell = document.getElementById('totalProfitCell');

// Load/save
function load() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    items = raw ? JSON.parse(raw) : [];
  } catch (e) { items = []; }
}
function save() { localStorage.setItem(LS_KEY, JSON.stringify(items)); }

// Create a new blank item
function newItem() {
  return { name: '', category: '', supplier: '', qty: 0, cost: 0, price: 0 };
}

// Render table rows
function render() {
  const q = (search.value || '').trim().toLowerCase();
  tbody.innerHTML = '';
  items.forEach((it, i) => {
    if (q && !((it.name||'').toLowerCase().includes(q) || (it.category||'').toLowerCase().includes(q))) return;

    const totalCost = num(it.qty) * num(it.cost);
    const totalRev  = num(it.qty) * num(it.price);
    const profit    = totalRev - totalCost;

    const tr = document.createElement('tr');
    tr.className = 'align-top hover:bg-slate-50 transition';

    tr.innerHTML = `
      <td class="px-2 py-2"><input data-i="${i}" data-field="name" value="${escapeHtml(it.name)}" class="w-40 border rounded px-2 py-1" /></td>
      <td class="px-2 py-2"><input data-i="${i}" data-field="category" value="${escapeHtml(it.category)}" class="w-32 border rounded px-2 py-1" /></td>
      <td class="px-2 py-2"><input data-i="${i}" data-field="supplier" value="${escapeHtml(it.supplier)}" class="w-32 border rounded px-2 py-1" /></td>
      <td class="px-2 py-2 text-right"><input inputmode="numeric" data-i="${i}" data-field="qty" value="${it.qty}" class="w-16 text-right border rounded px-2 py-1" /></td>
      <td class="px-2 py-2 text-right"><input inputmode="numeric" data-i="${i}" data-field="cost" value="${it.cost}" class="w-20 text-right border rounded px-2 py-1" /></td>
      <td class="px-2 py-2 text-right"><input inputmode="numeric" data-i="${i}" data-field="price" value="${it.price}" class="w-20 text-right border rounded px-2 py-1" /></td>
      <td class="px-2 py-2 text-right">${fmt(totalCost)}</td>
      <td class="px-2 py-2 text-right">${fmt(totalRev)}</td>
      <td class="px-2 py-2 text-right ${profit >= 0 ? 'text-green-600' : 'text-red-600'}">${fmt(profit)}</td>
      <td class="px-2 py-2 text-center"><button data-del="${i}" class="px-2 py-1 rounded bg-red-600 text-white small hover:bg-red-700 transition">Delete</button></td>
    `;
    tbody.appendChild(tr);
  });

  updateTotals();
}

// Update totals
function updateTotals() {
  const totalItems = items.length;
  const totalQty = items.reduce((s, it) => s + num(it.qty), 0);
  const totalCost = items.reduce((s, it) => s + num(it.qty) * num(it.cost), 0);
  const totalRev  = items.reduce((s, it) => s + num(it.qty) * num(it.price), 0);
  const totalProfit = totalRev - totalCost;

  kItems.textContent = totalItems;
  kQty.textContent = totalQty;
  kRev.textContent = fmt(totalRev);
  kProfit.textContent = fmt(totalProfit);

  totalQtyCell.textContent = totalQty.toLocaleString();
  totalCostCell.textContent = fmt(totalCost);
  totalRevCell.textContent = fmt(totalRev);
  totalProfitCell.textContent = fmt(totalProfit);

  save();
}

// Event handling
tbody.addEventListener('input', (ev) => {
  const el = ev.target;
  const i = el.getAttribute('data-i');
  const field = el.getAttribute('data-field');
  if (i === null || !field) return;
  const idx = parseInt(i, 10);
  items[idx][field] = (field === 'qty' || field === 'cost' || field === 'price') ? num(el.value) : el.value;
  render();
});

tbody.addEventListener('click', (ev) => {
  const del = ev.target.closest('[data-del]');
  if (!del) return;
  const i = parseInt(del.getAttribute('data-del'), 10);
  if (!Number.isNaN(i)) {
    if (!confirm('Delete this item?')) return;
    items.splice(i, 1);
    render();
  }
});

btnAdd.addEventListener('click', () => { items.push(newItem()); render(); });
btnAdd10.addEventListener('click', () => { for (let i=0;i<10;i++) items.push(newItem()); render(); });
btnCreate.addEventListener('click', () => {
  if (!confirm('Create a new spreadsheet? This will clear current items.')) return;
  items = []; render();
});
btnReset.addEventListener('click', () => {
  if (!confirm('Reset EVERYTHING (clear items and remove saved data)?')) return;
  items = [];
  localStorage.removeItem(LS_KEY);
  render();
});

btnHelp.addEventListener('click', () => { helpPanel.classList.toggle('hidden'); });

btnExport.addEventListener('click', () => {
  if (!items.length) return alert('No items to export.');
  const headers = ['Name','Category','Supplier','Qty','UnitCost','UnitPrice'];
  const rows = items.map(it => [it.name,it.category,it.supplier,num(it.qty),num(it.cost),num(it.price)]);
  const csv = [headers.join(','), ...rows.map(r=>r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'inventory.csv'; a.click();
  URL.revokeObjectURL(url);
});

fileImport.addEventListener('change', (ev) => {
  const f = ev.target.files[0];
  if (!f) return;
  const reader = new FileReader();
  reader.onload = () => { parseCSVImport(reader.result); };
  reader.readAsText(f);
});

function parseCSVImport(text) {
  const lines = text.split(/\r?\n/).filter(Boolean);
  if (!lines.length) return alert('Empty CSV');
  for (let i=1;i<lines.length;i++) {
    const cols = lines[i].split(',');
    const it = newItem();
    it.name = cols[0] || '';
    it.category = cols[1] || '';
    it.supplier = cols[2] || '';
    it.qty = num(cols[3] || 0);
    it.cost = num(cols[4] || 0);
    it.price = num(cols[5] || 0);
    items.push(it);
  }
  render();
  fileImport.value = '';
}

function escapeHtml(s) {
  if (s == null) return '';
  return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
}

// Init
function init() {
  load();
  render();
}
init();

// Sidebar toggle
const sidebar = document.getElementById('sidebar');
const btnToggleSidebar = document.getElementById('btnToggleSidebar');
btnToggleSidebar.addEventListener('click', () => {
  sidebar.classList.toggle('collapsed');
  btnToggleSidebar.textContent = sidebar.classList.contains('collapsed') ? '⏩' : '⏪';
});
