import { calculateInstallmentsOverview } from "./installmentCalculations.js";

export function classifyInstallmentRatio(monthlyInstallment, monthlyIncome) {
  const installment = Math.max(0, Number(monthlyInstallment) || 0);
  const income = Math.max(0, Number(monthlyIncome) || 0);

  if (income <= 0) {
    if (installment > 0) {
      return {
        percent: null,
        level: "heavy",
        label: "Heavy",
        note: "No recorded income for this period",
      };
    }
    return {
      percent: 0,
      level: "light",
      label: "Light",
      note: "No active monthly installments",
    };
  }

  const percent = Number(((installment / income) * 100).toFixed(1));

  if (percent <= 20) {
    return {
      percent,
      level: "light",
      label: "Light",
      note: "Healthy debt load (<= 20% of income)",
    };
  }
  if (percent <= 35) {
    return {
      percent,
      level: "moderate",
      label: "Moderate",
      note: "Manageable debt load (21% - 35% of income)",
    };
  }
  return {
    percent,
    level: "heavy",
    label: "Heavy",
    note: "High debt burden (> 35% of income)",
  };
}

export function classifyExpenseRatio(monthlyOutcome, monthlyIncome) {
  const outcome = Math.max(0, Number(monthlyOutcome) || 0);
  const income = Math.max(0, Number(monthlyIncome) || 0);

  if (income <= 0) {
    if (outcome > 0) {
      return {
        percent: null,
        level: "heavy",
        label: "Heavy",
        note: "No recorded income for this period",
      };
    }
    return {
      percent: 0,
      level: "light",
      label: "Light",
      note: "No expenses recorded for this period",
    };
  }

  const percent = Number(((outcome / income) * 100).toFixed(1));

  if (percent <= 50) {
    return {
      percent,
      level: "light",
      label: "Light",
      note: "Controlled spending (<= 50% of income)",
    };
  }
  if (percent <= 80) {
    return {
      percent,
      level: "moderate",
      label: "Moderate",
      note: "Moderate spending (51% - 80% of income)",
    };
  }
  return {
    percent,
    level: "heavy",
    label: "Heavy",
    note: "High spending (> 80% of income)",
  };
}

export function calculateMonthlyCashflow(transactions, month, year) {
  const list = Array.isArray(transactions) ? transactions : [];
  let monthlyIncome = 0;
  let monthlyOutcome = 0;

  for (const tx of list) {
    const txDate = new Date(tx.date);
    if (Number.isNaN(txDate.getTime())) continue;
    if (txDate.getMonth() + 1 !== month || txDate.getFullYear() !== year) {
      continue;
    }

    const amount = Number(tx.nominal) || 0;
    if (tx.type === "income") {
      monthlyIncome += amount;
    } else if (tx.type === "outcome") {
      monthlyOutcome += amount;
    }
  }

  const netCashflow = monthlyIncome - monthlyOutcome;
  const savingsRate =
    monthlyIncome > 0
      ? Number(((netCashflow / monthlyIncome) * 100).toFixed(1))
      : null;

  return {
    monthlyIncome,
    monthlyOutcome,
    netCashflow,
    savingsRate,
  };
}

export function calculateMonthlyInstallment(installments, month, year) {
  const list = Array.isArray(installments) ? installments : [];
  let total = 0;

  for (const item of list) {
    for (const term of item.terms || []) {
      if (term.status !== "paid" || !term.paid_at) continue;
      const paidDate = new Date(term.paid_at);
      if (Number.isNaN(paidDate.getTime())) continue;
      if (
        paidDate.getMonth() + 1 === month &&
        paidDate.getFullYear() === year
      ) {
        total += Math.max(0, Number(term.amount) || 0);
      }
    }
  }

  return total;
}

export function calculateNetWorth(assets, installments) {
  const assetList = Array.isArray(assets) ? assets : [];
  const totalAssets = assetList.reduce(
    (sum, item) => sum + Math.max(0, Number(item.nominal) || 0),
    0
  );
  const installmentOverview = calculateInstallmentsOverview(installments);
  const remainingDebt = installmentOverview.totalRemaining;
  const nextMonthlyInstallment = installmentOverview.totalNextMonthly;

  return {
    totalAssets,
    remainingDebt,
    netWorth: totalAssets - remainingDebt,
    nextMonthlyInstallment,
  };
}
