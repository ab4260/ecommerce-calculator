const monthlyChart = new Chart(document.getElementById("monthlyChart"), {
    type: "bar",
    data: {
        labels: [
            ["Monthly", "Revenue"],
            ["Variable", "Expenses"],
            ["Fixed", "Expenses"],
            ["Monthly", "Profit"]
        ],
        datasets: [{
            data: [0, 0, 0, 0],
            backgroundColor: ["#4f46e5", "#93c5fd", "#aab5c5", "#059669"],
            borderRadius: 6
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: false
            }
        },
        scales: {
            x: {
                grid: {
                    display: false
                },
                ticks: {
                    autoSkip: false,
                    minRotation: 0,
                    maxRotation: 0,
                    padding: 8,
                    color: "#64748b",
                    font: {
                        size: 11,
                        weight: 600
                    }
                }
            },
            y: {
                beginAtZero: true,
                ticks: {
                    callback: value => "$" + Number(value).toLocaleString()
                },
                grid: {
                    color: "#edf0f5"
                }
            }
        }
    }
});

// Cache the page elements so the calculator can refer to them by purpose.
const inputFields = {
    sellingPrice: document.getElementById("sellingPrice"),
    productCost: document.getElementById("productCost"),
    shippingCost: document.getElementById("shippingCost"),
    advertisingCost: document.getElementById("advertisingCost"),
    feePercentage: document.getElementById("feePercentage"),
    fixedFee: document.getElementById("fixedFee"),
    monthlyUnitsSold: document.getElementById("monthlyUnitsSold"),
    monthlyFixedExpenses: document.getElementById("monthlyFixedExpenses")
};
const inputNames = Object.keys(inputFields);
const resultFields = {
    profit: document.getElementById("result"),
    profitMargin: document.getElementById("profitMargin"),
    monthlyRevenue: document.getElementById("monthlyRevenue"),
    monthlyContribution: document.getElementById("monthlyContribution"),
    monthlyProfit: document.getElementById("monthlyProfit"),
    breakEvenUnits: document.getElementById("breakEvenUnits"),
    breakEvenRevenue: document.getElementById("breakEvenRevenue")
};
const defaultResults = {
    profit: "$0.00",
    profitMargin: "0%",
    monthlyRevenue: "$0.00",
    monthlyContribution: "$0.00",
    monthlyProfit: "$0.00",
    breakEvenUnits: "0",
    breakEvenRevenue: "$0.00"
};
const calculatorStorageKey = "ecommerceCalculator.inputs.v1";
const saveStatus = document.getElementById("saveStatus");
let storageUnavailable = false;

// Keep validation in the same order so users see the same first error.
const validationRules = [
    [inputs => inputs.sellingPrice <= 0, "Your selling price must be greater than 0!"],
    [inputs => inputs.productCost < 0, "Your product cost must be 0 or higher!"],
    [inputs => inputs.shippingCost < 0, "Your shipping cost must be 0 or higher!"],
    [inputs => inputs.advertisingCost < 0, "Your advertising cost must be 0 or higher!"],
    [
        inputs => inputs.feePercentage < 0 || inputs.feePercentage > 100,
        "Your transaction fee percentage must be between 0 and 100!"
    ],
    [inputs => inputs.fixedFee < 0, "Your fixed transaction fee must be 0 or higher!"],
    [inputs => inputs.monthlyFixedExpenses < 0, "Monthly fixed expenses must be 0 or higher!"],
    [inputs => Number.isNaN(inputs.sellingPrice), "Please enter a selling price."],
    [inputs => Number.isNaN(inputs.productCost), "Please enter a product cost."],
    [inputs => Number.isNaN(inputs.shippingCost), "Please enter a shipping cost."],
    [inputs => Number.isNaN(inputs.advertisingCost), "Please enter an advertising cost."],
    [inputs => Number.isNaN(inputs.feePercentage), "Please enter a transaction fee percentage."],
    [inputs => Number.isNaN(inputs.fixedFee), "Please enter a fixed transaction fee."],
    [inputs => Number.isNaN(inputs.monthlyUnitsSold), "Please enter monthly units sold."],
    [
        inputs => inputs.monthlyUnitsSold < 0 || !Number.isInteger(inputs.monthlyUnitsSold),
        "Monthly units sold must be a whole number of 0 or higher!"
    ],
    [inputs => Number.isNaN(inputs.monthlyFixedExpenses), "Please enter monthly fixed expenses."]
];

function showStorageError(message, error) {
    saveStatus.textContent = message;
    saveStatus.dataset.state = "error";
    console.error(message, error);
}

function handleStorageException(error, message) {
    if (!(error instanceof DOMException)) {
        throw error;
    }

    storageUnavailable = true;
    showStorageError(message, error);
}

function readInputValues() {
    return Object.fromEntries(
        Object.entries(inputFields).map(([name, field]) => [name, field.valueAsNumber])
    );
}

function validateInputValues(inputs) {
    for (const [isInvalid, message] of validationRules) {
        if (isInvalid(inputs)) {
            alert(message);
            return false;
        }
    }

    return true;
}

function roundToCents(amount) {
    return Number(amount.toFixed(2));
}

function formatCurrency(amount) {
    return "$" + roundToCents(amount).toFixed(2);
}

function saveInputValues() {
    if (storageUnavailable) {
        return;
    }

    const savedValues = Object.fromEntries(
        Object.entries(inputFields).map(([name, field]) => [name, field.value])
    );

    try {
        localStorage.setItem(calculatorStorageKey, JSON.stringify(savedValues));
    } catch (error) {
        handleStorageException(error, "Browser storage is unavailable; your inputs could not be saved.");
        return;
    }

    saveStatus.textContent = "Saved on this device.";
    saveStatus.dataset.state = "saved";
}

function restoreInputValues() {
    let savedValues;
    try {
        savedValues = localStorage.getItem(calculatorStorageKey);
    } catch (error) {
        handleStorageException(error, "Browser storage is unavailable; saved inputs could not be restored.");
        return false;
    }

    if (savedValues === null) {
        return false;
    }

    let parsedValues;
    try {
        parsedValues = JSON.parse(savedValues);
    } catch (error) {
        if (!(error instanceof SyntaxError)) {
            throw error;
        }

        showStorageError("Saved inputs could not be read. Change a field to save a fresh set.", error);
        return false;
    }

    const hasValidShape =
        parsedValues !== null &&
        typeof parsedValues === "object" &&
        !Array.isArray(parsedValues) &&
        inputNames.every(name => typeof parsedValues[name] === "string");

    if (!hasValidShape) {
        const error = new TypeError("Saved calculator inputs have an invalid format.");
        showStorageError("Saved inputs have an invalid format. Change a field to save a fresh set.", error);
        return false;
    }

    inputNames.forEach(name => {
        inputFields[name].value = parsedValues[name];
    });
    saveStatus.textContent = "Restored saved inputs from this browser.";
    saveStatus.dataset.state = "saved";
    return true;
}

function calculateMetrics(inputs) {
    const transactionFee = inputs.sellingPrice * (inputs.feePercentage / 100) + inputs.fixedFee;
    const profit = roundToCents(inputs.sellingPrice
        - inputs.productCost
        - inputs.shippingCost
        - inputs.advertisingCost
        - transactionFee);
    const monthlyRevenue = roundToCents(inputs.sellingPrice * inputs.monthlyUnitsSold);
    const monthlyContribution = roundToCents(profit * inputs.monthlyUnitsSold);

    return {
        profit,
        profitMargin: (profit / inputs.sellingPrice) * 100,
        monthlyRevenue,
        monthlyContribution,
        monthlyVariableExpenses: roundToCents(monthlyRevenue - monthlyContribution),
        monthlyProfit: roundToCents(monthlyContribution - inputs.monthlyFixedExpenses)
    };
}

function updateChart(metrics, monthlyFixedExpenses) {
    monthlyChart.data.datasets[0].data = [
        metrics.monthlyRevenue,
        metrics.monthlyVariableExpenses,
        monthlyFixedExpenses,
        metrics.monthlyProfit
    ];
    monthlyChart.update();
}

function updateResults(metrics, inputs) {
    resultFields.profit.textContent = formatCurrency(metrics.profit);
    resultFields.profitMargin.textContent = metrics.profitMargin.toFixed(2) + "%";
    resultFields.monthlyRevenue.textContent = formatCurrency(metrics.monthlyRevenue);
    resultFields.monthlyContribution.textContent = formatCurrency(metrics.monthlyContribution);
    resultFields.monthlyProfit.textContent = formatCurrency(metrics.monthlyProfit);

    if (metrics.profit > 0) {
        const fixedExpenseCents = Math.round(inputs.monthlyFixedExpenses * 100);
        const profitPerSaleCents = Math.round(metrics.profit * 100);
        const breakEvenUnits = Math.ceil(fixedExpenseCents / profitPerSaleCents);
        const breakEvenRevenue = inputs.sellingPrice * breakEvenUnits;
        resultFields.breakEvenUnits.textContent = breakEvenUnits.toLocaleString();
        resultFields.breakEvenRevenue.textContent = formatCurrency(breakEvenRevenue);
    } else {
        resultFields.breakEvenUnits.textContent =
            "No break-even sales with zero or negative profit per sale.";
        resultFields.breakEvenRevenue.textContent = "Not possible";
    }

    resultFields.profit.style.color =
        metrics.profit > 0 ? "green" : metrics.profit < 0 ? "red" : "black";
}

function resetCalculator() {
    inputNames.forEach(name => {
        inputFields[name].value = "";
    });

    Object.entries(defaultResults).forEach(([name, value]) => {
        resultFields[name].textContent = value;
    });
    resultFields.profit.style.color = "";
    monthlyChart.data.datasets[0].data = [0, 0, 0, 0];
    monthlyChart.update();

    try {
        localStorage.removeItem(calculatorStorageKey);
    } catch (error) {
        handleStorageException(
            error,
            "Calculator reset, but saved inputs could not be cleared from browser storage."
        );
        return;
    }

    storageUnavailable = false;
    saveStatus.textContent = "Calculator reset. Saved inputs cleared.";
    saveStatus.dataset.state = "saved";
}

function calculateProfit() {
    const inputs = readInputValues();
    if (!validateInputValues(inputs)) {
        return;
    }

    const metrics = calculateMetrics(inputs);
    updateChart(metrics, inputs.monthlyFixedExpenses);
    updateResults(metrics, inputs);
}

// Restore saved values and recalculate only when every input is complete and valid.
inputNames.forEach(name => {
    inputFields[name].addEventListener("input", saveInputValues);
});

const inputsWereRestored = restoreInputValues();
const restoredInputsAreComplete = inputNames.every(name => {
    const field = inputFields[name];
    return field.value.trim() !== "" && field.validity.valid;
});

if (inputsWereRestored && restoredInputsAreComplete) {
    calculateProfit();
}
