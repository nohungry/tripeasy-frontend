// 後台商品頁共用：列表顯示輔助、表單 ↔ API 欄位轉換
// 欄位對照：詳情 GET → PATCH／POST 欄位名（P6a Task 15 的對照表），PATCH 只送白名單內的欄位

export const COVER_KEY = 'product_cover_image';
export const PRODUCT_IMAGE_KEYS = [COVER_KEY, ...[1, 2, 3, 4, 5, 6].map((i) => `product_img${i}`)];
export const FEATURE_IMAGE_KEYS = ['feature_img1', 'feature_img2', 'feature_img3'];
// POST /add 的十個圖片欄位（不分類別都必填）
export const ALL_IMAGE_KEYS = [...PRODUCT_IMAGE_KEYS, ...FEATURE_IMAGE_KEYS];

export const WEEKS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const NUMBER_WORDS = ['一', '二', '三', '四', '五', '六'];

export function imageLabel(key) {
  if (key === COVER_KEY) return '封面圖片';
  if (key.startsWith('feature_img')) return `特色圖片${NUMBER_WORDS[Number(key.slice(-1)) - 1]}`;
  return `圖片${NUMBER_WORDS[Number(key.slice(-1)) - 1]}`;
}

// 刪除被擋時 blocked[].reasons 的資料表名 → 顯示文字
export const BLOCK_REASON_LABELS = {
  order_item: '訂單',
  cart_item: '購物車',
  review: '評論',
  hidden_play: '秘境分享',
};

export function formatDay(value) {
  return value
    ? new Date(value).toLocaleDateString('zh-TW', { timeZone: 'Asia/Taipei' })
    : '';
}

export function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// 數字欄位：空白不送（讓後端回「請提供…」）；不是數字就原樣送出，讓後端的訊息說明
function num(value) {
  if (typeof value === 'number') return value;
  const text = String(value ?? '').trim();
  if (text === '') return undefined;
  const n = Number(text);
  return Number.isNaN(n) ? text : n;
}

// 選填文字：空白存成 null（與後端 `|| null` 一致，原本是 null 的欄位不會變成空字串）
function nullable(value) {
  const text = value ?? '';
  return text === '' ? null : text;
}

// 日期：沒改（日期部分與原值相同）就原樣送回原值，避免把原本帶時間的值截成午夜
function dateOut(input, original) {
  if (!input) return null;
  if (original && String(original).slice(0, 10) === input) return original;
  return input;
}

// 小分類 → 子資料種類：travel／spot 是 detail，food 是 restaurant，hotel 是 hotel
export function childKind(item) {
  if (item === 'travel' || item === 'spot') return 'detail';
  if (item === 'food') return 'restaurant';
  if (item === 'hotel') return 'hotel';
  return null;
}

// 編輯時：這個行程的子資料是否該顯示與送出（小分類對應，且詳情真的有該區塊）
export function hasChild(form, kind) {
  if (childKind(form.product_item) !== kind) return false;
  return { detail: form.hasDetail, restaurant: form.hasRestaurant, hotel: form.hasHotel }[kind];
}

const dayText = (value) => (value ? String(value).slice(0, 10) : '');

export function emptyForm() {
  const form = {
    product_name: '',
    product_type: 'tourgroup',
    product_item: 'travel',
    product_status: '1',
    product_slogan: '',
    product_price: '',
    product_days: '',
    product_country: '',
    product_region: '',
    product_address: '',
    product_google_map_url: '',
    product_calendar_url: '',
    product_preference1: '',
    product_preference2: '',
    product_preference3: '',
    product_description: '',
    product_notice: '',
    product_start_date: '',
    product_end_date: '',
    startOriginal: null,
    endOriginal: null,
    images: Object.fromEntries(ALL_IMAGE_KEYS.map((key) => [key, ''])),
    // 編輯時：詳情有沒有這個類別的子資料（沒有就不送，後端會回 404）
    hasDetail: false,
    hasRestaurant: false,
    hasHotel: false,
    detail: { feature_desc1: '', feature_desc2: '', feature_desc3: '', itinerary: '' },
    restaurant: {
      reservation_limit: '',
      website_info: '',
      website_url: '',
      business_hours_list: [],
      menu_items: [],
    },
    hotel: {
      facility_desc: '',
      food_desc: '',
      room_desc: '',
      leisure_desc: '',
      traffic_desc: '',
      other_desc: '',
      rooms: [],
    },
  };
  for (let i = 1; i <= 6; i += 1) form[`product_img${i}_desc`] = '';
  return form;
}

export function newRoom() {
  return { hotel_room_id: null, title: '', capacity: '', room_count: '', image: '', image_desc: '', file: null };
}

// 詳情 GET（dbdata）→ 表單
export function detailToForm(d) {
  const form = emptyForm();
  const tp = d.tour_product;
  const text = (v) => v ?? '';
  Object.assign(form, {
    product_name: text(tp.title),
    product_type: tp.type,
    product_item: tp.item,
    product_slogan: text(tp.slogan),
    product_price: text(tp.price),
    product_days: text(tp.days),
    product_country: text(tp.country),
    product_region: text(tp.region),
    product_address: text(tp.address),
    product_google_map_url: text(tp.google_map_url),
    product_calendar_url: text(tp.calendar_url),
    product_preference1: text(tp.preference1),
    product_preference2: text(tp.preference2),
    product_preference3: text(tp.preference3),
    product_description: text(tp.description),
    product_notice: text(tp.notice),
    product_start_date: dayText(tp.tour_start_date),
    product_end_date: dayText(tp.tour_end_date),
    startOriginal: tp.tour_start_date ?? null,
    endOriginal: tp.tour_end_date ?? null,
  });
  form.images[COVER_KEY] = text(tp.cover_image);
  for (let i = 1; i <= 6; i += 1) {
    form.images[`product_img${i}`] = text(tp[`img${i}`]);
    form[`product_img${i}_desc`] = text(tp[`img${i}_desc`]);
  }
  if (d.travel) {
    form.hasDetail = true;
    d.travel.features.forEach((f, i) => {
      form.images[`feature_img${i + 1}`] = text(f.img_url);
      form.detail[`feature_desc${i + 1}`] = text(f.description);
    });
    form.detail.itinerary = text(d.travel.itinerary);
  }
  if (d.food) {
    form.hasRestaurant = true;
    const f = d.food;
    form.restaurant.reservation_limit = text(f.max_people_per_day);
    form.restaurant.website_info = text(f.description);
    form.restaurant.website_url = text(f.link_url);
    form.restaurant.business_hours_list = Object.entries(f.open_times).flatMap(([week, list]) =>
      list.map((business_hours) => ({ week, business_hours }))
    );
    form.restaurant.menu_items = f.menu.map((m) => ({
      name: text(m.name),
      price: text(m.price),
      description: text(m.description),
    }));
  }
  if (d.hotel) {
    form.hasHotel = true;
    for (const key of Object.keys(form.hotel)) {
      if (key !== 'rooms') form.hotel[key] = text(d.hotel.services[key]);
    }
    form.hotel.rooms = d.hotel.rooms.map((r) => ({
      hotel_room_id: r.hotel_room_id,
      title: text(r.title),
      capacity: text(r.capacity),
      room_count: text(r.room_count),
      image: text(r.image),
      image_desc: text(r.image_desc),
      file: null,
    }));
  }
  return form;
}

function restaurantBody(r) {
  return {
    reservation_limit: num(r.reservation_limit),
    website_info: r.website_info,
    website_url: r.website_url,
    business_hours_list: r.business_hours_list.map((s) => ({ week: s.week, business_hours: s.business_hours })),
    menu_items: r.menu_items.map((m) => ({
      name: m.name,
      price: num(m.price),
      description: nullable(m.description),
    })),
  };
}

function hotelBody(h, { withIds }) {
  const body = {};
  for (const key of ['facility_desc', 'food_desc', 'room_desc', 'leisure_desc', 'traffic_desc', 'other_desc']) {
    body[key] = nullable(h[key]);
  }
  body.rooms = h.rooms.map((r) => ({
    ...(withIds && r.hotel_room_id ? { hotel_room_id: r.hotel_room_id } : {}),
    title: r.title,
    capacity: num(r.capacity),
    room_count: num(r.room_count),
    image: r.image,
    image_desc: r.image_desc,
  }));
  return body;
}

// 表單 → PATCH body（白名單逐欄組；不含 product_status）。images 是已把換圖上傳後的最終網址
export function formToPatchBody(form, images) {
  const body = {
    product_type: form.product_type,
    product_item: form.product_item,
    product_name: form.product_name,
    product_slogan: form.product_slogan,
    product_description: form.product_description,
    product_notice: nullable(form.product_notice),
    product_price: num(form.product_price),
    product_days: num(form.product_days),
    product_start_date: dateOut(form.product_start_date, form.startOriginal),
    product_end_date: dateOut(form.product_end_date, form.endOriginal),
    product_country: form.product_country,
    product_region: form.product_region,
    product_address: form.product_address,
    product_google_map_url: form.product_google_map_url,
    product_calendar_url: form.product_calendar_url,
    product_preference1: num(form.product_preference1),
    product_preference2: num(form.product_preference2),
    product_preference3: num(form.product_preference3),
    [COVER_KEY]: images[COVER_KEY],
  };
  for (let i = 1; i <= 6; i += 1) {
    body[`product_img${i}`] = images[`product_img${i}`];
    body[`product_img${i}_desc`] = form[`product_img${i}_desc`];
  }
  // 依小分類送對應的子資料；seed 的 food／hotel 行程同時有 tour_detail，後端 GET 會回 travel 區塊，
  // 但後端 PATCH 對非對應的子物件一律 400，所以不能依「詳情有沒有該區塊」決定要送什麼。
  // 沒送的子資料後端原樣保留。hasXxx 仍要成立（沒有該列的行程送了後端會回 404）
  if (hasChild(form, 'detail')) {
    body.product_detail = { itinerary: form.detail.itinerary };
    for (let i = 1; i <= 3; i += 1) {
      body.product_detail[`feature_img${i}`] = images[`feature_img${i}`];
      body.product_detail[`feature_desc${i}`] = form.detail[`feature_desc${i}`];
    }
  }
  if (hasChild(form, 'restaurant')) body.product_restaurant = restaurantBody(form.restaurant);
  if (hasChild(form, 'hotel')) body.product_hotel = hotelBody(form.hotel, { withIds: true });
  return body;
}

// 表單 → POST /add 的 multipart。files：十個圖片欄位各一個 File；房型圖片已先上傳成網址（form.hotel.rooms[].image）
export function formToFormData(form, files) {
  const fd = new FormData();
  const add = (key, value) => {
    if (value === undefined || value === null || value === '') return;
    fd.append(key, String(value));
  };
  add('product_name', form.product_name);
  add('product_type', form.product_type);
  add('product_item', form.product_item);
  add('product_status', form.product_status);
  add('product_slogan', form.product_slogan);
  add('product_description', form.product_description);
  add('product_notice', form.product_notice);
  add('product_price', num(form.product_price));
  add('product_days', num(form.product_days));
  add('product_start_date', form.product_start_date);
  add('product_end_date', form.product_end_date);
  add('product_country', form.product_country);
  add('product_region', form.product_region);
  add('product_address', form.product_address);
  add('product_google_map_url', form.product_google_map_url);
  add('product_calendar_url', form.product_calendar_url);
  add('product_preference1', num(form.product_preference1));
  add('product_preference2', num(form.product_preference2));
  add('product_preference3', num(form.product_preference3));
  for (let i = 1; i <= 6; i += 1) add(`product_img${i}_desc`, form[`product_img${i}_desc`]);
  const item = form.product_item;
  if (item === 'travel' || item === 'spot') {
    fd.append(
      'product_detail',
      JSON.stringify({
        feature_desc1: form.detail.feature_desc1,
        feature_desc2: form.detail.feature_desc2,
        feature_desc3: form.detail.feature_desc3,
        itinerary: form.detail.itinerary,
      })
    );
  } else if (item === 'food') {
    fd.append('product_restaurant', JSON.stringify(restaurantBody(form.restaurant)));
  } else if (item === 'hotel') {
    fd.append('product_hotel', JSON.stringify(hotelBody(form.hotel, { withIds: false })));
  }
  for (const key of ALL_IMAGE_KEYS) {
    if (files[key]) fd.append(key, files[key]);
  }
  return fd;
}
