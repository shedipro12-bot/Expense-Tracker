"use strict";
const CHART_COLORS = [
    "#4f46e5",
    "#06b6d4",
    "#10b981",
    "#f59e0b",
    "#ef4444",
    "#8b5cf6",
];

const CATEGORY_LABELS = {
    food: "Food",
    gas: "Gas",
    entertainment: "Entertainment",
    utilities: "Utilities",
    other: "Other",
};

let pieChart = null;
let barChart = null;

function formatCategoryLabel(key) {
    return CATEGORY_LABELS[key] || key;
}

function aggregateByCategory(expenseList) {
    const totals = {};
    for (const expense of expenseList) {
        const key = expense.category || "other";
        totals[key] = (totals[key] || 0) + expense.amount;
    }
    const labels = Object.keys(totals).map(formatCategoryLabel);
    const data = Object.keys(totals).map((key) => totals[key]);
    return { labels, data, rawKeys: Object.keys(totals) };
}

function getPeriodKey(dateStr, mode) {
    if (!dateStr) return "Unknown";
    const parts = dateStr.split("-");
    if (parts.length < 2) return dateStr;
    if (mode === "year") return parts[0];
    return `${parts[0]}-${parts[1]}`;
}

function aggregateByPeriod(expenseList, mode) {
    const totals = {};
    for (const expense of expenseList) {
        const key = getPeriodKey(expense.date, mode);
        totals[key] = (totals[key] || 0) + expense.amount;
    }
    const sortedKeys = Object.keys(totals).sort();
    return {
        labels: sortedKeys,
        data: sortedKeys.map((key) => totals[key]),
    };
}

function getTotalAmount(expenseList) {
    return expenseList.reduce((sum, e) => sum + e.amount, 0);
}

function destroyCharts() {
    if (pieChart) {
        pieChart.destroy();
        pieChart = null;
    }
    if (barChart) {
        barChart.destroy();
        barChart = null;
    }
}

function renderPieChart(expenseList) {
    const canvas = document.getElementById("categoryPieChart");
    const { labels, data } = aggregateByCategory(expenseList);

    if (pieChart) pieChart.destroy();

    pieChart = new Chart(canvas, {
        type: "pie",
        data: {
            labels,
            datasets: [
                {
                    data,
                    backgroundColor: CHART_COLORS.slice(0, labels.length),
                    borderWidth: 2,
                    borderColor: "#ffffff",
                },
            ],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: "bottom" },
                tooltip: {
                    callbacks: {
                        label(context) {
                            const value = context.parsed;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const pct = total ? ((value / total) * 100).toFixed(1) : 0;
                            return `${context.label}: ${value} ₪ (${pct}%)`;
                        },
                    },
                },
            },
        },
    });
}

function renderBarChart(expenseList, mode) {
    const canvas = document.getElementById("timeBarChart");
    const { labels, data } = aggregateByPeriod(expenseList, mode);

    if (barChart) barChart.destroy();

    barChart = new Chart(canvas, {
        type: "bar",
        data: {
            labels,
            datasets: [
                {
                    label: "Total (₪)",
                    data,
                    backgroundColor: "#4f46e5",
                    borderRadius: 6,
                },
            ],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback(value) {
                            return `${value} ₪`;
                        },
                    },
                },
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label(context) {
                            return `${context.parsed.y} ₪`;
                        },
                    },
                },
            },
        },
    });
}

function setReportsVisibility(hasData) {
    const emptyState = document.getElementById("reportsEmptyState");
    const content = document.getElementById("reportsContent");
    const pdfBtn = document.getElementById("exportPdfBtn");
    const csvBtn = document.getElementById("exportCsvBtn");

    if (hasData) {
        emptyState.classList.add("hidden");
        content.classList.add("visible");
        pdfBtn.disabled = false;
        csvBtn.disabled = false;
    } else {
        emptyState.classList.remove("hidden");
        content.classList.remove("visible");
        pdfBtn.disabled = true;
        csvBtn.disabled = true;
        destroyCharts();
    }
}

function updateTotalDisplay(expenseList) {
    const total = getTotalAmount(expenseList);
    document.getElementById("totalSpend").textContent = `${total.toLocaleString()} ₪`;
}

function escapeCsvField(value) {
    const str = String(value ?? "");
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

function getExportFilename(extension) {
    const today = new Date().toISOString().slice(0, 10);
    return `expenses-${today}.${extension}`;
}

function exportExpensesToCsv() {
    loadExpenses();
    if (!expenses.length) {
        alert("No expenses to export.");
        return;
    }

    const header = "Description,Category,Amount,Date";
    const rows = expenses.map((e) =>
        [
            escapeCsvField(e.description),
            escapeCsvField(formatCategoryLabel(e.category)),
            escapeCsvField(e.amount),
            escapeCsvField(e.date),
        ].join(",")
    );
    const csv = "\uFEFF" + [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = getExportFilename("csv");
    link.click();
    URL.revokeObjectURL(url);
}

function exportExpensesToPdf() {
    loadExpenses();
    if (!expenses.length) {
        alert("No expenses to export.");
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const total = getTotalAmount(expenses);
    const generated = new Date().toLocaleDateString();

    doc.setFontSize(16);
    doc.text("Expenses Report", 14, 18);
    doc.setFontSize(10);
    doc.text(`Generated: ${generated}`, 14, 26);

    const body = expenses.map((e) => [
        e.description || "",
        formatCategoryLabel(e.category),
        `${e.amount} ₪`,
        e.date,
    ]);

    doc.autoTable({
        startY: 32,
        head: [["Description", "Category", "Amount", "Date"]],
        body,
        foot: [["", "Total", `${total} ₪`, ""]],
        theme: "striped",
        headStyles: { fillColor: [79, 70, 229] },
    });

    doc.save(getExportFilename("pdf"));
}

function initReports() {
    loadExpenses();
    const hasData = expenses.length > 0;
    setReportsVisibility(hasData);

    if (!hasData) return;

    updateTotalDisplay(expenses);
    renderPieChart(expenses);

    const periodSelect = document.getElementById("periodGroupBy");
    const mode = periodSelect.value;
    renderBarChart(expenses, mode);

    periodSelect.addEventListener("change", () => {
        loadExpenses();
        renderBarChart(expenses, periodSelect.value);
    });

    document.getElementById("exportCsvBtn").addEventListener("click", exportExpensesToCsv);
    document.getElementById("exportPdfBtn").addEventListener("click", exportExpensesToPdf);
}

document.addEventListener("DOMContentLoaded", initReports);
