
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const { firestore } = require("../config/firebase");

// Melihat isi keranjang
exports.getCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({
      userId: req.user._id,
    }).populate("items.productId");

    if (!cart) {
      return res.json({
        success: true,
        data: { items: [] },
      });
    }

    const items = await Promise.all(
      cart.items.map(async (item) => {
        const result = item.toObject();

        if (item.source === "firestore") {
          const doc = await firestore
            .collection("produk")
            .doc(item.firestoreProductId)
            .get();

          result.product = doc.exists
            ? { id: doc.id, ...doc.data() }
            : null;
        } else {
          result.product = item.productId || null;
        }

        return result;
      })
    );

    return res.json({
      success: true,
      data: {
        ...cart.toObject(),
        items,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Menambahkan produk ke keranjang
exports.addToCart = async (req, res, next) => {
  try {
    const {
      source = "mongodb",
      productId,
      firestoreProductId,
      qty,
    } = req.body;

    if (
      !["mongodb", "firestore"].includes(source) ||
      !Number.isSafeInteger(qty) ||
      qty < 1 ||
      qty > 100
    ) {
      return res.status(400).json({
        message: "Sumber produk atau jumlah tidak valid",
      });
    }

    let product;
    let itemIdentifier;

    if (source === "mongodb") {
      if (!productId) {
        return res.status(400).json({
          message: "ID produk MongoDB wajib diisi",
        });
      }

      product = await Product.findById(productId);

      itemIdentifier = productId.toString();
    } else {
      if (
        typeof firestoreProductId !== "string" ||
        !firestoreProductId.trim()
      ) {
        return res.status(400).json({
          message: "ID produk Firestore wajib diisi",
        });
      }

      const doc = await firestore
        .collection("produk")
        .doc(firestoreProductId)
        .get();

      product = doc.exists
        ? { id: doc.id, ...doc.data() }
        : null;

      itemIdentifier = firestoreProductId;
    }

    if (!product) {
      return res.status(404).json({
        message: "Produk tidak ditemukan",
      });
    }

    const stock = Number(product.stock);

    if (!Number.isSafeInteger(stock) || stock < 0) {
      return res.status(400).json({
        message: "Stok produk tidak valid",
      });
    }

    let cart = await Cart.findOne({
      userId: req.user._id,
    });

    if (!cart) {
      cart = new Cart({
        userId: req.user._id,
        items: [],
      });
    }

    const existingItem = cart.items.find((item) => {
      if (item.source !== source) return false;

      if (source === "mongodb") {
        return item.productId?.toString() === itemIdentifier;
      }

      return item.firestoreProductId === itemIdentifier;
    });

    const currentQty = existingItem ? existingItem.qty : 0;

    if (currentQty + qty > stock) {
      return res.status(400).json({
        message: "Stok produk tidak mencukupi",
      });
    }

    if (existingItem) {
      existingItem.qty += qty;
    } else {
      cart.items.push({
        source,
        productId: source === "mongodb" ? productId : null,
        firestoreProductId:
          source === "firestore" ? firestoreProductId : null,
        qty,
      });
    }

    await cart.save();

    return res.json({
      success: true,
      message: "Produk berhasil ditambahkan ke keranjang",
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

// Menghapus produk dari keranjang
exports.removeFromCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({
      userId: req.user._id,
    });

    if (!cart) {
      return res.status(404).json({
        message: "Keranjang tidak ditemukan",
      });
    }

    const itemExists = cart.items.some(
      (item) => item._id.toString() === req.params.id
    );

    if (!itemExists) {
      return res.status(404).json({
        message: "Item keranjang tidak ditemukan",
      });
    }

    cart.items = cart.items.filter(
      (item) => item._id.toString() !== req.params.id
    );

    await cart.save();

    return res.json({
      success: true,
      message: "Produk berhasil dihapus dari keranjang",
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

// Pengujian koneksi Firestore
exports.testFirestore = async (req, res, next) => {
  try {
    const snapshot = await firestore
      .collection("produk")
      .limit(5)
      .get();

    const products = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    return res.json({
      success: true,
      message: "Backend berhasil membaca Firestore",
      total: products.length,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};
