<template>
  <div class="p-4 rounded-xl">
    <!-- Overview Summary Cards (matches DESIGN.md / Dashboard.vue) -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
      <div class="relative bg-neutral-800 p-4 rounded-xl shadow text-center">
        <div class="absolute right-4 top-4 p-2 rounded-full">
          <font-awesome-icon
            class="text-green-600"
            icon="fa-solid fa-money-bill"
          />
        </div>
        <h2 class="text-md opacity-70">Total Assets Value</h2>
        <p class="text-2xl font-bold mt-2 text-neutral-200">
          {{ formatRupiah(totalAssetsValue) }}
        </p>
      </div>

      <div class="bg-neutral-800 p-4 rounded-xl shadow text-center">
        <h2 class="text-md opacity-70">Total Items</h2>
        <p class="text-2xl font-bold mt-2 text-neutral-200">
          {{ assets.length }}
        </p>
      </div>
    </div>

    <!-- Section Header (matches CategoryManager.vue) -->
    <div class="flex justify-between items-center mb-4">
      <h2 class="text-xl font-semibold">Asset List</h2>

      <button
        type="button"
        class="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded focus:outline-none focus:ring-2 focus:ring-indigo-500 flex items-center gap-2 cursor-pointer"
        @click="openCreate"
      >
        <font-awesome-icon icon="fa-solid fa-plus" />
        Add Asset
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
        @click="fetchAssets"
      >
        Retry
      </button>
    </div>

    <!-- Asset Table Card -->
    <div class="bg-neutral-800 rounded-xl p-4 shadow">
      <div v-if="isLoading" class="text-neutral-400 text-center py-4">
        Loading assets...
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left">
          <thead>
            <tr class="text-neutral-400 text-sm border-b border-neutral-700">
              <th class="p-2">Name</th>
              <th class="p-2 text-right">Nominal</th>
              <th class="p-2 text-center w-32">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="item in assets"
              :key="item.id"
              class="border-b border-neutral-700 hover:bg-neutral-700/40"
            >
              <td class="p-2">{{ item.name }}</td>
              <td class="p-2 text-right font-medium text-neutral-200">
                {{ formatRupiah(item.nominal) }}
              </td>
              <td class="p-2 text-center">
                <div class="flex justify-center gap-4">
                  <button
                    type="button"
                    class="text-blue-400 hover:text-blue-300 cursor-pointer"
                    title="Edit asset"
                    @click="openEdit(item)"
                  >
                    <font-awesome-icon icon="fa-solid fa-pen" />
                  </button>
                  <button
                    type="button"
                    class="text-red-400 hover:text-red-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    :disabled="deletingId === item.id"
                    title="Delete asset"
                    @click="removeAsset(item)"
                  >
                    <font-awesome-icon icon="fa-solid fa-trash" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <p
          v-if="!assets.length"
          class="text-neutral-500 text-center mt-4"
        >
          No assets yet.
        </p>
      </div>
    </div>
  </div>

  <!-- Add / Edit Asset Modal -->
  <div
    v-if="showModal"
    class="fixed inset-0 flex items-center justify-center bg-black/60 z-50 p-4"
  >
    <div class="bg-neutral-800 text-white p-6 rounded-2xl w-full max-w-md shadow-lg">
      <h2 class="text-xl font-semibold mb-3">
        {{ editingItem ? "Edit Asset" : "Add Asset" }}
      </h2>
      <hr class="py-2 opacity-50" />

      <div class="flex flex-col gap-2">
        <label class="text-neutral-400 text-sm font-semibold">Name</label>
        <input
          v-model="formName"
          type="text"
          maxlength="100"
          required
          placeholder="Asset name"
          class="text-neutral-300 bg-neutral-950 rounded p-2 border border-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-500"
          @keyup.enter="saveAsset"
        />

        <label class="text-neutral-400 text-sm font-semibold mt-2">Nominal</label>
        <input
          :value="formNominalDisplay"
          type="text"
          inputmode="numeric"
          required
          placeholder="0"
          class="text-neutral-300 bg-neutral-950 rounded p-2 border border-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-500"
          @input="onNominalInput"
          @keyup.enter="saveAsset"
        />
      </div>

      <div class="mt-5 flex justify-end gap-2">
        <button
          type="button"
          class="px-4 py-1 bg-neutral-600 hover:bg-neutral-500 rounded-md cursor-pointer"
          @click="closeModal"
        >
          Cancel
        </button>
        <button
          type="button"
          :disabled="isSubmitting || !formName.trim()"
          class="px-4 py-1 bg-indigo-500 hover:bg-indigo-600 rounded-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          @click="saveAsset"
        >
          {{ isSubmitting ? "Saving..." : "Save" }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import api, { getErrorMessage } from "../services/api";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";

const assets = ref([]);
const isLoading = ref(false);
const loadError = ref("");
const deletingId = ref(null);

const showModal = ref(false);
const editingItem = ref(null);
const formName = ref("");
const formNominal = ref(0);
const formNominalDisplay = ref("");
const isSubmitting = ref(false);

const totalAssetsValue = computed(() =>
  assets.value.reduce((acc, item) => acc + (Number(item.nominal) || 0), 0)
);

function formatRupiah(value) {
  const num = Number(value) || 0;
  return num.toLocaleString("id-ID", { minimumFractionDigits: 0 });
}

function parseNominal(raw) {
  const digits = String(raw ?? "").replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}

function onNominalInput(e) {
  const num = parseNominal(e.target.value);
  formNominal.value = num;
  formNominalDisplay.value = num > 0 ? formatRupiah(num) : "";
}

async function fetchAssets() {
  isLoading.value = true;
  loadError.value = "";
  try {
    const res = await api.get("/assets");
    assets.value = Array.isArray(res.data) ? res.data : [];
  } catch (err) {
    console.error("Failed to fetch assets:", err);
    loadError.value = getErrorMessage(
      err,
      "Failed to load assets. Make sure BE endpoint /assets is available."
    );
  } finally {
    isLoading.value = false;
  }
}

function openCreate() {
  editingItem.value = null;
  formName.value = "";
  formNominal.value = 0;
  formNominalDisplay.value = "";
  showModal.value = true;
}

function openEdit(item) {
  editingItem.value = item;
  formName.value = item.name;
  formNominal.value = Number(item.nominal) || 0;
  formNominalDisplay.value =
    formNominal.value > 0 ? formatRupiah(formNominal.value) : "";
  showModal.value = true;
}

function closeModal() {
  showModal.value = false;
  editingItem.value = null;
  formName.value = "";
  formNominal.value = 0;
  formNominalDisplay.value = "";
}

async function saveAsset() {
  const name = formName.value.trim();
  if (!name || isSubmitting.value) return;

  isSubmitting.value = true;
  try {
    const payload = {
      name,
      nominal: formNominal.value,
    };

    if (editingItem.value) {
      await api.put(`/assets/${editingItem.value.id}`, payload);
    } else {
      await api.post("/assets", payload);
    }

    closeModal();
    await fetchAssets();
  } catch (err) {
    console.error("Failed to save asset:", err);
    alert(getErrorMessage(err, "Failed to save asset"));
  } finally {
    isSubmitting.value = false;
  }
}

async function removeAsset(item) {
  if (deletingId.value) return;
  const confirmed = confirm(
    `Delete asset "${item.name}" (Rp ${formatRupiah(item.nominal)})?`
  );
  if (!confirmed) return;

  deletingId.value = item.id;
  try {
    await api.delete(`/assets/${item.id}`);
    await fetchAssets();
  } catch (err) {
    console.error("Failed to delete asset:", err);
    alert(getErrorMessage(err, "Failed to delete asset"));
  } finally {
    deletingId.value = null;
  }
}

onMounted(fetchAssets);
</script>
