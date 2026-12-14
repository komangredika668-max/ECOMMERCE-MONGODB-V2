import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    CartesianGrid,
    XAxis,
    YAxis,
    Tooltip,
} from "recharts";
import { ambilProduk } from "../../services/firestoreProductService";
import api from "../../services/api";

const formatRupiah = (value) =>
    "Rp " + Number(value || 0).toLocaleString("id-ID");

const formatDate = (date) => {
    const [year, month, day] = String(date).split("-");
    return `${day}/${month}`;
};

const initialForm = {
    name: "",
    price: "",
    stock: "",
};

export default function Dashboard() {
    const [statistics, setStatistics] = useState(null);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [productLoading, setProductLoading] = useState(false);
    const [error, setError] = useState("");
    const [productError, setProductError] = useState("");
    const [keyword, setKeyword] = useState("");

    const [firestoreProducts, setFirestoreProducts] = useState([]);
    const [firestoreLoading, setFirestoreLoading] = useState(true);
    const [firestoreError, setFirestoreError] = useState("");


    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalProducts, setTotalProducts] = useState(0);

    const [modal, setModal] = useState("");
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [form, setForm] = useState(initialForm);
    const [stockAmount, setStockAmount] = useState("");
    const [saving, setSaving] = useState(false);

    async function loadDashboard() {
        try {
            const response = await api.get("/admin/dashboard");
            setStatistics(response.data.data);
            setError("");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Gagal mengambil statistik dashboard."
            );
        } finally {
            setLoading(false);
        }
    }
    async function loadFirestoreProducts() {
        setFirestoreLoading(true);
        setFirestoreError("");

        try {
            const data = await ambilProduk();
            setFirestoreProducts(data);
        } catch (err) {
            console.error("Gagal mengambil produk Firestore:", err);
            setFirestoreError("Gagal mengambil data produk Firestore.");
        } finally {
            setFirestoreLoading(false);
        }
    }

    async function loadProducts(search = "", page = 1) {
        setProductLoading(true);
        setProductError("");

        try {
            const response = await api.get("/products", {
                params: {
                    limit: 50,
                    page,
                    keyword: search,
                },
            });

            setProducts(response.data.items || []);
            setCurrentPage(response.data.page || 1);
            setTotalPages(response.data.pages || 1);
            setTotalProducts(response.data.total || 0);
        } catch (err) {
            setProductError(
                err.response?.data?.message || "Gagal mengambil data produk."
            );
        } finally {
            setProductLoading(false);
        }
    }

    useEffect(() => {
        loadDashboard();
        loadProducts();
        loadFirestoreProducts();
    }, []);

    async function handleSearch(event) {
        event.preventDefault();
        await loadProducts(keyword.trim(), 1);
    }

    function openAddModal() {
        setSelectedProduct(null);
        setForm(initialForm);
        setModal("add");
    }

    function openEditModal(product) {
        setSelectedProduct(product);
        setForm({
            name: product.name || "",
            price: product.price ?? "",
            stock: product.stock ?? 0,
        });
        setModal("edit");
    }

    async function handleSaveProduct(event) {
        event.preventDefault();

        const price = Number(form.price);
        const stock = Number(form.stock);

        if (!form.name.trim()) {
            alert("Nama produk harus diisi.");
            return;
        }

        if (!Number.isFinite(price) || price < 0) {
            alert("Harga produk tidak valid.");
            return;
        }

        if (!Number.isInteger(stock) || stock < 0) {
            alert("Stok harus berupa bilangan bulat dan tidak boleh negatif.");
            return;
        }

        setSaving(true);

        try {
            const payload = {
                name: form.name.trim(),
                price,
                stock,
            };

            if (modal === "add") {
                await api.post("/products", payload);
            } else {
                await api.put(`/products/${selectedProduct._id}`, payload);
            }

            setModal("");
            setKeyword("");
            await Promise.all([loadProducts(""), loadDashboard()]);
            alert(
                modal === "add"
                    ? "Produk berhasil ditambahkan."
                    : "Produk berhasil diperbarui."
            );
        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Gagal menyimpan produk."
            );
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete(product) {
        const confirmed = window.confirm(
            `Apakah kamu yakin ingin menghapus produk "${product.name}"?`
        );

        if (!confirmed) return;

        try {
            await api.delete(`/products/${product._id}`);
            await Promise.all([
                loadProducts(keyword.trim()),
                loadDashboard(),
            ]);
            alert("Produk berhasil dihapus.");
        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Gagal menghapus produk."
            );
        }
    }

    function openStockModal(product, type) {
        setSelectedProduct(product);
        setStockAmount("");
        setModal(type);
    }

    async function handleStock(event) {
        event.preventDefault();

        const amount = Number(stockAmount);

        if (!Number.isInteger(amount) || amount <= 0) {
            alert("Masukkan jumlah stok berupa bilangan bulat lebih dari 0.");
            return;
        }

        const currentStock = Number(selectedProduct.stock || 0);

        const newStock =
            modal === "increase"
                ? currentStock + amount
                : currentStock - amount;

        if (newStock < 0) {
            alert("Stok tidak mencukupi untuk dikurangi.");
            return;
        }

        setSaving(true);

        try {
            await api.put(`/products/${selectedProduct._id}`, {
                stock: newStock,
            });

            setModal("");
            await loadProducts(keyword.trim());
            await loadDashboard();
            alert("Stok berhasil diperbarui.");
        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Gagal memperbarui stok."
            );
        } finally {
            setSaving(false);
        }
    }

    const cards = [
        {
            title: "Total Transaksi",
            value: formatRupiah(statistics?.totalRevenue),
            description: "Total pembayaran berhasil",
        },
        {
            title: "Total Pesanan",
            value: Number(statistics?.totalTransactions ?? 0).toLocaleString("id-ID"),
            description: "Seluruh pesanan pelanggan",
        },
        {
            title: "Jumlah Produk",
            value: Number(statistics?.totalProducts ?? 0).toLocaleString("id-ID"),
            description: "Produk terdaftar di katalog",
        },
        {
            title: "Produk Firestore",
            value: firestoreLoading
                ? "Memuat..."
                : firestoreProducts.length.toLocaleString("id-ID"),
            description: "Produk tersimpan di Firebase",
        },
        {
            title: "Total Stok Firestore",
            value: firestoreLoading
                ? "Memuat..."
                : firestoreProducts
                    .reduce((total, product) => total + Number(product.stock || 0), 0)
                    .toLocaleString("id-ID"),
            description: "Total stok produk Firebase",
        },
    ];


    return (
        <div className="min-h-screen bg-[#f3f6f8] text-[#20313d]">
            <header className="bg-[#087e83] text-white shadow-md">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
                    <div>
                        <h1 className="text-2xl font-bold">JalaKita</h1>
                        <p className="text-sm text-teal-100">
                            Panel Administrasi
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <Link
                            to="/admin/firestore-products"
                            className="rounded-lg bg-yellow-400 px-4 py-2 text-sm font-semibold text-gray-900 hover:bg-yellow-300"
                        >
                            Kelola Produk Firestore
                        </Link>

                        <Link
                            to="/"
                            className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#087e83] hover:bg-gray-100"
                        >
                            Kembali ke Beranda
                        </Link>
                    </div>
                </div>
            </header>


            <main className="mx-auto max-w-7xl px-6 py-8">
                <section className="mb-8">
                    <p className="text-sm font-semibold uppercase tracking-wider text-[#087e83]">
                        Dashboard Admin
                    </p>
                    <h2 className="mt-2 text-3xl font-bold">
                        Ringkasan Dashboard
                    </h2>
                    <p className="mt-2 text-gray-500">
                        Pantau transaksi, pendapatan, dan kelola produk ikan JalaKita.
                    </p>
                </section>

                {error && (
                    <div className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-700">
                        {error}
                    </div>
                )}
                {firestoreError && (
                    <div className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-700">
                        {firestoreError}
                    </div>
                )}
                {!loading && (
                    <section className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {cards.map((card) => (
                            <div
                                key={card.title}
                                className="rounded-xl border border-[#dce5e9] bg-white p-6 shadow-sm"
                            >
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-gray-500">
                                            {card.title}
                                        </p>

                                        <h3 className="mt-3 text-2xl font-bold text-[#20313d]">
                                            {card.value}
                                        </h3>

                                        <p className="mt-2 text-xs text-gray-500">
                                            {card.description}
                                        </p>
                                    </div>

                                    <span className="text-3xl">{card.icon}</span>
                                </div>
                            </div>
                        ))}
                    </section>
                )}
                {loading ? (
                    <p className="py-10 text-center text-gray-500">
                        Memuat statistik dashboard...
                    </p>
                ) : (
                    <>
                        <section className="mb-8 rounded-xl border border-[#dce5e9] bg-white p-6 shadow-sm">
                            <h3 className="mb-6 text-xl font-bold">
                                Grafik Penjualan
                            </h3>

                            <div className="h-80 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart
                                        data={statistics?.revenueChart || []}
                                        margin={{ top: 10, right: 25, left: 15, bottom: 5 }}
                                        barCategoryGap="5%"
                                    >
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            vertical={true}
                                        />

                                        <XAxis
                                            dataKey="date"
                                            tickFormatter={formatDate}
                                            interval="preserveStartEnd"
                                            tick={{ fontSize: 12 }}
                                        />

                                        <YAxis
                                            domain={[0, "auto"]}
                                            tickFormatter={(value) =>
                                                Number(value).toLocaleString("id-ID")
                                            }
                                            width={90}
                                            tick={{ fontSize: 12 }}
                                        />

                                        <Tooltip
                                            formatter={(value) => [
                                                formatRupiah(value),
                                                "Penjualan",
                                            ]}
                                            labelFormatter={(label) =>
                                                `Tanggal: ${formatDate(label)}`
                                            }
                                        />

                                        <Bar
                                            dataKey="revenue"
                                            fill="#087e83"
                                            radius={[0, 0, 0, 0]}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </section>
                    </>
                )}

                <section className="rounded-xl border border-[#dce5e9] bg-white p-6 shadow-sm">
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h3 className="text-xl font-bold">Semua Produk</h3>
                            <p className="mt-1 text-sm text-gray-500">
                                Kelola seluruh produk ikan dan stok yang tersedia.
                            </p>
                        </div>

                        <button
                            onClick={openAddModal}
                            className="rounded-lg bg-[#087e83] px-5 py-3 text-sm font-semibold text-white hover:bg-[#06696d]"
                        >
                            + Tambah Produk
                        </button>
                    </div>

                    <form
                        onSubmit={handleSearch}
                        className="mb-5 flex flex-col gap-3 sm:flex-row"
                    >
                        <input
                            type="text"
                            value={keyword}
                            onChange={(event) => setKeyword(event.target.value)}
                            placeholder="Cari nama ikan berdasarkan kata kunci..."
                            className="min-w-0 flex-1 rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#087e83] focus:ring-2 focus:ring-teal-100"
                        />

                        <button
                            type="submit"
                            disabled={productLoading}
                            className="rounded-lg bg-[#087e83] px-6 py-3 font-semibold text-white hover:bg-[#06696d] disabled:opacity-60"
                        >
                            {productLoading ? "Mencari..." : "Cari"}
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setKeyword("");
                                loadProducts("", 1);
                            }}
                            className="rounded-lg border border-gray-300 px-5 py-3 text-sm font-semibold hover:bg-gray-50"
                        >
                            Reset
                        </button>
                    </form>

                    {productError && (
                        <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                            {productError}
                        </p>
                    )}

                    <div className="mb-4 text-sm text-gray-500">
                        Menampilkan {products.length.toLocaleString("id-ID")} produk
                        {keyword.trim() ? ` untuk kata kunci "${keyword}"` : ""}.
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[850px] text-left text-sm">
                            <thead className="bg-gray-50 text-gray-600">
                                <tr>
                                    <th className="p-4">No.</th>
                                    <th className="p-4">Nama Ikan</th>
                                    <th className="p-4">Harga</th>
                                    <th className="p-4">Stok</th>
                                    <th className="p-4">Pengelolaan Stok</th>
                                    <th className="p-4">Aksi</th>
                                </tr>
                            </thead>

                            <tbody>
                                {productLoading ? (
                                    <tr>
                                        <td
                                            colSpan="6"
                                            className="p-8 text-center text-gray-500"
                                        >
                                            Memuat produk...
                                        </td>
                                    </tr>
                                ) : products.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan="6"
                                            className="p-8 text-center text-gray-500"
                                        >
                                            Produk tidak ditemukan.
                                        </td>
                                    </tr>
                                ) : (
                                    products.map((product, index) => (
                                        <tr
                                            key={product._id}
                                            className="border-t border-gray-100 hover:bg-gray-50"
                                        >
                                            <td className="p-4">
                                                {(currentPage - 1) * 50 + index + 1}
                                            </td>
                                            <td className="p-4 font-semibold">
                                                {product.name}
                                            </td>
                                            <td className="p-4">
                                                {formatRupiah(product.price)}
                                            </td>
                                            <td className="p-4">
                                                <span
                                                    className={
                                                        Number(product.stock) <= 0
                                                            ? "font-semibold text-red-600"
                                                            : "font-medium text-gray-700"
                                                    }
                                                >
                                                    {product.stock ?? 0}
                                                </span>
                                            </td>
                                            <td className="p-4">
                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={() =>
                                                            openStockModal(product, "increase")
                                                        }
                                                        className="rounded-md bg-[#087e83] px-3 py-2 text-xs font-semibold text-white hover:bg-teal-400"
                                                    >
                                                        + Stok
                                                    </button>
                                                    <button
                                                        onClick={() =>
                                                            openStockModal(product, "decrease")
                                                        }
                                                        className="rounded-md bg-orange-500 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-400"
                                                    >
                                                        - Stok
                                                    </button>
                                                </div>
                                            </td>
                                            <td className="p-4">
                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={() => openEditModal(product)}
                                                        className="rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-400"
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(product)}
                                                        className="rounded-md bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-400"
                                                    >
                                                        Hapus
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-gray-100 pt-5">
                        <p className="text-sm text-gray-500">
                            Halaman {currentPage} dari {totalPages} · Total {totalProducts} produk
                        </p>

                        <div className="flex gap-2">
                            <button
                                disabled={currentPage <= 1 || productLoading}
                                onClick={() => loadProducts(keyword.trim(), currentPage - 1)}
                                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                ← Sebelumnya
                            </button>

                            <button
                                disabled={currentPage >= totalPages || productLoading}
                                onClick={() => loadProducts(keyword.trim(), currentPage + 1)}
                                className="rounded-lg bg-[#087e83] px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Selanjutnya →
                            </button>
                        </div>
                    </div>
                </section>
            </main>

            {modal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                        <div className="mb-5 flex items-center justify-between">
                            <h3 className="text-xl font-bold">
                                {modal === "add"
                                    ? "Tambah Produk"
                                    : modal === "edit"
                                        ? "Edit Produk"
                                        : modal === "increase"
                                            ? "Tambah Stok"
                                            : "Kurangi Stok"}
                            </h3>

                            <button
                                onClick={() => setModal("")}
                                className="text-2xl text-gray-400 hover:text-gray-700"
                            >
                                ×
                            </button>
                        </div>

                        {(modal === "add" || modal === "edit") && (
                            <form onSubmit={handleSaveProduct} className="space-y-4">
                                <div>
                                    <label className="mb-1 block text-sm font-medium">
                                        Nama Ikan
                                    </label>
                                    <input
                                        required
                                        value={form.name}
                                        onChange={(event) =>
                                            setForm({ ...form, name: event.target.value })
                                        }
                                        placeholder="Contoh: Ikan Tuna"
                                        className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#087e83]"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-sm font-medium">
                                        Harga
                                    </label>
                                    <input
                                        required
                                        type="number"
                                        min="0"
                                        value={form.price}
                                        onChange={(event) =>
                                            setForm({ ...form, price: event.target.value })
                                        }
                                        placeholder="Masukkan harga"
                                        className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#087e83]"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-sm font-medium">
                                        Stok
                                    </label>
                                    <input
                                        required
                                        type="number"
                                        min="0"
                                        step="1"
                                        value={form.stock}
                                        onChange={(event) =>
                                            setForm({ ...form, stock: event.target.value })
                                        }
                                        placeholder="Masukkan stok"
                                        className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#087e83]"
                                    />
                                </div>

                                <div className="flex justify-end gap-3 pt-3">
                                    <button
                                        type="button"
                                        onClick={() => setModal("")}
                                        className="rounded-lg border border-gray-300 px-5 py-2.5"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="rounded-lg bg-[#087e83] px-5 py-2.5 font-semibold text-white disabled:opacity-60"
                                    >
                                        {saving ? "Menyimpan..." : "Simpan"}
                                    </button>
                                </div>
                            </form>
                        )}

                        {(modal === "increase" || modal === "decrease") && (
                            <form onSubmit={handleStock} className="space-y-4">
                                <p className="text-sm text-gray-600">
                                    Produk: <strong>{selectedProduct?.name}</strong>
                                </p>
                                <p className="text-sm text-gray-600">
                                    Stok saat ini:{" "}
                                    <strong>{selectedProduct?.stock ?? 0}</strong>
                                </p>

                                <div>
                                    <label className="mb-1 block text-sm font-medium">
                                        Jumlah {modal === "increase" ? "penambahan" : "pengurangan"} stok
                                    </label>
                                    <input
                                        required
                                        type="number"
                                        min="1"
                                        step="1"
                                        value={stockAmount}
                                        onChange={(event) =>
                                            setStockAmount(event.target.value)
                                        }
                                        placeholder="Masukkan jumlah stok"
                                        className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#087e83]"
                                    />
                                </div>

                                <div className="flex justify-end gap-3 pt-3">
                                    <button
                                        type="button"
                                        onClick={() => setModal("")}
                                        className="rounded-lg border border-gray-300 px-5 py-2.5"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="rounded-lg bg-[#087e83] px-5 py-2.5 font-semibold text-white disabled:opacity-60"
                                    >
                                        {saving ? "Memproses..." : "Simpan Stok"}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
