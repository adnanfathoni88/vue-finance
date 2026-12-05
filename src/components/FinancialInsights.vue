<template>
  <div class="min-h-screen bg-neutral-900 text-white py-6">
    <!-- Header + Month/Year Filter (matches Dashboard.vue) -->
    <div class="flex flex-wrap justify-between items-center gap-4 mb-6">
      <h1 class="text-3xl text-neutral-400 font-bold">Insights</h1>

      <div class="flex items-center space-x-2">
        <select
          id="insights-month"
          v-model="selectedMonth"
          class="bg-neutral-800 text-white p-1.5 rounded border border-neutral-700"
        >
          <option v-for="m in 12" :key="m" :value="m">
            {{ new Date(0, m - 1).toLocaleString("en-US", { month: "long" }) }}
          </option>
        </select>

        <select
          id="insights-year"
          v-model="selectedYear"
          class="bg-neutral-800 text-white p-1.5 rounded border border-neutral-700"
        >
          <option v-for="y in yearOptions" :key="y" :value="y">
            {{ y }}
          </option>
        </select>
      </div>
    </div>

    <!-- Partial Data Notice -->
    <div
      v-if="failedSources.length"
      class="bg-red-500/10 border border-red-500/40 text-red-400 rounded-xl px-4 py-3 mb-6 flex flex-wrap justify-between items-center gap-2 text-sm"
    >
      <span>
        Some data could not be loaded ({{ failedSources.join(", ") }}). Displayed
        ratios use available data.
      </span>
      <button
        type="button"
        class="px-3 py-1 text-xs bg-red-500/20 hover:bg-red-500/30 rounded text-red-300 cursor-pointer"
        @click="fetchAllData"
      >
        Retry
      </button>
    </div>

    <div
      v-if="isLoading"
      class="bg-neutral-800 rounded-xl p-6 shadow text-center text-neutral-400"
    >
      Loading financial insights...
    </div>

    <template v-else>
      <!-- Monthly Cashflow Summary Card (Top) -->
      <div class="bg-neutral-800 rounded-xl p-4 shadow mb-8">
        <div
          class="flex justify-between items-center border-b border-neutral-700 mb-4 pb-2"
        >
          <h2 class="text-xl font-semibold">Monthly Cashflow Summary</h2>
          <span class="text-sm text-neutral-400">
            {{ selectedPeriodLabel }}
          </span>
        </div>

        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <p class="text-xs text-neutral-400">Monthly Income</p>
            <p class="text-lg font-semibold text-green-400 mt-1">
              {{ formatRupiah(cashflow.monthlyIncome) }}
            </p>
          </div>
          <div>
            <p class="text-xs text-neutral-400">Monthly Outcome</p>
            <p class="text-lg font-semibold text-red-400 mt-1">
              {{ formatRupiah(cashflow.monthlyOutcome) }}
            </p>
          </div>
          <div>
            <p class="text-xs text-neutral-400">Net Cashflow</p>
            <p
              class="text-lg font-semibold mt-1"
              :class="
                cashflow.netCashflow >= 0 ? 'text-neutral-200' : 'text-red-400'
              "
            >
              {{ formatRupiah(cashflow.netCashflow) }}
            </p>
          </div>
          <div>
            <p class="text-xs text-neutral-400">Savings Rate</p>
            <p class="text-lg font-semibold text-indigo-400 mt-1">
              {{
                cashflow.savingsRate === null
                  ? "N/A"
                  : `${cashflow.savingsRate}%`
              }}
            </p>
          </div>
        </div>
      </div>

      <!-- Financial Ratios (2 Cards) -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <!-- Installment Ratio -->
        <div class="bg-neutral-800 rounded-xl p-4 shadow">
          <div
            class="flex justify-between items-center border-b border-neutral-700 pb-2 mb-4"
          >
            <h2 class="text-xl font-semibold">Installment Ratio</h2>
            <span
              class="px-2.5 py-0.5 rounded-full text-xs font-semibold"
              :class="badgeClass(installmentRatio.level)"
            >
              {{ installmentRatio.label }}
            </span>
          </div>

          <div class="flex items-baseline justify-between gap-2">
            <p class="text-3xl font-bold text-neutral-200">
              {{
                installmentRatio.percent === null
                  ? "N/A"
                  : `${installmentRatio.percent}%`
              }}
            </p>
            <p class="text-xs text-neutral-400">{{ installmentRatio.note }}</p>
          </div>

          <div class="w-full h-2.5 bg-neutral-700 rounded-full overflow-hidden mt-4">
            <div
              class="h-full rounded-full transition-all duration-300"
              :class="barClass(installmentRatio.level)"
              :style="{
                width: `${Math.min(
                  100,
                  installmentRatio.percent === null
                    ? 100
                    : installmentRatio.percent
                )}%`,
              }"
            />
          </div>

          <div class="grid grid-cols-2 gap-3 mt-4 text-sm">
            <div>
              <p class="text-xs text-neutral-400">Due This Month</p>
              <p class="font-semibold text-neutral-200 mt-0.5">
                {{ formatRupiah(scheduledMonthlyInstallment) }}
              </p>
            </div>
            <div class="text-right">
              <p class="text-xs text-neutral-400">
                {{ installmentIncomeBasis.label }}
              </p>
              <p class="font-semibold text-neutral-200 mt-0.5">
                {{ formatRupiah(installmentIncomeBasis.amount) }}
              </p>
              <p
                v-if="installmentIncomeBasis.periodHint"
                class="text-[11px] text-neutral-500 mt-0.5"
              >
                {{ installmentIncomeBasis.periodHint }}
              </p>
            </div>
          </div>

          <p class="text-xs text-neutral-500 mt-4 pt-3 border-t border-neutral-700">
            Light &le; 20% &bull; Moderate 21–35% &bull; Heavy &gt; 35%
          </p>
        </div>

        <!-- Expense Ratio -->
        <div class="bg-neutral-800 rounded-xl p-4 shadow">
          <div
            class="flex justify-between items-center border-b border-neutral-700 pb-2 mb-4"
          >
            <h2 class="text-xl font-semibold">Expense Ratio</h2>
            <span
              class="px-2.5 py-0.5 rounded-full text-xs font-semibold"
              :class="badgeClass(expenseRatio.level)"
            >
              {{ expenseRatio.label }}
            </span>
          </div>

          <div class="flex items-baseline justify-between gap-2">
            <p class="text-3xl font-bold text-neutral-200">
              {{
                expenseRatio.percent === null
                  ? "N/A"
                  : `${expenseRatio.percent}%`
              }}
            </p>
            <p class="text-xs text-neutral-400">{{ expenseRatio.note }}</p>
          </div>

          <div class="w-full h-2.5 bg-neutral-700 rounded-full overflow-hidden mt-4">
            <div
              class="h-full rounded-full transition-all duration-300"
              :class="barClass(expenseRatio.level)"
              :style="{
                width: `${Math.min(
                  100,
                  expenseRatio.percent === null ? 100 : expenseRatio.percent
                )}%`,
              }"
            />
          </div>

          <div class="grid grid-cols-2 gap-3 mt-4 text-sm">
            <div>
              <p class="text-xs text-neutral-400">Monthly Outcome</p>
              <p class="font-semibold text-neutral-200 mt-0.5">
                {{ formatRupiah(cashflow.monthlyOutcome) }}
              </p>
            </div>
            <div class="text-right">
              <p class="text-xs text-neutral-400">Monthly Income</p>
              <p class="font-semibold text-neutral-200 mt-0.5">
                {{ formatRupiah(cashflow.monthlyIncome) }}
              </p>
            </div>
          </div>

          <p class="text-xs text-neutral-500 mt-4 pt-3 border-t border-neutral-700">
            Light &le; 50% &bull; Moderate 51–80% &bull; Heavy &gt; 80%
          </p>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import api from "../services/api";
import { getInstallments } from "../services/installmentsService";
import { formatRupiah } from "../utils/installmentCalculations";
import {
  classifyInstallmentRatio,
  classifyExpenseRatio,
  calculateMonthlyCashflow,
  calculateAveragePreviousIncome,
  calculateScheduledMonthlyInstallment,
} from "../utils/financialHealth";

const now = new Date();
const selectedMonth = ref(now.getMonth() + 1);
const selectedYear = ref(now.getFullYear());

const yearOptions = computed(() => {
  const current = now.getFullYear();
  return [current - 3, current - 2, current - 1, current, current + 1];
});

const selectedPeriodLabel = computed(() =>
  new Date(selectedYear.value, selectedMonth.value - 1).toLocaleString(
    "en-US",
    { month: "long", year: "numeric" }
  )
);

const transactions = ref([]);
const installments = ref([]);
const isLoading = ref(false);
const failedSources = ref([]);

const cashflow = computed(() =>
  calculateMonthlyCashflow(
    transactions.value,
    selectedMonth.value,
    selectedYear.value
  )
);

const scheduledMonthlyInstallment = computed(() =>
  calculateScheduledMonthlyInstallment(
    installments.value,
    selectedMonth.value,
    selectedYear.value
  )
);

const previousIncomeStats = computed(() =>
  calculateAveragePreviousIncome(
    transactions.value,
    selectedMonth.value,
    selectedYear.value,
    3
  )
);

function formatPeriodRange(periods) {
  if (!periods?.length) return "";
  const formatShort = (p, includeYear) =>
    new Date(p.year, p.month - 1).toLocaleString("en-US", {
      month: "short",
      ...(includeYear ? { year: "numeric" } : {}),
    });

  if (periods.length === 1) {
    return formatShort(periods[0], true);
  }
  const first = periods[0];
  const last = periods[periods.length - 1];
  const sameYear = first.year === last.year;
  return `${formatShort(first, !sameYear)} – ${formatShort(last, true)}`;
}

const installmentIncomeBasis = computed(() => {
  const stats = previousIncomeStats.value;
  if (stats.averageIncome > 0) {
    return {
      amount: stats.averageIncome,
      label: `Avg Income (Prev ${stats.monthsCounted}M)`,
      periodHint: formatPeriodRange(stats.activePeriods),
    };
  }
  if (cashflow.value.monthlyIncome > 0) {
    return {
      amount: cashflow.value.monthlyIncome,
      label: "Monthly Income (Fallback)",
      periodHint: "No prior 3M income",
    };
  }
  return {
    amount: 0,
    label: "Avg Income (Prev 3M)",
    periodHint: formatPeriodRange(stats.periods),
  };
});

const installmentRatio = computed(() =>
  classifyInstallmentRatio(
    scheduledMonthlyInstallment.value,
    installmentIncomeBasis.value.amount
  )
);

const expenseRatio = computed(() =>
  classifyExpenseRatio(
    cashflow.value.monthlyOutcome,
    cashflow.value.monthlyIncome
  )
);

function badgeClass(level) {
  if (level === "light") return "bg-green-500/20 text-green-400";
  if (level === "moderate") return "bg-indigo-500/20 text-indigo-400";
  return "bg-red-500/20 text-red-400";
}

function barClass(level) {
  if (level === "light") return "bg-green-500";
  if (level === "moderate") return "bg-indigo-500";
  return "bg-red-500";
}

async function fetchAllData() {
  isLoading.value = true;
  failedSources.value = [];

  const [txRes, instRes] = await Promise.allSettled([
    api.get("/transactions"),
    getInstallments(),
  ]);

  if (txRes.status === "fulfilled") {
    transactions.value = Array.isArray(txRes.value.data) ? txRes.value.data : [];
  } else {
    transactions.value = [];
    failedSources.value.push("Transactions");
  }

  if (instRes.status === "fulfilled") {
    installments.value = Array.isArray(instRes.value) ? instRes.value : [];
  } else {
    installments.value = [];
    failedSources.value.push("Installments");
  }

  isLoading.value = false;
}

onMounted(fetchAllData);
</script>
