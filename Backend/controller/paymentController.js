
const snap = require("../config/midtrans");

const {
    restoreFirestoreStock,
} = require("../services/firestoreProductService");
const Order = require("../models/Order");
const Payment = require("../models/Payment");
const PaymentEvent = require("../models/PaymentEvent");
const Product = require("../models/Product");
const mongoose = require("mongoose");
const crypto = require("crypto");

// Membuat identitas unik notifikasi
function createEventKey(notification) {
    const eventData = [
        notification.order_id,
        notification.transaction_id,
        notification.transaction_status,
        notification.status_code,
        notification.gross_amount,
    ].join("|");

    return crypto
        .createHash("sha256")
        .update(eventData)
        .digest("hex");
}

// Memverifikasi signature Midtrans secara lokal
function verifySignature(notification) {
    const signatureSecretKey = process.env.MIDTRANS_SIGNATURE_KEY;
    const signature = notification.signature_key;

    if (
        !signatureSecretKey ||
        typeof signature !== "string" ||
        !/^[a-f0-9]{128}$/i.test(signature)
    ) {
        return false;
    }

    const signatureData =
        notification.order_id +
        notification.status_code +
        notification.gross_amount +
        signatureSecretKey;

    const expectedSignature = crypto
        .createHash("sha512")
        .update(signatureData)
        .digest("hex");

    const receivedBuffer = Buffer.from(signature, "hex");
    const expectedBuffer = Buffer.from(expectedSignature, "hex");

    return (
        receivedBuffer.length === expectedBuffer.length &&
        crypto.timingSafeEqual(receivedBuffer, expectedBuffer)
    );
}




// Memetakan status Midtrans
function mapPaymentStatus(notification) {
    const status = notification.transaction_status;
    const fraud = notification.fraud_status;

    if (status === "settlement") return "PAID";

    if (status === "capture") {
        if (fraud === "accept") return "PAID";
        if (fraud === "deny") return "FAILED";
        if (fraud === "challenge") return "PENDING";
        return null;
    }

    if (status === "deny") return "FAILED";
    if (status === "cancel") return "CANCELLED";
    if (status === "expire") return "EXPIRED";
    if (status === "refund") return "REFUNDED";
    if (status === "pending") return "PENDING";

    return null;
}

// Membuat pembayaran
exports.createPayment = async (req, res, next) => {
    try {
        const order = await Order.findOne({
            _id: req.params.orderId,
            userId: req.user._id,
            status: "PENDING_PAYMENT",
            expiresAt: { $gt: new Date() },
        });

        if (!order) {
            return res.status(404).json({
                message: "Pesanan tidak tersedia",
            });
        }

        const existingPayment = await Payment.findOne({
            orderId: order._id,
            status: "PENDING",
        });

        if (existingPayment) {
            return res.json({
                message: "Pembayaran sudah dibuat",
                orderId: order._id,
                token: existingPayment.snapToken,
                paymentUrl: existingPayment.paymentUrl,
                status: existingPayment.status,
            });
        }

        const parameter = {
            transaction_details: {
                order_id: order._id.toString(),
                gross_amount: order.total,
            },
            customer_details: {
                first_name: req.user.name,
                email: req.user.email,
            },

            item_details: order.items.map((item) => ({
                id:
                    item.source === "firestore"
                        ? item.firestoreProductId
                        : item.productId.toString(),
                price: item.price,
                quantity: item.qty,
                name: item.name.slice(0, 50),
            })),

        };

        const transaction = await snap.createTransaction(parameter);

        await Payment.create({
            orderId: order._id,
            userId: req.user._id,
            provider: "MIDTRANS",
            method: "SNAP",
            orderIdMidtrans: order._id.toString(),
            amount: order.total,
            status: "PENDING",
            snapToken: transaction.token,
            paymentUrl: transaction.redirect_url,
        });

        return res.status(201).json({
            message: "Transaksi pembayaran berhasil dibuat",
            orderId: order._id,
            token: transaction.token,
            redirect_url: transaction.redirect_url,
        });
    } catch (error) {
        next(error);
    }
};

// Menerima notifikasi pembayaran Midtrans

exports.handleNotification = async (req, res, next) => {
    const notification = req.body;

    // Validasi payload
    if (
        !notification ||
        typeof notification !== "object" ||
        typeof notification.order_id !== "string" ||
        typeof notification.transaction_status !== "string" ||
        typeof notification.status_code !== "string" ||
        typeof notification.gross_amount !== "string" ||
        !notification.signature_key
    ) {
        return res.status(400).json({
            success: false,
            message: "Payload notifikasi Midtrans tidak valid",
        });
    }

    // Verifikasi signature
    if (!verifySignature(notification)) {
        return res.status(401).json({
            success: false,
            message: "Signature notifikasi Midtrans tidak valid",
        });
    }

    const mappedStatus = mapPaymentStatus(notification);

    if (!mappedStatus) {
        return res.status(400).json({
            success: false,
            message: "Status transaksi tidak dikenali",
        });
    }

    let session;

    try {
        const payment = await Payment.findOne({
            orderIdMidtrans: notification.order_id,
        });

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Data pembayaran tidak ditemukan",
            });
        }

        const order = await Order.findById(payment.orderId);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Data pesanan tidak ditemukan",
            });
        }

        // Validasi nominal transaksi
        const amount = Number(notification.gross_amount);

        if (
            notification.order_id !== order._id.toString() ||
            !Number.isFinite(amount) ||
            amount !== payment.amount ||
            amount !== order.total
        ) {
            return res.status(400).json({
                success: false,
                message: "Data transaksi atau nominal tidak sesuai",
            });
        }

        const eventKey = createEventKey(notification);

        session = await mongoose.startSession();

        let alreadyProcessed = false;
        let needsReconciliation = false;

        await session.withTransaction(async () => {
            const existingEvent = await PaymentEvent.findOne({
                eventKey,
            }).session(session);

            // Event pernah diproses.
            // Pemeriksaan pengembalian stok tetap dilakukan di luar transaksi.
            if (existingEvent) {
                alreadyProcessed = true;
                return;
            }

            const currentOrder = await Order.findById(
                payment.orderId
            ).session(session);

            const currentPayment = await Payment.findById(
                payment._id
            ).session(session);

            if (!currentOrder || !currentPayment) {
                throw new Error(
                    "Data pembayaran atau pesanan tidak ditemukan"
                );
            }

            // Pembayaran yang sudah PAID tidak boleh diturunkan statusnya.
            if (
                currentPayment.status === "PAID" &&
                mappedStatus !== "REFUNDED"
            ) {
                await PaymentEvent.create(
                    [{
                        eventKey,
                        orderId: currentOrder._id,
                        transactionId:
                            notification.transaction_id || null,
                        transactionStatus:
                            notification.transaction_status,
                    }],
                    { session }
                );

                alreadyProcessed = true;
                return;
            }

            // Pembayaran terlambat memerlukan rekonsiliasi.
            if (
                mappedStatus === "PAID" &&
                !["PENDING_PAYMENT", "PAID"].includes(
                    currentOrder.status
                )
            ) {
                needsReconciliation = true;
                return;
            }

            await PaymentEvent.create(
                [{
                    eventKey,
                    orderId: currentOrder._id,
                    transactionId:
                        notification.transaction_id || null,
                    transactionStatus:
                        notification.transaction_status,
                }],
                { session }
            );

            currentPayment.transactionId =
                notification.transaction_id ||
                currentPayment.transactionId;

            if (mappedStatus === "REFUNDED") {
                currentPayment.status = "REFUNDED";
                await currentPayment.save({ session });
                return;
            }

            if (currentOrder.status === "PAID") {
                return;
            }

            // Hanya pesanan yang masih menunggu pembayaran
            // yang boleh mengubah status dan mengembalikan stok.
            if (currentOrder.status !== "PENDING_PAYMENT") {
                return;
            }

            currentPayment.status = mappedStatus;

            if (mappedStatus === "PAID") {
                currentPayment.paidAt = new Date();
                currentOrder.status = "PAID";
            }

            if (mappedStatus === "EXPIRED") {
                currentOrder.status = "EXPIRED";
            }

            if (
                mappedStatus === "CANCELLED" ||
                mappedStatus === "FAILED"
            ) {
                currentOrder.status = "CANCELLED";
            }

            // Pengembalian stok untuk pembayaran gagal,
            // dibatalkan, atau kedaluwarsa.
            if (
                ["EXPIRED", "CANCELLED", "FAILED"].includes(
                    mappedStatus
                )
            ) {
                const firestoreItems = currentOrder.items.filter(
                    (item) => item.source === "firestore"
                );

                const mongoItems = currentOrder.items.filter(
                    (item) => item.source !== "firestore"
                );

                // Kembalikan stok produk MongoDB saja.
                for (const item of mongoItems) {
                    await Product.updateOne(
                        {
                            _id: item.productId,
                            stock: { $gte: 0 },
                        },
                        {
                            $inc: { stock: item.qty },
                        },
                        { session }
                    );
                }

                // Tandai pengembalian stok Firestore.
                // Pengembalian sebenarnya dilakukan setelah
                // transaksi MongoDB berhasil.
                currentOrder.firestoreStockRestorationStatus =
                    firestoreItems.length > 0
                        ? "PENDING"
                        : "NOT_REQUIRED";
            }

            await currentPayment.save({ session });
            await currentOrder.save({ session });
        });

        if (needsReconciliation) {
            console.error(
                "Pembayaran PAID diterima untuk pesanan yang sudah tidak aktif:",
                notification.order_id
            );

            return res.status(200).json({
                success: true,
                message: "Pembayaran memerlukan rekonsiliasi",
            });
        }

        // Ambil ulang pesanan, termasuk jika event sebelumnya
        // sudah diproses tetapi pengembalian stok belum selesai.
        const latestOrder = await Order.findById(payment.orderId);

        if (
            latestOrder &&
            ["EXPIRED", "CANCELLED"].includes(latestOrder.status) &&
            latestOrder.firestoreStockRestorationStatus === "PENDING"
        ) {
            const firestoreItems = latestOrder.items.filter(
                (item) => item.source === "firestore"
            );

            try {
                // Gunakan ID yang sama dengan cancelOrder.
                // Ini mencegah stok Firestore dikembalikan dua kali.
                await restoreFirestoreStock(
                    firestoreItems,
                    `cancel:${latestOrder._id}`
                );

                await Order.updateOne(
                    {
                        _id: latestOrder._id,
                        firestoreStockRestorationStatus: "PENDING",
                    },
                    {
                        $set: {
                            firestoreStockRestorationStatus: "COMPLETED",
                        },
                    }
                );
            } catch (stockError) {
                console.error(
                    "Pengembalian stok Firestore gagal:",
                    stockError.message
                );

                // Status tetap PENDING agar bisa dicoba kembali
                // ketika Midtrans mengirim notifikasi ulang.
                return res.status(500).json({
                    success: false,
                    message:
                        "Pembayaran diproses, tetapi pengembalian stok Firestore belum selesai",
                });
            }
        }

        return res.status(200).json({
            success: true,
            message: alreadyProcessed
                ? "Notifikasi sudah diproses, pemeriksaan stok selesai"
                : "Notifikasi berhasil diproses",
        });
    } catch (error) {
        console.error(
            "Pemrosesan webhook gagal:",
            error.message
        );

        if (error.code === 11000) {
            return res.status(200).json({
                success: true,
                message: "Notifikasi sudah pernah diproses",
            });
        }

        next(error);
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

