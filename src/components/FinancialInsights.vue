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
      <!-- Net Worth Overview (3 KPI Cards) -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div class="relative bg-neutral-800 p-4 rounded-xl shadow text-center">
          <div class="absolute right-4 top-4 p-2 rounded-full">
            <font-awesome-icon
              class="text-green-600"
              icon="fa-solid fa-arrow-up"
            />
          </div>
          <h2 class="text-md opacity-70">Total Assets</h2>
          <p class="text-2xl font-bold mt-2 text-neutral-200">
            {{ formatRupiah(netWorthData.totalAssets) }}
          </p>
        </div>

        <div class="relative bg-neutral-800 p-4 rounded-xl shadow text-center">
          <div class="absolute right-4 top-4 p-2 rounded-full">
            <font-awesome-icon
              class="text-red-600"
              icon="fa-solid fa-arrow-down"
            />
          </div>
          <h2 class="text-md opacity-70">Remaining Debt</h2>
          <p class="text-2xl font-bold mt-2 text-neutral-200">
            {{ formatRupiah(netWorthData.remainingDebt) }}
          </p>
        </div>

        <div class="bg-neutral-800 p-4 rounded-xl shadow text-center">
          <h2 class="text-md opacity-70">Net Worth</h2>
          <p
            class="text-2xl font-bold mt-2"
            :class="
              netWorthData.netWorth >= 0 ? 'text-green-400' : 'text-red-400'
            "
          >
            {{ formatRupiah(netWorthData.netWorth) }}
          </p>
        </div>
      </div>

      <!-- Financial Ratios (2 Cards) -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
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
              <p class="text-xs text-neutral-400">Monthly Installment</p>
              <p class="font-semibold text-neutral-200 mt-0.5">
                {{ formatRupiah(monthlyInstallment) }}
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

      <!-- Monthly Cashflow Summary Card -->
      <div class="bg-neutral-800 rounded-xl p-4 shadow">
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
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import api from "../services/api";
import { getInstallments } from "../services/installmentsService";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { formatRupiah } from "../utils/installmentCalculations";
import {
  classifyInstallmentRatio,
  classifyExpenseRatio,
  calculateMonthlyCashflow,
  calculateMonthlyInstallment,
  calculateNetWorth,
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
const assets = ref([]);
const isLoading = ref(false);
const failedSources = ref([]);

const cashflow = computed(() =>
  calculateMonthlyCashflow(
    transactions.value,
    selectedMonth.value,
    selectedYear.value
  )
);

const netWorthData = computed(() =>
  calculateNetWorth(assets.value, installments.value)
);

const monthlyInstallment = computed(() =>
  calculateMonthlyInstallment(
    installments.value,
    selectedMonth.value,
    selectedYear.value
  )
);

const installmentRatio = computed(() =>
  classifyInstallmentRatio(
    monthlyInstallment.value,
    cashflow.value.monthlyIncome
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

  const [txRes, instRes, assetRes] = await Promise.allSettled([
    api.get("/transactions"),
    getInstallments(),
    api.get("/assets"),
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

  if (assetRes.status === "fulfilled") {
    assets.value = Array.isArray(assetRes.value.data) ? assetRes.value.data : [];
  } else {
    assets.value = [];
    failedSources.value.push("Assets");
  }

  isLoading.value = false;
}

onMounted(fetchAllData);
</script>
