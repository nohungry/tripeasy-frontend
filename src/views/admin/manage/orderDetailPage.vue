<template>
  <div class="admin-order-detail-page">
    <router-link :to="{ name: 'adminOrders' }">&larr; 回訂單列表</router-link>
    <h2>訂單詳情</h2>

    <p v-if="notFound" class="empty">查無此訂單</p>
    <p v-else-if="loadFailed" class="empty">訂單資料載入失敗，請稍後再試</p>
    <div v-else-if="order" class="detail" data-testid="admin-order-detail">
      <dl class="info">
        <dt>訂單編號</dt>
        <dd>{{ order.order_id }}</dd>
        <dt>狀態</dt>
        <dd data-testid="admin-order-status">{{ statusText(order) }}</dd>
        <dt>建立時間</dt>
        <dd>{{ formatTime(order.created_at) }}</dd>
        <dt>會員</dt>
        <dd>
          <router-link :to="{ name: 'adminMemberDetail', params: { user_id: order.member.user_id } }">{{
            order.member.name
          }}</router-link>
          <small>（{{ order.member.email }}）</small>
        </dd>
        <dt>收件資料</dt>
        <dd>地址：{{ order.shipping.address || '—' }}&emsp;電話：{{ order.shipping.phone || '—' }}</dd>
      </dl>

      <h3>品項</h3>
      <p v-if="order.items.length === 0" class="empty">沒有品項</p>
      <ul v-else>
        <li v-for="item in order.items" :key="item.order_item_id">
          {{ item.title }} × {{ item.quantity }}&emsp;NT${{ formatMoney(item.total_price) }}
        </li>
      </ul>

      <h3>金額</h3>
      <dl class="info">
        <dt>原價小計</dt>
        <dd>NT${{ formatMoney(order.money.total_price) }}</dd>
        <dt>優惠後小計</dt>
        <dd>NT${{ formatMoney(order.money.promo_subtotal) }}</dd>
        <dt>折扣</dt>
        <dd data-testid="admin-order-discount">
          <template v-if="order.money.discount_type !== 'none'">
            {{ DISCOUNT_LABELS[order.money.discount_type] ?? order.money.discount_type }}&emsp;-NT${{
              formatMoney(order.money.discount_amount)
            }}
          </template>
          <template v-else>無</template>
        </dd>
        <dt>優惠券</dt>
        <dd data-testid="admin-order-coupon">
          {{ order.discount.coupon ? order.discount.coupon.code : '—' }}
        </dd>
        <dt>使用點數</dt>
        <dd>{{ order.discount.used_point }}</dd>
        <dt>應付金額</dt>
        <dd>NT${{ formatMoney(order.money.payable) }}</dd>
      </dl>

      <h3>付款紀錄</h3>
      <p v-if="order.payments.length === 0" class="empty">尚無付款紀錄</p>
      <ul v-else>
        <li v-for="p in order.payments" :key="p.payment_id">
          {{ formatTime(p.created_at) }}&emsp;{{ p.payment_method }}&emsp;{{ p.result }}
        </li>
      </ul>

      <h3>點數紀錄</h3>
      <p v-if="order.point_records.length === 0" class="empty">沒有點數紀錄</p>
      <ul v-else>
        <li v-for="r in order.point_records" :key="r.point_id">
          {{ formatTime(r.created_at) }}&emsp;{{ r.type }}&emsp;{{ r.point }}
        </li>
      </ul>

      <div class="actions">
        <button v-if="canRefund" type="button" :disabled="busy" @click="refund">退款</button>
        <button v-if="canCancel" type="button" :disabled="busy" @click="cancel">取消訂單</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import Swal from 'sweetalert2';
import { get_admin_order, post_admin_cancel, post_admin_refund } from '@/utils/api.js';
import { userStore } from '@/stores/userStore.js';
import { formatMoney, formatTime, statusText } from '@/utils/adminOrder.js';

const DISCOUNT_LABELS = { coupon: '優惠券', point: '點數折抵' };

const route = useRoute();
const order = ref(null);
const notFound = ref(false);
const loadFailed = ref(false);
const busy = ref(false);
let requestSeq = 0;

const orderId = computed(() => String(route.params.order_id));
const canRefund = computed(
  () => order.value.payment_status === 1 && userStore.can('order:refund')
);
const canCancel = computed(
  () =>
    [-1, 0].includes(order.value.payment_status) &&
    !order.value.is_overdue &&
    !order.value.payment_in_progress &&
    userStore.can('order:cancel')
);

async function load() {
  const seq = ++requestSeq;
  notFound.value = false;
  loadFailed.value = false;
  try {
    const row = await get_admin_order(orderId.value);
    if (seq !== requestSeq) return;
    order.value = row;
  } catch (error) {
    if (seq !== requestSeq || error?.sessionExpired) return;
    order.value = null;
    const status = error.response?.status;
    if (status === 400 || status === 404) notFound.value = true;
    else loadFailed.value = true;
  }
}

async function confirmThen(title, text, action) {
  const answer = await Swal.fire({
    icon: 'warning',
    title,
    text,
    showCancelButton: true,
    confirmButtonText: '確定',
    cancelButtonText: '返回',
    scrollbarPadding: false,
  });
  if (!answer.isConfirmed) return;
  busy.value = true;
  try {
    await action(orderId.value);
  } catch (error) {
    // 錯誤提示已由 api.js 處理；409（含已逾時：後端已把狀態寫成 4）代表畫面過期，重新載入
    if (error?.sessionExpired || error.response?.status !== 409) {
      busy.value = false;
      return;
    }
  }
  try {
    await load();
  } finally {
    busy.value = false;
  }
}

function refund() {
  return confirmThen('確定要退款嗎？', '退款後會歸還點數與優惠券、收回回饋點數', post_admin_refund);
}

function cancel() {
  return confirmThen('確定要取消這筆訂單嗎？', '只能取消待付款的訂單', post_admin_cancel);
}

// 換訂單時先清掉舊內容，避免新訂單載入前顯示舊訂單（比照 memberDetailPage）
watch(
  orderId,
  () => {
    order.value = null;
    load();
  },
  { immediate: true }
);
</script>

<style scoped>
.info {
  display: grid;
  grid-template-columns: 8rem 1fr;
  gap: 0.6rem 1rem;
  margin: 1rem 0;
  padding: 1.5rem;
  background: #fff;
}
.info dt {
  color: #939393;
}
.detail h3 {
  margin-top: 1.5rem;
}
.actions {
  display: flex;
  gap: 0.8rem;
  margin-top: 1.5rem;
}
.empty {
  padding: 0.5rem 0;
  color: #939393;
}
</style>
