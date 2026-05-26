const moneyAdmin = new Intl.NumberFormat("en-KE", {
  style: "currency",
  currency: "KES",
  maximumFractionDigits: 0
});

const adminLogin = document.querySelector("[data-admin-login]");
const adminDashboard = document.querySelector("[data-admin-dashboard]");
const adminMessage = document.querySelector("[data-admin-message]");
const statsEl = document.querySelector("[data-admin-stats]");
const productsEl = document.querySelector("[data-admin-products]");
const ordersEl = document.querySelector("[data-admin-orders]");
const deliveriesEl = document.querySelector("[data-admin-deliveries]");

document.querySelector("[data-admin-login-button]").addEventListener("click", async () => {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: document.querySelector("[data-admin-email]").value,
      password: document.querySelector("[data-admin-password]").value
    })
  });
  const result = await response.json();
  if (!response.ok || result.role !== "admin") {
    adminMessage.textContent = result.error || "Admin access required.";
    return;
  }
  await loadAdmin();
});

document.querySelector("[data-admin-refresh]").addEventListener("click", loadAdmin);

async function loadAdmin() {
  const [summary, products, orders, deliveries] = await Promise.all([
    api("/api/admin/summary"),
    api("/api/admin/products"),
    api("/api/admin/orders"),
    api("/api/admin/deliveries")
  ]);

  adminLogin.hidden = true;
  adminDashboard.hidden = false;
  statsEl.innerHTML = `
    <article><span>Products</span><strong>${summary.products}</strong></article>
    <article><span>Orders</span><strong>${summary.orders}</strong></article>
    <article><span>Paid orders</span><strong>${summary.paidOrders}</strong></article>
    <article><span>Revenue</span><strong>${moneyAdmin.format(summary.revenue)}</strong></article>
  `;

  productsEl.innerHTML = products.map((product) => `
    <article>
      <strong>${product.name}</strong>
      <span>${moneyAdmin.format(product.price)}</span>
      <span>Stock: ${product.stock}</span>
      <span>${product.stock <= product.lowStockAt ? "Low stock" : "In stock"}</span>
    </article>
  `).join("");

  ordersEl.innerHTML = orders.map((order) => `
    <article>
      <strong>${order.id}</strong>
      <span>${order.customerName}</span>
      <span>${moneyAdmin.format(order.total)}</span>
      <span>${order.status}</span>
    </article>
  `).join("") || "<p>No orders yet.</p>";

  deliveriesEl.innerHTML = deliveries.map((delivery) => `
    <article>
      <strong>${delivery.trackingNumber}</strong>
      <span>${delivery.orderId}</span>
      <span>${delivery.carrier}</span>
      <span>${delivery.status}</span>
    </article>
  `).join("") || "<p>No deliveries yet.</p>";
}

async function api(url) {
  const response = await fetch(url);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Admin request failed.");
  return result;
}
