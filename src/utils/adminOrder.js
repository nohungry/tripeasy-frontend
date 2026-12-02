// 後台訂單頁共用的顯示輔助

export function formatMoney(value) {
  return Number(value).toLocaleString('en-US');
}

export function formatTime(value) {
  return value ? new Date(value).toLocaleString('zh-TW', { hour12: false }) : '';
}

// 前端不比對時間：只讀後端的 is_overdue（沿用會員中心的作法）
export function statusText(order) {
  return order.is_overdue ? '已逾時' : order.status_label;
}
