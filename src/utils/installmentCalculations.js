export function parseRupiahInput(raw) {
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? Math.max(0, Math.floor(raw)) : 0;
  }
  const digits = String(raw ?? "").replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}

export function formatRupiah(value) {
  const num = Number(value) || 0;
  return num.toLocaleString("id-ID", { minimumFractionDigits: 0 });
}

export function formatRupiahInput(value) {
  const num = parseRupiahInput(value);
  return num > 0 ? formatRupiah(num) : "";
}

export function formatTermMonth(startMonth, termNumber) {
  if (!startMonth || typeof startMonth !== "string") return "";
  const match = startMonth.match(/^(\d{4})-(\d{2})$/);
  if (!match) return "";
  const year = Number(match[1]);
  const month = Number(match[2]);
  const offset = Math.max(0, (Number(termNumber) || 1) - 1);
  if (month < 1 || month > 12) return "";

  const date = new Date(year, month - 1 + offset, 1);
  return date.toLocaleString("en-US", { month: "short", year: "numeric" });
}

export function generateEqualTerms(totalAmount, tenorCount) {
  const total = Math.floor(Number(totalAmount) || 0);
  const count = Math.floor(Number(tenorCount) || 0);

  if (total <= 0 || count <= 0) return [];

  const base = Math.floor(total / count);
  const remainder = total - base * count;

  return Array.from({ length: count }, (_, idx) => ({
    term_number: idx + 1,
    amount: idx === count - 1 ? base + remainder : base,
    status: "unpaid",
    paid_at: null,
    transaction_id: null,
    notes: "",
  }));
}

export function rebalanceUnpaidTerms(totalAmount, terms) {
  const total = Math.floor(Number(totalAmount) || 0);
  const paidTerms = terms.filter((t) => t.status === "paid");
  const unpaidTerms = terms.filter((t) => t.status !== "paid");

  if (!unpaidTerms.length) return [...paidTerms];

  const paidSum = paidTerms.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
  const remaining = Math.max(0, total - paidSum);

  if (remaining <= 0) return [...paidTerms];

  const base = Math.floor(remaining / unpaidTerms.length);
  const remainder = remaining - base * unpaidTerms.length;

  const updatedUnpaid = unpaidTerms.map((t, idx) => ({
    ...t,
    term_number: paidTerms.length + idx + 1,
    amount: idx === unpaidTerms.length - 1 ? base + remainder : base,
    status: "unpaid",
  }));

  return [...paidTerms, ...updatedUnpaid];
}

export function validateTermsTotal(totalAmount, terms) {
  const total = Math.floor(Number(totalAmount) || 0);
  const list = Array.isArray(terms) ? terms : [];

  const sum = list.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
  const diff = total - sum;
  const hasInvalidAmount = list.some((t) => (Number(t.amount) || 0) <= 0);

  const isValid =
    total > 0 && list.length > 0 && !hasInvalidAmount && diff === 0;

  return {
    isValid,
    sum,
    diff,
    hasInvalidAmount,
  };
}

export function calculateInstallmentMetrics(installment) {
  const terms = Array.isArray(installment?.terms) ? installment.terms : [];
  const totalAmount = Math.max(0, Number(installment?.total_amount) || 0);

  let paidAmount = 0;
  let unpaidAmount = 0;
  let paidCount = 0;
  let remainingPayments = 0;
  let nextPaymentAmount = 0;

  const sortedTerms = [...terms].sort(
    (a, b) => (a.term_number ?? 0) - (b.term_number ?? 0)
  );

  for (const term of sortedTerms) {
    const amount = Math.max(0, Number(term.amount) || 0);
    if (term.status === "paid") {
      paidAmount += amount;
      paidCount += 1;
    } else {
      unpaidAmount += amount;
      remainingPayments += 1;
      if (nextPaymentAmount === 0) {
        nextPaymentAmount = amount;
      }
    }
  }

  const remainingAmount =
    terms.length > 0 ? unpaidAmount : Math.max(0, totalAmount - paidAmount);
  const progressPercent =
    totalAmount <= 0
      ? 0
      : Math.min(100, Math.round((paidAmount / totalAmount) * 100));
  const isPaidOff = totalAmount > 0 && remainingAmount <= 0;
  const estimatedEndMonth =
    installment?.start_month && terms.length > 0
      ? formatTermMonth(installment.start_month, terms.length)
      : "";

  return {
    totalAmount,
    paidAmount,
    remainingAmount,
    totalTerms: terms.length,
    paidCount,
    remainingPayments,
    nextPaymentAmount,
    progressPercent,
    isPaidOff,
    estimatedEndMonth,
    status: isPaidOff ? "paid_off" : "active",
  };
}

export function calculateInstallmentsOverview(installments) {
  const list = Array.isArray(installments) ? installments : [];

  let totalDebt = 0;
  let totalPaid = 0;
  let totalRemaining = 0;
  let totalNextMonthly = 0;
  let activeCount = 0;
  let paidOffCount = 0;

  for (const item of list) {
    const m = calculateInstallmentMetrics(item);
    totalDebt += m.totalAmount;
    totalPaid += m.paidAmount;
    totalRemaining += m.remainingAmount;

    if (m.isPaidOff) {
      paidOffCount += 1;
    } else {
      activeCount += 1;
      totalNextMonthly += m.nextPaymentAmount;
    }
  }

  return {
    totalDebt,
    totalPaid,
    totalRemaining,
    totalNextMonthly,
    activeCount,
    paidOffCount,
  };
}

export function previewPaymentAdjustment(terms, termId, payAmount) {
  const amount = Math.floor(Number(payAmount) || 0);
  const list = Array.isArray(terms) ? terms : [];

  const target = list.find(
    (t) => t.id === termId || t.term_number === termId
  );

  if (!target || target.status === "paid") {
    return { valid: false, error: "Term is invalid or already paid." };
  }

  const unpaidTerms = list
    .filter((t) => t.status !== "paid")
    .sort((a, b) => (a.term_number ?? 0) - (b.term_number ?? 0));

  const remainingBefore = unpaidTerms.reduce(
    (acc, t) => acc + (Number(t.amount) || 0),
    0
  );

  if (amount <= 0) {
    return { valid: false, error: "Payment amount must be greater than 0." };
  }

  if (amount > remainingBefore) {
    return {
      valid: false,
      error: `Payment amount exceeds remaining debt (Rp ${formatRupiah(remainingBefore)}).`,
    };
  }

  const planned = Number(target.amount) || 0;
  const diff = planned - amount;
  const remainingAfter = remainingBefore - amount;

  if (diff === 0) {
    return {
      valid: true,
      mode: "exact",
      diff: 0,
      addedTermAmount: 0,
      removedTermsCount: 0,
      remainingAfter,
      remainingPaymentsAfter: Math.max(0, unpaidTerms.length - 1),
    };
  }

  if (diff > 0) {
    // Underpay: current term becomes paid with `amount`, new unpaid term added at the end with `diff`
    return {
      valid: true,
      mode: "underpay",
      diff,
      addedTermAmount: diff,
      removedTermsCount: 0,
      remainingAfter,
      remainingPaymentsAfter: unpaidTerms.length, // -1 paid, +1 new term
    };
  }

  // Overpay: absorb extra from the last unpaid terms (excluding target)
  let extra = Math.abs(diff);
  const otherUnpaid = unpaidTerms.filter((t) => t !== target);
  let removedTermsCount = 0;

  for (let i = otherUnpaid.length - 1; i >= 0 && extra > 0; i -= 1) {
    const termAmt = Number(otherUnpaid[i].amount) || 0;
    if (extra >= termAmt) {
      extra -= termAmt;
      removedTermsCount += 1;
    } else {
      extra = 0;
    }
  }

  return {
    valid: true,
    mode: "overpay",
    diff,
    addedTermAmount: 0,
    removedTermsCount,
    remainingAfter,
    remainingPaymentsAfter: Math.max(0, otherUnpaid.length - removedTermsCount),
  };
}
