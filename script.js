const API_URL =
"https://opensheet.elk.sh/1Nvy2_wMoDHluMlBXdRmoVwUTM8tfxUkEIiaFe-Zuwx4/%E3%82%B7%E3%83%BC%E3%83%881";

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

const cachedData = localStorage.getItem(CACHE_KEY);
const cachedTime = localStorage.getItem(CACHE_TIME_KEY);

let currentSort = "price-desc";

  const tableViewButton =
  document.getElementById("table-view-button");

const cardViewButton =
  document.getElementById("card-view-button");

const tableWrapper =
  document.querySelector(".table-wrapper");

const cardView =
  document.getElementById("card-view");

if (
  cachedData &&
  cachedTime &&
  Date.now() - Number(cachedTime) < CACHE_DURATION
) {

  document
    .getElementById("loading")
    .classList.add("hidden");

originalCards = JSON.parse(cachedData);
allCards = [...originalCards];

if (filterCode) {

  const matchedTitle = allCards.find(card =>
    card["タイトル"]?.includes(filterCode)
  );

  if (matchedTitle) {
    currentTitle = matchedTitle["タイトル"];
  }

}

renderTitleSelect(allCards);

filterCards();

updateFetchTime(Number(cachedTime));

} else  {
fetchCards();

}

function renderCards(cards) {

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
  <td>${card["タイトル"]}</td>

  <td class="card-name">
    <span
      class="image-popup-trigger"
      data-image="${card["画像URL"]}"
    >
      ${card["デッキ名"]}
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
  src="${card["画像URL"]}"
  class="card-item-image image-popup-trigger"
  data-image="${card["画像URL"]}"
  loading="lazy"
>

      <div class="card-item-name">
        ${card["デッキ名"]}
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


function fetchCards(forceRefresh = false) {

  if (isFetchingCards) return;

  isFetchingCards = true;

  const button =
    document.getElementById("refresh-price-button");

  if (button) {
    button.disabled = true;
    button.textContent = "🔄 更新中...";
  }

  fetch(API_URL, {
    cache: forceRefresh ? "no-store" : "default"
  })
    .then(response => {

      if (!response.ok) {
        throw new Error("HTTP " + response.status);
      }

      return response.json();

    })
    .then(data => {

      if (!Array.isArray(data)) {
        throw new Error("取得データが不正です");
      }

      originalCards = [...data];
      allCards = [...data];

      if (filterCode && currentTitle === "ALL") {

        const matchedTitle = allCards.find(card =>
          card["タイトル"]?.includes(filterCode)
        );

        if (matchedTitle) {
          currentTitle = matchedTitle["タイトル"];
        }
      }

      // 現在のタイトルがなくなった場合
      if (
        currentTitle !== "ALL" &&
        !allCards.some(card =>
          card["タイトル"] === currentTitle
        )
      ) {
        currentTitle = "ALL";
      }

      const fetchTime = Date.now();

      localStorage.setItem(
        CACHE_KEY,
        JSON.stringify(data)
      );

      localStorage.setItem(
        CACHE_TIME_KEY,
        String(fetchTime)
      );

      document
        .getElementById("loading")
        .classList.add("hidden");

      renderTitleSelect(allCards);

      filterCards();

      updateFetchTime(fetchTime);

      if (button) {
        button.textContent = "✅ 更新完了";
      }

    })
    .catch(error => {

      console.error("価格取得エラー:", error);

      alert(
        "価格の更新に失敗しました。\n" +
        "表示中の価格は最新とは限りません。\n" +
        "時間をおいて再度お試しください。"
      );

      if (button) {
        button.textContent = "⚠️ 更新失敗";
      }

    })
    .finally(() => {

      isFetchingCards = false;

      if (button) {

        button.disabled = false;

        setTimeout(() => {
          if (!isFetchingCards) {
            button.textContent =
              "🔄 最新の買取価格に更新";
          }
        }, 2000);

      }

    });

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
