// --- INISIALISASI SUPABASE ---
const SUPABASE_URL = 'https://byfjstbccvnpvhxlbohw.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_IB-DaBlba7Rpyp7OjiHKCA_1XieA_cW';
const _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const loginSection = document.getElementById('loginSection');
const trackerSection = document.getElementById('trackerSection');
const loginForm = document.getElementById('loginForm');
const nameInput = document.getElementById('nameInput');
const userGreeting = document.getElementById('userGreeting');
const logoutBtn = document.getElementById('logoutBtn');

const expenseForm = document.getElementById('expenseForm');
const descInput = document.getElementById('descInput');
const amountInput = document.getElementById('amountInput');
const categoryInput = document.getElementById('categoryInput');
const dateInput = document.getElementById('dateInput');
const monthFilter = document.getElementById('monthFilter');
const searchInput = document.getElementById('searchInput');
const filterCategory = document.getElementById('filterCategory');
const exportBtn = document.getElementById('exportBtn');

const expenseListContainer = document.getElementById('expenseListContainer');
const totalBalanceEl = document.getElementById('totalBalance');
const totalIncomeEl = document.getElementById('totalIncome');
const totalExpenseEl = document.getElementById('totalExpense');
const balanceTitle = document.getElementById('balanceTitle');
const healthBadge = document.getElementById('healthBadge');

const typeExpenseBtn = document.getElementById('typeExpenseBtn');
const typeIncomeBtn = document.getElementById('typeIncomeBtn');

const categorySummaryContainer = document.getElementById('categorySummaryContainer');
const categoryBars = document.getElementById('categoryBars');

const themeToggleLogin = document.getElementById('themeToggleLogin');
const themeToggleDashboard = document.getElementById('themeToggleDashboard');

const deleteModal = document.getElementById('deleteModal');
const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

let currentType = 'expense';
let currentUser = localStorage.getItem('wallet_user');
let expenses = [];
let itemToDeleteId = null;

// Dark Mode Config
const currentTheme = localStorage.getItem('wallet_theme') || 'light';
if (currentTheme === 'dark') {
    document.documentElement.classList.add('dark');
    updateThemeIcons('dark');
} else {
    document.documentElement.classList.remove('dark');
    updateThemeIcons('light');
}

function toggleTheme() {
    if (document.documentElement.classList.contains('dark')) {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('wallet_theme', 'light');
        updateThemeIcons('light');
    } else {
        document.documentElement.classList.add('dark');
        localStorage.setItem('wallet_theme', 'dark');
        updateThemeIcons('dark');
    }
}

function updateThemeIcons(theme) {
    const icon = theme === 'dark' ? '☀' : '🌙';
    if (themeToggleLogin) themeToggleLogin.textContent = icon;
    if (themeToggleDashboard) themeToggleDashboard.textContent = icon;
}

if (themeToggleLogin) themeToggleLogin.addEventListener('click', toggleTheme);
if (themeToggleDashboard) themeToggleDashboard.addEventListener('click', toggleTheme);

const today = new Date().toISOString().split('T')[0];
dateInput.value = today;
monthFilter.value = today.substring(0, 7);

if (currentUser) {
    showDashboard(currentUser, false);
}

window.setTransactionType = function(type) {
    currentType = type;
    if (type === 'expense') {
        typeExpenseBtn.className = "py-2 text-xs font-semibold rounded-lg bg-white dark:bg-slate-800 text-rose-500 shadow-sm transition-all";
        typeIncomeBtn.className = "py-2 text-xs font-semibold rounded-lg text-slate-400 transition-all";
        categoryInput.value = "🍔 Makanan";
    } else {
        typeIncomeBtn.className = "py-2 text-xs font-semibold rounded-lg bg-white dark:bg-slate-800 text-emerald-500 shadow-sm transition-all";
        typeExpenseBtn.className = "py-2 text-xs font-semibold rounded-lg text-slate-400 transition-all";
        categoryInput.value = "💰 Gaji/Masuk";
    }
};

amountInput.addEventListener('input', function (e) {
    let value = this.value.replace(/[^,\d]/g, '').toString();
    let split = value.split(',');
    let sisa = split[0].length % 3;
    let rupiah = split[0].substr(0, sisa);
    let ribuan = split[0].substr(sisa).match(/\d{3}/gi);

    if (ribuan) {
        let separator = sisa ? '.' : '';
        rupiah += separator + ribuan.join('.');
    }

    rupiah = split[1] !== undefined ? rupiah + ',' + split[1] : rupiah;
    this.value = rupiah;
});

loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    currentUser = nameInput.value.trim();
    if (!currentUser) return;
    localStorage.setItem('wallet_user', currentUser);
    showDashboard(currentUser, true);
});

logoutBtn.addEventListener('click', () => {
    trackerSection.style.opacity = '0';
    setTimeout(() => {
        localStorage.removeItem('wallet_user');
        trackerSection.classList.add('hidden');
        loginSection.classList.remove('hidden');
        loginSection.style.opacity = '1';
        nameInput.value = '';
    }, 200);
});

function showDashboard(name, withAnimation = true) {
    if (withAnimation) {
        loginSection.style.opacity = '0';
        setTimeout(() => {
            loginSection.classList.add('hidden');
            trackerSection.classList.remove('hidden');
            trackerSection.style.opacity = '0';
            setTimeout(() => {
                trackerSection.style.opacity = '1';
            }, 50);
        }, 200);
    } else {
        loginSection.classList.add('hidden');
        trackerSection.classList.remove('hidden');
    }
    userGreeting.textContent = name;
    renderExpenses();
}

// Event Submit Form Transaksi yang Terhubung ke Supabase
expenseForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const desc = descInput.value.trim();
    const rawAmount = amountInput.value.replace(/\./g, '');
    const amount = parseFloat(rawAmount);
    const category = categoryInput.value;
    const date = dateInput.value;

    if (!desc || isNaN(amount) || amount <= 0 || !date) return;

    const { error } = await _supabase
        .from('expenses')
        .insert([
            {
                user_email_or_name: currentUser,
                desc: desc,
                amount: amount,
                type: currentType,
                category: category,
                date: date
            }
        ]);

    if (error) {
        alert('Gagal menyimpan transaksi ke database!');
        console.error(error);
        return;
    }

    monthFilter.value = date.substring(0, 7);
    renderExpenses();

    descInput.value = '';
    amountInput.value = '';
    dateInput.value = new Date().toISOString().split('T')[0];
});

monthFilter.addEventListener('change', renderExpenses);
searchInput.addEventListener('input', renderExpenses);
filterCategory.addEventListener('change', renderExpenses);

async function renderExpenses() {
    if (!currentUser) return;

    let { data, error } = await _supabase
        .from('expenses')
        .select('*')
        .eq('user_email_or_name', currentUser)
        .order('date', { ascending: false });

    if (error) {
        console.error('Gagal memuat data:', error);
        return;
    }

    expenses = data || [];

    const selectedMonth = monthFilter.value;
    const keyword = searchInput.value.toLowerCase().trim();
    const selectedCat = filterCategory.value;

    balanceTitle.textContent = `Sisa Saldo (${formatMonthName(selectedMonth)})`;

    let monthExpenses = expenses.filter(item => item.date && item.date.substring(0, 7) === selectedMonth);
    let filteredExpenses = monthExpenses.filter(item => {
        const matchSearch = item.desc.toLowerCase().includes(keyword);
        const matchCat = selectedCat === 'ALL' || item.category === selectedCat;
        return matchSearch && matchCat;
    });

    let totalIncome = 0;
    let totalExpense = 0;
    let catTotals = {};

    monthExpenses.forEach(item => {
        if (item.type === 'income') {
            totalIncome += Number(item.amount);
        } else {
            totalExpense += Number(item.amount);
            catTotals[item.category] = (catTotals[item.category] || 0) + Number(item.amount);
        }
    });

    renderCategoryProgress(catTotals, totalExpense);
    updateHealthBadge(totalIncome, totalExpense);

    expenseListContainer.innerHTML = '';
    if (filteredExpenses.length === 0) {
        expenseListContainer.innerHTML = `<p class="text-center text-slate-400 dark:text-slate-600 text-sm py-4">Belum ada transaksi di periode ini. 🍃</p>`;
    } else {
        filteredExpenses.forEach((item) => {
            const el = document.createElement('div');
            el.className = `expense-item flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm transition-all duration-300 hover:translate-x-1`;

            const isIncome = item.type === 'income';
            const sign = isIncome ? '+' : '-';
            const textColor = isIncome ? 'text-emerald-500' : 'text-rose-500';
            const categoryBadge = item.category || '📦 Lainnya';
            const formattedDate = formatDateDisplay(item.date);

            el.innerHTML = `
                <div class="overflow-hidden pr-2 space-y-0.5">
                    <div class="flex items-center gap-1.5">
                        <span class="text-[10px] font-medium bg-violet-100 dark:bg-slate-800 text-violet-600 dark:text-violet-400 px-2 py-0.5 rounded-md">${categoryBadge}</span>
                        <span class="text-[10px] text-slate-400">${formattedDate}</span>
                    </div>
                    <p class="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">${escapeHtml(item.desc)}</p>
                    <p class="text-xs font-bold ${textColor}">${sign} Rp ${Number(item.amount).toLocaleString('id-ID')}</p>
                </div>
                <button type="button" onclick="promptDelete(${item.id})"
                    class="text-slate-400 dark:text-slate-500 hover:text-rose-500 dark:hover:text-rose-400 p-1.5 rounded-xl hover:bg-rose-500/10 transition-all shrink-0">
                    <svg class="w-4 h-4 pointer-events-none" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                </button>
            `;
            expenseListContainer.appendChild(el);
        });
    }

    let balance = totalIncome - totalExpense;
    totalBalanceEl.textContent = `Rp ${balance.toLocaleString('id-ID')}`;
    totalIncomeEl.textContent = `Rp ${totalIncome.toLocaleString('id-ID')}`;
    totalExpenseEl.textContent = `Rp ${totalExpense.toLocaleString('id-ID')}`;
}

window.promptDelete = function(id) {
    itemToDeleteId = id;
    deleteModal.classList.remove('hidden');
};

cancelDeleteBtn.addEventListener('click', () => {
    itemToDeleteId = null;
    deleteModal.classList.add('hidden');
});

confirmDeleteBtn.addEventListener('click', async () => {
    if (itemToDeleteId !== null) {
        const { error } = await _supabase
            .from('expenses')
            .delete()
            .eq('id', itemToDeleteId);

        if (error) {
            alert('Gagal menghapus data dari database!');
            console.error(error);
        } else {
            renderExpenses();
        }
        itemToDeleteId = null;
    }
    deleteModal.classList.add('hidden');
});

function renderCategoryProgress(catTotals, totalExpense) {
    if (!categorySummaryContainer || !categoryBars) return;
    categoryBars.innerHTML = '';
    if (Object.keys(catTotals).length === 0 || totalExpense === 0) {
        categorySummaryContainer.classList.add('hidden');
        return;
    }
    categorySummaryContainer.classList.remove('hidden');
    for (const [cat, amt] of Object.entries(catTotals)) {
        const percent = Math.round((amt / totalExpense) * 100);
        const row = document.createElement('div');
        row.className = 'space-y-1';
        row.innerHTML = `
            <div class="flex justify-between text-[11px]">
                <span class="font-medium text-slate-600 dark:text-slate-300">${cat}</span>
                <span class="text-slate-400">Rp ${amt.toLocaleString('id-ID')} (${percent}%)</span>
            </div>
            <div class="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div class="bg-violet-500 h-full rounded-full" style="width: ${percent}%"></div>
            </div>
        `;
        categoryBars.appendChild(row);
    }
}

function updateHealthBadge(income, expense) {
    if (!healthBadge) return;
    if (income === 0 && expense === 0) {
        healthBadge.className = "px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide uppercase bg-slate-400/20 text-slate-300 border border-slate-400/30 shadow-sm transition-all duration-300";
        healthBadge.textContent = "✨ Mulai Catat";
        return;
    }
    const ratio = income > 0 ? (expense / income) : 1;
    if (ratio <= 0.5) {
        healthBadge.className = "px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide uppercase bg-emerald-400/20 text-emerald-200 border border-emerald-400/30 shadow-sm transition-all duration-300";
        healthBadge.textContent = "✨ Sangat Aman";
    } else if (ratio <= 0.85) {
        healthBadge.className = "px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide uppercase bg-amber-400/20 text-amber-200 border border-amber-400/30 shadow-sm transition-all duration-300";
        healthBadge.textContent = "⚠️ Waspada";
    } else {
        healthBadge.className = "px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide uppercase bg-rose-400/20 text-rose-200 border border-rose-400/30 shadow-sm transition-all duration-300";
        healthBadge.textContent = "🚨 Boros";
    }
}

function formatDateDisplay(dateString) {
    if (!dateString) return '';
    const parts = dateString.split('-');
    if (parts.length !== 3) return dateString;
    const year = parts[0];
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];
    const month = monthNames[parseInt(parts[1], 10) - 1];
    const day = parts[2];
    return `${day} ${month} ${year}`;
}

function formatMonthName(yearMonthString) {
    if (!yearMonthString) return '';
    const parts = yearMonthString.split('-');
    if (parts.length !== 2) return yearMonthString;
    const year = parts[0];
    const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    const month = monthNames[parseInt(parts[1], 10) - 1];
    return `${month} ${year}`;
}

function escapeHtml(text) {
    if (!text) return '';
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    return text.toString().replace(/[&<>"']/g, m => map[m]);
}
