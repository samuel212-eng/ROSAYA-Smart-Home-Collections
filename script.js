let products = [
  {
    id: "rosaya-hub",
    name: "ROSAYA Home Hub Max",
    category: "lighting",
    price: 15470,
    oldPrice: 19370,
    rating: 4.9,
    sold: 1280,
    express: true,
    deal: true,
    seller: "ROSAYA Official",
    description: "Central smart home controller for lights, sensors, plugs, routines, and voice scenes.",
    image: "https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "doorbell-cam",
    name: "ViewGuard Doorbell Camera",
    category: "security",
    price: 21970,
    oldPrice: 28470,
    rating: 4.8,
    sold: 920,
    express: true,
    deal: true,
    seller: "SecureNest",
    description: "2K video doorbell with motion zones, night vision, chime alerts, and two-way audio.",
    image: "https://images.unsplash.com/photo-1557324232-b8917d3c3dcb?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "aura-bulbs",
    name: "AuraColor Smart Bulbs 4-Pack",
    category: "lighting",
    price: 8320,
    oldPrice: 10270,
    rating: 4.7,
    sold: 2400,
    express: true,
    deal: true,
    seller: "Luma Labs",
    description: "Color-changing bulbs with schedules, scenes, dimming, and app or voice control.",
    image: "https://images.unsplash.com/photo-1581090464777-f3220bbe1b8b?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "smart-lock",
    name: "KeyFree Smart Lock Pro",
    category: "security",
    price: 29770,
    oldPrice: 33670,
    rating: 4.8,
    sold: 670,
    express: false,
    deal: false,
    seller: "LockLine",
    description: "Fingerprint, keypad, app access, guest codes, and auto-lock for front doors.",
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "thermostat",
    name: "BreezeIQ Smart Thermostat",
    category: "climate",
    price: 24440,
    oldPrice: 31070,
    rating: 4.6,
    sold: 760,
    express: true,
    deal: true,
    seller: "EcoNest",
    description: "Adaptive temperature schedules, energy reports, and room-aware comfort controls.",
    image: "https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "air-monitor",
    name: "PureRoom Air Quality Monitor",
    category: "climate",
    price: 12480,
    oldPrice: 15080,
    rating: 4.5,
    sold: 430,
    express: true,
    deal: false,
    seller: "FreshSense",
    description: "Tracks CO2, humidity, temperature, and air quality with app alerts.",
    image: "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "soundbar",
    name: "CinemaSync Smart Soundbar",
    category: "entertainment",
    price: 38870,
    oldPrice: 45370,
    rating: 4.7,
    sold: 540,
    express: false,
    deal: true,
    seller: "WaveHaus",
    description: "Voice-ready soundbar with room tuning, wireless sub pairing, and streaming apps.",
    image: "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=700&q=80"
  },
  {
    id: "smart-display",
    name: "KitchenView Smart Display",
    category: "kitchen",
    price: 18460,
    oldPrice: 21970,
    rating: 4.6,
    sold: 810,
    express: true,
    deal: false,
    seller: "HomeOS Market",
    description: "Recipe screen, video calls, timers, shopping lists, and kitchen device control.",
    image: "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=700&q=80"
  }
];

const state = {
  category: "all",
  maxPrice: 65000,
  search: "",
  sort: "featured",
  expressOnly: false,
  dealsOnly: false,
  cart: new Map(),
  wishlist: new Set()
};

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "KES",
  maximumFractionDigits: 0
});

const productGrid = document.querySelector("[data-products]");
const emptyState = document.querySelector("[data-empty]");
const headerSearch = document.querySelector("[data-search]");
const sideSearch = document.querySelector("[data-search-side]");
const priceInput = document.querySelector("[data-price]");
const priceLabel = document.querySelector("[data-price-label]");
const sortInput = document.querySelector("[data-sort]");
const expressInput = document.querySelector("[data-express]");
const dealsInput = document.querySelector("[data-deals-only]");
const cartDrawer = document.querySelector("[data-cart-drawer]");
const cartItems = document.querySelector("[data-cart-items]");
const cartEmpty = document.querySelector("[data-cart-empty]");
const subtotalEl = document.querySelector("[data-subtotal]");
const shippingEl = document.querySelector("[data-shipping]");
const totalEl = document.querySelector("[data-total]");
const cartCount = document.querySelector("[data-cart-count]");
const cartCountBottom = document.querySelector("[data-cart-count-bottom]");
const quickView = document.querySelector("[data-quick-view]");
const quickContent = document.querySelector("[data-quick-content]");
const promoTrack = document.querySelector("[data-promo-track]");
const checkoutModal = document.querySelector("[data-checkout-modal]");
const checkoutStatus = document.querySelector("[data-checkout-status]");
const mpesaPhone = document.querySelector("[data-mpesa-phone]");
const accountModal = document.querySelector("[data-account-modal]");
const accountStatus = document.querySelector("[data-account-status]");
const accountTitle = document.querySelector("[data-account-title]");
const loginPanel = document.querySelector("[data-login-panel]");
const registerPanel = document.querySelector("[data-register-panel]");
const ordersPanel = document.querySelector("[data-orders-panel]");
let promoTimer;
let statusTimer;
let currentUser = null;

function discount(product) {
  return Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100);
}

function visibleProducts() {
  const query = state.search.trim().toLowerCase();
  return products.filter((product) => {
    const categoryMatch = state.category === "all" || product.category === state.category;
    const priceMatch = product.price <= state.maxPrice;
    const expressMatch = !state.expressOnly || product.express;
    const dealMatch = !state.dealsOnly || product.deal;
    const searchMatch = !query || `${product.name} ${product.description} ${product.seller} ${product.category}`.toLowerCase().includes(query);
    return categoryMatch && priceMatch && expressMatch && dealMatch && searchMatch;
  }).sort((a, b) => {
    if (state.sort === "price-low") return a.price - b.price;
    if (state.sort === "price-high") return b.price - a.price;
    if (state.sort === "rating") return b.rating - a.rating;
    if (state.sort === "discount") return discount(b) - discount(a);
    return products.indexOf(a) - products.indexOf(b);
  });
}

function renderProducts() {
  const items = visibleProducts();
  productGrid.innerHTML = items.map((product) => `
    <article class="product-card">
      <button class="wish-button ${state.wishlist.has(product.id) ? "saved" : ""}" type="button" data-wish="${product.id}" aria-label="Save ${product.name}">♥</button>
      <img src="${product.image}" alt="${product.name}">
      <div class="product-info">
        <div class="badge-row">
          ${product.express ? "<span>Express</span>" : "<span>Standard</span>"}
          ${product.deal ? `<span>${discount(product)}% off</span>` : ""}
          ${product.stock <= 0 ? "<span>Sold out</span>" : `<span>${product.stock} left</span>`}
        </div>
        <h3>${product.name}</h3>
        <p>${product.description}</p>
        <div class="market-meta">
          <span>${product.rating} stars</span>
          <span>${product.sold.toLocaleString()} sold</span>
        </div>
        <small>Sold by ${product.seller}</small>
        <div class="price-row">
          <div>
            <strong>${money.format(product.price)}</strong>
            <span>${money.format(product.oldPrice)}</span>
          </div>
          <button class="add-button" type="button" data-add="${product.id}" ${product.stock <= 0 ? "disabled" : ""}>Add</button>
        </div>
        <button class="quick-button" type="button" data-quick="${product.id}">Quick view</button>
      </div>
    </article>
  `).join("");
  emptyState.hidden = items.length > 0;
}

async function loadProducts() {
  try {
    const response = await fetch("/api/products");
    if (response.ok) {
      products = await response.json();
      renderProducts();
    }
  } catch {
    renderProducts();
  }
}

function syncSearch(value) {
  state.search = value;
  headerSearch.value = value;
  sideSearch.value = value;
  renderProducts();
}

function setCategory(category) {
  state.category = category;
  document.querySelectorAll("[data-category]").forEach((button) => {
    button.classList.toggle("active", button.dataset.category === category);
  });
  renderProducts();
}

function addToCart(id) {
  state.cart.set(id, (state.cart.get(id) || 0) + 1);
  renderCart();
}

function changeQuantity(id, delta) {
  const next = (state.cart.get(id) || 0) + delta;
  if (next <= 0) state.cart.delete(id);
  else state.cart.set(id, next);
  renderCart();
}

function renderCart() {
  const items = [...state.cart.entries()].map(([id, quantity]) => {
    const product = products.find((item) => item.id === id);
    return { ...product, quantity };
  });

  cartItems.innerHTML = items.map((item) => `
    <article class="cart-item">
      <img src="${item.image}" alt="${item.name}">
      <div>
        <h3>${item.name}</h3>
        <p>${money.format(item.price)} each</p>
        <div class="qty-row">
          <button type="button" data-qty="${item.id}" data-delta="-1" aria-label="Remove one ${item.name}">-</button>
          <strong>${item.quantity}</strong>
          <button type="button" data-qty="${item.id}" data-delta="1" aria-label="Add one ${item.name}">+</button>
        </div>
      </div>
    </article>
  `).join("");

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shipping = subtotal === 0 || subtotal >= 13000 ? 0 : 950;
  cartEmpty.classList.toggle("visible", items.length === 0);
  subtotalEl.textContent = money.format(subtotal);
  shippingEl.textContent = shipping === 0 ? "Free" : money.format(shipping);
  totalEl.textContent = money.format(subtotal + shipping);
  const quantity = items.reduce((sum, item) => sum + item.quantity, 0);
  cartCount.textContent = quantity;
  cartCountBottom.textContent = quantity;
}

function cartPayload() {
  return [...state.cart.entries()].map(([id, quantity]) => ({ id, quantity }));
}

function showQuickView(id) {
  const product = products.find((item) => item.id === id);
  quickContent.innerHTML = `
    <img src="${product.image}" alt="${product.name}">
    <div>
      <p class="eyebrow">${product.category}</p>
      <h2>${product.name}</h2>
      <p>${product.description}</p>
      <div class="market-meta"><span>${product.rating} stars</span><span>${product.sold.toLocaleString()} sold</span><span>${product.express ? "Express delivery" : "Standard delivery"}</span></div>
      <div class="price-row modal-price"><strong>${money.format(product.price)}</strong><span>${money.format(product.oldPrice)}</span></div>
      <button class="button primary" type="button" data-add="${product.id}">Add to cart</button>
    </div>
  `;
  quickView.showModal();
}

function slidePromo(direction = 1) {
  const firstSlide = promoTrack.querySelector("article");
  if (!firstSlide) return;

  const slideWidth = firstSlide.getBoundingClientRect().width + 14;
  const maxScroll = promoTrack.scrollWidth - promoTrack.clientWidth - 4;

  if (direction > 0 && promoTrack.scrollLeft >= maxScroll) {
    promoTrack.scrollTo({ left: 0, behavior: "smooth" });
    return;
  }

  if (direction < 0 && promoTrack.scrollLeft <= 4) {
    promoTrack.scrollTo({ left: promoTrack.scrollWidth, behavior: "smooth" });
    return;
  }

  promoTrack.scrollBy({ left: slideWidth * direction, behavior: "smooth" });
}

function startPromoSlider() {
  stopPromoSlider();
  promoTimer = window.setInterval(() => slidePromo(1), 3500);
}

async function startMpesaCheckout() {
  if (!currentUser) {
    checkoutStatus.className = "checkout-status error";
    checkoutStatus.textContent = "Please login before paying.";
    accountModal.showModal();
    return;
  }

  checkoutStatus.className = "checkout-status";
  checkoutStatus.textContent = "Sending STK push...";

  try {
    const response = await fetch("/api/checkout/mpesa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phone: mpesaPhone.value,
        items: cartPayload()
      })
    });
    const result = await response.json();

    if (!response.ok) {
      checkoutStatus.classList.add("error");
      checkoutStatus.textContent = result.error || "Could not start M-Pesa checkout.";
      return;
    }

    checkoutStatus.classList.add("success");
    checkoutStatus.textContent = `${result.message} Amount: ${money.format(result.amount)}.`;
    pollPaymentStatus(result.checkoutRequestId);
  } catch (error) {
    checkoutStatus.classList.add("error");
    checkoutStatus.textContent = "Start the backend server first, then try again.";
  }
}

function pollPaymentStatus(checkoutRequestId) {
  window.clearInterval(statusTimer);
  statusTimer = window.setInterval(async () => {
    const response = await fetch(`/api/checkout/status/${encodeURIComponent(checkoutRequestId)}`);
    const result = await response.json();

    if (result.status === "paid") {
      window.clearInterval(statusTimer);
      checkoutStatus.className = "checkout-status success";
      checkoutStatus.textContent = "Payment received. Thank you for shopping with ROSAYA.";
      state.cart.clear();
      renderCart();
      loadProducts();
      loadOrders();
    }

    if (result.status === "failed") {
      window.clearInterval(statusTimer);
      checkoutStatus.className = "checkout-status error";
      checkoutStatus.textContent = result.resultDescription || "M-Pesa payment was not completed.";
    }
  }, 3000);
}

async function loadMe() {
  const response = await fetch("/api/auth/me");
  const result = await response.json();
  currentUser = result.user;
  document.querySelectorAll("[data-account-open]").forEach((button) => {
    button.textContent = currentUser ? currentUser.name.split(" ")[0] : "Account";
  });
}

async function authRequest(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Account request failed.");
  currentUser = result;
  await loadMe();
  accountStatus.className = "checkout-status success";
  accountStatus.textContent = `Logged in as ${currentUser.name}.`;
}

async function loadOrders() {
  if (!currentUser) {
    ordersPanel.innerHTML = "<p>Please login to view your orders.</p>";
    return;
  }

  const response = await fetch("/api/orders");
  const orders = await response.json();
  ordersPanel.innerHTML = orders.map((order) => `
    <article>
      <strong>${order.id}</strong>
      <span>${money.format(order.total)}</span>
      <span>${order.status}</span>
      <span>${order.delivery ? `Tracking: ${order.delivery.trackingNumber}` : "Delivery pending"}</span>
    </article>
  `).join("") || "<p>No orders yet.</p>";
}

function showAccountTab(tab) {
  document.querySelectorAll("[data-account-tab]").forEach((button) => {
    button.classList.toggle("active", button.dataset.accountTab === tab);
  });
  loginPanel.hidden = tab !== "login";
  registerPanel.hidden = tab !== "register";
  ordersPanel.hidden = tab !== "orders";
  accountTitle.textContent = tab === "orders" ? "Your order history" : "Login or create account";
  if (tab === "orders") loadOrders();
}

function stopPromoSlider() {
  if (promoTimer) window.clearInterval(promoTimer);
}

document.addEventListener("click", (event) => {
  const addButton = event.target.closest("[data-add]");
  const qtyButton = event.target.closest("[data-qty]");
  const categoryButton = event.target.closest("[data-category]");
  const categoryLink = event.target.closest("[data-category-link]");
  const wishButton = event.target.closest("[data-wish]");
  const quickButton = event.target.closest("[data-quick]");

  if (addButton) {
    addToCart(addButton.dataset.add);
    cartDrawer.classList.add("open");
    cartDrawer.setAttribute("aria-hidden", "false");
  }

  if (qtyButton) changeQuantity(qtyButton.dataset.qty, Number(qtyButton.dataset.delta));
  if (categoryButton) setCategory(categoryButton.dataset.category);
  if (categoryLink) setCategory(categoryLink.dataset.categoryLink);

  if (wishButton) {
    const id = wishButton.dataset.wish;
    if (state.wishlist.has(id)) state.wishlist.delete(id);
    else state.wishlist.add(id);
    renderProducts();
  }

  if (quickButton) showQuickView(quickButton.dataset.quick);

  if (event.target.closest("[data-cart-close]") || event.target === cartDrawer) {
    cartDrawer.classList.remove("open");
    cartDrawer.setAttribute("aria-hidden", "true");
  }

  if (event.target.closest(".cart-toggle")) {
    cartDrawer.classList.add("open");
    cartDrawer.setAttribute("aria-hidden", "false");
  }

  if (event.target.closest("[data-slide-next]")) {
    slidePromo(1);
  }

  if (event.target.closest("[data-slide-prev]")) {
    slidePromo(-1);
  }

  if (event.target.closest("[data-featured-add]")) {
    addToCart("rosaya-hub");
    cartDrawer.classList.add("open");
    cartDrawer.setAttribute("aria-hidden", "false");
  }

  if (event.target.closest("[data-quick-close]")) quickView.close();

  if (event.target.closest("[data-checkout]")) {
    if (state.cart.size === 0) return;
    checkoutStatus.className = "checkout-status";
    checkoutStatus.textContent = "";
    checkoutModal.showModal();
  }

  if (event.target.closest("[data-checkout-close]")) {
    checkoutModal.close();
  }

  if (event.target.closest("[data-mpesa-pay]")) {
    startMpesaCheckout();
  }

  if (event.target.closest("[data-account-open]")) {
    accountStatus.textContent = currentUser ? `Logged in as ${currentUser.name}.` : "";
    accountModal.showModal();
  }

  if (event.target.closest("[data-account-close]")) accountModal.close();

  const accountTab = event.target.closest("[data-account-tab]");
  if (accountTab) showAccountTab(accountTab.dataset.accountTab);

  if (event.target.closest("[data-login-button]")) {
    authRequest("/api/auth/login", {
      email: document.querySelector("[data-login-email]").value,
      password: document.querySelector("[data-login-password]").value
    }).catch((error) => {
      accountStatus.className = "checkout-status error";
      accountStatus.textContent = error.message;
    });
  }

  if (event.target.closest("[data-register-button]")) {
    authRequest("/api/auth/register", {
      name: document.querySelector("[data-register-name]").value,
      email: document.querySelector("[data-register-email]").value,
      password: document.querySelector("[data-register-password]").value
    }).catch((error) => {
      accountStatus.className = "checkout-status error";
      accountStatus.textContent = error.message;
    });
  }

  if (event.target.closest("[data-logout-button]")) {
    fetch("/api/auth/logout", { method: "POST" }).then(() => {
      currentUser = null;
      loadMe();
      accountStatus.className = "checkout-status";
      accountStatus.textContent = "Logged out.";
    });
  }
});

document.querySelector(".header-search").addEventListener("submit", (event) => {
  event.preventDefault();
  document.querySelector("#shop").scrollIntoView({ behavior: "smooth" });
});

headerSearch.addEventListener("input", (event) => syncSearch(event.target.value));
sideSearch.addEventListener("input", (event) => syncSearch(event.target.value));
priceInput.addEventListener("input", (event) => {
  state.maxPrice = Number(event.target.value);
  priceLabel.textContent = money.format(state.maxPrice);
  renderProducts();
});
sortInput.addEventListener("change", (event) => {
  state.sort = event.target.value;
  renderProducts();
});
expressInput.addEventListener("change", (event) => {
  state.expressOnly = event.target.checked;
  renderProducts();
});
dealsInput.addEventListener("change", (event) => {
  state.dealsOnly = event.target.checked;
  renderProducts();
});

promoTrack.addEventListener("mouseenter", stopPromoSlider);
promoTrack.addEventListener("mouseleave", startPromoSlider);
promoTrack.addEventListener("focusin", stopPromoSlider);
promoTrack.addEventListener("focusout", startPromoSlider);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    cartDrawer.classList.remove("open");
    cartDrawer.setAttribute("aria-hidden", "true");
  }
});

loadMe();
loadProducts();
renderCart();
startPromoSlider();
