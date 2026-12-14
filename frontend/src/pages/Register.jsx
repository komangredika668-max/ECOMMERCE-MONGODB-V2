
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
    const navigate = useNavigate();
    const { register, loading } = useAuth();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');

    async function handleSubmit(e) {
        e.preventDefault();
        setError('');

        try {
            await register(name, email, password);

            alert('Registrasi berhasil!');
            navigate('/');
        } catch (err) {
            console.error('Registrasi gagal:', err);

            const errorCode = err.code;

            if (errorCode === 'auth/email-already-in-use') {
                setError('Email sudah digunakan.');
            } else if (errorCode === 'auth/weak-password') {
                setError('Password terlalu lemah.');
            } else if (errorCode === 'auth/invalid-email') {
                setError('Format email tidak valid.');
            } else {
                setError(
                    err.response?.data?.message ||
                    'Registrasi gagal. Silakan coba lagi.'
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
                        Selamat datang!
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
                    <h2 className="text-2xl font-bold text-slate-800">
                        Buat Akun
                    </h2>

                    <p className="mb-7 mt-1 text-sm text-slate-500">
                        Lengkapi informasi berikut untuk mendaftar.
                    </p>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700">
                                Nama Lengkap
                            </label>

                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Masukkan nama lengkap"
                                minLength={2}
                                maxLength={100}
                                required
                                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700">
                                Email
                            </label>

                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="contoh@email.com"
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
                                    placeholder="Minimal 12 karakter"
                                    minLength={12}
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

                            <p className="mt-2 text-xs text-slate-400">
                                Password harus memiliki minimal 12 karakter.
                            </p>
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
                            {loading ? 'Mendaftar...' : 'Daftar Sekarang'}
                        </button>
                    </form>

                    <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-500">
                        Sudah punya akun?{' '}
                        <Link
                            to="/login"
                            className="font-semibold text-teal-700 hover:text-teal-900"
                        >
                            Masuk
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
