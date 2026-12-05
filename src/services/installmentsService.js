const STORAGE_KEY = "vue_finance_mock_installments_v1";

async function getApi() {
  const { default: api } = await import("./api.js");
  return api;
}

export function isMockInstallmentsEnabled() {
  const flag =
    typeof import.meta.env !== "undefined"
      ? import.meta.env.VITE_USE_MOCK_INSTALLMENTS
      : "true";
  return flag !== "false";
}

function createSeedData() {
  return [
    {
      id: 1,
      name: "Laptop Installment",
      total_amount: 10000000,
      start_month: "2026-10",
      due_day: 5,
      description: "0% installment 10 months (Demo)",
      created_at: "2026-10-01 08:00:00",
      updated_at: "2026-11-05 09:00:00",
      terms: [
        {
          id: 101,
          installment_id: 1,
          term_number: 1,
          amount: 1000000,
          status: "paid",
          paid_at: "2026-10-05",
          transaction_id: null,
          notes: "Installment Laptop Installment - Term #1",
        },
        {
          id: 102,
          installment_id: 1,
          term_number: 2,
          amount: 1000000,
          status: "paid",
          paid_at: "2026-11-05",
          transaction_id: null,
          notes: "Installment Laptop Installment - Term #2",
        },
        ...Array.from({ length: 8 }, (_, idx) => ({
          id: 103 + idx,
          installment_id: 1,
          term_number: 3 + idx,
          amount: 1000000,
          status: "unpaid",
          paid_at: null,
          transaction_id: null,
          notes: "",
        })),
      ],
    },
    {
      id: 2,
      name: "Phone Installment",
      total_amount: 3000000,
      start_month: "2026-08",
      due_day: 15,
      description: "3 months installment (Demo)",
      created_at: "2026-08-01 08:00:00",
      updated_at: "2026-10-15 10:00:00",
      terms: [
        {
          id: 201,
          installment_id: 2,
          term_number: 1,
          amount: 1000000,
          status: "paid",
          paid_at: "2026-08-15",
          transaction_id: null,
          notes: "Installment Phone Installment - Term #1",
        },
        {
          id: 202,
          installment_id: 2,
          term_number: 2,
          amount: 1000000,
          status: "paid",
          paid_at: "2026-09-15",
          transaction_id: null,
          notes: "Installment Phone Installment - Term #2",
        },
        {
          id: 203,
          installment_id: 2,
          term_number: 3,
          amount: 1000000,
          status: "paid",
          paid_at: "2026-10-15",
          transaction_id: null,
          notes: "Installment Phone Installment - Term #3",
        },
      ],
    },
  ];
}

function readMockStore() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) {
    const seed = createSeedData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    return seed;
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    const seed = createSeedData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    return seed;
  }
}

function writeMockStore(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function nextId(list) {
  return list.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
}

function nextTermId(items) {
  let max = 0;
  for (const item of items) {
    for (const term of item.terms || []) {
      if ((Number(term.id) || 0) > max) max = Number(term.id);
    }
  }
  return max + 1;
}

function createMockError(message, status = 400) {
  const err = new Error(message);
  err.response = { status, data: { error: { message, status } } };
  return err;
}

export function resetMockInstallments() {
  const seed = createSeedData();
  writeMockStore(seed);
  return seed;
}

export async function getInstallments() {
  if (!isMockInstallmentsEnabled()) {
    const api = await getApi();
    const res = await api.get("/installments");
    return Array.isArray(res.data) ? res.data : [];
  }
  return readMockStore();
}

export async function createInstallment(payload) {
  if (!isMockInstallmentsEnabled()) {
    const api = await getApi();
    const res = await api.post("/installments", payload);
    return res.data;
  }

  const items = readMockStore();
  const totalAmount = Math.floor(Number(payload.total_amount) || 0);
  const termsInput = Array.isArray(payload.terms) ? payload.terms : [];
  const termsSum = termsInput.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

  if (!payload.name?.trim()) {
    throw createMockError("Installment name is required");
  }
  if (totalAmount <= 0 || termsInput.length === 0 || termsSum !== totalAmount) {
    throw createMockError("Total of all terms must equal total debt");
  }

  const id = nextId(items);
  let termId = nextTermId(items);
  const now = new Date().toISOString();

  const created = {
    id,
    name: payload.name.trim(),
    total_amount: totalAmount,
    start_month: payload.start_month || null,
    due_day: payload.due_day ?? null,
    description: payload.description?.trim() ?? "",
    created_at: now,
    updated_at: now,
    terms: termsInput.map((t, idx) => ({
      id: termId++,
      installment_id: id,
      term_number: idx + 1,
      amount: Math.floor(Number(t.amount)),
      status: "unpaid",
      paid_at: null,
      transaction_id: null,
      notes: "",
    })),
  };

  writeMockStore([created, ...items]);
  return created;
}

export async function updateInstallment(id, payload) {
  if (!isMockInstallmentsEnabled()) {
    const api = await getApi();
    const res = await api.put(`/installments/${id}`, payload);
    return res.data;
  }

  const items = readMockStore();
  const idx = items.findIndex((item) => item.id === id);
  if (idx === -1) throw createMockError("Installment not found", 404);

  const current = items[idx];
  const paidTerms = (current.terms || [])
    .filter((t) => t.status === "paid")
    .sort((a, b) => a.term_number - b.term_number);
  const paidSum = paidTerms.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

  const unpaidInput = Array.isArray(payload.unpaid_terms)
    ? payload.unpaid_terms
    : [];
  const unpaidSum = unpaidInput.reduce(
    (acc, t) => acc + (Number(t.amount) || 0),
    0
  );

  if (unpaidInput.some((t) => (Number(t.amount) || 0) <= 0)) {
    throw createMockError("Every term amount must be greater than 0");
  }
  if (paidSum + unpaidSum !== Number(current.total_amount)) {
    throw createMockError("Total of all terms must equal total debt");
  }

  let termId = nextTermId(items);
  const newUnpaidTerms = unpaidInput.map((t, i) => ({
    id: termId++,
    installment_id: current.id,
    term_number: paidTerms.length + i + 1,
    amount: Math.floor(Number(t.amount)),
    status: "unpaid",
    paid_at: null,
    transaction_id: null,
    notes: "",
  }));

  const updated = {
    ...current,
    name: payload.name?.trim() || current.name,
    start_month:
      payload.start_month !== undefined
        ? payload.start_month || null
        : current.start_month ?? null,
    due_day: payload.due_day ?? null,
    description: payload.description?.trim() ?? "",
    updated_at: new Date().toISOString(),
    terms: [...paidTerms, ...newUnpaidTerms],
  };

  items[idx] = updated;
  writeMockStore(items);
  return updated;
}

export async function deleteInstallment(id) {
  if (!isMockInstallmentsEnabled()) {
    const api = await getApi();
    await api.delete(`/installments/${id}`);
    return;
  }

  const items = readMockStore();
  const filtered = items.filter((item) => item.id !== id);
  writeMockStore(filtered);
}

export async function payInstallmentTerm(id, termId, payload) {
  if (!isMockInstallmentsEnabled()) {
    const api = await getApi();
    const res = await api.post(`/installments/${id}/terms/${termId}/pay`, payload);
    return res.data;
  }

  const items = readMockStore();
  const idx = items.findIndex((item) => item.id === id);
  if (idx === -1) throw createMockError("Installment not found", 404);

  const current = items[idx];
  const terms = [...(current.terms || [])].sort(
    (a, b) => a.term_number - b.term_number
  );
  const targetIndex = terms.findIndex((t) => t.id === termId);
  if (targetIndex === -1) throw createMockError("Term not found", 404);

  const target = terms[targetIndex];
  if (target.status === "paid") {
    throw createMockError("Term is already paid");
  }

  const payAmount = Math.floor(Number(payload.amount) || 0);
  const remainingBefore = terms
    .filter((t) => t.status !== "paid")
    .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

  if (payAmount <= 0 || payAmount > remainingBefore) {
    throw createMockError("Invalid payment amount");
  }

  const plannedAmount = Number(target.amount) || 0;
  const diff = plannedAmount - payAmount;

  // Mark target term paid with actual amount
  terms[targetIndex] = {
    ...target,
    amount: payAmount,
    status: "paid",
    paid_at: payload.date,
    notes: payload.description?.trim() ?? "",
  };

  if (diff > 0) {
    // Underpay: append new unpaid term with the remaining difference
    const maxTermNumber = terms.reduce(
      (max, t) => Math.max(max, Number(t.term_number) || 0),
      0
    );
    terms.push({
      id: nextTermId(items),
      installment_id: current.id,
      term_number: maxTermNumber + 1,
      amount: diff,
      status: "unpaid",
      paid_at: null,
      transaction_id: null,
      notes: "",
    });
  } else if (diff < 0) {
    // Overpay: absorb extra from the last unpaid terms
    let extra = Math.abs(diff);
    for (let i = terms.length - 1; i >= 0 && extra > 0; i -= 1) {
      if (terms[i].status === "paid") continue;
      const amt = Number(terms[i].amount) || 0;
      if (extra >= amt) {
        extra -= amt;
        terms.splice(i, 1);
      } else {
        terms[i] = { ...terms[i], amount: amt - extra };
        extra = 0;
      }
    }
  }

  // Re-sequence term numbers cleanly (1..N)
  const normalizedTerms = terms.map((t, i) => ({
    ...t,
    term_number: i + 1,
  }));

  const updated = {
    ...current,
    updated_at: new Date().toISOString(),
    terms: normalizedTerms,
  };

  items[idx] = updated;
  writeMockStore(items);

  return {
    installment: updated,
    transaction: {
      id: Date.now(),
      date: payload.date,
      type: "outcome",
      nominal: payAmount,
      category_id: Number(payload.category_id),
      description: payload.description?.trim() ?? "",
    },
  };
}
