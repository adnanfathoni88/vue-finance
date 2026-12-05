<template>
  <div class="p-4 rounded-xl">
    <!-- Demo Mode Banner -->
    <div
      v-if="isMockMode"
      class="bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 rounded-xl px-4 py-2.5 mb-6 flex flex-wrap justify-between items-center gap-2 text-sm"
    >
      <span>
        <strong>Demo Mode</strong> — Installments are saved locally in your browser
        (<code>localStorage</code>) and will not modify backend transactions.
      </span>
      <button
        type="button"
        class="px-3 py-1 text-xs bg-neutral-700 hover:bg-neutral-600 text-white rounded-md cursor-pointer"
        @click="handleResetDemo"
      >
        Reset Demo Data
      </button>
    </div>

    <!-- Overview Summary Cards (matches Dashboard.vue) -->
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-8">
      <div class="bg-neutral-800 p-4 rounded-xl shadow text-center">
        <h2 class="text-md opacity-70">Total Debt</h2>
        <p class="text-2xl font-bold mt-2 text-neutral-200">
          {{ formatRupiah(overview.totalDebt) }}
        </p>
      </div>

      <div class="relative bg-neutral-800 p-4 rounded-xl shadow text-center">
        <div class="absolute right-4 top-4 p-2 rounded-full">
          <font-awesome-icon
            class="text-green-600"
            icon="fa-solid fa-arrow-up"
          />
        </div>
        <h2 class="text-md opacity-70">Total Paid</h2>
        <p class="text-2xl font-bold mt-2 text-neutral-200">
          {{ formatRupiah(overview.totalPaid) }}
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
          {{ formatRupiah(overview.totalRemaining) }}
        </p>
      </div>

      <div class="bg-neutral-800 p-4 rounded-xl shadow text-center">
        <h2 class="text-md opacity-70">Next Monthly</h2>
        <p class="text-2xl font-bold mt-2 text-neutral-200">
          {{ formatRupiah(overview.totalNextMonthly) }}
        </p>
      </div>
    </div>

    <!-- Section Header + Status Filter + Add Button (matches CategoryManager.vue) -->
    <div class="flex flex-wrap justify-between items-center gap-3 mb-4">
      <div class="flex flex-wrap items-center gap-3">
        <h2 class="text-xl font-semibold">Installment List</h2>
        <div class="flex items-center gap-1.5">
          <button
            v-for="tab in statusTabs"
            :key="tab.value"
            type="button"
            class="px-3 py-1 text-sm rounded font-medium transition-colors cursor-pointer"
            :class="
              statusFilter === tab.value
                ? 'bg-indigo-600 text-white'
                : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700 hover:text-white'
            "
            @click="statusFilter = tab.value"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>

      <button
        type="button"
        class="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded focus:outline-none focus:ring-2 focus:ring-indigo-500 flex items-center gap-2 cursor-pointer"
        @click="openCreate"
      >
        <font-awesome-icon icon="fa-solid fa-plus" />
        Add Installment
      </button>
    </div>

    <!-- Error Banner -->
    <div
      v-if="loadError"
      class="bg-red-500/10 border border-red-500/40 text-red-400 rounded-xl p-4 mb-4 flex flex-wrap justify-between items-center gap-3"
    >
      <p class="text-sm">{{ loadError }}</p>
      <button
        type="button"
        class="px-3 py-1 text-xs bg-red-500/20 hover:bg-red-500/30 rounded text-red-300 cursor-pointer"
        @click="fetchInstallments"
      >
        Retry
      </button>
    </div>

    <!-- Loading -->
    <div
      v-if="isLoading"
      class="bg-neutral-800 rounded-xl p-6 shadow text-center text-neutral-400"
    >
      Loading installments...
    </div>

    <!-- Empty State -->
    <div
      v-else-if="!filteredInstallments.length"
      class="bg-neutral-800 rounded-xl p-6 shadow text-center text-neutral-500"
    >
      No installments yet.
    </div>

    <!-- Installment Cards -->
    <div v-else class="flex flex-col gap-4">
      <div
        v-for="item in filteredInstallments"
        :key="item.id"
        class="bg-neutral-800 rounded-xl p-4 shadow"
      >
        <div
          class="flex flex-wrap justify-between items-start gap-3 border-b border-neutral-700 pb-3"
        >
          <div>
            <div class="flex items-center gap-2 flex-wrap">
              <h3 class="text-lg font-semibold text-white">{{ item.name }}</h3>
              <span
                class="px-2 py-0.5 rounded-full text-xs font-semibold"
                :class="
                  item.metrics.isPaidOff
                    ? 'bg-green-500/20 text-green-400'
                    : 'bg-indigo-500/20 text-indigo-400'
                "
              >
                {{ item.metrics.isPaidOff ? "Paid Off" : "Active" }}
              </span>
              <span v-if="item.due_day" class="text-xs text-neutral-400">
                Due day {{ item.due_day }}
              </span>
              <span
                v-if="item.metrics.estimatedEndMonth"
                class="text-xs text-neutral-400"
              >
                &bull; Est. Paid Off: {{ item.metrics.estimatedEndMonth }}
              </span>
            </div>
            <p v-if="item.description" class="text-sm text-neutral-400 mt-1">
              {{ item.description }}
            </p>
          </div>

          <div class="flex items-center gap-4">
            <button
              type="button"
              class="text-sm text-neutral-300 hover:text-white bg-neutral-700 hover:bg-neutral-600 px-3 py-1 rounded-md flex items-center gap-1.5 cursor-pointer"
              @click="toggleExpand(item.id)"
            >
              <span>Schedule ({{ item.metrics.paidCount }}/{{ item.metrics.totalTerms }})</span>
              <font-awesome-icon
                :icon="
                  expandedIds.has(item.id)
                    ? 'fa-solid fa-chevron-up'
                    : 'fa-solid fa-chevron-down'
                "
              />
            </button>
            <button
              type="button"
              class="text-blue-400 hover:text-blue-300 cursor-pointer"
              title="Edit installment & schedule"
              @click="openEdit(item)"
            >
              <font-awesome-icon icon="fa-solid fa-pen" />
            </button>
            <button
              type="button"
              class="text-red-400 hover:text-red-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              :disabled="deletingId === item.id"
              title="Delete installment"
              @click="removeInstallment(item)"
            >
              <font-awesome-icon icon="fa-solid fa-trash" />
            </button>
          </div>
        </div>

        <!-- Metrics Grid -->
        <div class="grid grid-cols-2 md:grid-cols-5 gap-3 mt-4 text-sm">
          <div>
            <p class="text-xs text-neutral-400">Total Debt</p>
            <p class="font-semibold text-neutral-200 mt-0.5">
              {{ formatRupiah(item.metrics.totalAmount) }}
            </p>
          </div>
          <div>
            <p class="text-xs text-neutral-400">Paid</p>
            <p class="font-semibold text-green-400 mt-0.5">
              {{ formatRupiah(item.metrics.paidAmount) }}
            </p>
          </div>
          <div>
            <p class="text-xs text-neutral-400">Remaining</p>
            <p class="font-semibold text-red-400 mt-0.5">
              {{ formatRupiah(item.metrics.remainingAmount) }}
            </p>
          </div>
          <div>
            <p class="text-xs text-neutral-400">Next Monthly</p>
            <p class="font-semibold text-neutral-200 mt-0.5">
              {{ formatRupiah(item.metrics.nextPaymentAmount) }}
            </p>
          </div>
          <div>
            <p class="text-xs text-neutral-400">Payments Left</p>
            <p class="font-semibold text-neutral-200 mt-0.5">
              {{
                item.metrics.isPaidOff
                  ? "Paid Off"
                  : `${item.metrics.remainingPayments} left`
              }}
            </p>
          </div>
        </div>

        <!-- Progress Bar -->
        <div class="mt-4">
          <div class="flex justify-between text-xs text-neutral-400 mb-1">
            <span>Repayment Progress</span>
            <span>{{ item.metrics.progressPercent }}%</span>
          </div>
          <div class="w-full h-2 bg-neutral-700 rounded-full overflow-hidden">
            <div
              class="h-full rounded-full transition-all duration-300"
              :class="item.metrics.isPaidOff ? 'bg-green-500' : 'bg-indigo-500'"
              :style="{ width: `${item.metrics.progressPercent}%` }"
            />
          </div>
        </div>

        <!-- Expandable Schedule & Payment History Table -->
        <div
          v-if="expandedIds.has(item.id)"
          class="mt-4 pt-4 border-t border-neutral-700"
        >
          <div class="overflow-x-auto">
            <table class="w-full text-left">
              <thead>
                <tr class="text-neutral-400 text-sm border-b border-neutral-700">
                  <th class="p-2">Term</th>
                  <th class="p-2 text-right">Amount</th>
                  <th class="p-2 text-center">Status</th>
                  <th class="p-2">Paid Date</th>
                  <th class="p-2 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="term in sortedTerms(item.terms)"
                  :key="term.id ?? term.term_number"
                  class="border-b border-neutral-700 hover:bg-neutral-700/40"
                >
                  <td class="p-2">
                    <span>Term #{{ term.term_number }}</span>
                    <span
                      v-if="formatTermMonth(item.start_month, term.term_number)"
                      class="text-xs text-neutral-400 ml-1.5"
                    >
                      ({{ formatTermMonth(item.start_month, term.term_number) }})
                    </span>
                  </td>
                  <td class="p-2 text-right">
                    {{ formatRupiah(term.amount) }}
                  </td>
                  <td class="p-2 text-center">
                    <span
                      class="px-2 py-0.5 rounded-full text-xs font-semibold"
                      :class="
                        term.status === 'paid'
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-red-500/20 text-red-400'
                      "
                    >
                      {{ term.status === "paid" ? "Paid" : "Unpaid" }}
                    </span>
                  </td>
                  <td class="p-2 text-neutral-300">
                    {{ term.paid_at ? formatDate(term.paid_at) : "-" }}
                  </td>
                  <td class="p-2 text-center">
                    <button
                      v-if="term.status !== 'paid'"
                      type="button"
                      class="px-3 py-1 text-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded-md inline-flex items-center gap-1.5 cursor-pointer"
                      @click="openPayModal(item, term)"
                    >
                      <font-awesome-icon icon="fa-solid fa-money-check-dollar" />
                      Pay
                    </button>
                    <span
                      v-else
                      class="text-xs text-green-400 inline-flex items-center gap-1"
                    >
                      <font-awesome-icon icon="fa-solid fa-circle-check" />
                      Paid
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Add / Edit Installment & Schedule Modal -->
  <div
    v-if="showFormModal"
    class="fixed inset-0 flex items-center justify-center bg-black/60 z-50 p-4"
  >
    <div
      class="bg-neutral-800 text-white p-6 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-lg"
    >
      <h2 class="text-xl font-semibold mb-3">
        {{ editingItem ? "Edit Installment" : "Add Installment" }}
      </h2>
      <hr class="py-2 opacity-50" />

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div class="flex flex-col gap-1.5 md:col-span-2">
          <label class="text-neutral-400 text-sm font-semibold">Name</label>
          <input
            v-model="formName"
            type="text"
            maxlength="100"
            placeholder="e.g. Laptop Installment, Mortgage"
            class="text-neutral-300 bg-neutral-950 rounded p-2 border border-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-500"
          />
        </div>

        <div class="flex flex-col gap-1.5">
          <label class="text-neutral-400 text-sm font-semibold">Total Debt</label>
          <input
            :value="formTotalDisplay"
            type="text"
            inputmode="numeric"
            placeholder="10.000.000"
            :disabled="Boolean(editingItem)"
            class="text-neutral-300 bg-neutral-950 rounded p-2 border border-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-500 disabled:opacity-50 disabled:cursor-not-allowed"
            @input="onTotalAmountInput"
          />
          <span v-if="editingItem" class="text-xs text-neutral-400">
            Total debt is locked while editing to keep payment history consistent.
          </span>
        </div>

        <div v-if="!editingItem" class="flex flex-col gap-1.5">
          <label class="text-neutral-400 text-sm font-semibold">Initial Tenor (Months)</label>
          <input
            v-model.number="formTenor"
            type="number"
            min="1"
            max="120"
            placeholder="10"
            class="text-neutral-300 bg-neutral-950 rounded p-2 border border-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-500"
            @input="regenerateTermsFromTenor"
          />
        </div>

        <div class="flex flex-col gap-1.5">
          <label class="text-neutral-400 text-sm font-semibold">
            Start Month (Optional)
          </label>
          <input
            v-model="formStartMonth"
            type="month"
            style="color-scheme: dark"
            class="text-neutral-300 bg-neutral-950 rounded p-2 border border-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-500"
          />
        </div>

        <div class="flex flex-col gap-1.5">
          <label class="text-neutral-400 text-sm font-semibold">
            Due Day (Optional, 1–31)
          </label>
          <input
            v-model.number="formDueDay"
            type="number"
            min="1"
            max="31"
            placeholder="e.g. 5"
            class="text-neutral-300 bg-neutral-950 rounded p-2 border border-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-500"
          />
        </div>

        <div class="flex flex-col gap-1.5 md:col-span-2">
          <label class="text-neutral-400 text-sm font-semibold">Description (Optional)</label>
          <input
            v-model="formDescription"
            type="text"
            maxlength="255"
            placeholder="Short note"
            class="text-neutral-300 bg-neutral-950 rounded p-2 border border-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-500"
          />
        </div>
      </div>

      <!-- Dynamic Schedule Editor -->
      <div class="mt-5 pt-4 border-t border-neutral-700">
        <div class="flex flex-wrap justify-between items-center gap-2 mb-3">
          <div>
            <h3 class="text-sm font-semibold text-neutral-200">
              Payment Schedule ({{ formTerms.length }} terms)
            </h3>
            <p class="text-xs text-neutral-400">
              Edit unpaid amounts or add terms. Total of all terms must equal Total Debt.
            </p>
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              class="px-2.5 py-1 text-xs bg-neutral-700 hover:bg-neutral-600 rounded text-white disabled:opacity-50 cursor-pointer"
              :disabled="!hasUnpaidFormTerms"
              @click="handleRebalanceTerms"
            >
              Split Evenly
            </button>
            <button
              type="button"
              class="px-2.5 py-1 text-xs bg-indigo-600 hover:bg-indigo-700 rounded text-white flex items-center gap-1 cursor-pointer"
              @click="addFormTerm"
            >
              <font-awesome-icon icon="fa-solid fa-plus" />
              Add Term
            </button>
          </div>
        </div>

        <!-- Terms List -->
        <div class="max-h-60 overflow-y-auto flex flex-col gap-2 pr-1">
          <div
            v-for="(term, idx) in formTerms"
            :key="term._key"
            class="flex items-center gap-2 bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2"
          >
            <span class="text-xs text-neutral-400 w-36 shrink-0 font-medium">
              Term #{{ idx + 1 }}
              <span v-if="formatTermMonth(formStartMonth, idx + 1)" class="text-neutral-500">
                ({{ formatTermMonth(formStartMonth, idx + 1) }})
              </span>
            </span>

            <input
              :value="formatRupiahInput(term.amount)"
              type="text"
              inputmode="numeric"
              :disabled="term.status === 'paid'"
              placeholder="Amount"
              class="flex-1 text-sm text-neutral-300 bg-neutral-950 rounded px-2.5 py-1.5 border border-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-500 disabled:opacity-50 disabled:cursor-not-allowed"
              @input="(e) => onTermAmountInput(idx, e)"
            />

            <span
              v-if="term.status === 'paid'"
              class="text-xs px-2 py-0.5 rounded-full bg-green-500/20 text-green-400 shrink-0"
            >
              Paid
            </span>
            <button
              v-else
              type="button"
              class="text-neutral-400 hover:text-red-400 p-1 cursor-pointer"
              title="Remove term"
              @click="removeFormTerm(idx)"
            >
              <font-awesome-icon icon="fa-solid fa-xmark" />
            </button>
          </div>
        </div>

        <!-- Real-time Sum Validation Bar -->
        <div
          class="mt-3 p-3 rounded-lg text-sm border"
          :class="
            termsValidation.isValid
              ? 'bg-green-500/10 border-green-500/40 text-green-400'
              : 'bg-red-500/10 border-red-500/40 text-red-400'
          "
        >
          <div class="flex flex-wrap justify-between items-center gap-2">
            <span>
              Schedule Total: <strong>{{ formatRupiah(termsValidation.sum) }}</strong> /
              {{ formatRupiah(formTotalAmount) }}
            </span>
            <span v-if="termsValidation.isValid" class="font-semibold">
              Balanced
            </span>
            <span v-else-if="termsValidation.hasInvalidAmount" class="font-semibold">
              Every term must be greater than 0
            </span>
            <span v-else-if="termsValidation.diff > 0" class="font-semibold">
              Short by {{ formatRupiah(termsValidation.diff) }}
            </span>
            <span v-else-if="termsValidation.diff < 0" class="font-semibold">
              Over by {{ formatRupiah(Math.abs(termsValidation.diff)) }}
            </span>
          </div>
        </div>
      </div>

      <div class="mt-5 flex justify-end gap-2">
        <button
          type="button"
          class="px-4 py-1 bg-neutral-600 hover:bg-neutral-500 rounded-md cursor-pointer"
          @click="closeFormModal"
        >
          Cancel
        </button>
        <button
          type="button"
          :disabled="isSubmitting || !canSubmitForm"
          class="px-4 py-1 bg-indigo-500 hover:bg-indigo-600 rounded-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          @click="saveInstallment"
        >
          {{ isSubmitting ? "Saving..." : "Save" }}
        </button>
      </div>
    </div>
  </div>

  <!-- Pay Term Modal -->
  <div
    v-if="showPayModal && payTargetItem && payTargetTerm"
    class="fixed inset-0 flex items-center justify-center bg-black/60 z-50 p-4"
  >
    <div class="bg-neutral-800 text-white p-6 rounded-2xl w-full max-w-md shadow-lg">
      <h2 class="text-xl font-semibold mb-1">
        Pay Term #{{ payTargetTerm.term_number }}
      </h2>
      <p class="text-sm text-neutral-400 mb-3">{{ payTargetItem.name }}</p>
      <hr class="py-2 opacity-50" />

      <div class="flex flex-col gap-3">
        <div class="flex flex-col gap-1.5">
          <label class="text-neutral-400 text-sm font-semibold">
            Amount (Planned: {{ formatRupiah(payTargetTerm.amount) }})
          </label>
          <input
            :value="payAmountDisplay"
            type="text"
            inputmode="numeric"
            placeholder="Payment amount"
            class="text-neutral-300 bg-neutral-950 rounded p-2 border border-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-500"
            @input="onPayAmountInput"
          />
        </div>

        <div class="flex flex-col gap-1.5">
          <label class="text-neutral-400 text-sm font-semibold">Date</label>
          <input
            v-model="payDate"
            type="date"
            style="color-scheme: dark"
            class="text-neutral-300 bg-neutral-950 rounded p-2 border border-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-500"
          />
        </div>

        <div class="flex flex-col gap-1.5">
          <label class="text-neutral-400 text-sm font-semibold">
            Category (Outcome)
          </label>
          <select
            v-model="payCategoryId"
            class="text-neutral-300 bg-neutral-950 rounded p-2 border border-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-500"
          >
            <option disabled value="">Select Outcome Category</option>
            <option
              v-for="cat in outcomeCategories"
              :key="cat.id"
              :value="cat.id"
            >
              {{ cat.name }}
            </option>
          </select>
        </div>

        <div class="flex flex-col gap-1.5">
          <label class="text-neutral-400 text-sm font-semibold">Description</label>
          <input
            v-model="payDescription"
            type="text"
            maxlength="255"
            class="text-neutral-300 bg-neutral-950 rounded p-2 border border-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-500"
          />
        </div>

        <!-- Real-time Adjustment Preview -->
        <div
          v-if="payPreview"
          class="p-3 rounded-lg text-xs border"
          :class="
            !payPreview.valid
              ? 'bg-red-500/10 border-red-500/40 text-red-400'
              : payPreview.mode === 'exact'
              ? 'bg-green-500/10 border-green-500/40 text-green-400'
              : 'bg-indigo-500/10 border-indigo-500/40 text-indigo-300'
          "
        >
          <p v-if="!payPreview.valid">{{ payPreview.error }}</p>
          <p v-else-if="payPreview.mode === 'exact'">
            Matches planned amount. Remaining after payment:
            <strong>Rp {{ formatRupiah(payPreview.remainingAfter) }}</strong>
            ({{ payPreview.remainingPaymentsAfter }} left).
          </p>
          <p v-else-if="payPreview.mode === 'underpay'">
            Short by <strong>Rp {{ formatRupiah(payPreview.addedTermAmount) }}</strong>.
            The difference will be added automatically as <strong>1 new term</strong> at the end.
            Remaining: <strong>Rp {{ formatRupiah(payPreview.remainingAfter) }}</strong>
            ({{ payPreview.remainingPaymentsAfter }} left).
          </p>
          <p v-else>
            Over by <strong>Rp {{ formatRupiah(Math.abs(payPreview.diff)) }}</strong>.
            Extra amount will reduce the last unpaid term(s).
            Remaining: <strong>Rp {{ formatRupiah(payPreview.remainingAfter) }}</strong>
            ({{ payPreview.remainingPaymentsAfter }} left).
          </p>
        </div>
      </div>

      <div class="mt-5 flex justify-end gap-2">
        <button
          type="button"
          class="px-4 py-1 bg-neutral-600 hover:bg-neutral-500 rounded-md cursor-pointer"
          @click="closePayModal"
        >
          Cancel
        </button>
        <button
          type="button"
          :disabled="isPaying || !canSubmitPay"
          class="px-4 py-1 bg-indigo-500 hover:bg-indigo-600 rounded-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          @click="submitPayment"
        >
          {{ isPaying ? "Processing..." : "Confirm Payment" }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import api, { getErrorMessage } from "../services/api";
import {
  isMockInstallmentsEnabled,
  getInstallments,
  createInstallment,
  updateInstallment,
  deleteInstallment,
  payInstallmentTerm,
  resetMockInstallments,
} from "../services/installmentsService";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import {
  parseRupiahInput,
  formatRupiah,
  formatRupiahInput,
  formatTermMonth,
  generateEqualTerms,
  rebalanceUnpaidTerms,
  validateTermsTotal,
  calculateInstallmentMetrics,
  calculateInstallmentsOverview,
  previewPaymentAdjustment,
} from "../utils/installmentCalculations";

const installments = ref([]);
const categories = ref([]);
const isMockMode = isMockInstallmentsEnabled();
const isLoading = ref(false);
const loadError = ref("");
const statusFilter = ref("all");
const expandedIds = ref(new Set());
const deletingId = ref(null);

const statusTabs = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "paid_off", label: "Paid Off" },
];

// Form modal state
const showFormModal = ref(false);
const editingItem = ref(null);
const isSubmitting = ref(false);
const formName = ref("");
const formTotalAmount = ref(0);
const formTotalDisplay = ref("");
const formTenor = ref(1);
const formStartMonth = ref("");
const formDueDay = ref("");
const formDescription = ref("");
const formTerms = ref([]);
let termKeyCounter = 0;

// Pay modal state
const showPayModal = ref(false);
const payTargetItem = ref(null);
const payTargetTerm = ref(null);
const payAmount = ref(0);
const payAmountDisplay = ref("");
const payDate = ref("");
const payCategoryId = ref("");
const payDescription = ref("");
const isPaying = ref(false);

const enrichedInstallments = computed(() =>
  installments.value.map((item) => ({
    ...item,
    metrics: calculateInstallmentMetrics(item),
  }))
);

const filteredInstallments = computed(() => {
  if (statusFilter.value === "all") return enrichedInstallments.value;
  return enrichedInstallments.value.filter(
    (item) => item.metrics.status === statusFilter.value
  );
});

const overview = computed(() =>
  calculateInstallmentsOverview(installments.value)
);

const FALLBACK_OUTCOME_CATEGORIES = [
  { id: 1, name: "Installment", type: "outcome" },
  { id: 2, name: "Bills", type: "outcome" },
  { id: 3, name: "Other", type: "outcome" },
];

const outcomeCategories = computed(() => {
  const realOutcome = categories.value.filter((c) => c.type === "outcome");
  if (realOutcome.length) return realOutcome;
  return isMockMode ? FALLBACK_OUTCOME_CATEGORIES : [];
});

const termsValidation = computed(() =>
  validateTermsTotal(formTotalAmount.value, formTerms.value)
);

const hasUnpaidFormTerms = computed(() =>
  formTerms.value.some((t) => t.status !== "paid")
);

const canSubmitForm = computed(() => {
  const nameValid = formName.value.trim().length > 0;
  const dueValid =
    formDueDay.value === "" ||
    formDueDay.value === null ||
    (Number(formDueDay.value) >= 1 && Number(formDueDay.value) <= 31);
  return nameValid && dueValid && termsValidation.value.isValid;
});

const payPreview = computed(() => {
  if (!payTargetItem.value || !payTargetTerm.value) return null;
  return previewPaymentAdjustment(
    payTargetItem.value.terms,
    payTargetTerm.value.id ?? payTargetTerm.value.term_number,
    payAmount.value
  );
});

const canSubmitPay = computed(
  () =>
    Boolean(payPreview.value?.valid) &&
    Boolean(payDate.value) &&
    Boolean(payCategoryId.value)
);

function nextTermKey() {
  termKeyCounter += 1;
  return `term-${termKeyCounter}`;
}

function sortedTerms(terms) {
  return [...(terms || [])].sort(
    (a, b) => (a.term_number ?? 0) - (b.term_number ?? 0)
  );
}

function toggleExpand(id) {
  const next = new Set(expandedIds.value);
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  expandedIds.value = next;
}

function formatDate(dateString) {
  if (!dateString) return "-";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getCurrentMonthIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

async function fetchInstallments() {
  isLoading.value = true;
  loadError.value = "";
  try {
    installments.value = await getInstallments();
  } catch (err) {
    console.error("Failed to fetch installments:", err);
    loadError.value = getErrorMessage(
      err,
      "Failed to load installments. Make sure BE endpoint /installments is available."
    );
  } finally {
    isLoading.value = false;
  }
}

async function handleResetDemo() {
  const confirmed = confirm("Reset demo installments back to default sample data?");
  if (!confirmed) return;
  installments.value = resetMockInstallments();
}

async function fetchCategories() {
  try {
    const res = await api.get("/categories");
    categories.value = Array.isArray(res.data) ? res.data : [];
  } catch (err) {
    console.error("Failed to fetch categories:", err);
  }
}

// Form modal handlers
function openCreate() {
  editingItem.value = null;
  formName.value = "";
  formTotalAmount.value = 0;
  formTotalDisplay.value = "";
  formTenor.value = 1;
  formStartMonth.value = getCurrentMonthIso();
  formDueDay.value = "";
  formDescription.value = "";
  formTerms.value = [];
  showFormModal.value = true;
}

function openEdit(item) {
  editingItem.value = item;
  formName.value = item.name;
  formTotalAmount.value = Number(item.total_amount) || 0;
  formTotalDisplay.value = formatRupiahInput(formTotalAmount.value);
  formStartMonth.value = item.start_month ?? "";
  formDueDay.value = item.due_day ?? "";
  formDescription.value = item.description ?? "";
  formTerms.value = sortedTerms(item.terms).map((t) => ({
    ...t,
    _key: nextTermKey(),
  }));
  showFormModal.value = true;
}

function closeFormModal() {
  showFormModal.value = false;
  editingItem.value = null;
}

function onTotalAmountInput(e) {
  const amount = parseRupiahInput(e.target.value);
  formTotalAmount.value = amount;
  formTotalDisplay.value = formatRupiahInput(amount);
  regenerateTermsFromTenor();
}

function regenerateTermsFromTenor() {
  if (editingItem.value) return;
  const count = Math.min(120, Math.max(0, Math.floor(Number(formTenor.value) || 0)));
  if (formTotalAmount.value > 0 && count > 0) {
    formTerms.value = generateEqualTerms(formTotalAmount.value, count).map(
      (t) => ({ ...t, _key: nextTermKey() })
    );
  } else {
    formTerms.value = [];
  }
}

function onTermAmountInput(idx, e) {
  const amount = parseRupiahInput(e.target.value);
  formTerms.value[idx].amount = amount;
}

function addFormTerm() {
  const defaultAmount =
    termsValidation.value.diff > 0 ? termsValidation.value.diff : 0;
  formTerms.value.push({
    _key: nextTermKey(),
    term_number: formTerms.value.length + 1,
    amount: defaultAmount,
    status: "unpaid",
  });
}

function removeFormTerm(idx) {
  if (formTerms.value[idx]?.status === "paid") return;
  formTerms.value.splice(idx, 1);
}

function handleRebalanceTerms() {
  const rebalanced = rebalanceUnpaidTerms(
    formTotalAmount.value,
    formTerms.value
  );
  formTerms.value = rebalanced.map((t) => ({
    ...t,
    _key: t._key || nextTermKey(),
  }));
}

async function saveInstallment() {
  if (!canSubmitForm.value || isSubmitting.value) return;
  isSubmitting.value = true;

  const dueDayValue =
    formDueDay.value === "" || formDueDay.value === null
      ? null
      : Number(formDueDay.value);

  try {
    if (editingItem.value) {
      const unpaidTerms = formTerms.value
        .filter((t) => t.status !== "paid")
        .map((t) => ({ amount: Number(t.amount) }));

      await updateInstallment(editingItem.value.id, {
        name: formName.value.trim(),
        start_month: formStartMonth.value || null,
        due_day: dueDayValue,
        description: formDescription.value.trim(),
        unpaid_terms: unpaidTerms,
      });
    } else {
      const termsPayload = formTerms.value.map((t, idx) => ({
        term_number: idx + 1,
        amount: Number(t.amount),
      }));

      await createInstallment({
        name: formName.value.trim(),
        total_amount: formTotalAmount.value,
        start_month: formStartMonth.value || null,
        due_day: dueDayValue,
        description: formDescription.value.trim(),
        terms: termsPayload,
      });
    }

    closeFormModal();
    await fetchInstallments();
  } catch (err) {
    console.error("Failed to save installment:", err);
    alert(getErrorMessage(err, "Failed to save installment"));
  } finally {
    isSubmitting.value = false;
  }
}

async function removeInstallment(item) {
  if (deletingId.value) return;
  const confirmed = confirm(
    `Delete installment "${item.name}"?\n\nRecorded transactions in All Transactions will not be deleted.`
  );
  if (!confirmed) return;

  deletingId.value = item.id;
  try {
    await deleteInstallment(item.id);
    await fetchInstallments();
  } catch (err) {
    console.error("Failed to delete installment:", err);
    alert(getErrorMessage(err, "Failed to delete installment"));
  } finally {
    deletingId.value = null;
  }
}

// Pay modal handlers
function openPayModal(item, term) {
  payTargetItem.value = item;
  payTargetTerm.value = term;
  payAmount.value = Number(term.amount) || 0;
  payAmountDisplay.value = formatRupiahInput(payAmount.value);
  payDate.value = getTodayIso();
  payCategoryId.value = outcomeCategories.value[0]?.id ?? "";
  payDescription.value = `Installment ${item.name} - Term #${term.term_number}`;
  showPayModal.value = true;
}

function closePayModal() {
  showPayModal.value = false;
  payTargetItem.value = null;
  payTargetTerm.value = null;
}

function onPayAmountInput(e) {
  const amount = parseRupiahInput(e.target.value);
  payAmount.value = amount;
  payAmountDisplay.value = formatRupiahInput(amount);
}

async function submitPayment() {
  if (!canSubmitPay.value || isPaying.value) return;
  isPaying.value = true;

  try {
    await payInstallmentTerm(payTargetItem.value.id, payTargetTerm.value.id, {
      amount: payAmount.value,
      date: payDate.value,
      category_id: Number(payCategoryId.value),
      description: payDescription.value.trim(),
    });
    closePayModal();
    await fetchInstallments();
  } catch (err) {
    console.error("Failed to pay installment term:", err);
    alert(getErrorMessage(err, "Failed to process installment payment"));
  } finally {
    isPaying.value = false;
  }
}

onMounted(() => {
  fetchInstallments();
  fetchCategories();
});
</script>
