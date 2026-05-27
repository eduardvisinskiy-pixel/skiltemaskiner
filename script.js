const feedUrl = "products.xml";

let allProducts = [];
let activeProducts = [];
let visibleProductsCount = 8;

const container = document.getElementById("products");
const searchInput = document.getElementById("searchInput");
const loadMoreBtn = document.getElementById("loadMoreBtn");

const filterToggle = document.getElementById("filterToggle");
const filtersPanel = document.getElementById("filtersPanel");

const categoryFilter = document.getElementById("categoryFilter");
const subCategoryFilter = document.getElementById("subCategoryFilter");
const brandFilter = document.getElementById("brandFilter");
const sortFilter = document.getElementById("sortFilter");

const applyFiltersButton = document.getElementById("applyFilters");
const resetFiltersButton = document.getElementById("resetFilters");

const productModal = document.getElementById("productModal");
const modalBody = document.getElementById("modalBody");
const closeModal = document.getElementById("closeModal");

/* =========================
   LOAD PRODUCTS
========================= */

async function loadProducts() {
  try {
    const response = await fetch(feedUrl);

    if (!response.ok) {
      throw new Error("Feed kunne ikke hentes");
    }

    const text = await response.text();

    allProducts = parseXmlProducts(text);

    updateCategoryOptions();
    updateSubCategoryOptions();
    updateBrandOptions();

    applyFilters();
  } catch (error) {
    console.error("Fejl ved hentning af data:", error);

    container.innerHTML = `
      <p class="message">
        Kunne ikke indlæse produkter.
      </p>
    `;
  }
}

/* =========================
   XML PARSER
========================= */

function parseXmlProducts(xmlText) {
  const parser = new DOMParser();
  const xml = parser.parseFromString(xmlText, "application/xml");

  const products = [...xml.querySelectorAll("product")];

  return products.map(product => ({
    id: product.querySelector("id")?.textContent.trim() || "",
    title: product.querySelector("title")?.textContent.trim() || "",
    sku: product.querySelector("sku")?.textContent.trim() || "",
    ean: product.querySelector("ean")?.textContent.trim() || "",
    price: product.querySelector("price")?.textContent.trim() || "",
    sale_price: product.querySelector("sale_price")?.textContent.trim() || "",
    category: product.querySelector("category")?.textContent.trim() || "",
    brand: product.querySelector("brand")?.textContent.trim() || "",
    grade: product.querySelector("grade")?.textContent.trim() || "",
    image: product.querySelector("image")?.textContent.trim() || "",
    stock: product.querySelector("stock")?.textContent.trim() || "",
    link: product.querySelector("link")?.textContent.trim() || "",
    description: product.querySelector("description")?.textContent.trim() || "",
    long_description: product.querySelector("long_description")?.textContent.trim() || ""
  }));
}

/* =========================
   CATEGORY SYSTEM
========================= */

function cleanCategory(category) {
  return String(category)
    .replace(/_/g, " ")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, char => char.toUpperCase());
}

function getMainCategory(product) {
  const raw = String(product.category || "").toLowerCase().trim();

  if (raw.startsWith("maskiner_") || raw === "maskiner") {
    return "Maskiner";
  }

  if (raw.startsWith("materialer_") || raw === "materialer") {
    return "Materialer";
  }

  if (raw.startsWith("tilbehoer_") || raw === "tilbehoer") {
    return "Tilbehør";
  }

  return "Andet";
}

function getSubCategory(product) {
  const raw = String(product.category || "").trim();

  if (!raw) return "Andet";

  const parts = raw.split("_");

  if (parts.length < 2) {
    return "Andet";
  }

 return cleanCategory(parts[1] || "Andet");
}

/* =========================
   BRAND
========================= */

function getBrand(product) {
  if (product.brand && product.brand.trim()) {
    return product.brand.trim();
  }

  const title = (product.title || "").toLowerCase();
  const category = (product.category || "").toLowerCase();

  const knownBrands = [
  "Chemica",
  "Oracal",
  "Brother",
  "Secabo",
  "Roland",
  "Redsail",
  "Creality",
  "Bambu",
  "Graphtec",
  "Stahls",
  "GCC",
  "Sawgrass",
  "SignPal",
  "Sure Cuts A Lot",
  "Mimaki",
  "Gerber",
  "Anagraph",
  "MaxArmour",
  "Siser",
  "Epson",
  "Canon",
  "HP"
];

  const foundBrand = knownBrands.find(brand =>
    title.includes(brand.toLowerCase()) ||
    category.includes(brand.toLowerCase())
  );

  return foundBrand || "Andre mærker";
}

/* =========================
   PRODUCT DATA
========================= */

function getProductData(product) {
  const normalPrice =
    product.price &&
    product.price !== "0" &&
    product.price !== "0 DKK"
      ? product.price
      : null;

  const salePrice =
    product.sale_price &&
    product.sale_price !== "0" &&
    product.sale_price !== "0 DKK"
      ? product.sale_price
      : null;

  const finalPrice = salePrice || normalPrice || null;

  return {
    id: product.id || "",
    sku: product.sku || "",
    ean: product.ean || "",
    name: product.title || "Ukendt produkt",
    image: product.image || "",
    url: product.link || "#",

    mainCategory: getMainCategory(product),
    subCategory: getSubCategory(product),
    brand: getBrand(product),

    price: finalPrice,
    normalPrice,
    salePrice,

    stock: product.stock || "0",
    description: product.description || "",
    longDescription: product.long_description || product.description || ""
  };
}

/* =========================
   HELPERS
========================= */

function stripHtml(html) {
  const div = document.createElement("div");
  div.innerHTML = html || "";
  return div.textContent || div.innerText || "";
}

function getShortText(html, maxLength = 350) {
  const text = stripHtml(html).trim();

  return text.length > maxLength
    ? text.slice(0, maxLength).trim() + "..."
    : text;
}

function getNumericPrice(price) {
  if (!price) return 0;

  const number = Number(
    String(price)
      .replace("DKK", "")
      .replace("kr.", "")
      .replace("kr", "")
      .replace(/\./g, "")
      .replace(",", ".")
      .trim()
  );

  return Number.isNaN(number) ? 0 : number;
}

function fillSelect(selectElement, values, defaultText) {
  selectElement.innerHTML = `<option value="">${defaultText}</option>`;

  values.forEach(value => {
    selectElement.innerHTML += `<option value="${value}">${value}</option>`;
  });
}

/* =========================
   FILTER OPTIONS
========================= */

function updateCategoryOptions() {
  const categories = [
    ...new Set(allProducts.map(product => getProductData(product).mainCategory))
  ]
    .filter(Boolean)
    .sort();

  fillSelect(categoryFilter, categories, "Alle kategorier");
}

function updateSubCategoryOptions() {
  const selectedMain = categoryFilter.value;

  let filteredProducts = allProducts;

  if (selectedMain) {
    filteredProducts = allProducts.filter(product => {
      return getProductData(product).mainCategory === selectedMain;
    });
  }

  const subCategories = [
    ...new Set(filteredProducts.map(product => getProductData(product).subCategory))
  ]
    .filter(Boolean)
    .sort();

  fillSelect(subCategoryFilter, subCategories, "Alle underkategorier");
}

function updateBrandOptions() {
  const selectedMain = categoryFilter.value;
  const selectedSub = subCategoryFilter.value;

  let filteredProducts = allProducts;

  if (selectedMain) {
    filteredProducts = filteredProducts.filter(product => {
      return getProductData(product).mainCategory === selectedMain;
    });
  }

  if (selectedSub) {
    filteredProducts = filteredProducts.filter(product => {
      return getProductData(product).subCategory === selectedSub;
    });
  }

  const brands = [
    ...new Set(filteredProducts.map(product => getProductData(product).brand))
  ]
    .filter(Boolean)
    .sort();

  fillSelect(brandFilter, brands, "Alle mærker");
}

/* =========================
   FILTERS
========================= */

function applyFilters() {
  const searchValue = searchInput.value.toLowerCase().trim();
  const selectedMain = categoryFilter.value;
  const selectedSub = subCategoryFilter.value;
  const selectedBrand = brandFilter.value;

  activeProducts = allProducts.filter(product => {
    const item = getProductData(product);

    const searchText = `
      ${item.name}
      ${item.sku}
      ${item.ean}
      ${item.mainCategory}
      ${item.subCategory}
      ${item.brand}
      ${stripHtml(item.description)}
      ${stripHtml(item.longDescription)}
    `.toLowerCase();

    const matchesSearch = !searchValue || searchText.includes(searchValue);
    const matchesMain = !selectedMain || item.mainCategory === selectedMain;
    const matchesSub = !selectedSub || item.subCategory === selectedSub;
    const matchesBrand = !selectedBrand || item.brand === selectedBrand;

    return matchesSearch && matchesMain && matchesSub && matchesBrand;
  });

  activeProducts = sortProducts(activeProducts);
  visibleProductsCount = 8;

  renderProducts(activeProducts);
}

/* =========================
   SORT
========================= */

function sortProducts(products) {
  const sorted = [...products];

  sorted.sort((a, b) => {
    const itemA = getProductData(a);
    const itemB = getProductData(b);

    const priceA = getNumericPrice(itemA.price);
    const priceB = getNumericPrice(itemB.price);

    if (sortFilter.value === "price_low") return priceA - priceB;
    if (sortFilter.value === "price_high") return priceB - priceA;
    if (sortFilter.value === "name_az") return itemA.name.localeCompare(itemB.name);
    if (sortFilter.value === "name_za") return itemB.name.localeCompare(itemA.name);

    return 0;
  });

  return sorted;
}

/* =========================
   RENDER PRODUCTS
========================= */

function renderProducts(products) {
  container.innerHTML = "";

  const visibleProducts = products.slice(0, visibleProductsCount);

  if (!visibleProducts.length) {
    container.innerHTML = `<p class="message">Ingen produkter fundet.</p>`;
    loadMoreBtn.style.display = "none";
    return;
  }

  visibleProducts.forEach(product => {
    const item = getProductData(product);

    const card = document.createElement("article");
    card.className = "product-card";

    card.innerHTML = `
      <div class="product-image">
        <img
          src="${item.image}"
          alt="${item.name}"
          loading="lazy"
          decoding="async"
        >
      </div>

      <h3>${item.name}</h3>

      <span class="badge">${item.subCategory}</span>

      <div class="price-box">
        ${
          item.salePrice && item.normalPrice
            ? `
              <span class="old-price">${item.normalPrice}</span>
              <span class="price">${item.salePrice}</span>
            `
            : item.price
              ? `<span class="price">${item.price}</span>`
              : `<span class="price no-price">Kontakt for pris</span>`
        }
      </div>

      <button class="details-btn" data-id="${item.id}" type="button">
        Åbn
      </button>
    `;

    container.appendChild(card);
  });

  document.querySelectorAll(".details-btn").forEach(button => {
    button.addEventListener("click", () => {
      const product = allProducts.find(
        item => String(item.id) === String(button.dataset.id)
      );

      openProductModal(product);
    });
  });

  loadMoreBtn.style.display =
    visibleProductsCount < products.length ? "block" : "none";
}

/* =========================
   MODAL
========================= */

function openProductModal(product) {
  if (!product) return;

  const item = getProductData(product);

  modalBody.innerHTML = `
    <div class="modal-grid">
      <div class="modal-info">
        <span class="modal-label">Produkt</span>

        <h2>${item.name}</h2>

        <p class="modal-description">
          ${getShortText(item.description || item.longDescription)}
        </p>

        <div class="modal-meta">
          <p><strong>Kategori:</strong> ${item.mainCategory}</p>
          <p><strong>Underkategori:</strong> ${item.subCategory}</p>
          <p><strong>Mærke:</strong> ${item.brand}</p>
        </div>

        <div class="modal-price">
          ${
            item.salePrice && item.normalPrice
              ? `
                <span class="old-price">${item.normalPrice}</span>
                <span>${item.salePrice}</span>
              `
              : item.price
                ? `<span>${item.price}</span>`
                : `<span>Kontakt for pris</span>`
          }
        </div>

        <a href="${item.url}" target="_blank" rel="noopener" class="shop-btn">
          Gå til butik
        </a>

        <button class="back-btn" id="modalBackBtn" type="button">
          Tilbage
        </button>
      </div>

      <div class="modal-details">
        <div class="modal-image">
          <img
            src="${item.image}"
            alt="${item.name}"
            loading="lazy"
            decoding="async"
          >
        </div>

        <div class="long-description">
          ${item.longDescription}
        </div>
      </div>
    </div>
  `;

  productModal.classList.add("active");
  document.body.style.overflow = "hidden";

  document
    .getElementById("modalBackBtn")
    .addEventListener("click", closeProductModal);
}

function closeProductModal() {
  productModal.classList.remove("active");
  document.body.style.overflow = "";
}

/* =========================
   GUIDE TABS
========================= */

function initGuideTabs() {
  const guideTabs = document.querySelectorAll(".guide-tab");
  const guidePanels = document.querySelectorAll(".guide-panel");

  guideTabs.forEach(tab => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.guide;

      guideTabs.forEach(btn => btn.classList.remove("active"));
      guidePanels.forEach(panel => panel.classList.remove("active"));

      tab.classList.add("active");

      const activePanel = document.getElementById(`guide-${target}`);

      if (activePanel) {
        activePanel.classList.add("active");
      }
    });
  });
}

/* =========================
   EVENTS
========================= */

filterToggle.addEventListener("click", () => {
  filtersPanel.classList.toggle("hidden");
});

searchInput.addEventListener("input", () => {
  applyFilters();
});

categoryFilter.addEventListener("change", () => {
  subCategoryFilter.value = "";
  brandFilter.value = "";

  updateSubCategoryOptions();
  updateBrandOptions();

  applyFilters();
});

subCategoryFilter.addEventListener("change", () => {
  brandFilter.value = "";

  updateBrandOptions();

  applyFilters();
});

brandFilter.addEventListener("change", () => {
  applyFilters();
});

sortFilter.addEventListener("change", () => {
  applyFilters();
});

applyFiltersButton.addEventListener("click", () => {
  applyFilters();
  filtersPanel.classList.add("hidden");
});

resetFiltersButton.addEventListener("click", () => {
  searchInput.value = "";

  categoryFilter.value = "";
  subCategoryFilter.value = "";
  brandFilter.value = "";

  sortFilter.value = "default";

  updateSubCategoryOptions();
  updateBrandOptions();

  visibleProductsCount = 8;

  applyFilters();
});

loadMoreBtn.addEventListener("click", () => {
  visibleProductsCount += 8;
  renderProducts(activeProducts);
});

closeModal.addEventListener("click", closeProductModal);

productModal.addEventListener("click", event => {
  if (event.target === productModal) {
    closeProductModal();
  }
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeProductModal();
  }
});

/* =========================
   START
========================= */

initGuideTabs();
loadProducts();