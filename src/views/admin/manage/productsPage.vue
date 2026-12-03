<template>
  <div class="admin-products">
    <h2>商品管理</h2>

    <form class="filters" @submit.prevent="onSearch">
      <input v-model="keywordInput" type="text" placeholder="標題或描述關鍵字" />
      <span class="field"
        >上下架狀態
        <select v-model="statusInput" aria-label="上下架狀態">
          <option value="">全部</option>
          <option value="1">上架</option>
          <option value="2">下架</option>
        </select>
      </span>
      <label class="field">建立日期<input v-model="createDateInput" type="date" /></label>
      <button type="submit">搜尋</button>
    </form>

    <div v-if="canWrite" class="actions">
      <router-link :to="{ name: 'adminProductNew' }" class="button-link">新增行程</router-link>
      <button type="button" :disabled="busy || selected.length === 0" @click="setStatus('1')">上架</button>
      <button type="button" :disabled="busy || selected.length === 0" @click="setStatus('2')">下架</button>
      <button type="button" :disabled="busy || selected.length === 0" @click="remove">刪除</button>
    </div>

    <table class="product-table">
      <thead>
        <tr>
          <th v-if="canWrite"></th>
          <th>標題</th>
          <th>狀態</th>
          <th>價錢</th>
          <th>建立日期</th>
          <th v-if="canWrite"></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="p in products" :key="p['旅遊編號']" data-testid="admin-product-row">
          <td v-if="canWrite">
            <input
              v-model="selected"
              type="checkbox"
              :value="p['旅遊編號']"
              :aria-label="`選取 ${p['旅遊名稱']}`"
            />
          </td>
          <td>{{ p['旅遊名稱'] }}</td>
          <td>{{ Number(p['上下架狀態']) === 1 ? '上架' : '下架' }}</td>
          <td>NT${{ formatMoney(p['價錢']) }}</td>
          <td>{{ formatDay(p['建立時間']) }}</td>
          <td v-if="canWrite">
            <router-link :to="{ name: 'adminProductEdit', params: { tour_id: p['旅遊編號'] } }"
              >編輯</router-link
            >
          </td>
        </tr>
      </tbody>
    </table>
    <p v-if="loaded && products.length === 0" class="empty">沒有符合條件的商品</p>

    <div class="pager">
      <button type="button" :disabled="page <= 1" @click="goPage(page - 1)">上一頁</button>
      <span>第 {{ page }} / {{ totalPages }} 頁，共 {{ total }} 筆</span>
      <button type="button" :disabled="page >= totalPages" @click="goPage(page + 1)">下一頁</button>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import Swal from 'sweetalert2';
import {
  delete_admin_products,
  get_admin_products,
  patch_admin_product_status,
} from '@/utils/api.js';
import { userStore } from '@/stores/userStore.js';
import { formatMoney } from '@/utils/adminOrder.js';
import { BLOCK_REASON_LABELS, escapeHtml, formatDay } from '@/utils/adminProduct.js';

const LIMIT = 20;

// 輸入中的值；按「搜尋」才套用（applied），分頁沿用套用後的條件
const keywordInput = ref('');
const statusInput = ref('');
const createDateInput = ref('');
const applied = ref({ status: '', keyword: '', createDate: '' });
const page = ref(1);
const products = ref([]);
const total = ref(0);
const loaded = ref(false);
const selected = ref([]);
const busy = ref(false);
let requestSeq = 0;

const canWrite = computed(() => userStore.can('product:write'));
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / LIMIT)));

// 請求成功後才提交篩選與頁碼；失敗時保留上一次成功的篩選、頁碼與列表
async function load(nextApplied = applied.value, nextPage = page.value) {
  const seq = ++requestSeq;
  try {
    const res = await get_admin_products({ ...nextApplied, page: nextPage, limit: LIMIT });
    if (seq !== requestSeq) return; // 較舊的回應不覆蓋新的
    applied.value = nextApplied;
    page.value = nextPage;
    products.value = res.data;
    total.value = res.total;
    selected.value = [];
    loaded.value = true;
  } catch {
    // 錯誤提示與 401 導頁已由 api.js 處理
  }
}

function onSearch() {
  load(
    { status: statusInput.value, keyword: keywordInput.value.trim(), createDate: createDateInput.value },
    1
  );
}

function goPage(next) {
  load(applied.value, next);
}

async function setStatus(status) {
  if (busy.value || selected.value.length === 0) return;
  busy.value = true;
  try {
    await patch_admin_product_status([...selected.value], status);
    await Swal.fire({
      icon: 'success',
      title: status === '1' ? '上架成功' : '下架成功',
      scrollbarPadding: false,
      timer: 1000,
      showConfirmButton: false,
    });
    await load();
  } catch {
    // 錯誤提示已由 api.js 顯示
  } finally {
    busy.value = false;
  }
}

function blockedHtml(blocked, message) {
  const titles = new Map(products.value.map((p) => [p['旅遊編號'], p['旅遊名稱']]));
  const items = blocked
    .map((b) => {
      const reasons = b.reasons.map((r) => BLOCK_REASON_LABELS[r] ?? r).join('、');
      return `<li>${escapeHtml(titles.get(b.tour_id) ?? b.tour_id)}：${escapeHtml(reasons)}</li>`;
    })
    .join('');
  return `<p>${escapeHtml(message)}</p><ul data-testid="admin-product-blocked" style="text-align:left">${items}</ul>`;
}

async function remove() {
  if (busy.value || selected.value.length === 0) return;
  const answer = await Swal.fire({
    icon: 'warning',
    title: `確定刪除 ${selected.value.length} 個行程？`,
    text: '刪除後無法復原',
    showCancelButton: true,
    confirmButtonText: '確定',
    cancelButtonText: '返回',
    scrollbarPadding: false,
  });
  if (!answer.isConfirmed) return;
  busy.value = true;
  try {
    await delete_admin_products([...selected.value]);
    await Swal.fire({
      icon: 'success',
      title: '刪除成功',
      scrollbarPadding: false,
      timer: 1000,
      showConfirmButton: false,
    });
    await load();
  } catch (error) {
    if (error?.sessionExpired) return;
    if (error.response?.status === 409) {
      // 防禦用的 409 不帶 data，不能假設 blocked 一定存在
      const body = error.response.data ?? {};
      const blocked = body.data?.blocked;
      const message = body.message || '行程已被引用，請改用下架';
      await Swal.fire({
        icon: 'error',
        title: '無法刪除',
        ...(Array.isArray(blocked) && blocked.length > 0
          ? { html: blockedHtml(blocked, message) }
          : { text: message }),
        scrollbarPadding: false,
      });
    }
  } finally {
    busy.value = false;
  }
}

onMounted(() => load());
</script>

<style scoped>
.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
  margin: 1rem 0;
}
.filters > input[type='text'] {
  min-width: 16rem;
  padding: 0.4rem 0.6rem;
}
.field input,
.field select {
  margin-left: 0.4rem;
}
.actions {
  display: flex;
  gap: 0.6rem;
  margin-bottom: 0.8rem;
}
.button-link {
  padding: 0.2rem 0.8rem;
  border: 1px solid #767676;
  border-radius: 3px;
  background: #efefef;
  color: inherit;
  text-decoration: none;
}
.product-table {
  width: 100%;
  border-collapse: collapse;
  background: #fff;
}
.product-table th,
.product-table td {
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
