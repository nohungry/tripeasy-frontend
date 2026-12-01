<template>
  <div class="admin-members">
    <h2>會員管理</h2>

    <form class="filters" @submit.prevent="onSearch">
      <input v-model="keywordInput" type="text" placeholder="搜尋姓名或 Email" />
      <button type="submit">搜尋</button>
      <select v-model="role" data-testid="admin-member-role-filter" @change="onRoleChange">
        <option value="">全部角色</option>
        <option v-for="r in ASSIGNABLE_ROLES" :key="r" :value="r">{{ MEMBER_ROLE_LABELS[r] }}</option>
      </select>
    </form>

    <table class="member-table">
      <thead>
        <tr>
          <th>姓名</th>
          <th>Email</th>
          <th>角色</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="m in members" :key="m.user_id" data-testid="admin-member-row">
          <td>
            <router-link :to="{ name: 'adminMemberDetail', params: { user_id: m.user_id } }">{{
              m.name
            }}</router-link>
          </td>
          <td>{{ m.email }}</td>
          <td>{{ MEMBER_ROLE_LABELS[m.role] || m.role }}</td>
        </tr>
      </tbody>
    </table>
    <p v-if="loaded && members.length === 0" class="empty">沒有符合條件的會員</p>

    <div class="pager">
      <button type="button" :disabled="page <= 1" @click="goPage(page - 1)">上一頁</button>
      <span>第 {{ page }} / {{ totalPages }} 頁，共 {{ total }} 位</span>
      <button type="button" :disabled="page >= totalPages" @click="goPage(page + 1)">下一頁</button>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { get_admin_members } from '@/utils/api.js';
import { ASSIGNABLE_ROLES, MEMBER_ROLE_LABELS } from '@/utils/adminMenu.js';

const LIMIT = 20;

const keywordInput = ref('');
const keyword = ref('');
const role = ref('');
const page = ref(1);
const members = ref([]);
const total = ref(0);
const loaded = ref(false);
let requestSeq = 0;

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / LIMIT)));

async function load() {
  const seq = ++requestSeq;
  try {
    const res = await get_admin_members({
      keyword: keyword.value,
      role: role.value,
      page: page.value,
      limit: LIMIT,
    });
    if (seq !== requestSeq) return; // 較舊的回應不覆蓋新的
    members.value = res.data;
    total.value = res.total;
    loaded.value = true;
  } catch {
    // 錯誤提示與 401 導頁已由 api.js 處理
  }
}

function onSearch() {
  keyword.value = keywordInput.value.trim();
  page.value = 1;
  load();
}

function onRoleChange() {
  page.value = 1;
  load();
}

function goPage(next) {
  page.value = next;
  load();
}

onMounted(load);
</script>

<style scoped>
.filters {
  display: flex;
  gap: 0.5rem;
  margin: 1rem 0;
}
.filters input {
  min-width: 16rem;
  padding: 0.4rem 0.6rem;
}
.member-table {
  width: 100%;
  border-collapse: collapse;
  background: #fff;
}
.member-table th,
.member-table td {
  padding: 0.6rem 0.8rem;
  border-bottom: 1px solid #eee;
  text-align: left;
}
.empty {
  padding: 1rem;
  color: #939393;
}
.pager {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-top: 1rem;
}
</style>
