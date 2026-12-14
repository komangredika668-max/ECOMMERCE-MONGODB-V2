const Product = require("../models/Product");
const { redisClient } = require("../config/redis");

async function clearProductCache() {
  for await (const key of redisClient.scanIterator({
    MATCH: "products:*",
    COUNT: 100,
  })) {
    await redisClient.del(String(key));
  }
}

// Mengambil produk dengan pencarian, pagination, dan Redis Cache.
exports.getProducts = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const requestedLimit = Number(req.query.limit) || 12;
    const limit = Math.min(1000, Math.max(1, requestedLimit));
    const keyword = String(req.query.keyword || "").trim();

    const filter = {};

    if (keyword) {
      const escapedKeyword = keyword.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.name = {
        $regex: escapedKeyword,
        $options: "i",
      };
    }

    const cacheKey =
      `products:page:${page}:limit:${limit}:keyword:${keyword.toLowerCase()}`;

    const cachedProducts = await redisClient.get(cacheKey);

    if (cachedProducts) {
      return res.json({
        ...JSON.parse(cachedProducts),
        source: "redis-cache",
      });
    }

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      Product.find(filter)
        .sort({ source_mysql_id: 1, _id: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Product.countDocuments(filter),
    ]);

    const result = {
      items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };

    await redisClient.setEx(
      cacheKey,
      60,
      JSON.stringify(result)
    );

    res.json({
      ...result,
      source: "mongodb",
    });
  } catch (error) {
    next(error);
  }
};

// Menambahkan produk
exports.createProduct = async (req, res, next) => {
  try {
    const { name, price, stock } = req.body;

    const product = await Product.create({
      name,
      price,
      stock,
    });

    await clearProductCache();

    res.status(201).json({
      message: "Produk berhasil ditambahkan",
      product,
    });
  } catch (error) {
    next(error);
  }
};

// Mengubah produk
exports.updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!product) {
      return res.status(404).json({
        message: "Produk tidak ditemukan",
      });
    }

    await clearProductCache();

    res.json({
      message: "Produk berhasil diperbarui",
      product,
    });
  } catch (error) {
    next(error);
  }
};

// Menghapus produk
exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({
        message: "Produk tidak ditemukan",
      });
    }

    await clearProductCache();

    res.json({
      message: "Produk berhasil dihapus",
    });
  } catch (error) {
    next(error);
  }
};
