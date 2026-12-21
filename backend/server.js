require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const path = require("path");
const fs = require("fs");
const vm = require("vm");

const Product = require("./models/Product");
const Order = require("./models/Order");
const Category = require("./models/Category");

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/morbaani";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "example@gmail.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "1234567890";
const JWT_SECRET = process.env.JWT_SECRET || "morbaani_jaipur_luxury_secret_2026";

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "..", "frontend")));

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: "Unauthorized: Admin login required." });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== "admin" || decoded.email !== ADMIN_EMAIL) {
      return res.status(403).json({ error: "Forbidden: Invalid admin credentials." });
    }
    req.admin = decoded;
    next();
  } catch {
    return res.status(401).json({ error: "Session expired or invalid. Please log in again." });
  }
}

async function seedProductsIfEmpty() {
  const count = await Product.countDocuments();
  if (count > 0) return;

  const productsJsPath = path.join(__dirname, "js", "products.js");
  if (!fs.existsSync(productsJsPath)) return;

  const code = fs.readFileSync(productsJsPath, "utf8");
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);

  const initialProducts = Array.isArray(sandbox.window.MORBAANI_PRODUCTS)
    ? sandbox.window.MORBAANI_PRODUCTS
    : [];

  if (initialProducts.length === 0) return;

  const docs = initialProducts.map((p, idx) => ({
    ...p,
    stock: idx % 4 === 0 ? 3 : 15, // Seed a couple of low-stock items so red alerts are immediately visible
    lowStockThreshold: 5,
  }));

  await Product.insertMany(docs);
  console.log(`Seeded ${docs.length} initial products into MongoDB.`);
}

// --- Admin Auth ---
app.post("/api/admin/login", (req, res) => {
  const { email, password } = req.body || {};
  if (
    String(email || "").trim().toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
    String(password || "") === ADMIN_PASSWORD
  ) {
    const token = jwt.sign({ email: ADMIN_EMAIL, role: "admin" }, JWT_SECRET, {
      expiresIn: "7d",
    });
    return res.json({ token, email: ADMIN_EMAIL });
  }
  return res.status(401).json({ error: "Invalid admin email or password." });
});

app.get("/api/admin/me", requireAdmin, (req, res) => {
  res.json({ email: req.admin.email, role: req.admin.role });
});

// --- Products API ---
app.get("/api/products", async (req, res) => {
  try {
    const { category, search } = req.query;
    const filter = {};
    if (category && category !== "all") {
      filter.category = category;
    }
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { collectionName: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }
    const products = await Product.find(filter).sort({ createdAt: -1 }).lean();
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch products." });
  }
});

app.get("/api/products/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { $or: [{ _id: id }, { id }] }
      : { id };
    const product = await Product.findOne(query).lean();
    if (!product) return res.status(404).json({ error: "Product not found." });
    res.json(product);
  } catch {
    res.status(500).json({ error: "Failed to fetch product." });
  }
});

app.post("/api/products", requireAdmin, async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.name || body.price === undefined || !body.image) {
      return res.status(400).json({ error: "Name, price, and image URL are required." });
    }

    const baseId = slugify(body.id || body.name) || `kurti-${Date.now()}`;
    const existing = await Product.findOne({ id: baseId });
    const finalId = existing ? `${baseId}-${Date.now().toString().slice(-4)}` : baseId;

    const product = await Product.create({
      id: finalId,
      name: body.name.trim(),
      category: Array.isArray(body.category) && body.category.length ? body.category : ["new-arrivals"],
      collectionSlug: body.collectionSlug || "festive-muse",
      collectionName: body.collectionName || "Festive Muse",
      badge: body.badge || "",
      price: Number(body.price),
      originalPrice: body.originalPrice ? Number(body.originalPrice) : null,
      sizes: Array.isArray(body.sizes) && body.sizes.length ? body.sizes : ["XS", "S", "M", "L", "XL"],
      colors: Array.isArray(body.colors) ? body.colors : [],
      image: body.image.trim(),
      hoverImage: (body.hoverImage || body.image).trim(),
      gallery:
        Array.isArray(body.gallery) && body.gallery.length
          ? body.gallery
          : [body.image.trim(), (body.hoverImage || body.image).trim()],
      alt: body.alt || body.name.trim(),
      description: body.description || "",
      fabric: body.fabric || "",
      care: body.care || "",
      stock: Number(body.stock ?? 10),
      lowStockThreshold: Number(body.lowStockThreshold ?? 5),
    });

    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ error: err.message || "Failed to create product." });
  }
});

app.put("/api/products/:id", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { $or: [{ _id: id }, { id }] }
      : { id };
    const updated = await Product.findOneAndUpdate(query, req.body, {
      new: true,
      runValidators: true,
    });
    if (!updated) return res.status(404).json({ error: "Product not found." });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message || "Failed to update product." });
  }
});

app.delete("/api/products/:id", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { $or: [{ _id: id }, { id }] }
      : { id };
    const deleted = await Product.findOneAndDelete(query);
    if (!deleted) return res.status(404).json({ error: "Product not found." });
    res.json({ message: "Product deleted.", id: deleted.id });
  } catch {
    res.status(500).json({ error: "Failed to delete product." });
  }
});

// --- Categories API ---
app.get("/api/categories", async (req, res) => {
  try {
    const categories = await Category.find().sort({ sortOrder: 1, createdAt: 1 }).lean();
    res.json(categories);
  } catch {
    res.status(500).json({ error: "Failed to fetch categories." });
  }
});

app.post("/api/categories", requireAdmin, async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.name || !body.image) {
      return res.status(400).json({ error: "Category name and image URL are required." });
    }
    const baseSlug = slugify(body.slug || body.name) || `category-${Date.now()}`;
    const existing = await Category.findOne({ slug: baseSlug });
    const finalSlug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const category = await Category.create({
      slug: finalSlug,
      name: body.name.trim(),
      tag: (body.tag || "").trim(),
      description: (body.description || "").trim(),
      image: body.image.trim(),
      sortOrder: Number(body.sortOrder ?? 0),
    });
    res.status(201).json(category);
  } catch (err) {
    res.status(400).json({ error: err.message || "Failed to create category." });
  }
});

app.put("/api/categories/:id", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { $or: [{ _id: id }, { slug: id }] }
      : { slug: id };
    const body = { ...(req.body || {}) };
    if (body.slug) {
      body.slug = slugify(body.slug);
    }
    const updated = await Category.findOneAndUpdate(query, body, {
      new: true,
      runValidators: true,
    });
    if (!updated) return res.status(404).json({ error: "Category not found." });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message || "Failed to update category." });
  }
});

app.delete("/api/categories/:id", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { $or: [{ _id: id }, { slug: id }] }
      : { slug: id };
    const deleted = await Category.findOneAndDelete(query);
    if (!deleted) return res.status(404).json({ error: "Category not found." });
    res.json({ message: "Category deleted.", slug: deleted.slug });
  } catch {
    res.status(500).json({ error: "Failed to delete category." });
  }
});

// --- Orders / Sales API ---
app.post("/api/orders", async (req, res) => {
  try {
    const { customerName, customerEmail, customerPhone, shippingAddress, items } = req.body || {};
    if (!customerName || !customerEmail || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Customer name, email, and at least one item are required." });
    }

    let subtotal = 0;
    const resolvedItems = [];

    for (const item of items) {
      const product = await Product.findOne({ id: item.productId });
      if (!product) {
        return res.status(404).json({ error: `Product not found: ${item.productId}` });
      }
      const qty = Math.max(1, Number(item.quantity || 1));
      if (product.stock < qty) {
        return res.status(400).json({ error: `Insufficient stock for ${product.name} (Available: ${product.stock}).` });
      }
      product.stock -= qty;
      await product.save();

      subtotal += product.price * qty;
      resolvedItems.push({
        productId: product.id,
        name: product.name,
        price: product.price,
        size: item.size || "M",
        quantity: qty,
        image: product.image,
      });
    }

    const deliveryFee = subtotal >= 2999 ? 0 : 150;
    const total = subtotal + deliveryFee;
    const orderNumber = `MRB-${Date.now().toString().slice(-6)}`;

    const order = await Order.create({
      orderNumber,
      customerName,
      customerEmail,
      customerPhone: customerPhone || "",
      shippingAddress: shippingAddress || "",
      items: resolvedItems,
      subtotal,
      deliveryFee,
      total,
      paymentMethod: req.body.paymentMethod || "UPI",
      paymentStatus: req.body.paymentStatus || "Pending",
      transactionId: req.body.transactionId || "",
      paidAt: req.body.paymentStatus === "Paid" ? new Date() : null,
      status: "Pending",
    });

    res.status(201).json(order);
  } catch (err) {
    res.status(500).json({ error: err.message || "Failed to place order." });
  }
});

app.get("/api/orders", requireAdmin, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).lean();
    res.json(orders);
  } catch {
    res.status(500).json({ error: "Failed to fetch orders." });
  }
});

app.patch("/api/orders/:id/status", requireAdmin, async (req, res) => {
  try {
    const { status } = req.body || {};
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );
    if (!order) return res.status(404).json({ error: "Order not found." });
    res.json(order);
  } catch (err) {
    res.status(400).json({ error: err.message || "Failed to update order status." });
  }
});

app.patch("/api/orders/:id/payment", requireAdmin, async (req, res) => {
  try {
    const { paymentStatus, paymentMethod, transactionId } = req.body || {};
    const update = {};
    if (paymentStatus) {
      update.paymentStatus = paymentStatus;
      update.paidAt = paymentStatus === "Paid" ? new Date() : null;
    }
    if (paymentMethod) update.paymentMethod = paymentMethod;
    if (transactionId !== undefined) update.transactionId = String(transactionId).trim();

    const order = await Order.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    if (!order) return res.status(404).json({ error: "Order not found." });
    res.json(order);
  } catch (err) {
    res.status(400).json({ error: err.message || "Failed to update payment details." });
  }
});

// --- Admin Stats ---
app.get("/api/admin/stats", requireAdmin, async (req, res) => {
  try {
    const [products, orders] = await Promise.all([
      Product.find().lean(),
      Order.find().lean(),
    ]);

    const lowStockProducts = products.filter(
      (p) => Number(p.stock) <= Number(p.lowStockThreshold ?? 5)
    );
    const totalSales = orders
      .filter((o) => o.status !== "Cancelled")
      .reduce((sum, o) => sum + Number(o.total || 0), 0);

    res.json({
      totalProducts: products.length,
      totalOrders: orders.length,
      totalSales,
      lowStockCount: lowStockProducts.length,
      lowStockProducts,
    });
  } catch {
    res.status(500).json({ error: "Failed to load admin stats." });
  }
});

mongoose
  .connect(MONGODB_URI)
  .then(async () => {
    console.log("Connected to MongoDB:", MONGODB_URI);
    app.listen(PORT, () => {
      console.log(`MORBAANI server running at http://localhost:${PORT}`);
      console.log(`Admin Panel: http://localhost:${PORT}/admin.html`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
    process.exit(1);
  });
