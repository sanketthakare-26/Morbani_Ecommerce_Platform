const mongoose = require("mongoose");

const colorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    hex: { type: String, default: "#FAF6F0" },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: [String], default: ["new-arrivals"] },
    collectionSlug: { type: String, default: "festive-muse" },
    collectionName: { type: String, default: "Festive Muse" },
    badge: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, default: null },
    sizes: { type: [String], default: ["XS", "S", "M", "L", "XL"] },
    colors: { type: [colorSchema], default: [] },
    image: { type: String, required: true },
    hoverImage: { type: String, default: "" },
    gallery: { type: [String], default: [] },
    alt: { type: String, default: "" },
    description: { type: String, default: "" },
    fabric: { type: String, default: "" },
    care: { type: String, default: "" },
    stock: { type: Number, required: true, default: 15, min: 0 },
    lowStockThreshold: { type: Number, default: 5, min: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Product", productSchema);
