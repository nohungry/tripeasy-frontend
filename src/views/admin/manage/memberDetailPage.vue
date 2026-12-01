<template>
  <div class="admin-member-detail">
    <router-link :to="{ name: 'adminMembers' }">&larr; 回會員列表</router-link>
    <h2>會員詳情</h2>

    <p v-if="notFound" class="empty">查無此會員</p>
    <p v-else-if="loadFailed" class="empty">會員資料載入失敗，請稍後再試</p>
    <dl v-else-if="member" class="info">
      <dt>姓名</dt>
      <dd>{{ member['名稱'] }}</dd>
      <dt>Email</dt>
      <dd>{{ member['信箱'] }}</dd>
      <dt>旅遊等級</dt>
      <dd>{{ member['旅遊等級名稱'] || '-' }}</dd>
      <dt>旅遊積分</dt>
      <dd>{{ member['使用者旅遊積分'] ?? 0 }}</dd>
      <dt>角色</dt>
      <dd>
        <span v-if="!canEditRole" data-testid="admin-member-role">{{ roleLabel }}</span>
        <template v-else>
          <select v-model="selectedRole" data-testid="admin-member-role-select">
            <option v-for="r in ASSIGNABLE_ROLES" :key="r" :value="r">{{ MEMBER_ROLE_LABELS[r] }}</option>
          </select>
          <button type="button" :disabled="saving" @click="saveRole">儲存角色</button>
        </template>
      </dd>
    </dl>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import Swal from 'sweetalert2';
import { get_admin_member, patch_member_roles } from '@/utils/api.js';
import { userStore } from '@/stores/userStore.js';
import { ASSIGNABLE_ROLES, MEMBER_ROLE_LABELS } from '@/utils/adminMenu.js';

const route = useRoute();
const member = ref(null);
const notFound = ref(false);
const loadFailed = ref(false);
const selectedRole = ref('');
const saving = ref(false);
let requestSeq = 0;

const userId = computed(() => String(route.params.user_id));
const roleLabel = computed(() => MEMBER_ROLE_LABELS[member.value?.['角色']] || member.value?.['角色'] || '');
// 只有 role:write 且不是操作者本人才能改（後端也會擋；這裡不顯示就不會誤按）
const canEditRole = computed(
  () => userStore.can('role:write') && userStore.userId !== null && userStore.userId !== userId.value
);

async function load() {
  const seq = ++requestSeq;
  member.value = null;
  notFound.value = false;
  loadFailed.value = false;
  try {
    const row = await get_admin_member(userId.value);
    if (seq !== requestSeq) return;
    if (!row) {
      notFound.value = true;
      return;
    }
    member.value = row;
    selectedRole.value = row['角色'];
  } catch (error) {
    if (seq !== requestSeq || error?.sessionExpired) return;
    const status = error.response?.status;
    if (status === 400 || status === 404) notFound.value = true;
    else loadFailed.value = true;
  }
}

async function saveRole() {
  saving.value = true;
  try {
    await patch_member_roles([userId.value], selectedRole.value);
    member.value = { ...member.value, 角色: selectedRole.value };
    Swal.fire({
      icon: 'success',
      title: '角色已更新',
      scrollbarPadding: false,
      timer: 1500,
      showConfirmButton: false,
    });
  } catch {
    // 錯誤提示已由 api.js 處理；還原下拉以免畫面與實際角色不一致
    selectedRole.value = member.value['角色'];
  } finally {
    saving.value = false;
  }
}

watch(userId, load, { immediate: true });
</script>

<style scoped>
.info {
  display: grid;
  grid-template-columns: 8rem 1fr;
  gap: 0.6rem 1rem;
  margin-top: 1rem;
  padding: 1.5rem;
  background: #fff;
}
.info dt {
  color: #939393;
}
.info select {
  margin-right: 0.6rem;
}
.empty {
  padding: 1rem;
  color: #939393;
}
</style>
