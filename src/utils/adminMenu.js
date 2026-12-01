// 後台選單與角色中文名稱（路由名稱見 P6a 共用約定）
export const ROLE_LABELS = {
  admin: '超級管理員',
  product_manager: '商品管理員',
  marketing: '行銷',
  support: '客服',
};

// permission 為 null 代表所有工作人員都看得到
export const ADMIN_MENU = [
  { key: 'dashboard', label: '儀表板', route: 'dashboard', permission: null },
  { key: 'products', label: '商品管理', route: 'adminProducts', permission: 'product:read' },
  { key: 'orders', label: '訂單管理', route: 'adminOrders', permission: 'order:read' },
  { key: 'members', label: '會員管理', route: 'adminMembers', permission: 'member:read' },
];

// 會員管理頁的角色中文名稱（含一般會員；ROLE_LABELS 只給工作人員標籤用）
export const MEMBER_ROLE_LABELS = { ...ROLE_LABELS, User: '一般會員' };

// 可指派的角色（順序即下拉順序）
export const ASSIGNABLE_ROLES = ['admin', 'product_manager', 'marketing', 'support', 'User'];
