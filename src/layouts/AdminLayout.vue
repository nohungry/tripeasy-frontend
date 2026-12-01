<template>
  <div class="admin-layout">
    <aside class="admin-sidebar">
      <h1 class="admin-brand">TripEasy 後台</h1>
      <nav>
        <ul>
          <li v-for="item in visibleMenu" :key="item.key">
            <router-link :to="{ name: item.route }" :data-testid="`admin-menu-${item.key}`">{{
              item.label
            }}</router-link>
          </li>
        </ul>
      </nav>
    </aside>

    <div class="admin-main">
      <header class="admin-topbar">
        <router-link to="/" class="admin-back">回前台</router-link>
        <span class="admin-user">{{ userStore.userName }}</span>
        <span class="admin-role" data-testid="admin-current-role">{{ roleLabel }}</span>
        <a href="#" class="admin-logout" @click.prevent="logout">登出</a>
      </header>
      <main class="admin-content">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { userStore } from '@/stores/userStore.js';
import { ADMIN_MENU, ROLE_LABELS } from '@/utils/adminMenu.js';

const router = useRouter();

const visibleMenu = computed(() =>
  ADMIN_MENU.filter((item) => !item.permission || userStore.can(item.permission))
);
const roleLabel = computed(() => ROLE_LABELS[userStore.role] || '');

function logout() {
  userStore.logout();
  router.push('/');
}
</script>

<style scoped>
.admin-layout {
  display: flex;
  min-height: 100vh;
  background: #f7f7f7;
}
.admin-sidebar {
  width: 13rem;
  padding: 1.5rem 1rem;
  background: #333;
  color: #fff;
}
.admin-brand {
  margin-bottom: 1.5rem;
  font-size: 1.1rem;
}
.admin-sidebar ul {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0;
  list-style: none;
}
.admin-sidebar a {
  display: block;
  padding: 0.6rem 0.8rem;
  color: #fff;
  border-radius: 6px;
  text-decoration: none;
}
.admin-sidebar a.router-link-active {
  background: #eec753;
  color: #333;
}
.admin-main {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.admin-topbar {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 1rem;
  padding: 0.8rem 1.5rem;
  background: #fff;
  border-bottom: 1px solid #e5e5e5;
}
.admin-back {
  margin-right: auto;
  color: #5b5b5b;
}
.admin-role {
  padding: 0.15rem 0.6rem;
  border-radius: 100px;
  background: #edf6f3;
  color: #5b5b5b;
}
.admin-logout {
  color: #5b5b5b;
}
.admin-content {
  flex: 1;
  padding: 1.5rem;
}
</style>
