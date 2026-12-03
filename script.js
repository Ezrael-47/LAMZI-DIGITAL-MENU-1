(() => {
'use strict';

// ===== utils.js =====
const qs  = (sel, root = document) => root.querySelector(sel);
const qsa = (sel, root = document) => [...root.querySelectorAll(sel)];

const FA_DIGITS = ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'];

function toPersianDigits(value) {
  return String(value).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

function formatPrice(price) {
  if (price === null || price === undefined || price === '') {
    return 'قیمت اعلام نشده';
  }
  const numeric = Number(price);
  if (!Number.isFinite(numeric)) return 'قیمت اعلام نشده';
  return `${toPersianDigits(numeric.toLocaleString('en-US'))} تومان`;
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function debounce(fn, wait = 200) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// ===== data-loader.js =====
const ENDPOINTS = {
  products: 'products.json',
  categories: 'categories.json',
};

async function loadJSON(url) {
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) {
    throw new Error(`دریافت ${url} ناموفق بود (HTTP ${response.status})`);
  }
  return response.json();
}

function validate(products, categories) {
  const categoryIds = new Set(categories.map((c) => c.id));
  const productIds = new Set();

  for (const product of products) {
    if (productIds.has(product.id)) console.warn(`[LAMZI] شناسه تکراری: ${product.id}`);
    productIds.add(product.id);
    if (!categoryIds.has(product.category)) {
      console.warn(`[LAMZI] دسته نامعتبر «${product.category}» در ${product.id}`);
    }
  }

  if (products.length !== 100) {
    console.warn(`[LAMZI] تعداد محصولات ${products.length} است؛ انتظار ۱۰۰ می‌رفت.`);
  }
}

async function loadData() {
  const [productsData, categoriesData] = await Promise.all([
    loadJSON(ENDPOINTS.products),
    loadJSON(ENDPOINTS.categories),
  ]);

  const products = Array.isArray(productsData.products) ? productsData.products : [];
  const categories = Array.isArray(categoriesData.categories) ? categoriesData.categories : [];

  validate(products, categories);
  return { products, categories };
}

// ===== filters.js =====
function createFilterState() {
  return { category: 'all', query: '' };
}

function applyFilters(products, state) {
  const query = state.query.trim().toLowerCase();

  return products.filter((product) => {
    const matchesCategory =
      state.category === 'all' || product.category === state.category;
    if (!matchesCategory) return false;
    if (!query) return true;
    const haystack = `${product.name} ${product.description || ''}`.toLowerCase();
    return haystack.includes(query);
  });
}

// ===== menu.js =====
const ARROW_SVG = `
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none"
       stroke="currentColor" stroke-width="1.6" aria-hidden="true">
    <path d="M19 12H5M11 6l-6 6 6 6" stroke-linecap="round" stroke-linejoin="round"></path>
  </svg>
`;

function productRowHtml(product, index) {
  const number = toPersianDigits(String(index).padStart(2, '0'));

  const priceHtml =
    product.price === null || product.price === undefined
      ? '<span class="product-row__price product-row__price--unset">قیمت اعلام نشده</span>'
      : `<span class="product-row__price">${formatPrice(product.price)}</span>`;

  const badges = [];
  if (product.featured) badges.push('<span class="badge badge--featured">پیشنهاد لمزی</span>');
  if (product.available === false) badges.push('<span class="badge badge--unavailable">ناموجود</span>');

  return `
    <button class="product-row${product.available === false ? ' is-unavailable' : ''}"
            type="button"
            data-open-product="${escapeHtml(product.id)}"
            aria-label="مشاهده جزئیات ${escapeHtml(product.name)}">
      <span class="product-row__num">${number}</span>
      <span class="product-row__main">
        <span class="product-row__name">${escapeHtml(product.name)}${badges.join('')}</span>
        <span class="product-row__desc">${escapeHtml(product.description || '')}</span>
      </span>
      ${priceHtml}
    </button>
  `;
}

function renderMenu(container, products, categories) {
  if (!container) return;

  if (!products.length) {
    container.innerHTML = `
      <div class="menu__empty">
        <p class="menu__empty-title">نتیجه‌ای پیدا نشد</p>
        <p class="menu__empty-text">عبارت جستجو یا دسته‌بندی را تغییر دهید.</p>
      </div>
    `;
    return;
  }

  const order = categories
    .filter((category) => category.id !== 'all')
    .map((category) => category.id);

  const groups = new Map(order.map((id) => [id, []]));
  for (const product of products) {
    if (!groups.has(product.category)) groups.set(product.category, []);
    groups.get(product.category).push(product);
  }

  let index = 0;
  const sections = [];

  for (const [categoryId, items] of groups) {
    if (!items.length) continue;

    const category = categories.find((entry) => entry.id === categoryId)
      || { name: categoryId, nameEn: categoryId };

    const rows = items.map((product) => {
      index += 1;
      return productRowHtml(product, index);
    }).join('');

    sections.push(`
      <section class="menu__group" aria-labelledby="cat-${escapeHtml(categoryId)}">
        <header class="menu__group-head">
          <div>
            <h3 class="menu__group-title" id="cat-${escapeHtml(categoryId)}">
              ${escapeHtml(category.name)}
            </h3>
            <span class="menu__group-en">${escapeHtml(category.nameEn || '')}</span>
          </div>
          <span class="menu__group-count">${toPersianDigits(items.length)} مورد</span>
        </header>
        <div class="menu__rows">${rows}</div>
      </section>
    `);
  }

  container.innerHTML = sections.join('');
}

function renderFeatured(container, items, categories) {
  if (!container) return;

  if (!items.length) {
    container.innerHTML = '<p class="featured__empty">در حال حاضر مورد ویژه‌ای ثبت نشده است.</p>';
    return;
  }

  container.innerHTML = items.map((product, index) => {
    const category = categories.find((entry) => entry.id === product.category);
    return `
      <button class="featured-row" type="button"
              data-open-product="${escapeHtml(product.id)}"
              aria-label="مشاهده جزئیات ${escapeHtml(product.name)}">
        <span class="featured-row__index">${toPersianDigits(String(index + 1).padStart(2, '0'))}</span>
        <span class="featured-row__main">
          <span class="featured-row__name">${escapeHtml(product.name)}</span>
          <span class="featured-row__cat">${escapeHtml(category ? category.name : '')}</span>
        </span>
        <span class="featured-row__arrow">${ARROW_SVG}</span>
      </button>
    `;
  }).join('');
}

// ===== search.js =====
function initSearch(input, onChange) {
  if (!input) return () => {};

  const handleInput = debounce((event) => {
    onChange(event.target.value);
  }, 180);

  input.addEventListener('input', handleInput);
  return () => input.removeEventListener('input', handleInput);
}

// ===== modal.js =====
let modalElement = null;
let contentElement = null;
let lastFocusedElement = null;

function initModal() {
  modalElement = document.getElementById('product-modal');
  if (!modalElement) return;
  contentElement = modalElement.querySelector('.modal__content');

  modalElement.addEventListener('click', (event) => {
    if (event.target.closest('[data-close]')) closeModal();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modalElement.classList.contains('is-open')) {
      closeModal();
    }
  });
}

function openModal(product, category) {
  if (!modalElement || !contentElement) return;
  lastFocusedElement = document.activeElement;

  const serial = String(product.id).split('-')[1] || '';

  contentElement.innerHTML = `
    <p class="modal__label">
      ${escapeHtml(category?.nameEn || 'LAMZI')} — ${toPersianDigits(serial)}
    </p>
    <h3 class="modal__title" id="modal-title">${escapeHtml(product.name)}</h3>
    <p class="modal__cat">${escapeHtml(category?.name || '')}</p>
    <p class="modal__desc">${escapeHtml(product.description || 'توضیحات نمونه محصول')}</p>

    <dl class="modal__meta">
      <div><dt>قیمت</dt><dd>${formatPrice(product.price)}</dd></div>
      <div><dt>وضعیت</dt><dd>${product.available === false ? 'ناموجود' : 'موجود'}</dd></div>
      <div><dt>دسته‌بندی</dt><dd>${escapeHtml(category?.name || '—')}</dd></div>
      <div><dt>کد محصول</dt><dd class="modal__code">${escapeHtml(product.id)}</dd></div>
    </dl>

    ${product.demo ? '<p class="modal__demo">این یک محصول نمونه است — داده‌های آن در فایل products.json قابل ویرایش است.</p>' : ''}
  `;

  modalElement.classList.add('is-open');
  modalElement.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
  modalElement.querySelector('.modal__close')?.focus();
}

function closeModal() {
  if (!modalElement) return;
  modalElement.classList.remove('is-open');
  modalElement.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
  lastFocusedElement?.focus?.();
  lastFocusedElement = null;
}

// ===== navigation.js =====
function initNavigation() {
  const header = document.getElementById('site-header');
  const toggle = document.getElementById('nav-toggle');
  const mobileMenu = document.getElementById('mobile-menu');
  const toTopButton = document.getElementById('to-top');

  const setMenuOpen = (open) => {
    if (!toggle || !mobileMenu) return;
    toggle.setAttribute('aria-expanded', String(open));
    mobileMenu.classList.toggle('is-open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('menu-open', open);
  };

  if (toggle && mobileMenu) {
    toggle.addEventListener('click', () => {
      const isOpen = toggle.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isOpen);
    });
    mobileMenu.addEventListener('click', (event) => {
      if (event.target.closest('a')) setMenuOpen(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth >= 900) setMenuOpen(false);
    });
  }

  const handleScroll = () => {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 12);
    if (toTopButton) toTopButton.classList.toggle('is-visible', window.scrollY > 600);
  };

  handleScroll();
  window.addEventListener('scroll', handleScroll, { passive: true });

  toTopButton?.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  });

  const sections = ['hero', 'menu', 'featured', 'about', 'location']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const navLinks = qsa('.nav__link');

  if ('IntersectionObserver' in window && sections.length) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          const isActive = link.getAttribute('href') === `#${entry.target.id}`;
          link.classList.toggle('is-active', isActive);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    sections.forEach((section) => observer.observe(section));
  }

  const yearElement = document.getElementById('footer-year');
  if (yearElement) {
    try {
      yearElement.textContent = new Intl.DateTimeFormat('fa-IR', { year: 'numeric' }).format(new Date());
    } catch {
      yearElement.textContent = '۱۴۰۴';
    }
  }
}

// ===== animations.js =====
function initReveal() {
  const elements = qsa('[data-reveal]');
  if (!elements.length) return;

  if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
    elements.forEach((element) => element.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });

  elements.forEach((element) => observer.observe(element));
}

// ===== app.js =====
async function initApp() {
  initNavigation();
  initModal();
  initReveal();

  const menuBody = qs('#menu-body');
  const featuredList = qs('#featured-list');
  const countElement = qs('#menu-count');
  const chipsElement = qs('#category-chips');
  const searchInput = qs('#menu-search');

  const state = createFilterState();
  let allProducts = [];
  let categories = [];
  const productById = new Map();

  function openProductById(id) {
    const product = productById.get(id);
    if (!product) return;
    const category = categories.find((entry) => entry.id === product.category);
    openModal(product, category);
  }

  function renderResults() {
    const filtered = applyFilters(allProducts, state);
    renderMenu(menuBody, filtered, categories);
    if (countElement) {
      countElement.textContent =
        `نمایش ${toPersianDigits(filtered.length)} از ${toPersianDigits(allProducts.length)} محصول`;
    }
  }

  function renderChips(container) {
    container.innerHTML = categories.map((category) => `
      <button class="chip${category.id === state.category ? ' is-active' : ''}"
              type="button" role="tab"
              aria-selected="${category.id === state.category}"
              data-category="${category.id}">
        ${category.name}
      </button>
    `).join('');

    container.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-category]');
      if (!chip) return;
      state.category = chip.dataset.category;
      qsa('.chip', container).forEach((element) => {
        const isActive = element === chip;
        element.classList.toggle('is-active', isActive);
        element.setAttribute('aria-selected', String(isActive));
      });
      renderResults();
    });
  }

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-open-product]');
    if (trigger) openProductById(trigger.dataset.openProduct);
  });

  try {
    const data = await loadData();
    allProducts = data.products;
    categories = data.categories;
    allProducts.forEach((product) => productById.set(product.id, product));

    renderChips(chipsElement);
    renderFeatured(
      featuredList,
      allProducts.filter((product) => product.featured),
      categories
    );
    renderResults();

    initSearch(searchInput, (value) => {
      state.query = value;
      renderResults();
    });
  } catch (error) {
    console.error('[LAMZI] خطا در بارگذاری داده‌ها:', error);

    if (menuBody) {
      menuBody.innerHTML = `
        <div class="menu__error">
          <strong>بارگذاری منو ناموفق بود.</strong><br>
          لطفاً صفحه را از طریق یک سرور محلی (مثل <code>npx serve</code> یا
          افزونه Live Server) باز کنید. باز کردن فایل با <code>file://</code>
          مانع از خواندن فایل‌های JSON می‌شود.
        </div>
      `;
    }
    if (featuredList) {
      featuredList.innerHTML = '<p class="featured__empty">پیشنهادها در دسترس نیستند.</p>';
    }
    if (countElement) countElement.textContent = '';
  }
}

initApp();
})();
