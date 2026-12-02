<template>
  <div class="admin-orders">
    <h2>訂單管理</h2>

    <form class="filters" @submit.prevent="onSearch">
      <input v-model="keywordInput" type="text" placeholder="訂單編號或會員 Email" />
      <label v-for="opt in STATUS_OPTIONS" :key="opt.key" class="status-option" :title="opt.title">
        <input v-model="statusKeys" type="checkbox" :value="opt.key" />{{ opt.label }}
      </label>
      <label class="date-field">建立日期起<input v-model="dateFromInput" type="date" /></label>
      <label class="date-field">建立日期迄<input v-model="dateToInput" type="date" /></label>
      <button type="submit">搜尋</button>
    </form>

    <table class="order-table">
      <thead>
        <tr>
          <th>訂單編號</th>
          <th>會員</th>
          <th>建立時間</th>
          <th>第一個行程</th>
          <th>應付金額</th>
          <th>狀態</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="o in orders" :key="o.order_id" data-testid="admin-order-row">
          <td>
            <router-link :to="{ name: 'adminOrderDetail', params: { order_id: o.order_id } }">{{
              o.order_id.slice(0, 8)
            }}</router-link>
          </td>
          <td>{{ o.member.name }}<br /><small>{{ o.member.email }}</small></td>
          <td>{{ formatTime(o.created_at) }}</td>
          <td>{{ o.first_item_title === null ? '（行程已移除）' : o.first_item_title }}</td>
          <td>NT${{ formatMoney(o.payable) }}</td>
          <td>{{ statusText(o) }}</td>
        </tr>
      </tbody>
    </table>
    <p v-if="loaded && orders.length === 0" class="empty">沒有符合條件的訂單</p>

    <div class="pager">
      <button type="button" :disabled="page <= 1" @click="goPage(page - 1)">上一頁</button>
      <span>第 {{ page }} / {{ totalPages }} 頁，共 {{ total }} 筆</span>
      <button type="button" :disabled="page >= totalPages" @click="goPage(page + 1)">下一頁</button>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { get_admin_orders } from '@/utils/api.js';
import { formatMoney, formatTime, statusText } from '@/utils/adminOrder.js';

const LIMIT = 20;
// 待付款對應 payment_status -1 與 0（與 status_label 一致）；已逾時是 payment_status = 4（只含已結轉者）
const STATUS_OPTIONS = [
  { key: 'pending', label: '待付款', values: [-1, 0] },
  { key: 'paid', label: '已付款', values: [1] },
  { key: 'cancelled', label: '已取消', values: [2] },
  { key: 'refunded', label: '已退款', values: [3] },
  {
    key: 'expired',
    label: '已逾時（已結轉）',
    title: '只含系統已標為逾時的訂單；尚未結轉的逾時訂單列在待付款',
    values: [4],
  },
];

// 輸入中的值；按「搜尋」才套用（applied），分頁沿用套用後的條件
const keywordInput = ref('');
const statusKeys = ref([]);
const dateFromInput = ref('');
const dateToInput = ref('');
const applied = ref({ statuses: [], keyword: '', dateFrom: '', dateTo: '' });
const page = ref(1);
const orders = ref([]);
const total = ref(0);
const loaded = ref(false);
let requestSeq = 0;

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / LIMIT)));

// 請求成功後才提交篩選與頁碼；失敗時保留上一次成功的篩選、頁碼與列表，畫面與狀態一致
async function load(nextApplied = applied.value, nextPage = page.value) {
  const seq = ++requestSeq;
  try {
    const res = await get_admin_orders({ ...nextApplied, page: nextPage, limit: LIMIT });
    if (seq !== requestSeq) return; // 較舊的回應不覆蓋新的
    applied.value = nextApplied;
    page.value = nextPage;
    orders.value = res.data;
    total.value = res.total;
    loaded.value = true;
  } catch {
    // 錯誤提示與 401 導頁已由 api.js 處理
  }
}

function onSearch() {
  load(
    {
      statuses: STATUS_OPTIONS.filter((o) => statusKeys.value.includes(o.key)).flatMap((o) => o.values),
      keyword: keywordInput.value.trim(),
      dateFrom: dateFromInput.value,
      dateTo: dateToInput.value,
    },
    1
  );
}

function goPage(next) {
  load(applied.value, next);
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
.status-option input {
  margin-right: 0.3rem;
}
.date-field input {
  margin-left: 0.4rem;
}
.order-table {
  width: 100%;
  border-collapse: collapse;
  background: #fff;
}
.order-table th,
.order-table td {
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
