
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

export default function MyOrders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [payingId, setPayingId] = useState(null);
    const [cancellingId, setCancellingId] = useState(null);

    const fetchOrders = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await api.get('/orders/my-orders');
            setOrders(response.data.data || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Gagal mengambil riwayat pesanan.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders();
    }, []);

    const handlePayment = async (orderId) => {
        try {
            setPayingId(orderId);

            const response = await api.post(`/payments/${orderId}`);

            const paymentUrl =
                response.data.redirect_url ||
                response.data.paymentUrl;

            if (!paymentUrl) {
                throw new Error('Link pembayaran tidak ditemukan.');
            }

            window.location.href = paymentUrl;
        } catch (err) {
            alert(
                err.response?.data?.message ||
                err.message ||
                'Gagal membuat pembayaran.'
            );
            setPayingId(null);
        }
    };

    const handleCancel = async (orderId) => {
        const confirmed = window.confirm(
            'Apakah kamu yakin ingin membatalkan pesanan ini?\n\n' +
            'Pesanan yang dibatalkan tidak dapat dilanjutkan kembali. ' +
            'Jika pembayaran Midtrans masih menunggu, transaksi tersebut juga akan dibatalkan.'
        );

        if (!confirmed) return;

        try {
            setCancellingId(orderId);
            setError('');

            const response = await api.post(
                `/orders/${orderId}/cancel`
            );

            alert(
                response.data.message ||
                'Pesanan berhasil dibatalkan.'
            );

            await fetchOrders();
        } catch (err) {
            alert(
                err.response?.data?.message ||
                'Gagal membatalkan pesanan.'
            );
        } finally {
            setCancellingId(null);
        }
    };

    const formatRupiah = (amount) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(amount || 0);
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleString('id-ID', {
            dateStyle: 'medium',
            timeStyle: 'short',
        });
    };

    const statusLabel = {
        PENDING_PAYMENT: 'Menunggu Pembayaran',
        PAID: 'Sudah Dibayar',
        PROCESSING: 'Sedang Diproses',
        SHIPPED: 'Sedang Dikirim',
        COMPLETED: 'Selesai',
        CANCELLED: 'Dibatalkan',
        EXPIRED: 'Kedaluwarsa',
    };

    if (loading) {
        return <main className="p-6 text-center">Memuat pesanan...</main>;
    }

    return (
        <main className="min-h-screen bg-gray-100 px-4 py-8">
            <div className="mx-auto max-w-4xl">
                <div className="mb-6 flex items-center justify-between">
                    <h1 className="text-2xl font-bold text-gray-800">
                        Pesanan Saya
                    </h1>

                    <Link
                        to="/"
                        className="text-sm font-medium text-teal-700 hover:underline"
                    >
                        Kembali Belanja
                    </Link>
                </div>

                {error && (
                    <div className="mb-4 rounded-lg bg-red-100 p-4 text-red-700">
                        {error}
                        <button
                            onClick={fetchOrders}
                            className="ml-3 font-semibold underline"
                        >
                            Coba lagi
                        </button>
                    </div>
                )}

                {!error && orders.length === 0 && (
                    <div className="rounded-xl bg-white p-8 text-center shadow-sm">
                        <h2 className="mb-2 text-lg font-semibold">
                            Belum Ada Pesanan
                        </h2>
                        <p className="mb-5 text-gray-500">
                            Pesanan yang kamu buat akan muncul di halaman ini.
                        </p>
                        <Link
                            to="/"
                            className="inline-block rounded-lg bg-teal-700 px-5 py-2 text-white hover:bg-teal-800"
                        >
                            Mulai Belanja
                        </Link>
                    </div>
                )}

                <div className="space-y-4">
                    {orders.map((order) => (
                        <div
                            key={order._id}
                            className="rounded-xl bg-white p-5 shadow-sm"
                        >
                            <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b pb-4">
                                <div>
                                    <p className="font-semibold text-gray-800">
                                        Pesanan #{order._id.slice(-8)}
                                    </p>
                                    <p className="mt-1 text-sm text-gray-500">
                                        {formatDate(order.createdAt)}
                                    </p>
                                </div>

                                <span className={`rounded-full px-3 py-1 text-sm font-medium ${
                                    order.status === 'PAID' ||
                                    order.status === 'COMPLETED'
                                        ? 'bg-green-100 text-green-800'
                                        : order.status === 'CANCELLED' ||
                                          order.status === 'EXPIRED'
                                        ? 'bg-red-100 text-red-800'
                                        : 'bg-yellow-100 text-yellow-800'
                                }`}>
                                    {statusLabel[order.status] || order.status}
                                </span>
                            </div>

                            <div className="space-y-3">
                                {order.items.map((item, index) => (
                                    <div
                                        key={item._id || index}
                                        className="flex justify-between gap-3 text-sm"
                                    >
                                        <div>
                                            <p className="font-medium text-gray-800">
                                                {item.name}
                                            </p>
                                            <p className="text-gray-500">
                                                {item.qty} × {formatRupiah(item.price)}
                                            </p>
                                        </div>

                                        <p className="font-medium text-gray-800">
                                            {formatRupiah(item.subtotal)}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                                <div>
                                    <p className="text-sm text-gray-500">
                                        Total Pesanan
                                    </p>
                                    <p className="text-lg font-bold text-teal-700">
                                        {formatRupiah(order.total)}
                                    </p>
                                </div>

                                {order.status === 'PENDING_PAYMENT' && (
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            onClick={() => handleCancel(order._id)}
                                            disabled={
                                                cancellingId === order._id ||
                                                payingId === order._id
                                            }
                                            className="rounded-lg border border-red-600 px-5 py-2 font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            {cancellingId === order._id
                                                ? 'Membatalkan...'
                                                : 'Batalkan Pesanan'}
                                        </button>

                                        <button
                                            onClick={() => handlePayment(order._id)}
                                            disabled={
                                                payingId === order._id ||
                                                cancellingId === order._id
                                            }
                                            className="rounded-lg bg-teal-700 px-5 py-2 font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            {payingId === order._id
                                                ? 'Memproses...'
                                                : 'Bayar Sekarang'}
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </main>
    );
}
