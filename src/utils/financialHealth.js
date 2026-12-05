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
        note: "No recorded income available",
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

export function calculateAveragePreviousIncome(
  transactions,
  month,
  year,
  monthsBack = 3
) {
  const list = Array.isArray(transactions) ? transactions : [];
  const count = Math.max(1, Number(monthsBack) || 3);

  // Build ordered window from oldest (M - count) to newest (M - 1)
  const periods = [];
  const periodKeys = new Set();
  for (let i = count; i >= 1; i--) {
    const d = new Date(year, month - 1 - i, 1);
    const pYear = d.getFullYear();
    const pMonth = d.getMonth() + 1;
    const key = `${pYear}-${String(pMonth).padStart(2, "0")}`;
    periods.push({ year: pYear, month: pMonth, key });
    periodKeys.add(key);
  }

  let earliestMonthIndex = null;
  let totalIncome = 0;

  for (const tx of list) {
    const txDate = new Date(tx.date);
    if (Number.isNaN(txDate.getTime())) continue;

    const txYear = txDate.getFullYear();
    const txMonth = txDate.getMonth() + 1;
    const monthIndex = txYear * 12 + (txMonth - 1);

    if (earliestMonthIndex === null || monthIndex < earliestMonthIndex) {
      earliestMonthIndex = monthIndex;
    }

    const key = `${txYear}-${String(txMonth).padStart(2, "0")}`;
    if (periodKeys.has(key) && tx.type === "income") {
      totalIncome += Math.max(0, Number(tx.nominal) || 0);
    }
  }

  const activePeriods =
    earliestMonthIndex === null
      ? []
      : periods.filter(
          (p) => p.year * 12 + (p.month - 1) >= earliestMonthIndex
        );

  const monthsCounted = activePeriods.length;
  const averageIncome =
    monthsCounted > 0 && totalIncome > 0
      ? Math.round(totalIncome / monthsCounted)
      : 0;

  return {
    averageIncome,
    totalIncome,
    monthsCounted,
    activePeriods,
    periods,
  };
}

export function getTermDueYearMonth(installment, term) {
  if (term?.due_date) {
    const due = new Date(term.due_date);
    if (!Number.isNaN(due.getTime())) {
      return { year: due.getFullYear(), month: due.getMonth() + 1 };
    }
  }

  if (installment?.start_month && typeof installment.start_month === "string") {
    const match = installment.start_month.match(/^(\d{4})-(\d{2})$/);
    if (match) {
      const startYear = Number(match[1]);
      const startMonth = Number(match[2]);
      const offset = Math.max(0, (Number(term?.term_number) || 1) - 1);
      if (startMonth >= 1 && startMonth <= 12) {
        const dueDate = new Date(startYear, startMonth - 1 + offset, 1);
        return {
          year: dueDate.getFullYear(),
          month: dueDate.getMonth() + 1,
        };
      }
    }
  }

  // Fallback for legacy installments without start_month
  if (term?.status === "paid" && term?.paid_at) {
    const paid = new Date(term.paid_at);
    if (!Number.isNaN(paid.getTime())) {
      return { year: paid.getFullYear(), month: paid.getMonth() + 1 };
    }
  }

  return null;
}

export function calculateScheduledMonthlyInstallment(
  installments,
  month,
  year
) {
  const list = Array.isArray(installments) ? installments : [];
  let total = 0;

  for (const item of list) {
    for (const term of item.terms || []) {
      const due = getTermDueYearMonth(item, term);
      if (!due) continue;
      if (due.month === month && due.year === year) {
        total += Math.max(0, Number(term.amount) || 0);
      }
    }
  }

  return total;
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

export function calculatePaymentProgress(paidAmount, dueAmount) {
  const paid = Math.max(0, Number(paidAmount) || 0);
  const due = Math.max(0, Number(dueAmount) || 0);

  if (due <= 0) {
    if (paid > 0) {
      return {
        paidAmount: paid,
        dueAmount: 0,
        percent: 100,
        status: "completed",
        label: "Paid Ahead",
        note: "Paid without scheduled due terms this period",
      };
    }
    return {
      paidAmount: 0,
      dueAmount: 0,
      percent: 0,
      status: "none",
      label: "No Due",
      note: "No installments due this period",
    };
  }

  const percent = Number(((paid / due) * 100).toFixed(1));

  if (percent >= 100) {
    return {
      paidAmount: paid,
      dueAmount: due,
      percent,
      status: "completed",
      label: "Completed",
      note: "All installments due this period are covered",
    };
  }

  if (percent > 0) {
    return {
      paidAmount: paid,
      dueAmount: due,
      percent,
      status: "in_progress",
      label: "In Progress",
      note: "Partially paid for this period",
    };
  }

  return {
    paidAmount: 0,
    dueAmount: due,
    percent: 0,
    status: "unpaid",
    label: "Unpaid",
    note: "No installment payment recorded yet this period",
  };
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
