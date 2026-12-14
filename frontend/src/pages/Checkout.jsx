
import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function Checkout() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const checkoutKey = useRef(null);

    async function handleCheckout() {
        setLoading(true);
        setError('');

        try {
            // Buat key unik dan gunakan kembali jika request perlu diulang
            if (!checkoutKey.current) {
                checkoutKey.current = crypto.randomUUID();
            }

            const response = await api.post(
                '/orders/checkout',
                {},
                {
                    headers: {
                        'Idempotency-Key': checkoutKey.current,
                    },
                }
            );

            alert('Pesanan berhasil dibuat!');
            navigate('/my-orders');
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Checkout gagal. Silakan coba lagi.'
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-10">
            <div className="mx-auto max-w-3xl">

                <div className="mb-8">
                    <p className="mb-2 text-sm font-medium text-teal-700">
                        JALAKITA / PEMESANAN
                    </p>

                    <h1 className="text-3xl font-bold text-slate-800">
                        Checkout
                    </h1>

                    <p className="mt-2 text-slate-500">
                        Selesaikan proses pemesanan ikan pilihanmu.
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="mb-6 flex items-center gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-2xl">
                            🐟
                        </div>

                        <div>
                            <h2 className="font-bold text-slate-800">
                                Ringkasan Pemesanan
                            </h2>

                            <p className="text-sm text-slate-500">
                                Pesanan akan diproses berdasarkan isi keranjang.
                            </p>
                        </div>
                    </div>

                    <div className="border-t border-slate-100 pt-5">
                        <h3 className="mb-2 font-semibold text-slate-800">
                            Pastikan pesanan sudah benar
                        </h3>

                        <p className="text-sm leading-6 text-slate-500">
                            Periksa kembali produk dan jumlah ikan di keranjang
                            sebelum membuat pesanan.
                        </p>

                        {error && (
                            <div className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                                {error}
                            </div>
                        )}

                        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                            <button
                                onClick={() => navigate('/cart')}
                                disabled={loading}
                                className="rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                            >
                                Kembali ke Keranjang
                            </button>

                            <button
                                onClick={handleCheckout}
                                disabled={loading}
                                className="rounded-xl bg-teal-700 px-6 py-3 font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {loading ? 'Memproses Pesanan...' : 'Buat Pesanan'}
                            </button>
                        </div>
                    </div>
                </div>

                <p className="mt-5 text-center text-sm text-slate-400">
                    Terima kasih telah berbelanja di JalaKita.
                </p>
            </div>
        </div>
    );
}
