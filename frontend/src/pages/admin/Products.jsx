
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
    tambahProduk,
    ambilProduk,
    ubahProduk,
    hapusProduk,
} from "../../services/firestoreProductService";

const initialForm = {
    name: "",
    price: "",
    stock: "",
};

const formatRupiah = (value) =>
    "Rp " + Number(value || 0).toLocaleString("id-ID");

export default function Products() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const [keyword, setKeyword] = useState("");
    const [modal, setModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [form, setForm] = useState(initialForm);

    // READ
    async function loadProducts() {
        setLoading(true);
        setError("");

        try {
            const data = await ambilProduk();
            setProducts(data);
        } catch (err) {
            console.error(err);

            setError(
                err.code === "permission-denied"
                    ? "Akses Firestore ditolak. Pastikan login sebagai admin."
                    : "Gagal mengambil data produk Firestore."
            );
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadProducts();
    }, []);

    // Pencarian
    const filteredProducts = useMemo(() => {
        return products.filter((product) =>
            (product.name || "")
                .toLowerCase()
                .includes(keyword.toLowerCase())
        );
    }, [products, keyword]);

    // Statistik
    const totalStock = products.reduce(
        (total, product) => total + Number(product.stock || 0),
        0
    );

    const totalValue = products.reduce(
        (total, product) =>
            total +
            Number(product.price || 0) * Number(product.stock || 0),
        0
    );

    // Buka modal tambah
    function openAddModal() {
        setEditingId(null);
        setForm(initialForm);
        setError("");
        setModal(true);
    }

    // Buka modal edit
    function openEditModal(product) {
        setEditingId(product.id);

        setForm({
            name: product.name || "",
            price: product.price ?? "",
            stock: product.stock ?? "",
        });

        setError("");
        setModal(true);
    }

    // CREATE dan UPDATE
    async function handleSubmit(event) {
        event.preventDefault();

        const price = Number(form.price);
        const stock = Number(form.stock);

        if (!form.name.trim()) {
            setError("Nama produk wajib diisi.");
            return;
        }

        if (!Number.isFinite(price) || price < 0) {
            setError("Harga harus berupa angka yang valid.");
            return;
        }

        if (!Number.isInteger(stock) || stock < 0) {
            setError("Stok harus berupa bilangan bulat positif atau nol.");
            return;
        }

        setSaving(true);
        setError("");

        try {
            const productData = {
                name: form.name.trim(),
                price,
                stock,
            };

            if (editingId) {
                await ubahProduk(editingId, productData);
                setNotice("Produk berhasil diperbarui.");
            } else {
                await tambahProduk(productData);
                setNotice("Produk berhasil ditambahkan.");
            }

            setModal(false);
            setForm(initialForm);
            setEditingId(null);

            await loadProducts();
        } catch (err) {
            console.error(err);

            setError(
                err.code === "permission-denied"
                    ? "Akses ditolak. Hanya admin yang dapat mengelola produk."
                    : "Gagal menyimpan produk."
            );
        } finally {
            setSaving(false);
        }
    }

    // DELETE
    async function handleDelete(product) {
        const confirmed = window.confirm(
            `Hapus produk "${product.name}" dari Firestore?`
        );

        if (!confirmed) return;

        setDeletingId(product.id);
        setError("");
        setNotice("");

        try {
            await hapusProduk(product.id);

            setNotice("Produk berhasil dihapus.");
            await loadProducts();
        } catch (err) {
            console.error(err);

            setError(
                err.code === "permission-denied"
                    ? "Akses ditolak. Hanya admin yang dapat menghapus produk."
                    : "Gagal menghapus produk."
            );
        } finally {
            setDeletingId(null);
        }
    }

    return (
        <div className="min-h-screen bg-[#f3f6f8] text-[#20313d]">

            {/* HEADER */}
            <header className="bg-[#087e83] text-white shadow-md">
                <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
                    <div>
                        <h1 className="text-2xl font-bold">JalaKita</h1>
                        <p className="text-sm text-teal-100">
                            Panel Administrasi
                        </p>
                    </div>

                    <Link
                        to="/admin"
                        className="rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[#087e83] transition hover:bg-gray-100"
                    >
                        ← Dashboard
                    </Link>
                </div>
            </header>

            <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">

                {/* JUDUL */}
                <section className="mb-8">
                    <p className="text-sm font-semibold uppercase tracking-wider text-[#087e83]">
                        Manajemen Database
                    </p>

                    <h2 className="mt-2 text-3xl font-bold">
                        Produk Firestore
                    </h2>

                    <p className="mt-2 text-gray-500">
                        Kelola data produk yang tersimpan di Cloud Firestore.
                    </p>
                </section>

                {/* NOTIFIKASI */}
                {notice && (
                    <div className="mb-6 flex items-center justify-between rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                        <span>✓ {notice}</span>
                        <button
                            onClick={() => setNotice("")}
                            className="font-bold"
                        >
                            ×
                        </button>
                    </div>
                )}

                {error && !modal && (
                    <div className="mb-6 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        <span>{error}</span>
                        <button
                            onClick={() => setError("")}
                            className="font-bold"
                        >
                            ×
                        </button>
                    </div>
                )}

                {/* STATISTIK */}
                <section className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-3">

                    <div className="rounded-xl border border-[#dce5e9] bg-white p-6 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-500">
                                    Total Produk
                                </p>
                                <h3 className="mt-2 text-3xl font-bold">
                                    {products.length.toLocaleString("id-ID")}
                                </h3>
                            </div>

                            <div className="rounded-xl bg-teal-50 p-3 text-2xl">
                                
                            </div>
                        </div>
                        <p className="mt-3 text-xs text-gray-400">
                            Produk dalam koleksi Firestore
                        </p>
                    </div>

                    <div className="rounded-xl border border-[#dce5e9] bg-white p-6 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-500">
                                    Total Stok
                                </p>
                                <h3 className="mt-2 text-3xl font-bold">
                                    {totalStock.toLocaleString("id-ID")}
                                </h3>
                            </div>

                            <div className="rounded-xl bg-blue-50 p-3 text-2xl">
                                
                            </div>
                        </div>
                        <p className="mt-3 text-xs text-gray-400">
                            Akumulasi seluruh stok produk
                        </p>
                    </div>

                    <div className="rounded-xl border border-[#dce5e9] bg-white p-6 shadow-sm">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-gray-500">
                                    Nilai Persediaan
                                </p>
                                <h3 className="mt-2 text-2xl font-bold">
                                    {formatRupiah(totalValue)}
                                </h3>
                            </div>

                            <div className="rounded-xl bg-yellow-50 p-3 text-2xl">
                                
                            </div>
                        </div>
                        <p className="mt-3 text-xs text-gray-400">
                            Harga dikalikan jumlah stok
                        </p>
                    </div>

                </section>

                {/* TABEL PRODUK */}
                <section className="overflow-hidden rounded-xl border border-[#dce5e9] bg-white shadow-sm">

                    <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-6 sm:flex-row sm:items-center">
                        <div>
                            <h3 className="text-xl font-bold">
                                Daftar Produk
                            </h3>
                            <p className="mt-1 text-sm text-gray-500">
                                Data produk dari Cloud Firestore.
                            </p>
                        </div>

                        <button
                            onClick={openAddModal}
                            className="rounded-lg bg-[#087e83] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#06696d]"
                        >
                            + Tambah Produk
                        </button>
                    </div>

                    {/* PENCARIAN */}
                    <div className="flex flex-col gap-3 p-6 sm:flex-row">
                        <div className="relative flex-1">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                                🔍
                            </span>

                            <input
                                type="text"
                                value={keyword}
                                onChange={(event) =>
                                    setKeyword(event.target.value)
                                }
                                placeholder="Cari nama produk..."
                                className="w-full rounded-lg border border-gray-300 py-3 pl-11 pr-4 outline-none transition focus:border-[#087e83] focus:ring-2 focus:ring-teal-100"
                            />
                        </div>

                        <button
                            onClick={loadProducts}
                            disabled={loading}
                            className="rounded-lg border border-gray-300 px-5 py-3 text-sm font-semibold transition hover:bg-gray-50 disabled:opacity-50"
                        >
                            ↻ Refresh
                        </button>
                    </div>

                    {/* INFORMASI TABEL */}
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-gray-50 px-6 py-3 text-xs text-gray-500">
                        <span>
                            Menampilkan {filteredProducts.length} dari {products.length} produk
                        </span>
                        <span className="font-semibold text-[#087e83]">
                            ● Cloud Firestore
                        </span>
                    </div>

                    {/* ISI TABEL */}
                    <div className="overflow-x-auto">

                        <table className="w-full min-w-[650px] text-left text-sm">

                            <thead className="bg-gray-50 text-gray-600">
                                <tr>
                                    <th className="px-6 py-4 font-semibold">No.</th>
                                    <th className="px-6 py-4 font-semibold">Nama Produk</th>
                                    <th className="px-6 py-4 font-semibold">Harga</th>
                                    <th className="px-6 py-4 font-semibold">Stok</th>
                                    <th className="px-6 py-4 text-center font-semibold">Aksi</th>
                                </tr>
                            </thead>

                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-12 text-center text-gray-500">
                                            Memuat data Firestore...
                                        </td>
                                    </tr>
                                ) : filteredProducts.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-14 text-center">
                                            <div className="text-4xl">📦</div>
                                            <p className="mt-3 font-semibold text-gray-700">
                                                {keyword
                                                    ? "Produk tidak ditemukan"
                                                    : "Belum ada produk"}
                                            </p>
                                            <p className="mt-1 text-sm text-gray-400">
                                                {keyword
                                                    ? "Coba gunakan kata kunci lain."
                                                    : "Tambahkan produk pertama ke Firestore."}
                                            </p>
                                        </td>
                                    </tr>
                                ) : (
                                    filteredProducts.map((product, index) => (
                                        <tr
                                            key={product.id}
                                            className="border-t border-gray-100 transition hover:bg-gray-50"
                                        >
                                            <td className="px-6 py-4 text-gray-500">
                                                {index + 1}
                                            </td>

                                            <td className="px-6 py-4 font-semibold text-gray-800">
                                                {product.name}
                                            </td>

                                            <td className="px-6 py-4">
                                                {formatRupiah(product.price)}
                                            </td>

                                            <td className="px-6 py-4">
                                                <span className={`rounded-xl px-3 py-1 text-xs font-semibold ${
                                                    Number(product.stock) <= 0
                                                        ? "bg-red-50 text-red-600"
                                                        : "bg-green-700 text-white"
                                                }`}>
                                                    {product.stock ?? 0} unit
                                                </span>
                                            </td>

                                            <td className="px-6 py-4">
                                                <div className="flex justify-center gap-2">
                                                    <button
                                                        onClick={() => openEditModal(product)}
                                                        className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-400"
                                                    >
                                                        Edit
                                                    </button>

                                                    <button
                                                        onClick={() => handleDelete(product)}
                                                        disabled={deletingId === product.id}
                                                        className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-red-400 disabled:opacity-50"
                                                    >
                                                        {deletingId === product.id
                                                            ? "Menghapus..."
                                                            : "Hapus"}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>

                        </table>
                    </div>
                </section>

                <p className="mt-6 text-center text-xs text-gray-400">
                    JalaKita Admin Panel · Cloud Firestore
                </p>
            </main>

            {/* MODAL TAMBAH / EDIT */}
            {modal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">

                    <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">

                        <div className="flex items-center justify-between rounded-t-2xl bg-[#087e83] px-6 py-5 text-white">
                            <div>
                                <h3 className="text-xl font-bold">
                                    {editingId ? "Edit Produk" : "Tambah Produk"}
                                </h3>
                                <p className="mt-1 text-xs text-teal-100">
                                    Data akan disimpan ke Cloud Firestore.
                                </p>
                            </div>

                            <button
                                onClick={() => {
                                    setModal(false);
                                    setError("");
                                }}
                                className="text-2xl text-white/80 hover:text-white"
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5 p-6">

                            {error && (
                                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                                    {error}
                                </div>
                            )}

                            <div>
                                <label className="mb-2 block text-sm font-semibold text-gray-700">
                                    Nama Produk
                                </label>

                                <input
                                    type="text"
                                    value={form.name}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            name: event.target.value,
                                        })
                                    }
                                    placeholder="Contoh: Ikan Tuna"
                                    required
                                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#087e83] focus:ring-2 focus:ring-teal-100"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold text-gray-700">
                                    Harga Produk (Rp)
                                </label>

                                <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={form.price}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            price: event.target.value,
                                        })
                                    }
                                    placeholder="Masukkan harga"
                                    required
                                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#087e83] focus:ring-2 focus:ring-teal-100"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold text-gray-700">
                                    Stok Produk
                                </label>

                                <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={form.stock}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            stock: event.target.value,
                                        })
                                    }
                                    placeholder="Masukkan jumlah stok"
                                    required
                                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#087e83] focus:ring-2 focus:ring-teal-100"
                                />
                            </div>

                            <div className="flex justify-end gap-3 border-t border-gray-100 pt-5">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setModal(false);
                                        setError("");
                                    }}
                                    className="rounded-lg border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
                                >
                                    Batal
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="rounded-lg bg-[#087e83] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#06696d] disabled:opacity-50"
                                >
                                    {saving
                                        ? "Menyimpan..."
                                        : editingId
                                            ? "Simpan Perubahan"
                                            : "Tambah Produk"}
                                </button>
                            </div>

                        </form>
                    </div>
                </div>
            )}

        </div>
    );
}
