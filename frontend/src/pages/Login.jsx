
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
    const { login, loading } = useAuth();
    const navigate = useNavigate();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');

    async function handleSubmit(e) {
        e.preventDefault();
        setError('');

        try {
            const user = await login(email, password);

            if (user.role === 'admin') {
                navigate('/admin');
            } else {
                navigate('/');
            }
        } catch (err) {
            console.error('Login gagal:', err);

            const errorCode = err.code;

            if (
                errorCode === 'auth/invalid-credential' ||
                errorCode === 'auth/user-not-found' ||
                errorCode === 'auth/wrong-password'
            ) {
                setError('Email atau password salah.');
            } else if (errorCode === 'auth/too-many-requests') {
                setError('Terlalu banyak percobaan. Coba lagi nanti.');
            } else if (err.response?.status === 404) {
                setError('Profil akun tidak ditemukan di database.');
            } else {
                setError(
                    err.response?.data?.message ||
                    'Login gagal. Silakan coba lagi.'
                );
            }
        }
    }

    return (
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
            <div className="w-full max-w-md">

                <div className="mb-8 text-center border mx-24 rounded-xl bg-teal-700 py-3">
                    <h1 className="text-3xl font-bold text-white">
                        JalaKita
                    </h1>

                    <p className="mt-2 text-sm text-white">
                        Selamat datang kembali!
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
                    <h2 className="text-2xl font-bold text-slate-800">
                        Masuk
                    </h2>

                    <p className="mt-1 mb-7 text-sm text-slate-500">
                        Masuk ke akun JalaKita untuk melanjutkan.
                    </p>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700">
                                Email
                            </label>

                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Masukkan email"
                                required
                                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700">
                                Password
                            </label>

                            <div className="relative">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Masukkan password"
                                    required
                                    className="w-full rounded-xl border border-slate-300 px-4 py-3 pr-16 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-teal-700 hover:text-teal-900"
                                >
                                    {showPassword ? 'Sembunyikan' : 'Lihat'}
                                </button>
                            </div>
                        </div>

                        {error && (
                            <div className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full rounded-xl bg-teal-700 py-3 font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {loading ? 'Memproses...' : 'Masuk'}
                        </button>
                    </form>

                    <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-500">
                        Belum punya akun?{' '}
                        <Link
                            to="/register"
                            className="font-semibold text-teal-700 hover:text-teal-900"
                        >
                            Daftar sekarang
                        </Link>
                    </div>
                </div>

                <p className="mt-6 text-center text-xs text-slate-400">
                    © 2026 JalaKita. Semua hak dilindungi.
                </p>
            </div>
        </main>
    );
}
