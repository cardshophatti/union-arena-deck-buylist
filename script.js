const API_URL =
"https://script.google.com/macros/s/AKfycbwXhOxQrQZTfp8i2iSyFlLlyreQDYzy00fRgUcL34UilaItUWiGW8lE-72cnui-ez0/exec";

const CACHE_KEY = "unionArenaDeckCache";
const CACHE_TIME_KEY = "unionArenaDeckCacheTime";

const CACHE_DURATION = 5 * 60 * 1000;

let isFetchingCards = false;

let originalCards = [];
let allCards = [];

let currentTitle = "ALL";

const params = new URLSearchParams(window.location.search);
const filterCode = params.get("filter");

let currentView = "card";

let currentPage = 1;

const CARDS_PER_PAGE = 100;

let lastFetchTime = 0;
let resetButtonTimer;

let currentSort = "price-desc";

  const tableViewButton =
  document.getElementById("table-view-button");

const cardViewButton =
  document.getElementById("card-view-button");

const tableWrapper =
  document.querySelector(".table-wrapper");

const cardView =
  document.getElementById("card-view");

function renderCards(cards) {
  currentPage = Math.min(currentPage, Math.max(1, Math.ceil(cards.length / CARDS_PER_PAGE)));

  const start =
    (currentPage - 1) * CARDS_PER_PAGE;

  const end =
    start + CARDS_PER_PAGE;

  const pagedCards =
    cards.slice(start, end);

  if (currentView === "table") {

    renderTable(pagedCards);

  } else {

    renderCardView(pagedCards);

  }

  renderPagination(cards);

}

function renderTable(cards) {

  tableWrapper.classList.remove("hidden");

  cardView.classList.add("hidden");

  const cardList =
    document.getElementById("card-list");

  cardList.innerHTML = "";

  cards.forEach(card => {

    const row =
      document.createElement("tr");

   row.innerHTML = `
  <td>${escapeHtml(card["タイトル"])}</td>

  <td class="card-name">
    <span
      class="image-popup-trigger"
      data-image="${escapeHtml(card["画像URL"])}"
    >
      ${escapeHtml(card["デッキ名"])}
    </span>
  </td>

  <td class="price">
    ¥${Number(card["買取価格"]).toLocaleString()}
  </td>
`;

    cardList.appendChild(row);

  });

}

function renderCardView(cards) {

  tableWrapper.classList.add("hidden");

  cardView.classList.remove("hidden");

  cardView.innerHTML = "";

  cards.forEach(card => {

    const item = document.createElement("div");

    item.className = "card-item";

    item.innerHTML = `
<img
  src="${escapeHtml(card["画像URL"])}"
  class="card-item-image image-popup-trigger"
  data-image="${escapeHtml(card["画像URL"])}"
  loading="lazy"
>

      <div class="card-item-name">
        ${escapeHtml(card["デッキ名"])}
      </div>

  <div class="card-item-price">
  <span class="buy-label">買取</span>
  ¥${Number(card["買取価格"]).toLocaleString()}
</div>
    `;

    cardView.appendChild(item);

  });

}

function renderPagination(cards) {

  const totalPages =
    Math.ceil(cards.length / CARDS_PER_PAGE);

  let pagination =
    document.getElementById("pagination");

  pagination.innerHTML = "";

  if (totalPages <= 1) return;

  for (let i = 1; i <= totalPages; i++) {

    const button =
      document.createElement("button");

    button.textContent = i;

    button.className = "page-button";

    if (i === currentPage) {

      button.classList.add("active");

    }

 button.addEventListener("click", () => {

  currentPage = i;

  filterCards();

});

    pagination.appendChild(button);

  }

}
function renderTitleSelect(cards) {

  const select =
    document.getElementById("title-select");

  select.innerHTML = "";

  const titles = [
    "ALL",
    ...new Set(
      cards.map(card => card["タイトル"])
    )
  ];

  titles.forEach(title => {

    const option =
      document.createElement("option");

    option.value = title;

    option.textContent =
      title === "ALL"
        ? "すべてのタイトル"
        : title;

    select.appendChild(option);

  });

  select.value = currentTitle;

}

function filterCards() {

  const keyword =
    document
      .getElementById("search-input")
      .value
      .toLowerCase();

  const filteredCards =
    allCards.filter(card => {

     const matchKeyword =

  card["タイトル"]?.toLowerCase().includes(keyword) ||
  card["デッキ名"]?.toLowerCase().includes(keyword);

      const matchTitle =
        currentTitle === "ALL" ||
        card["タイトル"] === currentTitle;

      return matchKeyword && matchTitle;

    });

  const sortedCards =
  sortCards(filteredCards);

renderCards(sortedCards);
}



const searchInput =
  document.getElementById("search-input");

searchInput.addEventListener("input", () => {

  currentPage = 1;

  filterCards();

});

const modal = document.getElementById("image-modal");
const modalImage = document.getElementById("modal-image");

document.addEventListener("click", (event) => {

  const trigger = event.target.closest(".image-popup-trigger");

  if (trigger) {

    const imageUrl = trigger.dataset.image;

    modalImage.src = imageUrl;

    modal.classList.remove("hidden");

    return;
  }

  if (event.target === modal) {

    modal.classList.add("hidden");

  }

});

function updateFetchTime(timestamp) {

  const date = new Date(timestamp);

  const formatted =
    `${date.getFullYear()}/` +
    `${String(date.getMonth() + 1).padStart(2, "0")}/` +
    `${String(date.getDate()).padStart(2, "0")} ` +
    `${String(date.getHours()).padStart(2, "0")}:` +
    `${String(date.getMinutes()).padStart(2, "0")}`;

  document.getElementById("update-time").textContent =
    `最終更新：${formatted}`;

}


// データ検証：異常な応答で正常なキャッシュを上書きしない
function validateCards(data) {
  if (!Array.isArray(data) || !data.length) throw new Error("データが空または不正です");
  const keys = ["タイトル", "デッキ名", "買取価格", "画像URL"];
  const cards = [];
  for (const row of data) {
    if (!row || typeof row !== "object" || !keys.every(k => Object.hasOwn(row, k))) {
      throw new Error("列構成が不正です");
    }
    const title = String(row["タイトル"] ?? "").trim();
    const name = String(row["デッキ名"] ?? "").trim();
    const raw = String(row["買取価格"] ?? "").trim();
    if (!title || !name || !raw) continue;
    const price = raw.replace(/[,¥￥円\s]/g, "");
    if (!price || !Number.isFinite(Number(price)) || Number(price) < 0) throw new Error("買取価格が不正です");
    cards.push({"タイトル": title, "デッキ名": name, "買取価格": Number(price), "画像URL": String(row["画像URL"] ?? "").trim()});
  }
  if (!cards.length) throw new Error("掲載可能な商品がありません");
  return cards;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function showWarning(message = "") {
  const warning = document.getElementById("price-warning");
  warning.textContent = message;
  warning.hidden = !message;
}

function displayData(cards, timestamp, initial = false) {
  originalCards = [...cards];
  allCards = [...cards];
  if (initial && filterCode) {
    const match = allCards.find(card => card["タイトル"].includes(filterCode));
    if (match) currentTitle = match["タイトル"];
  }
  if (currentTitle !== "ALL" && !allCards.some(card => card["タイトル"] === currentTitle)) currentTitle = "ALL";
  lastFetchTime = timestamp;
  document.getElementById("loading").classList.add("hidden");
  renderTitleSelect(allCards);
  filterCards();
  updateFetchTime(timestamp);
}

async function fetchCards(forceRefresh = false, initial = false) {
  if (isFetchingCards) return;
  isFetchingCards = true;
  clearTimeout(resetButtonTimer);
  const button = document.getElementById("refresh-price-button");
  const loading = document.getElementById("loading");
  button.disabled = true;
  button.textContent = "🔄 更新中...";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(API_URL, {cache: "no-store", signal: controller.signal});
    if (!response.ok) throw new Error("HTTP " + response.status);
    const cards = validateCards(await response.json());
    const timestamp = Date.now();
    displayData(cards, timestamp, initial);
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(cards));
      localStorage.setItem(CACHE_TIME_KEY, String(timestamp));
    } catch (error) { console.warn("キャッシュ保存失敗", error); }
    showWarning();
    button.textContent = "✅ 更新完了";
  } catch (error) {
    console.error("価格取得エラー:", error);
    if (allCards.length && lastFetchTime) {
      showWarning("⚠️ 最新価格の取得に失敗しました。保存済みの価格を表示しています。現在の買取価格は店舗にご確認ください。");
    } else {
      loading.textContent = "買取価格の取得に失敗しました。再度更新してください。";
      loading.classList.remove("hidden");
    }
    button.textContent = "⚠️ 更新失敗";
  } finally {
    clearTimeout(timer);
    isFetchingCards = false;
    button.disabled = false;
    resetButtonTimer = setTimeout(() => { if (!isFetchingCards) button.textContent = "🔄 最新の買取価格に更新"; }, 2000);
  }
}

function initialize() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    const timestamp = Number(localStorage.getItem(CACHE_TIME_KEY));
    if (raw && Number.isFinite(timestamp) && timestamp > 0 && timestamp <= Date.now()) {
      const cards = validateCards(JSON.parse(raw));
      displayData(cards, timestamp, true);
      if (Date.now() - timestamp < CACHE_DURATION) return;
      showWarning("⚠️ 保存済みの価格を表示しています。最新価格を取得中です。");
    }
  } catch (error) { console.warn("キャッシュ読み込み失敗", error); }
  fetchCards(false, !allCards.length);
}

const noticeToggle =
  document.getElementById("notice-toggle");

const noticeMore =
  document.getElementById("notice-more");


let noticeOpen = false;

noticeToggle.addEventListener("click", () => {

  noticeOpen = !noticeOpen;

  if (noticeOpen) {

    noticeMore.classList.remove("hidden");

    noticeToggle.textContent =
      "▲ 閉じる";

  } else {

    noticeMore.classList.add("hidden");

    noticeToggle.textContent =
      "▼ 続きを見る";

  }

});

tableViewButton.addEventListener("click", () => {

  currentView = "table";

  tableViewButton.classList.add("active");

  cardViewButton.classList.remove("active");

  filterCards();

});

cardViewButton.addEventListener("click", () => {

  currentView = "card";

  cardViewButton.classList.add("active");

  tableViewButton.classList.remove("active");

  filterCards();

});

const titleSelect =
  document.getElementById("title-select");

titleSelect.addEventListener("change", () => {

  currentTitle =
    titleSelect.value;

  currentPage = 1;

  filterCards();

});

function sortCards(cards) {

  const sorted = [...cards];

  switch (currentSort) {

    case "price-desc":

      sorted.sort((a, b) =>
        Number(b["買取価格"]) -
        Number(a["買取価格"])
      );

      break;

    case "price-asc":

      sorted.sort((a, b) =>
        Number(a["買取価格"]) -
        Number(b["買取価格"])
      );

      break;

    case "default":

      return cards;

  }

  return sorted;

}

const sortSelect =
  document.getElementById("sort-select");

sortSelect.addEventListener("change", () => {

  currentSort =
    sortSelect.value;

  currentPage = 1;

  filterCards();

});


// ========================================
// 最新の買取価格に更新ボタン
// ========================================

const refreshPriceButton =
  document.createElement("button");

refreshPriceButton.id = "refresh-price-button";
refreshPriceButton.type = "button";

refreshPriceButton.textContent =
  "🔄 最新の買取価格に更新";

refreshPriceButton.style.cssText = `
  display: block;
  margin: 6px 0;
  padding: 6px 10px;
  background: #f5f5f5;
  color: #666666;
  border: 1px solid #cccccc;
  border-radius: 4px;
  font-size: 12px;
  font-weight: normal;
  cursor: pointer;
  width: fit-content;
  max-width: 100%;
`;

refreshPriceButton.addEventListener(
  "click",
  () => fetchCards(true)
);

// 最終取得時刻の下に配置
const updateTimeElement =
  document.getElementById("update-time");

if (updateTimeElement) {

  updateTimeElement.insertAdjacentElement(
    "afterend",
    refreshPriceButton
  );

}

// 警告欄を追加してから初期読み込みを開始
const priceWarning = document.createElement("div");
priceWarning.id = "price-warning";
priceWarning.setAttribute("role", "status");
priceWarning.style.cssText = "margin:8px 0;padding:8px;color:#92400e;background:#fff7ed;border:1px solid #fdba74;border-radius:4px;font-size:13px;";
priceWarning.hidden = true;
refreshPriceButton.insertAdjacentElement("afterend", priceWarning);
cardViewButton.classList.add("active");
tableViewButton.classList.remove("active");
sortSelect.value = currentSort;
initialize();
