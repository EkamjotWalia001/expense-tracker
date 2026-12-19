const STORAGE_KEY = "expense-tracker-expenses";

const form = document.getElementById("expenseForm");
const titleInput = document.getElementById("title");
const amountInput = document.getElementById("amount");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");
const formMessage = document.getElementById("formMessage");
const expenseList = document.getElementById("expenseList");
const emptyState = document.getElementById("emptyState");
const filterCategory = document.getElementById("filterCategory");
const searchInput = document.getElementById("search");
const exportBtn = document.getElementById("exportBtn");

let expenses = loadExpenses();

dateInput.value = new Date().toISOString().slice(0, 10);

function loadExpenses() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveExpenses() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

function formatMoney(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  }[char]));
}

function getVisibleExpenses() {
  const category = filterCategory.value;
  const query = searchInput.value.trim().toLowerCase();

  return expenses
    .filter((expense) => category === "All" || expense.category === category)
    .filter((expense) => expense.title.toLowerCase().includes(query))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

function renderSummary() {
  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const now = new Date();
  const monthTotal = expenses
    .filter((expense) => {
      const date = new Date(expense.date);
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    })
    .reduce((sum, expense) => sum + expense.amount, 0);

  document.getElementById("totalSpent").textContent = formatMoney(total);
  document.getElementById("monthSpent").textContent = formatMoney(monthTotal);
  document.getElementById("transactionCount").textContent = expenses.length;
}

function renderExpenses() {
  const visible = getVisibleExpenses();
  expenseList.innerHTML = "";
  emptyState.style.display = visible.length ? "none" : "block";
  emptyState.textContent = expenses.length
    ? "No expenses match your search or filter."
    : "No expenses yet. Add your first expense.";

  visible.forEach((expense) => {
    const item = document.createElement("li");
    item.className = "expense-item";
    item.innerHTML = `
      <div>
        <div class="expense-title">${escapeHtml(expense.title)}</div>
        <div class="expense-meta">${escapeHtml(expense.category)} · ${escapeHtml(expense.date)}</div>
      </div>
      <div class="expense-actions">
        <strong>${formatMoney(expense.amount)}</strong>
        <button class="delete" type="button" data-id="${expense.id}">Delete</button>
      </div>
    `;
    expenseList.appendChild(item);
  });
}

function renderBreakdown() {
  const totals = expenses.reduce((result, expense) => {
    result[expense.category] = (result[expense.category] || 0) + expense.amount;
    return result;
  }, {});

  const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const max = entries.length ? entries[0][1] : 0;
  const container = document.getElementById("categoryBreakdown");

  if (!entries.length) {
    container.innerHTML = "<p class='empty'>Category totals will appear after you add expenses.</p>";
    return;
  }

  container.innerHTML = entries.map(([category, amount]) => `
    <div class="breakdown-row">
      <span>${escapeHtml(category)}</span>
      <div class="bar"><div class="bar-fill" style="width: ${(amount / max) * 100}%"></div></div>
      <span class="breakdown-amount">${formatMoney(amount)}</span>
    </div>
  `).join("");
}

function render() {
  renderSummary();
  renderExpenses();
  renderBreakdown();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const title = titleInput.value.trim();
  const amount = Number(amountInput.value);

  if (!title || !amount || amount <= 0 || !dateInput.value) {
    formMessage.textContent = "Please enter a valid title, amount and date.";
    return;
  }

  expenses.push({
    id: Date.now(),
    title,
    amount,
    category: categoryInput.value,
    date: dateInput.value,
  });

  saveExpenses();
  render();
  form.reset();
  dateInput.value = new Date().toISOString().slice(0, 10);
  formMessage.textContent = "Expense added.";
});

expenseList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-id]");
  if (!button) return;

  expenses = expenses.filter((expense) => expense.id !== Number(button.dataset.id));
  saveExpenses();
  render();
});

filterCategory.addEventListener("change", renderExpenses);
searchInput.addEventListener("input", renderExpenses);

exportBtn.addEventListener("click", () => {
  if (!expenses.length) {
    formMessage.textContent = "Add an expense before exporting.";
    return;
  }

  const rows = [
    ["Title", "Amount", "Category", "Date"],
    ...expenses.map((expense) => [expense.title, expense.amount, expense.category, expense.date]),
  ];
  const csv = rows
    .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
    .join("\n");

  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "expenses.csv";
  link.click();
  URL.revokeObjectURL(url);
});

render();
