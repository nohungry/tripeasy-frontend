<template>
  <div class="dashboard">
    <h2>儀表板</h2>
    <p>
      目前角色：<strong>{{ roleLabel }}</strong>
    </p>
    <div class="dashboard-cards">
      <router-link
        v-for="item in visibleMenu"
        :key="item.key"
        class="dashboard-card"
        :to="{ name: item.route }"
      >
        {{ item.label }}
      </router-link>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { userStore } from '@/stores/userStore.js';
import { ADMIN_MENU, ROLE_LABELS } from '@/utils/adminMenu.js';

// 入口卡片不含儀表板自己
const visibleMenu = computed(() =>
  ADMIN_MENU.filter((item) => item.permission && userStore.can(item.permission))
);
const roleLabel = computed(() => ROLE_LABELS[userStore.role] || '');
</script>

<style scoped>
.dashboard-cards {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  margin-top: 1rem;
}
.dashboard-card {
  min-width: 10rem;
  padding: 1.5rem;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  color: #333;
  text-align: center;
  text-decoration: none;
}
</style>
