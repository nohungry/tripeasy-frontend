<template>
  <div class="admin-product-form-page">
    <router-link :to="{ name: 'adminProducts' }">&larr; 回商品列表</router-link>
    <h2>{{ isNew ? '新增行程' : '編輯行程' }}</h2>

    <p v-if="notFound" class="empty">查無此行程</p>
    <p v-else-if="loadFailed" class="empty">商品資料載入失敗，請稍後再試</p>
    <form v-else-if="form" data-testid="admin-product-form" novalidate @submit.prevent="submit">
      <section>
        <h3>基本資料</h3>
        <label>商品名稱<input v-model="form.product_name" type="text" /></label>
        <span class="field"
          >大分類
          <select
            v-model="form.product_type"
            aria-label="大分類"
            :disabled="!isNew"
            @change="onTypeChange"
          >
            <option value="tourgroup">旅遊團</option>
            <option value="backpacker">自助旅行</option>
          </select>
        </span>
        <span class="field"
          >小分類
          <select v-model="form.product_item" aria-label="小分類" :disabled="!isNew">
            <option v-for="opt in itemOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
          </select>
        </span>
        <span v-if="isNew" class="field"
          >上下架狀態
          <select v-model="form.product_status" aria-label="上下架狀態">
            <option value="1">上架</option>
            <option value="2">下架</option>
          </select>
        </span>
        <label>標語<input v-model="form.product_slogan" type="text" /></label>
        <label>價格<input v-model="form.product_price" type="number" /></label>
        <label>天數<input v-model="form.product_days" type="number" /></label>
        <label>國家<input v-model="form.product_country" type="text" /></label>
        <label>地區<input v-model="form.product_region" type="text" /></label>
        <label>地址<input v-model="form.product_address" type="text" /></label>
        <label>地圖連結<input v-model="form.product_google_map_url" type="text" /></label>
        <label>行事曆連結<input v-model="form.product_calendar_url" type="text" /></label>
        <label>偏好一<input v-model="form.product_preference1" type="number" /></label>
        <label>偏好二<input v-model="form.product_preference2" type="number" /></label>
        <label>偏好三<input v-model="form.product_preference3" type="number" /></label>
        <label>開始日期<input v-model="form.product_start_date" type="date" /></label>
        <label>結束日期<input v-model="form.product_end_date" type="date" /></label>
        <label>商品描述<textarea v-model="form.product_description" rows="3"></textarea></label>
        <label>注意事項<textarea v-model="form.product_notice" rows="2"></textarea></label>
      </section>

      <section>
        <h3>圖片</h3>
        <p v-if="isNew" class="hint">新增時十張圖片都必須選擇檔案（特色圖片僅行程與景點會顯示在前台）。</p>
        <p v-else class="hint">不選擇檔案就保留原圖；選擇檔案會先上傳，再以新網址儲存。</p>
        <div v-for="key in imageKeys" :key="key" class="image-slot">
          <span class="slot-label">{{ imageLabel(key) }}</span>
          <input
            v-if="!isNew"
            v-model="form.images[key]"
            type="text"
            :aria-label="`${imageLabel(key)}網址`"
          />
          <input
            type="file"
            accept="image/*"
            :data-testid="`file-${key}`"
            :aria-label="`${imageLabel(key)}檔案`"
            @change="onFile(key, $event)"
          />
        </div>
        <label v-for="i in 6" :key="`desc${i}`"
          >{{ imageLabel(`product_img${i}`) }}說明<input v-model="form[`product_img${i}_desc`]" type="text"
        /></label>
      </section>

      <section v-if="showDetail" data-testid="admin-product-detail">
        <h3>行程內容</h3>
        <label v-for="i in 3" :key="`feature${i}`"
          >{{ `特色說明${NUMBER_WORDS[i - 1]}` }}<input v-model="form.detail[`feature_desc${i}`]" type="text"
        /></label>
        <label>行程簡介<textarea v-model="form.detail.itinerary" rows="4"></textarea></label>
      </section>

      <section v-if="showRestaurant" data-testid="admin-product-restaurant">
        <h3>餐廳資料</h3>
        <label>每日預約上限<input v-model="form.restaurant.reservation_limit" type="number" /></label>
        <label>餐廳介紹<textarea v-model="form.restaurant.website_info" rows="3"></textarea></label>
        <label>餐廳網址<input v-model="form.restaurant.website_url" type="text" /></label>

        <h4>營業時間</h4>
        <p class="hint">格式 HH:MM~HH:MM（補零），多段以「, 」分隔，例如 11:00~14:00, 17:00~21:00</p>
        <div
          v-for="(slot, i) in form.restaurant.business_hours_list"
          :key="`hours${i}`"
          class="row-item"
          data-testid="admin-hours-item"
        >
          <select v-model="slot.week" aria-label="星期">
            <option v-for="w in WEEKS" :key="w" :value="w">{{ w }}</option>
          </select>
          <input v-model="slot.business_hours" type="text" aria-label="營業時間" />
          <button type="button" @click="form.restaurant.business_hours_list.splice(i, 1)">移除</button>
        </div>
        <button type="button" @click="form.restaurant.business_hours_list.push({ week: 'Monday', business_hours: '' })">
          新增營業時間
        </button>

        <h4>菜單</h4>
        <div
          v-for="(menu, i) in form.restaurant.menu_items"
          :key="`menu${i}`"
          class="row-item"
          data-testid="admin-menu-item"
        >
          <input v-model="menu.name" type="text" aria-label="菜名" />
          <input v-model="menu.price" type="number" aria-label="菜價" />
          <input v-model="menu.description" type="text" aria-label="菜單說明" />
          <button type="button" @click="form.restaurant.menu_items.splice(i, 1)">移除</button>
        </div>
        <button type="button" @click="form.restaurant.menu_items.push({ name: '', price: '', description: '' })">
          新增菜單項目
        </button>
      </section>

      <section v-if="showHotel" data-testid="admin-product-hotel">
        <h3>飯店資料</h3>
        <label>設施說明<textarea v-model="form.hotel.facility_desc" rows="2"></textarea></label>
        <label>餐飲說明<textarea v-model="form.hotel.food_desc" rows="2"></textarea></label>
        <label>客房說明<textarea v-model="form.hotel.room_desc" rows="2"></textarea></label>
        <label>休閒說明<textarea v-model="form.hotel.leisure_desc" rows="2"></textarea></label>
        <label>交通說明<textarea v-model="form.hotel.traffic_desc" rows="2"></textarea></label>
        <label>其他說明<textarea v-model="form.hotel.other_desc" rows="2"></textarea></label>

        <h4>房型</h4>
        <p v-if="!isNew" class="hint">既有房型的名稱不可修改；可以新增房型，但不能在這裡刪除。</p>
        <div
          v-for="(room, i) in form.hotel.rooms"
          :key="room.hotel_room_id ?? `new${i}`"
          class="row-item room"
          data-testid="admin-room-item"
        >
          <input v-model="room.title" type="text" aria-label="房型名稱" :disabled="!!room.hotel_room_id" />
          <input v-model="room.capacity" type="number" aria-label="可住人數" />
          <input v-model="room.room_count" type="number" aria-label="房間數" />
          <input v-model="room.image" type="text" aria-label="房型圖片網址" />
          <input
            type="file"
            accept="image/*"
            :data-testid="`file-room-${i}`"
            aria-label="房型圖片檔案"
            @change="room.file = $event.target.files?.[0] ?? null"
          />
          <input v-model="room.image_desc" type="text" aria-label="房型圖片說明" />
          <button v-if="!room.hotel_room_id" type="button" @click="form.hotel.rooms.splice(i, 1)">移除</button>
        </div>
        <button type="button" @click="form.hotel.rooms.push(newRoom())">新增房型</button>
      </section>

      <div class="actions">
        <button type="submit" :disabled="busy">儲存</button>
        <router-link :to="{ name: 'adminProducts' }">取消</router-link>
      </div>
    </form>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, shallowReactive, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Swal from 'sweetalert2';
import {
  get_admin_product,
  patch_admin_product,
  post_admin_product,
  upload_product_images,
} from '@/utils/api.js';
import {
  ALL_IMAGE_KEYS,
  FEATURE_IMAGE_KEYS,
  PRODUCT_IMAGE_KEYS,
  WEEKS,
  childKind,
  detailToForm,
  emptyForm,
  formToFormData,
  formToPatchBody,
  hasChild,
  imageLabel,
  newRoom,
} from '@/utils/adminProduct.js';

const NUMBER_WORDS = ['一', '二', '三'];
const UPLOAD_BATCH = 10; // 後端一次最多 10 張

const route = useRoute();
const router = useRouter();
const isNew = computed(() => route.name === 'adminProductNew');
const tourId = computed(() => String(route.params.tour_id ?? ''));

const form = ref(null);
const files = shallowReactive({});
const notFound = ref(false);
const loadFailed = ref(false);
const busy = ref(false);

// 子表單依小分類顯示（新增看選的小分類；編輯還要詳情真的有該區塊）
const showChild = (kind) =>
  isNew.value ? childKind(form.value.product_item) === kind : hasChild(form.value, kind);
// 新增時小分類依大分類限制（旅遊團只有行程；自助旅行只有景點／餐廳／飯店）。後端沒有交叉檢查，由這裡擋；
// 編輯時兩個欄位都不能改，列出全部選項讓既有資料（含不符規則的）都能正確顯示
const ITEM_LABELS = { travel: '行程', spot: '景點', food: '餐廳', hotel: '飯店' };
const ITEMS_OF_TYPE = { tourgroup: ['travel'], backpacker: ['spot', 'food', 'hotel'] };
const itemOptions = computed(() =>
  (isNew.value ? (ITEMS_OF_TYPE[form.value.product_type] ?? []) : Object.keys(ITEM_LABELS)).map((value) => ({
    value,
    label: ITEM_LABELS[value],
  }))
);

function onTypeChange() {
  const allowed = ITEMS_OF_TYPE[form.value.product_type] ?? [];
  if (!allowed.includes(form.value.product_item)) form.value.product_item = allowed[0];
}

// 小分類改變時房型區塊會被拿掉再重建，檔案欄回到空白；room.file 也要一起清掉，畫面與實際送出的內容才一致
watch(
  () => form.value?.product_item,
  () => form.value?.hotel?.rooms?.forEach((room) => (room.file = null))
);

const showDetail = computed(() => showChild('detail'));
const showRestaurant = computed(() => showChild('restaurant'));
const showHotel = computed(() => showChild('hotel'));
// 新增：後端 /add 不分類別十個圖片欄位都必填；編輯：只有 travel／spot 有特色圖片
const imageKeys = computed(() => {
  if (isNew.value) return ALL_IMAGE_KEYS;
  return showDetail.value ? [...PRODUCT_IMAGE_KEYS, ...FEATURE_IMAGE_KEYS] : PRODUCT_IMAGE_KEYS;
});

function onFile(key, event) {
  const file = event.target.files?.[0];
  if (file) files[key] = file;
  else delete files[key];
}

async function load() {
  if (isNew.value) {
    form.value = emptyForm();
    return;
  }
  try {
    form.value = detailToForm(await get_admin_product(tourId.value));
  } catch (error) {
    if (error?.sessionExpired) return;
    const status = error.response?.status;
    if (status === 400 || status === 404) notFound.value = true;
    else loadFailed.value = true;
  }
}

// 把待上傳的檔案先傳到 /product/images（每批最多 10 張），依序把回傳的網址交給 assign
async function uploadAll(entries) {
  for (let i = 0; i < entries.length; i += UPLOAD_BATCH) {
    const batch = entries.slice(i, i + UPLOAD_BATCH);
    const uploaded = await upload_product_images(batch.map((e) => e.file));
    batch.forEach((entry, n) => entry.assign(uploaded[n].url));
  }
}

// 只有小分類是飯店時才處理房型圖：切換小分類後殘留的房型檔不可上傳
function roomEntries() {
  if (form.value.product_item !== 'hotel') return [];
  return form.value.hotel.rooms
    .filter((room) => room.file)
    .map((room) => ({
      file: room.file,
      assign: (url) => {
        room.image = url;
        room.file = null;
      },
    }));
}

async function submit() {
  if (busy.value) return;
  busy.value = true;
  try {
    if (isNew.value) {
      // 新增：十張圖片隨 multipart 送出；只有房型圖片要先上傳取得網址（房型 image 必須是網址）
      await uploadAll(roomEntries());
      await post_admin_product(formToFormData(form.value, files));
    } else {
      // 編輯：換圖時先上傳取得網址，再 PATCH（PATCH 的圖片欄位是網址）
      const entries = imageKeys.value
        .filter((key) => files[key])
        .map((key) => ({
          file: files[key],
          assign: (url) => {
            form.value.images[key] = url;
            delete files[key];
          },
        }));
      await uploadAll([...entries, ...roomEntries()]);
      await patch_admin_product(tourId.value, formToPatchBody(form.value, form.value.images));
    }
  } catch (error) {
    busy.value = false;
    if (error?.sessionExpired) return;
    // axios 錯誤（400 驗證、409 重名、網路錯誤等）已由 api.js 的錯誤框顯示；保留表單內容讓使用者修正。
    // 其他錯誤（程式本身丟的）不可靜默結束，顯示通用錯誤框
    if (!error?.isAxiosError) {
      await Swal.fire({
        icon: 'error',
        title: '儲存失敗',
        text: '儲存時發生未預期的錯誤，請稍後再試一次。',
        scrollbarPadding: false,
      });
    }
    return;
  }
  busy.value = false;
  await Swal.fire({
    icon: 'success',
    title: isNew.value ? '新增成功' : '更新成功',
    scrollbarPadding: false,
    timer: 1000,
    showConfirmButton: false,
  });
  router.push({ name: 'adminProducts' });
}

onMounted(load);
</script>

<style scoped>
form section {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  margin: 1rem 0;
  padding: 1rem;
  background: #fff;
}
label,
.field {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
}
label > input,
label > textarea {
  flex: 1;
  max-width: 32rem;
}
.image-slot,
.row-item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.slot-label {
  min-width: 6rem;
}
.hint {
  color: #939393;
  font-size: 0.9rem;
}
.actions {
  display: flex;
  align-items: center;
  gap: 1rem;
}
.empty {
  padding: 1rem;
  color: #939393;
}
</style>
