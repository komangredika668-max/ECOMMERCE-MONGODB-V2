const Order = require("../models/Order");
const Payment = require("../models/Payment");
const Product = require("../models/Product");
const User = require("../models/User");

exports.getStatistics = async (req, res, next) => {
  try {
    const paidStatuses = [
      "PAID",
      "PROCESSING",
      "SHIPPED",
      "COMPLETED",
    ];

    // Menghitung awal 7 hari kalender terakhir berdasarkan waktu Indonesia.
    const now = new Date();
    const localNow = new Date(now.getTime() + 8 * 60 * 60 * 1000);

    const startDate = new Date(
      Date.UTC(
        localNow.getUTCFullYear(),
        localNow.getUTCMonth(),
        localNow.getUTCDate() - 29
      ) - 8 * 60 * 60 * 1000
    );

    const [
      revenueResult,
      totalTransactions,
      pendingPayments,
      completedOrders,
      totalProducts,
      totalUsers,
      latestOrders,
      dailyRevenue,
    ] = await Promise.all([
      Payment.aggregate([
        { $match: { status: "PAID" } },
        {
          $group: {
            _id: null,
            total: { $sum: "$amount" },
          },
        },
      ]),

      Order.countDocuments(),

      Order.countDocuments({
        status: "PENDING_PAYMENT",
      }),

      Order.countDocuments({
        status: "COMPLETED",
      }),

      Product.countDocuments(),

      User.countDocuments({
        role: "user",
      }),

      Order.find()
        .populate("userId", "name email")
        .sort({ createdAt: -1 })
        .limit(10)
        .select("total status createdAt userId"),

      Payment.aggregate([
        {
          $match: {
            status: "PAID",
            paidAt: { $gte: startDate, $ne: null },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$paidAt",
                timezone: "Asia/Makassar",
              },
            },
            revenue: { $sum: "$amount" },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const totalRevenue = revenueResult[0]?.total || 0;

    const successfulTransactions = await Order.countDocuments({
      status: { $in: paidStatuses },
    });

    // Mengisi tanggal yang tidak memiliki transaksi dengan pendapatan 0.
    const revenueMap = new Map(
      dailyRevenue.map((item) => [item._id, item.revenue])
    );

    const revenueChart = [];

    for (let i = 0; i < 30; i++) {
      const date = new Date(
        Date.UTC(
          localNow.getUTCFullYear(),
          localNow.getUTCMonth(),
          localNow.getUTCDate() - 29 + i
        )
      );

      const dateKey = date.toISOString().slice(0, 10);

      revenueChart.push({
        date: dateKey,
        revenue: revenueMap.get(dateKey) || 0,
      });
    }

    return res.json({
      success: true,
      data: {
        totalRevenue,
        totalTransactions,
        successfulTransactions,
        pendingPayments,
        completedOrders,
        totalProducts,
        totalUsers,
        latestOrders,
        revenueChart,
      },
    });
  } catch (error) {
    next(error);
  }
};

