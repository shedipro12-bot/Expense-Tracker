"use strict";
let expenses = [];
let editValue = null;


//get input  elements
function addExpense() {

    const description = document.getElementById("descriptionBox").value;
    const amountBox = document.getElementById("numberBox")
    const date = document.getElementById("dateBox").value;
    const category = document.getElementById("categoryBox").value;
    // Convert amount to a number
    const amount = +amountBox.value;
    const expense = { description, amount, date, category };
    // Date Validation: Ensure the user cannot pick a future date
    const userDateInput = new Date(date);
    userDateInput.setHours(0, 0, 0, 0)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (userDateInput > today) {
        alert("The Date of the expense cannot be in the future!");
        return;
    }
    // Validation for user to enter A descripion if other is picked
    if (category === "other" && description === "") {
        alert("You must enter a description to the expense.");
        return;
    }
    // Check if we are adding a new expense or editing an existing one
    if (editValue === null) {
        // Add new expense to the array
        expenses.push(expense);
    }

    else {
        expenses[editValue] = expense;
        editValue = null;
    }
    // Refresh the UI and save to local storage
    showExpenses();
    saveExpenses();
    alert("Expense has been added");
    // Clear the form fields after successful submission
    document.querySelector("form").reset();
}

// Create a local save for the object
function saveExpenses() {
    const jsonString = JSON.stringify(expenses);
    localStorage.setItem("expenses", jsonString);
}
// load the expenses from the localstorage
function loadExpenses() {
    const jsonString = localStorage.getItem("expenses");
    if (jsonString) {
        expenses = JSON.parse(jsonString);
    }
    // Creating a dynamic Table 
}
function showExpenses() {
    const tableBody = document.getElementById("tableBody");
    // Clear the contents of the table.
    tableBody.innerHTML = "";

    let i = 0;

    for (const expense of expenses) {
        const tr = `
        <tr>
        <td> ${expense.description} </td>
        <td> ${expense.category} </td>
        <td> ${expense.amount}₪ </td>
        <td> ${expense.date} </td>
        <td> <button class="btn btn-outline-warning" onclick="changeExpense(${i})">Change</button> 
        <button class="btn btn-outline-danger "onclick="deleteExpense(${i})">Delete</button>
        </td>
          
        </tr>
        `;
        tableBody.innerHTML += tr;
        i++;
    }
}

// add a delete function with a confirmation
function deleteExpense(index) {
    const sure = confirm("Are you sure you want to delete?");
    if (sure) {

        expenses.splice(index, 1);
        saveExpenses();
        showExpenses();
        setTimeout("alert('Item has been deleted')", 0);
    }
}
// Loads and display the Data from the storage
function loadAndDisplay() {
    loadExpenses();
    showExpenses();
}
// Save the index globally so addExpense() knows we are updating, not adding
function changeExpense(index) {
    editValue = index;
    // Inject the values of the selected expense into the form fields
    document.getElementById("descriptionBox").value = expenses[index].description;
    document.getElementById("numberBox").value = expenses[index].amount;
    document.getElementById("dateBox").value = expenses[index].date;
    document.getElementById("categoryBox").value = expenses[index].category;
}

function clearForm() {
    const myForm = document.getElementById("expenseForm");
    if (myForm) {
        myForm.reset();
        editValue = null;
    }
}

//============================================================================================================================================================================================================
//                                                               Filters Section

// Called when the filters page loads
function loadFiltersPage() {
    console.log("Filters page loaded");
    loadExpenses();         // pull saved expenses from localStorage
    showFilteredExpenses(); // show all expenses by default (no filters applied yet)
}

// get  all the filter elements and returns them as a simple object
function getFilterOptions() {
    console.log("Reading filter inputs...");

    const category = document.getElementById("filterCategory").value;
    const minRaw = document.getElementById("filterMinInput").value;
    const maxRaw = document.getElementById("filterMaxInput").value;
    const fromDate = document.getElementById("fromDateBox").value;
    const toDate = document.getElementById("toDateBox").value;

    return {
        category: category,
        minAmount: minRaw !== "" ? +minRaw : null, // convert to number, or null if empty
        maxAmount: maxRaw !== "" ? +maxRaw : null,
        fromDate: fromDate,
        toDate: toDate
    };
}

// Checks one expense against the filters - returns true if it should be shown
function expenseMatchesFilter(expense, option) {

    // If a category is selected and this expense has a different category - skip it
    if (option.category !== "" && expense.category !== option.category) {
        return false;
    }

    // If a min amount is set and this expense is below it - skip it
    if (option.minAmount !== null && expense.amount < option.minAmount) {
        return false;
    }

    // If a max amount is set and this expense is above it - skip it
    if (option.maxAmount !== null && expense.amount > option.maxAmount) {
        return false;
    }

    // If a from-date is set and this expense is before it - skip it
    if (option.fromDate !== "" && expense.date < option.fromDate) {
        return false;
    }

    // If a to-date is set and this expense is after it - skip it
    if (option.toDate !== "" && expense.date > option.toDate) {
        return false;
    }

    // Passed all checks - show this expense
    return true;
}

// Main filter function - reads inputs, filters list, updates table
function showFilteredExpenses() {
    loadExpenses();

    const option = getFilterOptions();

    // Basic validation - min can't be more than max
    if (option.minAmount !== null && option.maxAmount !== null) {
        if (option.minAmount > option.maxAmount) {
            alert("Min amount cannot be greater than max amount.");
            return;
        }
    }

    // Basic validation - from date can't be after to date
    if (option.fromDate !== "" && option.toDate !== "") {
        if (option.fromDate > option.toDate) {
            alert("The 'From' date cannot be after the 'To' date.");
            return;
        }
    }

    // Loop through all expenses and keep only the ones that pass the filter
    const filtered = [];
    for (const expense of expenses) {
        if (expenseMatchesFilter(expense, option)) {
            filtered.push(expense);
        }
    }

    console.log(`Found ${filtered.length} matching expenses out of ${expenses.length}`);

    // Clear the table
    const tableBody = document.getElementById("filterTableBody");
    tableBody.innerHTML = "";

    // If nothing matched, show a message row
    if (filtered.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="4" class="text-center text-muted py-4">
                    No expenses match your filters.
                </td>
            </tr>`;
    } else {
        // Otherwise build a row for each matching expense
        for (const expense of filtered) {
            tableBody.innerHTML += `
            <tr>
                <td>${expense.description}</td>
                <td>${expense.category}</td>
                <td>${expense.amount}₪</td>
                <td>${expense.date}</td>
            </tr>`;
        }
    }

    // Update the summary text below the buttons
    const summary = document.getElementById("filterResultsSummary");
    if (expenses.length === 0) {
        summary.textContent = "No expenses saved yet. Add expenses on the Home page.";
    } else if (filtered.length === expenses.length) {
        summary.textContent = `Showing all ${expenses.length} expenses.`;
    } else {
        summary.textContent = `Showing ${filtered.length} of ${expenses.length} expenses.`;
    }

    console.log("Filter table updated.");
}

// Resets all the filter inputs and shows everything again
function clearFilters() {
    console.log("Clearing all filters...");

    document.getElementById("filterCategory").value = "";
    document.getElementById("filterMinInput").value = "";
    document.getElementById("filterMaxInput").value = "";
    document.getElementById("fromDateBox").value = "";
    document.getElementById("toDateBox").value = "";

    showFilteredExpenses(); // refresh the table with no filters
}