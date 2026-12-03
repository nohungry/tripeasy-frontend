import { createRouter, createWebHashHistory } from 'vue-router';
import * as api from '../utils/api';
import { userStore } from '../stores/userStore';

//版型設置
import HomeLayout from '../layouts/HomeLayout.vue';
import CartLayout from '../layouts/CartLayout.vue';
import AdminLayout from '../layouts/AdminLayout.vue';


const requireAuth = async (to, from, next) => {
  const res = await api.get_user_status();
  if (res.isLoggedIn) {
    userStore.isLoggedIn = true; // 更新 store 狀態
    next();
  } else {
    // 只有後端回 401（token 無效）才清登入狀態；網路錯誤等其他錯誤只導向登入頁
    if (res.unauthorized) userStore.logout();
    next('/admin/login');
  }
};


const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeLayout,
      children: [
        //首頁
        {
          path: '',
          name: 'index',
          component: () => import('../views/HomeView.vue'),
        },

        //行程詳情頁
        {
          path: 'tour/:tour_id',
          name: 'tour',
          component: () => import('../views/front/tourPage.vue'),
          meta: { title: '行程詳情' }
        },

        // 結帳填寫付款資料頁
        {
          path: 'pay',
          name: 'pay',
          component: () => import('../views/front/pay.vue'),
          meta: { title: '填寫付款資料' }
        },
        {
          path: 'pay/result',
          name: 'payResult',
          component: () => import('../views/front/payResult.vue'),
          meta: { title: '付款結果' }
        },

        //購物車頁面
        {
          path: '/cart',
          name: 'cart',
          component: CartLayout,
          children:[
            {
              path: '',
              name: 'cart1',
              component: () => import('../views/front/cart.vue'),
              meta: { title: '購物車' }
            },
          ],

        },
      ],
    },



    //會員功能
    {
      //會員中心(預設顯示會員資料)
      path: '/admin',
      name: 'member',
      component: () => import('../views/admin/memberPage.vue'),
      children: [
        //登入
        {
          path: 'login',
          name: 'login',
          component: () => import('../views/admin/loginPage.vue'),
        },
        //註冊
        {
          path: 'register',
          name: 'register',
          component: () => import('../views/admin/registerPage.vue'),
        },
        //忘記密碼
        {
          path: 'forgotpw',
          name: 'forgotpw',
          component: () => import('../views/admin/forgotpwPage.vue'),
        },
        //個人會員
        {
          path: 'userprofile',
          name: 'userprofile',
          component: () => import('../views/admin/userprofilePage.vue'),
          beforeEnter: requireAuth, //用戶登入才可以進入此頁面
        },
        //會員資料
        {
          path: 'resetpw',
          name: 'resetpw',
          component: () => import('../views/admin/resetpwPage.vue'),
        },
        //收藏
        {
          path: 'collect',
          name: 'collect',
          component: () => import('../views/admin/collectPage.vue'),
          beforeEnter: requireAuth,
        },
        //個人旅遊訂單
        {
          path: 'personalOrder',
          name: 'personalOrder',
          redirect: { name: 'userprofile', query: { tab: 'orders' } },
        },
        //管理者中心(管理者功能)：獨立版面，路由名稱、path、meta 見 P6a 共用約定
        {
          path: 'manage',
          component: AdminLayout,
          children: [
            //後台根路徑：轉到儀表板（守衛在儀表板判斷）
            { path: '', redirect: { name: 'dashboard' } },
            //儀表板（所有工作人員）
            {
              path: 'dashboard',
              name: 'dashboard',
              component: () => import('../views/admin/manage/dashboardPage.vue'),
              meta: { staff: true },
            },
            {
              path: 'products',
              name: 'adminProducts',
              component: () => import('../views/admin/manage/productsPage.vue'),
              meta: { permission: 'product:read' },
            },
            {
              path: 'products/new',
              name: 'adminProductNew',
              component: () => import('../views/admin/manage/productFormPage.vue'),
              meta: { permission: 'product:write' },
            },
            {
              path: 'products/:tour_id/edit',
              name: 'adminProductEdit',
              component: () => import('../views/admin/manage/productFormPage.vue'),
              meta: { permission: 'product:write' },
            },
            {
              path: 'orders',
              name: 'adminOrders',
              component: () => import('../views/admin/manage/ordersPage.vue'),
              meta: { permission: 'order:read' },
            },
            {
              path: 'orders/:order_id',
              name: 'adminOrderDetail',
              component: () => import('../views/admin/manage/orderDetailPage.vue'),
              meta: { permission: 'order:read' },
            },
            {
              path: 'members',
              name: 'adminMembers',
              component: () => import('../views/admin/manage/membersPage.vue'),
              meta: { permission: 'member:read' },
            },
            {
              path: 'members/:user_id',
              name: 'adminMemberDetail',
              component: () => import('../views/admin/manage/memberDetailPage.vue'),
              meta: { permission: 'member:read' },
            },
            //網站管理（只有 admin，不在選單）
            {
              path: 'website',
              name: 'website',
              component: () => import('../views/admin/manage/websiteSetting.vue'),
              meta: { roles: ['admin'] },
            },
            //權限設定改由後台會員頁處理
            {
              path: 'role',
              name: 'role',
              redirect: { name: 'adminMembers' },
            },
            //客服（只有 admin，不在選單）
            {
              path: 'service',
              name: 'service',
              component: () => import('../views/admin/manage/serviceSetting.vue'),
              meta: { roles: ['admin'] },
            },
            //自動化設定
            {
              path: 'automatic',
              redirect: { name: 'userprofile', query: { tab: 'preference' } },
            },
          ],
        },
      ],
    },
    {
      path: '/about',
      name: 'about',
      // route level code-splitting
      // this generates a separate chunk (About.[hash].js) for this route
      // which is lazy-loaded when the route is visited.
      component: () => import('../views/AboutView.vue'),
    },
    //搜索頁面（頂層：searchPage 自帶 Header，不可放在 HomeLayout 底下）
    {
      path: '/search',
      name: 'search',
      component: () => import('../views/front/searchPage.vue'),
    },
    //找不到頁面（放最後）
    {
      path: '/:pathMatch(.*)*',
      component: HomeLayout,
      children: [
        {
          path: '',
          name: 'not-found',
          component: () => import('../views/NotFound.vue'),
          meta: { title: '找不到頁面' },
        },
      ],
    },
  ],
});

router.beforeEach(async (to) => {
  const authPages = ['/admin/login', '/admin/register'];

  if (to.meta.title) {
    document.title = to.meta.title;
  } else {
    document.title = 'TripEasy 旅遊電商';
  }

  // 有 token 且還沒取過角色與權限：先取一次（失敗不登出、不導向，permissions 維持 []）
  let statusRes = null;
  if (!userStore.statusLoaded && localStorage.getItem('authToken')) {
    statusRes = await api.refreshUserStatus();
  }

  if (authPages.includes(to.path) && localStorage.getItem('authToken')) {
    const result = statusRes ?? (await api.get_user_status());

    if (result.isLoggedIn) {
      return userStore.isStaff ? { name: 'dashboard' } : '/admin/userprofile';
    }
  }

  // 後台守衛：只在目標路由（含父層）帶 meta.permission／staff／roles 時生效
  const guards = to.matched.map((r) => r.meta).filter((m) => m.permission || m.staff || m.roles);
  if (guards.length > 0) {
    // token 無效或過期（預取回 401，結果記在 store，不論哪種導覽順序）→ 登出並導登入頁
    if (!localStorage.getItem('authToken') || userStore.statusUnauthorized) {
      if (userStore.statusUnauthorized) userStore.logout();
      return '/admin/login';
    }
    const allowed = guards.every(
      (m) =>
        (!m.permission || userStore.can(m.permission)) &&
        (!m.staff || userStore.isStaff) &&
        (!m.roles || m.roles.includes(userStore.role))
    );
    if (!allowed) return userStore.isStaff ? { name: 'dashboard' } : '/';
  }

  return true;
});

export default router;
