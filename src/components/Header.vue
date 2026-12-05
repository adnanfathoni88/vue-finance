<template>
  <header v-if="isAuthenticated" class="border-b border-neutral-700">
    <!-- desktop -->
    <nav class="hidden md:flex justify-center items-center gap-2 p-4">
      <RouterLink
        v-for="link in links"
        :key="link.to"
        :to="link.to"
        class="px-3 py-1.5 rounded-md font-semibold transition-colors"
        :class="
          isActive(link.to)
            ? 'bg-indigo-500/20 text-indigo-400'
            : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
        "
      >
        {{ link.label }}
      </RouterLink>

      <button
        class="px-3 py-1.5 rounded-md text-neutral-400 hover:text-red-400 hover:bg-neutral-800 font-semibold flex items-center gap-2 focus:outline-none transition-colors cursor-pointer"
        @click="onLogout"
      >
        Logout
      </button>
    </nav>

    <!-- mobile -->
    <div class="md:hidden flex justify-between items-center p-4">
      <span class="text-sm font-semibold text-indigo-400">
        {{ activeLabel }}
      </span>
      <button
        class="text-neutral-400 hover:text-indigo-400 focus:outline-none"
        @click="isMenuOpen = !isMenuOpen"
      >
        <font-awesome-icon
          :icon="isMenuOpen ? 'fa-solid fa-xmark' : 'fa-solid fa-bars'"
        />
      </button>
    </div>

    <nav
      v-if="isMenuOpen"
      class="md:hidden flex flex-col border-t border-neutral-700"
    >
      <RouterLink
        v-for="link in links"
        :key="link.to"
        :to="link.to"
        class="font-semibold p-4 transition-colors"
        :class="
          isActive(link.to)
            ? 'bg-indigo-500/20 text-indigo-400 border-l-4 border-indigo-400'
            : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
        "
        @click="isMenuOpen = false"
      >
        {{ link.label }}
      </RouterLink>

      <button
        class="text-left text-neutral-400 hover:text-red-400 font-semibold p-4 flex items-center gap-2 focus:outline-none"
        @click="onLogout"
      >
        <font-awesome-icon icon="fa-solid fa-right-from-bracket" />
        Logout
      </button>
    </nav>
  </header>
</template>

<script setup>
import { ref, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuth } from "../composables/useAuth";

const route = useRoute();
const router = useRouter();
const { isAuthenticated, logout } = useAuth();

const links = [
  { to: "/", label: "Dashboard" },
  { to: "/transactions", label: "Transactions" },
  { to: "/all-transactions", label: "All Transactions" },
  { to: "/categories", label: "Categories" },
  { to: "/installments", label: "Installments" },
  { to: "/assets", label: "Assets" },
  { to: "/insights", label: "Insights" },
];

const isMenuOpen = ref(false);

function isActive(path) {
  return route.path === path;
}

const activeLabel = computed(
  () => links.find((l) => l.to === route.path)?.label ?? ""
);

async function onLogout() {
  isMenuOpen.value = false;
  await logout();
  router.replace("/login");
}
</script>
