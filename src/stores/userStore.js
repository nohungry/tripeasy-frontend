// src/stores/userStore.js
import { reactive } from 'vue';

export const userStore = reactive({
  isLoggedIn: !!localStorage.getItem('authToken'),
  userName: localStorage.getItem('userName') || '阿蘇',//原本是'使用者'
  userPicture:
    localStorage.getItem('userPicture') ||
    new URL('@/assets/img/default_people.png', import.meta.url).href,
  levelName: localStorage.getItem('levelName') || '初心旅人',
  // 角色與權限只放記憶體（不寫 localStorage），由 login/status 或登入回應填入
  userId: null,
  role: null,
  permissions: [],
  statusLoaded: false,
  // 預取 login/status 回 401（token 無效或過期）；不寫 localStorage，logout 清掉
  statusUnauthorized: false,

  get isStaff() {
    return this.permissions.length > 0;
  },

  can(perm) {
    return this.permissions.includes(perm);
  },

  setStatus(user) {
    this.userId = user?.id ?? null;
    this.role = user?.role ?? null;
    this.permissions = Array.isArray(user?.permissions) ? user.permissions : [];
    this.statusLoaded = true;
    this.statusUnauthorized = false;
  },

  login(user) {
    localStorage.setItem('authToken', user.token);
    localStorage.setItem('userName', user.name);
    localStorage.setItem(
      'userPicture',
      user.avatar_url || new URL('@/assets/img/default_people.png', import.meta.url).href
    );
    localStorage.setItem('levelName', user.level);

    this.isLoggedIn = true;
    this.userName = user.name;
    this.userPicture =
      user.avatar_url || new URL('@/assets/img/default_people.png', import.meta.url).href;
    this.levelName = user.level;
  },

  status(user) {
    localStorage.setItem('userName', user.data.user.name);

    this.userName = user.data.user.name;
  },

  logout() {
    localStorage.clear();
    this.isLoggedIn = false;
    this.userName = '使用者';
    this.userPicture = new URL('@/assets/img/default_people.png', import.meta.url).href;
    this.levelName = '初心旅人';
    this.userId = null;
    this.role = null;
    this.permissions = [];
    this.statusLoaded = false;
    this.statusUnauthorized = false;
  },
});
