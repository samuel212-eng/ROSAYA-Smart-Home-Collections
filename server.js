const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

loadEnv();

const PORT = Number(process.env.PORT || 3000);
const MPESA_ENV = process.env.MPESA_ENV === "production" ? "production" : "sandbox";
const MPESA_BASE_URL = MPESA_ENV === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke";
const publicDir = __dirname;
const dataDir = path.join(__dirname, "data");
const dbFiles = {
  products: path.join(dataDir, "products.json"),
  users: path.join(dataDir, "users.json"),
  sessions: path.join(dataDir, "sessions.json"),
  orders: path.join(dataDir, "orders.json"),
  payments: path.join(dataDir, "payments.json"),
  receipts: path.join(dataDir, "receipts.json"),
  deliveries: path.join(dataDir, "deliveries.json")
};
const rateBuckets = new Map();

ensureDataStore();

const server = http.createServer(async (req, res) => {
  try {
    secureHeaders(res);
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (url.pathname.startsWith("/api/") && !rateLimit(req, res)) return;

    if (req.method === "GET" && url.pathname === "/api/products") return json(res, 200, readDb("products"));
    if (req.method === "POST" && url.pathname === "/api/auth/register") return handleRegister(req, res);
    if (req.method === "POST" && url.pathname === "/api/auth/login") return handleLogin(req, res);
    if (req.method === "POST" && url.pathname === "/api/auth/logout") return handleLogout(req, res);
    if (req.method === "GET" && url.pathname === "/api/auth/me") return handleMe(req, res);
    if (req.method === "GET" && url.pathname === "/api/orders") return handleCustomerOrders(req, res);
    if (req.method === "POST" && url.pathname === "/api/checkout/mpesa") return handleMpesaCheckout(req, res);
    if (req.method === "POST" && url.pathname === "/api/mpesa/callback") return handleMpesaCallback(req, res);
    if (req.method === "GET" && url.pathname.startsWith("/api/checkout/status/")) return handleCheckoutStatus(url, res);

    if (url.pathname.startsWith("/api/admin/")) return handleAdmin(req, res, url);

    if (req.method === "GET") return serveStatic(url.pathname, res);

    json(res, 405, { error: "Method not allowed" });
  } catch (error) {
    console.error(error);
    const status = error.message === "Invalid JSON" ? 400 : 500;
    json(res, status, { error: status === 400 ? "Invalid JSON body." : "Server error", details: process.env.NODE_ENV === "production" ? undefined : error.message });
  }
});

server.listen(PORT, () => {
  console.log(`ROSAYA server running at http://localhost:${PORT}`);
  console.log(`M-Pesa mode: ${MPESA_ENV}`);
});

async function handleRegister(req, res) {
  const body = await readJson(req);
  const name = cleanText(body.name, 80);
  const email = cleanEmail(body.email);
  const password = String(body.password || "");

  if (!name || !email || password.length < 8) {
    return json(res, 400, { error: "Enter a name, valid email, and password of at least 8 characters." });
  }

  const users = readDb("users");
  if (users.some((user) => user.email === email)) return json(res, 409, { error: "That email is already registered." });

  const user = {
    id: id("usr"),
    name,
    email,
    role: "customer",
    passwordHash: hashPassword(password),
    createdAt: now()
  };
  users.push(user);
  writeDb("users", users);

  setSession(res, user);
  json(res, 201, publicUser(user));
}

async function handleLogin(req, res) {
  const body = await readJson(req);
  const email = cleanEmail(body.email);
  const password = String(body.password || "");
  const user = readDb("users").find((item) => item.email === email);

  if (!user || !verifyPassword(password, user.passwordHash)) return json(res, 401, { error: "Invalid email or password." });

  setSession(res, user);
  json(res, 200, publicUser(user));
}

function handleLogout(req, res) {
  const token = cookie(req, "rosaya_session");
  if (token) {
    const sessions = readDb("sessions").filter((session) => session.token !== token);
    writeDb("sessions", sessions);
  }
  res.setHeader("Set-Cookie", sessionCookie("", "Max-Age=0"));
  json(res, 200, { ok: true });
}

function handleMe(req, res) {
  const user = currentUser(req);
  json(res, 200, { user: user ? publicUser(user) : null });
}

function handleCustomerOrders(req, res) {
  const user = requireUser(req, res);
  if (!user) return;
  const orders = readDb("orders").filter((order) => order.userId === user.id);
  const deliveries = readDb("deliveries");
  json(res, 200, orders.map((order) => ({
    ...order,
    delivery: deliveries.find((delivery) => delivery.orderId === order.id) || null
  })));
}

async function handleMpesaCheckout(req, res) {
  const user = requireUser(req, res);
  if (!user) return;

  const body = await readJson(req);
  const phone = normalizeKenyanPhone(body.phone);

  if (!phone) return json(res, 400, { error: "Enter a valid Kenyan Safaricom phone number." });
  if (!hasMpesaConfig()) return json(res, 503, { error: "M-Pesa is not configured yet. Add Daraja credentials to .env." });

  const order = createOrder(user, body.items, phone);
  if (!order) return json(res, 400, { error: "Your cart is empty or an item is out of stock." });

  const token = await getMpesaToken();
  const timestamp = mpesaTimestamp();
  const shortcode = process.env.MPESA_BUSINESS_SHORT_CODE;
  const password = Buffer.from(`${shortcode}${process.env.MPESA_PASS_KEY}${timestamp}`).toString("base64");
  const payload = {
    BusinessShortCode: shortcode,
    Password: password,
    Timestamp: timestamp,
    TransactionType: process.env.MPESA_TRANSACTION_TYPE || "CustomerPayBillOnline",
    Amount: order.total,
    PartyA: phone,
    PartyB: shortcode,
    PhoneNumber: phone,
    CallBackURL: process.env.MPESA_CALLBACK_URL,
    AccountReference: order.id,
    TransactionDesc: process.env.MPESA_TRANSACTION_DESC || "ROSAYA Smart Home Order"
  };

  const response = await fetch(`${MPESA_BASE_URL}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const result = await response.json();

  if (!response.ok || result.ResponseCode !== "0") {
    markOrder(order.id, { status: "payment_failed", paymentStatus: "failed" });
    return json(res, 502, { error: "M-Pesa request failed.", details: result });
  }

  const payments = readDb("payments");
  payments.push({
    id: id("pay"),
    orderId: order.id,
    userId: user.id,
    provider: "mpesa",
    status: "pending",
    amount: order.total,
    phone,
    merchantRequestId: result.MerchantRequestID,
    checkoutRequestId: result.CheckoutRequestID,
    rawRequest: result,
    createdAt: now()
  });
  writeDb("payments", payments);

  json(res, 200, {
    message: "STK push sent. Complete payment on your phone.",
    amount: order.total,
    orderId: order.id,
    checkoutRequestId: result.CheckoutRequestID,
    merchantRequestId: result.MerchantRequestID
  });
}

async function handleMpesaCallback(req, res) {
  const body = await readJson(req);
  const callback = body?.Body?.stkCallback;
  const checkoutRequestId = callback?.CheckoutRequestID;
  const resultCode = Number(callback?.ResultCode);

  if (checkoutRequestId) {
    const payments = readDb("payments");
    const payment = payments.find((item) => item.checkoutRequestId === checkoutRequestId);
    if (payment) {
      payment.status = resultCode === 0 ? "paid" : "failed";
      payment.resultCode = resultCode;
      payment.resultDescription = callback.ResultDesc;
      payment.rawCallback = callback;
      payment.updatedAt = now();
      writeDb("payments", payments);

      if (resultCode === 0) completePaidOrder(payment.orderId, payment);
      else markOrder(payment.orderId, { status: "payment_failed", paymentStatus: "failed" });
    }
  }

  json(res, 200, { ResultCode: 0, ResultDesc: "Accepted" });
}

function handleCheckoutStatus(url, res) {
  const checkoutRequestId = decodeURIComponent(url.pathname.replace("/api/checkout/status/", ""));
  const payment = readDb("payments").find((item) => item.checkoutRequestId === checkoutRequestId);
  json(res, 200, payment || { status: "pending" });
}

async function handleAdmin(req, res, url) {
  const user = requireAdmin(req, res);
  if (!user) return;

  if (req.method === "GET" && url.pathname === "/api/admin/summary") {
    const products = readDb("products");
    const orders = readDb("orders");
    const payments = readDb("payments");
    return json(res, 200, {
      products: products.length,
      orders: orders.length,
      paidOrders: orders.filter((order) => order.paymentStatus === "paid").length,
      revenue: payments.filter((payment) => payment.status === "paid").reduce((sum, payment) => sum + payment.amount, 0),
      lowStock: products.filter((product) => product.stock <= product.lowStockAt)
    });
  }

  if (req.method === "GET" && url.pathname === "/api/admin/products") return json(res, 200, readDb("products"));
  if (req.method === "GET" && url.pathname === "/api/admin/orders") return json(res, 200, readDb("orders"));
  if (req.method === "GET" && url.pathname === "/api/admin/payments") return json(res, 200, readDb("payments"));
  if (req.method === "GET" && url.pathname === "/api/admin/deliveries") return json(res, 200, readDb("deliveries"));

  if (req.method === "PATCH" && url.pathname.startsWith("/api/admin/products/")) {
    const productId = decodeURIComponent(url.pathname.replace("/api/admin/products/", ""));
    const body = await readJson(req);
    const products = readDb("products");
    const product = products.find((item) => item.id === productId);
    if (!product) return json(res, 404, { error: "Product not found." });
    if (Number.isFinite(Number(body.stock))) product.stock = Math.max(0, Math.floor(Number(body.stock)));
    if (Number.isFinite(Number(body.price))) product.price = Math.max(1, Math.floor(Number(body.price)));
    product.updatedAt = now();
    writeDb("products", products);
    return json(res, 200, product);
  }

  if (req.method === "PATCH" && url.pathname.startsWith("/api/admin/deliveries/")) {
    const deliveryId = decodeURIComponent(url.pathname.replace("/api/admin/deliveries/", ""));
    const body = await readJson(req);
    const deliveries = readDb("deliveries");
    const delivery = deliveries.find((item) => item.id === deliveryId);
    if (!delivery) return json(res, 404, { error: "Delivery not found." });
    delivery.status = cleanText(body.status, 40) || delivery.status;
    delivery.trackingNumber = cleanText(body.trackingNumber, 80) || delivery.trackingNumber;
    delivery.updatedAt = now();
    writeDb("deliveries", deliveries);
    return json(res, 200, delivery);
  }

  json(res, 404, { error: "Admin endpoint not found." });
}

function createOrder(user, requestedItems = [], phone) {
  const products = readDb("products");
  const items = [];

  for (const item of requestedItems) {
    const product = products.find((candidate) => candidate.id === item.id && candidate.active !== false);
    const quantity = Math.max(0, Math.floor(Number(item.quantity || 0)));
    if (!product || quantity < 1 || product.stock < quantity) return null;
    items.push({ id: product.id, name: product.name, price: product.price, quantity, lineTotal: product.price * quantity });
  }

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  if (!subtotal) return null;

  const shipping = subtotal >= 13000 ? 0 : 950;
  const order = {
    id: id("ord"),
    userId: user.id,
    customerName: user.name,
    customerEmail: user.email,
    phone,
    items,
    subtotal,
    shipping,
    total: subtotal + shipping,
    status: "pending_payment",
    paymentStatus: "pending",
    createdAt: now(),
    updatedAt: now()
  };
  const orders = readDb("orders");
  orders.push(order);
  writeDb("orders", orders);
  return order;
}

function completePaidOrder(orderId, payment) {
  const orders = readDb("orders");
  const order = orders.find((item) => item.id === orderId);
  if (!order || order.paymentStatus === "paid") return;

  order.status = "processing";
  order.paymentStatus = "paid";
  order.paidAt = now();
  order.updatedAt = now();
  writeDb("orders", orders);

  decrementInventory(order.items);
  createReceipt(order, payment);
  createDelivery(order);
}

function markOrder(orderId, patch) {
  const orders = readDb("orders");
  const order = orders.find((item) => item.id === orderId);
  if (!order) return;
  Object.assign(order, patch, { updatedAt: now() });
  writeDb("orders", orders);
}

function decrementInventory(items) {
  const products = readDb("products");
  for (const item of items) {
    const product = products.find((candidate) => candidate.id === item.id);
    if (product) product.stock = Math.max(0, product.stock - item.quantity);
  }
  writeDb("products", products);
}

function createReceipt(order, payment) {
  const receipt = {
    id: id("rcpt"),
    orderId: order.id,
    paymentId: payment.id,
    customerEmail: order.customerEmail,
    customerPhone: order.phone,
    amount: order.total,
    channels: ["email", "sms"],
    status: "queued",
    message: `ROSAYA receipt for ${order.id}: KSh ${order.total.toLocaleString("en-KE")}`,
    createdAt: now()
  };
  const receipts = readDb("receipts");
  receipts.push(receipt);
  writeDb("receipts", receipts);
}

function createDelivery(order) {
  const deliveries = readDb("deliveries");
  deliveries.push({
    id: id("del"),
    orderId: order.id,
    status: "processing",
    trackingNumber: `RSA-${order.id.slice(-8).toUpperCase()}`,
    carrier: "ROSAYA Delivery",
    history: [{ status: "processing", at: now(), note: "Order confirmed and being prepared." }],
    createdAt: now(),
    updatedAt: now()
  });
  writeDb("deliveries", deliveries);
}

async function getMpesaToken() {
  const credentials = Buffer.from(`${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`).toString("base64");
  const response = await fetch(`${MPESA_BASE_URL}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${credentials}` }
  });
  const body = await response.json();
  if (!response.ok || !body.access_token) throw new Error(`Could not get M-Pesa token: ${JSON.stringify(body)}`);
  return body.access_token;
}

function currentUser(req) {
  const token = cookie(req, "rosaya_session");
  if (!token) return null;
  const sessions = readDb("sessions");
  const session = sessions.find((item) => item.token === token && new Date(item.expiresAt) > new Date());
  if (!session) return null;
  return readDb("users").find((user) => user.id === session.userId) || null;
}

function requireUser(req, res) {
  const user = currentUser(req);
  if (!user) json(res, 401, { error: "Please log in first." });
  return user;
}

function requireAdmin(req, res) {
  const user = requireUser(req, res);
  if (!user) return null;
  if (user.role !== "admin") {
    json(res, 403, { error: "Admin access required." });
    return null;
  }
  return user;
}

function setSession(res, user) {
  const token = crypto.randomBytes(32).toString("hex");
  const sessions = readDb("sessions").filter((session) => new Date(session.expiresAt) > new Date());
  sessions.push({ token, userId: user.id, createdAt: now(), expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString() });
  writeDb("sessions", sessions);
  res.setHeader("Set-Cookie", sessionCookie(token, "Max-Age=604800"));
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 120000, 32, "sha256").toString("hex");
  return `pbkdf2$${salt}$${hash}`;
}

function verifyPassword(password, stored) {
  const [, salt, hash] = String(stored).split("$");
  if (!salt || !hash) return false;
  const candidate = crypto.pbkdf2Sync(password, salt, 120000, 32, "sha256").toString("hex");
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(candidate, "hex"));
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

function normalizeKenyanPhone(phone = "") {
  const digits = String(phone).replace(/\D/g, "");
  if (/^07\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^01\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^254(7|1)\d{8}$/.test(digits)) return digits;
  return "";
}

function mpesaTimestamp() {
  const nowDate = new Date();
  return [
    nowDate.getFullYear(),
    String(nowDate.getMonth() + 1).padStart(2, "0"),
    String(nowDate.getDate()).padStart(2, "0"),
    String(nowDate.getHours()).padStart(2, "0"),
    String(nowDate.getMinutes()).padStart(2, "0"),
    String(nowDate.getSeconds()).padStart(2, "0")
  ].join("");
}

function assertMpesaConfig() {
  const required = ["MPESA_CONSUMER_KEY", "MPESA_CONSUMER_SECRET", "MPESA_BUSINESS_SHORT_CODE", "MPESA_PASS_KEY", "MPESA_CALLBACK_URL"];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) throw new Error(`Missing M-Pesa config: ${missing.join(", ")}`);
}

function hasMpesaConfig() {
  return ["MPESA_CONSUMER_KEY", "MPESA_CONSUMER_SECRET", "MPESA_BUSINESS_SHORT_CODE", "MPESA_PASS_KEY", "MPESA_CALLBACK_URL"].every((key) => Boolean(process.env[key]));
}

function serveStatic(pathname, res) {
  const cleanPath = pathname === "/" ? "/index.html" : decodeURIComponent(pathname);
  const filePath = path.normalize(path.join(publicDir, cleanPath));
  if (!filePath.startsWith(publicDir) || filePath.includes(`${path.sep}data${path.sep}`) || path.basename(filePath) === ".env") {
    return json(res, 403, { error: "Forbidden" });
  }

  fs.readFile(filePath, (error, data) => {
    if (error) return json(res, 404, { error: "Not found" });
    res.writeHead(200, { "Content-Type": contentType(filePath) });
    res.end(data);
  });
}

function secureHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Permissions-Policy", "geolocation=(), microphone=(), camera=()");
}

function rateLimit(req, res) {
  const key = `${req.socket.remoteAddress}:${req.url.split("?")[0]}`;
  const bucket = rateBuckets.get(key) || { count: 0, resetAt: Date.now() + 60000 };
  if (Date.now() > bucket.resetAt) {
    bucket.count = 0;
    bucket.resetAt = Date.now() + 60000;
  }
  bucket.count += 1;
  rateBuckets.set(key, bucket);
  if (bucket.count > 90) {
    json(res, 429, { error: "Too many requests. Please try again shortly." });
    return false;
  }
  return true;
}

function contentType(filePath) {
  const ext = path.extname(filePath);
  return {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml"
  }[ext] || "application/octet-stream";
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        req.destroy();
        reject(new Error("Request body too large"));
      }
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({ __invalidJson: true });
      }
    });
    req.on("error", reject);
  });
}

function json(res, status, payload) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function readDb(name) {
  return JSON.parse(fs.readFileSync(dbFiles[name], "utf8"));
}

function writeDb(name, value) {
  fs.writeFileSync(dbFiles[name], `${JSON.stringify(value, null, 2)}\n`);
}

function ensureDataStore() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);
  const defaults = {
    products: seedProducts(),
    users: [],
    sessions: [],
    orders: [],
    payments: [],
    receipts: [],
    deliveries: []
  };

  for (const [name, value] of Object.entries(defaults)) {
    if (!fs.existsSync(dbFiles[name])) writeDb(name, value);
  }

  const users = readDb("users");
  if (!users.some((user) => user.role === "admin")) {
    users.push({
      id: id("usr"),
      name: process.env.ADMIN_NAME || "ROSAYA Admin",
      email: cleanEmail(process.env.ADMIN_EMAIL || "admin@rosaya.local"),
      role: "admin",
      passwordHash: hashPassword(process.env.ADMIN_PASSWORD || "AdminPass123"),
      createdAt: now()
    });
    writeDb("users", users);
  }
}

function seedProducts() {
  return [
    product("rosaya-hub", "ROSAYA Home Hub Max", "lighting", 15470, 19370, 4.9, 1280, true, true, "ROSAYA Official", 32, "Central smart home controller for lights, sensors, plugs, routines, and voice scenes.", "https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=700&q=80"),
    product("doorbell-cam", "ViewGuard Doorbell Camera", "security", 21970, 28470, 4.8, 920, true, true, "SecureNest", 18, "2K video doorbell with motion zones, night vision, chime alerts, and two-way audio.", "https://images.unsplash.com/photo-1557324232-b8917d3c3dcb?auto=format&fit=crop&w=700&q=80"),
    product("aura-bulbs", "AuraColor Smart Bulbs 4-Pack", "lighting", 8320, 10270, 4.7, 2400, true, true, "Luma Labs", 75, "Color-changing bulbs with schedules, scenes, dimming, and app or voice control.", "https://images.unsplash.com/photo-1581090464777-f3220bbe1b8b?auto=format&fit=crop&w=700&q=80"),
    product("smart-lock", "KeyFree Smart Lock Pro", "security", 29770, 33670, 4.8, 670, false, false, "LockLine", 14, "Fingerprint, keypad, app access, guest codes, and auto-lock for front doors.", "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=700&q=80"),
    product("thermostat", "BreezeIQ Smart Thermostat", "climate", 24440, 31070, 4.6, 760, true, true, "EcoNest", 24, "Adaptive temperature schedules, energy reports, and room-aware comfort controls.", "https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=700&q=80"),
    product("air-monitor", "PureRoom Air Quality Monitor", "climate", 12480, 15080, 4.5, 430, true, false, "FreshSense", 41, "Tracks CO2, humidity, temperature, and air quality with app alerts.", "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=700&q=80"),
    product("soundbar", "CinemaSync Smart Soundbar", "entertainment", 38870, 45370, 4.7, 540, false, true, "WaveHaus", 11, "Voice-ready soundbar with room tuning, wireless sub pairing, and streaming apps.", "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=700&q=80"),
    product("smart-display", "KitchenView Smart Display", "kitchen", 18460, 21970, 4.6, 810, true, false, "HomeOS Market", 27, "Recipe screen, video calls, timers, shopping lists, and kitchen device control.", "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=700&q=80")
  ];
}

function product(idValue, name, category, price, oldPrice, rating, sold, express, deal, seller, stock, description, image) {
  return { id: idValue, name, category, price, oldPrice, rating, sold, express, deal, seller, stock, lowStockAt: 10, active: true, description, image, createdAt: now() };
}

function cleanEmail(value = "") {
  const email = String(value).trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "";
}

function cleanText(value = "", max = 120) {
  return String(value).trim().replace(/[<>]/g, "").slice(0, max);
}

function cookie(req, name) {
  const header = req.headers.cookie || "";
  return header.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${name}=`))?.split("=")[1] || "";
}

function sessionCookie(value, extra) {
  const secure = process.env.NODE_ENV === "production" ? " Secure;" : "";
  return `rosaya_session=${value}; HttpOnly; SameSite=Lax; Path=/; ${secure} ${extra}`;
}

function id(prefix) {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 18)}`;
}

function now() {
  return new Date().toISOString();
}

function loadEnv() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index === -1) continue;
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = value;
  }
}
