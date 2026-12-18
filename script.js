
// SmartSpend - Income and Expense Tracker

const STORAGE_KEY = "smartSpendTransactions";

let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let editingId = null;

let incomeExpenseGraph = null;
let categoryPieGraph = null;
let savingsLineGraph = null;

// Get HTML elements
const transactionForm = document.getElementById("transactionForm");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const transactionList = document.getElementById("transactionList");
const searchInput = document.getElementById("searchInput");
const filterType = document.getElementById("filterType");

const submitBtn = document.getElementById("submitBtn");
const cancelButton = document.getElementById("cancelButton");
const errorMessage = document.getElementById("errorMessage");

// Currency format
const formatMoney = (amount) => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(amount);
};

// Save transactions in LocalStorage
const saveTransactions = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
};

// Get month name
const getMonthName = (month) => {
    const [year, monthNumber] = month.split("-");

    return new Date(
        Number(year),
        Number(monthNumber) - 1
    ).toLocaleDateString("en-IN", {
        month: "short",
        year: "numeric"
    });
};

// Set today's date in form
dateInput.value = new Date().toISOString().split("T")[0];

// Add or update transaction
transactionForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    if (!description || !date || !category) {
        errorMessage.textContent = "Please fill in all fields.";
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        errorMessage.textContent = "Please enter an amount greater than zero.";
        return;
    }

    errorMessage.textContent = "";

    if (editingId !== null) {
        const transaction = transactions.find(
            item => item.id === editingId
        );

        if (transaction) {
            transaction.description = description;
            transaction.amount = amount;
            transaction.type = type;
            transaction.category = category;
            transaction.date = date;
        }

        editingId = null;
        submitBtn.textContent = "Add Transaction";
        cancelButton.hidden = true;
        document.getElementById("formTitle").textContent =
            "Add New Transaction";

    } else {
        const newTransaction = {
            id: Date.now().toString() + Math.random().toString(16).slice(2),
            description,
            amount,
            type,
            category,
            date
        };

        transactions.push(newTransaction);
    }

    saveTransactions();
    transactionForm.reset();
    dateInput.value = new Date().toISOString().split("T")[0];

    renderApp();
});

// Cancel edit
cancelButton.addEventListener("click", () => {
    resetForm();
});

// Reset form
const resetForm = () => {
    editingId = null;
    transactionForm.reset();

    dateInput.value = new Date().toISOString().split("T")[0];

    submitBtn.textContent = "Add Transaction";
    cancelButton.hidden = true;

    document.getElementById("formTitle").textContent =
        "Add New Transaction";

    errorMessage.textContent = "";
};

// Edit transaction
const editTransaction = (id) => {
    const transaction = transactions.find(
        item => item.id === id
    );

    if (!transaction) return;

    editingId = id;

    descriptionInput.value = transaction.description;
    amountInput.value = transaction.amount;
    typeInput.value = transaction.type;
    categoryInput.value = transaction.category;
    dateInput.value = transaction.date;

    submitBtn.textContent = "Update Transaction";
    cancelButton.hidden = false;

    document.getElementById("formTitle").textContent =
        "Edit Transaction";

    document.getElementById("transactionForm").scrollIntoView({
        behavior: "smooth"
    });
};

// Delete transaction
const deleteTransaction = (id) => {
    const confirmed = confirm(
        "Are you sure you want to delete this transaction?"
    );

    if (!confirmed) return;

    transactions = transactions.filter(
        item => item.id !== id
    );

    if (editingId === id) {
        resetForm();
    }

    saveTransactions();
    renderApp();
};

// Update summary cards
const updateSummary = () => {
    const totalIncome = transactions
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + item.amount, 0);

    const totalExpenses = transactions
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + item.amount, 0);

    const balance = totalIncome - totalExpenses;

    document.getElementById("totalIncome").textContent =
        formatMoney(totalIncome);

    document.getElementById("totalExpenses").textContent =
        formatMoney(totalExpenses);

    document.getElementById("balance").textContent =
        formatMoney(balance);
};

// Display transaction history
const displayTransactions = () => {
    const searchText = searchInput.value.toLowerCase();
    const selectedType = filterType.value;

    const filteredTransactions = transactions
        .filter(item => {
            const matchesSearch =
                item.description.toLowerCase().includes(searchText) ||
                item.category.toLowerCase().includes(searchText);

            const matchesType =
                selectedType === "all" || item.type === selectedType;

            return matchesSearch && matchesType;
        })
        .sort((a, b) => b.date.localeCompare(a.date));

    transactionList.innerHTML = "";

    if (filteredTransactions.length === 0) {
        transactionList.innerHTML = `
            <p class="empty-message">
                No matching transactions found.
            </p>
        `;
        return;
    }

    filteredTransactions.forEach(item => {
        const transactionElement = document.createElement("div");
        transactionElement.className = "transaction-item";

        const amountClass =
            item.type === "income" ? "income-text" : "expense-text";

        const sign = item.type === "income" ? "+" : "-";

        transactionElement.innerHTML = `
            <div class="transaction-info">
                <h3>${escapeHTML(item.description)}</h3>
                <p>
                    ${escapeHTML(item.category)} |
                    ${escapeHTML(item.date)} |
                    ${item.type === "income" ? "Income" : "Expense"}
                </p>
            </div>

            <div class="transaction-right">
                <span class="transaction-amount ${amountClass}">
                    ${sign}${formatMoney(item.amount)}
                </span>

                <button class="action-btn edit-btn" data-action="edit">
                    Edit
                </button>

                <button class="action-btn delete-btn" data-action="delete">
                    Delete
                </button>
            </div>
        `;

        transactionElement
            .querySelector('[data-action="edit"]')
            .addEventListener("click", () => editTransaction(item.id));

        transactionElement
            .querySelector('[data-action="delete"]')
            .addEventListener("click", () => deleteTransaction(item.id));

        transactionList.appendChild(transactionElement);
    });
};

// Prevent HTML injection in transaction text
const escapeHTML = (value) => {
    return String(value).replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
};

// Get monthly income and expense totals
const getMonthlyData = () => {
    const result = {};

    transactions.forEach(item => {
        const month = item.date.slice(0, 7);

        if (!result[month]) {
            result[month] = {
                income: 0,
                expense: 0
            };
        }

        if (item.type === "income") {
            result[month].income += item.amount;
        } else {
            result[month].expense += item.amount;
        }
    });

    return result;
};

// Create and update analytical graphs
const updateGraphs = () => {
    if (typeof Chart === "undefined") {
        console.error(
            "Chart.js could not be loaded. Check your internet connection."
        );
        return;
    }

    const monthly = getMonthlyData();
    const months = Object.keys(monthly).sort();

    const labels = months.map(month => getMonthName(month));

    const income = months.map(month => monthly[month].income);
    const expenses = months.map(month => monthly[month].expense);

    const savings = months.map(month =>
        monthly[month].income - monthly[month].expense
    );

    // 1. Monthly Income vs Expense - Bar Chart
    const incomeCanvas = document.getElementById("incomeExpenseChart");

    if (incomeExpenseGraph) {
        incomeExpenseGraph.destroy();
    }

    incomeExpenseGraph = new Chart(incomeCanvas, {
        type: "bar",

        data: {
            labels: labels,

            datasets: [
                {
                    label: "Income",
                    data: income,
                    backgroundColor: "#16a34a",
                    borderRadius: 5
                },
                {
                    label: "Expenses",
                    data: expenses,
                    backgroundColor: "#dc2626",
                    borderRadius: 5
                }
            ]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    position: "bottom"
                }
            },

            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: value => "₹" + value
                    }
                }
            }
        }
    });

    // 2. Category-wise Expenses - Doughnut Chart
    const categoryTotals = {};

    transactions
        .filter(item => item.type === "expense")
        .forEach(item => {
            categoryTotals[item.category] =
                (categoryTotals[item.category] || 0) + item.amount;
        });

    const categoryNames = Object.keys(categoryTotals);
    const categoryAmounts = Object.values(categoryTotals);

    if (categoryPieGraph) {
        categoryPieGraph.destroy();
    }

    categoryPieGraph = new Chart(
        document.getElementById("categoryPieChart"),
        {
            type: "doughnut",

            data: {
                labels: categoryNames,

                datasets: [{
                    label: "Expenses",
                    data: categoryAmounts,

                    backgroundColor: [
                        "#2563eb",
                        "#16a34a",
                        "#f59e0b",
                        "#dc2626",
                        "#7c3aed",
                        "#0891b2",
                        "#db2777",
                        "#64748b",
                        "#a16207"
                    ],

                    borderWidth: 2,
                    borderColor: getComputedStyle(
                        document.body
                    ).getPropertyValue("--surface").trim() || "#ffffff"
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom"
                    }
                }
            }
        }
    );

    // 3. Monthly Savings Trend - Line Chart
    if (savingsLineGraph) {
        savingsLineGraph.destroy();
    }

    savingsLineGraph = new Chart(
        document.getElementById("savingsLineChart"),
        {
            type: "line",

            data: {
                labels: labels,

                datasets: [{
                    label: "Monthly Savings",
                    data: savings,

                    borderColor: "#2563eb",
                    backgroundColor: "rgba(37, 99, 235, 0.15)",

                    fill: true,
                    tension: 0.3,

                    pointRadius: 5,
                    pointBackgroundColor: "#2563eb"
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom"
                    }
                },

                scales: {
                    y: {
                        ticks: {
                            callback: value => "₹" + value
                        }
                    }
                }
            }
        }
    );
};

// Highest spending category
const updateHighestCategory = () => {
    const categoryTotals = {};

    transactions
        .filter(item => item.type === "expense")
        .forEach(item => {
            categoryTotals[item.category] =
                (categoryTotals[item.category] || 0) + item.amount;
        });

    const categoryNames = Object.keys(categoryTotals);

    if (categoryNames.length === 0) {
        document.getElementById("highestCategory").textContent =
            "No data yet";

        document.getElementById("highestCategoryAmount").textContent =
            "Add expenses to view your spending analysis.";

        return;
    }

    const highestCategory = categoryNames.reduce((highest, current) => {
        return categoryTotals[current] > categoryTotals[highest]
            ? current
            : highest;
    });

    document.getElementById("highestCategory").textContent =
        highestCategory;

    document.getElementById("highestCategoryAmount").textContent =
        "Total spent: " + formatMoney(categoryTotals[highestCategory]);
};

// Smart savings tip
const updateSavingsTip = () => {
    const income = transactions
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + item.amount, 0);

    const expenses = transactions
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + item.amount, 0);

    const tipElement = document.getElementById("savingsTip");

    if (transactions.length === 0) {
        tipElement.textContent =
            "Start adding your transactions to receive a savings insight.";
    } else if (income === 0 && expenses > 0) {
        tipElement.textContent =
            "You have recorded expenses but no income yet. Add your income to analyse your savings.";
    } else if (income === 0) {
        tipElement.textContent =
            "Add your income and expenses to understand your financial position.";
    } else if (expenses > income) {
        tipElement.textContent =
            "Your expenses are higher than your income. Review your spending and try to reduce unnecessary expenses.";
    } else if (expenses === income) {
        tipElement.textContent =
            "Your income and expenses are equal. Try to reduce some expenses to start saving.";
    } else {
        const savings = income - expenses;
        const savingsPercentage = (savings / income) * 100;

        tipElement.textContent =
            `Good work! Your remaining balance is ${formatMoney(savings)}. You have saved ${savingsPercentage.toFixed(1)}% of your recorded income.`;
    }
};

// Dark / Light mode
const themeToggle = document.getElementById("themeToggle");

const savedTheme = localStorage.getItem("smartSpendTheme");

if (savedTheme === "dark") {
    document.body.classList.add("dark-mode");
}

const updateThemeButton = () => {
    const isDark = document.body.classList.contains("dark-mode");

    themeToggle.textContent = isDark
        ? "☀️ Light Mode"
        : "🌙 Dark Mode";
};

updateThemeButton();

themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark-mode");

    const isDark = document.body.classList.contains("dark-mode");

    localStorage.setItem(
        "smartSpendTheme",
        isDark ? "dark" : "light"
    );

    updateThemeButton();
    updateGraphs();
});

// Search and filter
searchInput.addEventListener("input", displayTransactions);
filterType.addEventListener("change", displayTransactions);

// Update complete application
const renderApp = () => {
    updateSummary();
    displayTransactions();
    updateGraphs();
    updateHighestCategory();
    updateSavingsTip();
};

// Initial page load
renderApp();
