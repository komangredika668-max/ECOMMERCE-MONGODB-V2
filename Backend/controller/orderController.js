
const mongoose = require("mongoose");
const {
    getFirestoreProduct,
    reduceFirestoreStock,
    restoreFirestoreStock,
} = require("../services/firestoreProductService");
const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Payment = require("../models/Payment");

const {
    cancelMidtransTransaction,
} = require("./paymentController");

// Membuat pesanan dari keranjang

exports.checkout = async (req, res, next) => {
    let session;
    let firestoreStockReserved = false;
    let firestoreItems = [];

    try {
        const checkoutKey = req.get("Idempotency-Key");

        if (
            typeof checkoutKey !== "string" ||
            checkoutKey.length < 8 ||
            checkoutKey.length > 128
        ) {
            return res.status(400).json({
                message: "Idempotency-Key tidak valid",
            });
        }

        // Periksa pesanan duplikat
        const existingOrder = await Order.findOne({
            userId: req.user._id,
            checkoutKey,
        });

        if (existingOrder) {
            return res.json({
                success: true,
                message: "Pesanan sudah pernah dibuat",
                data: existingOrder,
            });
        }

        // Ambil keranjang sebelum transaksi MongoDB
        const cart = await Cart.findOne({
            userId: req.user._id,
        });

        if (!cart || cart.items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Keranjang masih kosong",
            });
        }

        const orderItems = [];
        let total = 0;

        // Siapkan data produk berdasarkan sumbernya
        for (const cartItem of cart.items) {
            const source = cartItem.source || "mongodb";
            const qty = cartItem.qty;

            if (
                !Number.isSafeInteger(qty) ||
                qty < 1
            ) {
                throw new Error("Jumlah produk tidak valid");
            }

            if (source === "mongodb") {
                const product = await Product.findById(
                    cartItem.productId
                );

                if (!product) {
                    throw new Error("Produk MongoDB tidak ditemukan");
                }

                const price = Number(product.price);

                if (!Number.isFinite(price) || price < 0) {
                    throw new Error("Harga produk tidak valid");
                }

                const subtotal = price * qty;

                orderItems.push({
                    source: "mongodb",
                    productId: product._id,
                    firestoreProductId: null,
                    name: product.name,
                    price,
                    qty,
                    subtotal,
                });

                total += subtotal;
            } else if (source === "firestore") {
                const product = await getFirestoreProduct(
                    cartItem.firestoreProductId
                );

                if (!product) {
                    throw new Error("Produk Firestore tidak ditemukan");
                }

                const price = Number(product.price);

                if (!Number.isFinite(price) || price < 0) {
                    throw new Error("Harga produk tidak valid");
                }

                const subtotal = price * qty;

                orderItems.push({
                    source: "firestore",
                    productId: null,
                    firestoreProductId: product.id,
                    name: product.name,
                    price,
                    qty,
                    subtotal,
                });

                firestoreItems.push({
                    firestoreProductId: product.id,
                    qty,
                });

                total += subtotal;
            } else {
                throw new Error("Sumber produk tidak valid");
            }
        }

        // Kurangi stok Firestore terlebih dahulu.
        // Jika gagal, belum ada pesanan yang dibuat.
        if (firestoreItems.length > 0) {
            await reduceFirestoreStock(firestoreItems);
            firestoreStockReserved = true;
        }

        session = await mongoose.startSession();

        let createdOrder;
        let duplicateFound = false;

        await session.withTransaction(async () => {
            const duplicateOrder = await Order.findOne({
                userId: req.user._id,
                checkoutKey,
            }).session(session);

            if (duplicateOrder) {
                createdOrder = duplicateOrder;
                duplicateFound = true;
                return;
            }

            // Pastikan keranjang belum berubah
            const currentCart = await Cart.findOne({
                userId: req.user._id,
            }).session(session);

            if (!currentCart || currentCart.items.length === 0) {
                throw new Error("Keranjang berubah atau sudah kosong");
            }

            const currentItems = currentCart.items.map((item) => ({
                source: item.source || "mongodb",
                productId: item.productId?.toString() || null,
                firestoreProductId: item.firestoreProductId || null,
                qty: item.qty,
            }));

            const originalItems = cart.items.map((item) => ({
                source: item.source || "mongodb",
                productId: item.productId?.toString() || null,
                firestoreProductId: item.firestoreProductId || null,
                qty: item.qty,
            }));

            if (
                JSON.stringify(currentItems) !==
                JSON.stringify(originalItems)
            ) {
                throw new Error("Keranjang berubah. Silakan checkout ulang");
            }

            // Kurangi stok produk MongoDB
            for (const item of orderItems) {
                if (item.source !== "mongodb") continue;

                const product = await Product.findOneAndUpdate(
                    {
                        _id: item.productId,
                        stock: { $gte: item.qty },
                    },
                    {
                        $inc: { stock: -item.qty },
                    },
                    {
                        new: true,
                        session,
                    }
                );

                if (!product) {
                    throw new Error(
                        "Stok produk MongoDB tidak mencukupi atau produk tidak ditemukan"
                    );
                }
            }

            // Buat pesanan di MongoDB

            const [order] = await Order.create(
                [
                    {
                        userId: req.user._id,
                        items: orderItems,
                        total,
                        status: "PENDING_PAYMENT",
                        checkoutKey,
                        expiresAt: new Date(
                            Date.now() + 24 * 60 * 60 * 1000
                        ),
                        firestoreStockRestorationStatus:
                            firestoreItems.length > 0
                                ? "PENDING"
                                : "NOT_REQUIRED",
                    },
                ],
                { session }
            );


            // Kosongkan keranjang
            currentCart.items = [];
            await currentCart.save({ session });

            createdOrder = order;
        });

        // Jika request lain lebih dahulu membuat pesanan,
        // kembalikan stok Firestore yang sempat dikurangi.
        if (duplicateFound && firestoreStockReserved) {
            await restoreFirestoreStock(
                firestoreItems,
                `checkout:${req.user._id}:${checkoutKey}`
            );
            firestoreStockReserved = false;
        }

        return res.status(duplicateFound ? 200 : 201).json({
            success: true,
            message: duplicateFound
                ? "Pesanan sudah pernah dibuat"
                : "Pesanan berhasil dibuat",
            data: createdOrder,
        });
    } catch (error) {
        // Kembalikan stok Firestore jika proses checkout gagal
        if (firestoreStockReserved) {
            try {
                await restoreFirestoreStock(
                    firestoreItems,
                    `checkout:${req.user._id}:${checkoutKey}`
                );
                firestoreStockReserved = false;
            } catch (restoreError) {
                console.error(
                    "GAGAL MENGEMBALIKAN STOK FIRESTORE:",
                    restoreError.message
                );

                return res.status(500).json({
                    success: false,
                    message:
                        "Checkout gagal dan pengembalian stok Firestore memerlukan rekonsiliasi.",
                });
            }
        }

        // Tangani request duplikat
        if (error.code === 11000) {
            const existingOrder = await Order.findOne({
                userId: req.user._id,
                checkoutKey: req.get("Idempotency-Key"),
            });

            if (existingOrder) {
                return res.json({
                    success: true,
                    message: "Pesanan sudah pernah dibuat",
                    data: existingOrder,
                });
            }
        }

        const clientErrors = [
            "Keranjang masih kosong",
            "Jumlah produk tidak valid",
            "Produk MongoDB tidak ditemukan",
            "Produk Firestore tidak ditemukan",
            "Harga produk tidak valid",
            "Sumber produk tidak valid",
            "Stok produk Firestore tidak mencukupi",
            "Keranjang berubah atau sudah kosong",
            "Keranjang berubah. Silakan checkout ulang",
            "Stok produk MongoDB tidak mencukupi atau produk tidak ditemukan",
        ];

        if (clientErrors.includes(error.message)) {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }

        next(error);
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};



// Melihat riwayat pesanan pengguna
exports.getMyOrders = async (req, res, next) => {
    try {
        const orders = await Order.find({
            userId: req.user._id,
        }).sort({
            createdAt: -1,
        });

        return res.json({
            success: true,
            data: orders,
        });
    } catch (error) {
        next(error);
    }
};


// Membatalkan pesanan

exports.cancelOrder = async (req, res, next) => {
    let session;

    try {
        const { orderId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                message: "ID pesanan tidak valid",
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            userId: req.user._id,
        });

        if (!order) {
            return res.status(404).json({
                message: "Pesanan tidak ditemukan",
            });
        }

        // Ambil item Firestore dari pesanan
        const firestoreItems = order.items
            .filter((item) => item.source === "firestore")
            .map((item) => ({
                firestoreProductId: item.firestoreProductId,
                qty: item.qty,
            }));

        // Fungsi untuk mengembalikan stok Firestore
        const restoreFirestoreOrderStock = async () => {
            if (firestoreItems.length === 0) {
                return;
            }

            await restoreFirestoreStock(
                firestoreItems,
                `cancel:${order._id}`
            );

            await Order.updateOne(
                {
                    _id: order._id,
                    userId: req.user._id,
                    firestoreStockRestorationStatus: "PENDING",
                },
                {
                    $set: {
                        firestoreStockRestorationStatus: "COMPLETED",
                    },
                }
            );
        };

        // Jika pembatalan sebelumnya berhasil tetapi
        // pengembalian stok Firestore belum selesai,
        // lanjutkan proses pengembaliannya.
        if (
            order.status === "CANCELLED" &&
            order.firestoreStockRestorationStatus === "PENDING"
        ) {
            await restoreFirestoreOrderStock();

            return res.json({
                success: true,
                message: "Pengembalian stok Firestore berhasil diselesaikan",
                cancelled: true,
            });
        }

        if (order.status !== "PENDING_PAYMENT") {
            return res.status(400).json({
                message: "Pesanan tidak dapat dibatalkan",
            });
        }

        // Batalkan transaksi Midtrans jika pembayaran sudah dibuat
        const cancellation = await cancelMidtransTransaction(
            order._id
        );

        const payment = cancellation.payment;
        const transaction = cancellation.transaction;

        if (payment && payment.status !== "PENDING") {
            return res.status(409).json({
                message:
                    "Status pembayaran sudah berubah. Silakan muat ulang pesanan.",
            });
        }

        session = await mongoose.startSession();

        await session.withTransaction(async () => {
            const currentOrder = await Order.findOne({
                _id: orderId,
                userId: req.user._id,
                status: "PENDING_PAYMENT",
            }).session(session);

            if (!currentOrder) {
                throw new Error(
                    "Pesanan sudah berubah dan tidak dapat dibatalkan"
                );
            }

            if (payment) {
                const currentPayment = await Payment.findOne({
                    _id: payment._id,
                    orderId: currentOrder._id,
                    status: "PENDING",
                }).session(session);

                if (!currentPayment) {
                    throw new Error(
                        "Status pembayaran sudah berubah"
                    );
                }

                const midtransStatus =
                    transaction?.transaction_status;

                if (midtransStatus === "expire") {
                    currentPayment.status = "EXPIRED";
                } else if (midtransStatus === "deny") {
                    currentPayment.status = "FAILED";
                } else {
                    currentPayment.status = "CANCELLED";
                }

                currentPayment.transactionId =
                    transaction?.transaction_id ||
                    currentPayment.transactionId;

                await currentPayment.save({ session });
            }

            // Kembalikan stok MongoDB saja
            for (const item of currentOrder.items) {
                if (item.source === "firestore") {
                    continue;
                }

                await Product.updateOne(
                    {
                        _id: item.productId,
                    },
                    {
                        $inc: {
                            stock: item.qty,
                        },
                    },
                    { session }
                );
            }

            // Tandai pesanan dibatalkan
            currentOrder.status = "CANCELLED";

            currentOrder.firestoreStockRestorationStatus =
                firestoreItems.length > 0
                    ? "PENDING"
                    : "NOT_REQUIRED";

            await currentOrder.save({ session });
        });

        // Transaksi MongoDB sudah berhasil.
        // Sekarang kembalikan stok Firestore.
        if (firestoreItems.length > 0) {
            try {
                await restoreFirestoreOrderStock();
            } catch (restoreError) {
                console.error(
                    "GAGAL MENGEMBALIKAN STOK FIRESTORE:",
                    restoreError.message
                );

                return res.status(500).json({
                    success: false,
                    message:
                        "Pesanan dibatalkan, tetapi pengembalian stok Firestore masih tertunda. Coba ulangi pembatalan untuk melanjutkan proses.",
                    cancelled: true,
                    stockRestorationPending: true,
                });
            }
        }

        return res.json({
            success: true,
            message: "Pesanan berhasil dibatalkan",
            cancelled: true,
        });
    } catch (error) {
        if (
            error.message ===
                "Pesanan sudah berubah dan tidak dapat dibatalkan" ||
            error.message === "Status pembayaran sudah berubah"
        ) {
            return res.status(409).json({
                success: false,
                message: error.message,
            });
        }

        next(error);
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

