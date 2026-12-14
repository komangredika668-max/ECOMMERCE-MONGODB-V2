
import { Routes, Route } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import MyOrders from './pages/MyOrders';

import AdminLogin from './pages/admin/AdminLogin';
import Dashboard from './pages/admin/Dashboard';
import Products from './pages/admin/Products';
import Orders from './pages/admin/Orders';
import Users from './pages/admin/Users';

function App() {
   const { user, loading } = useAuth();

    return (
        <Routes>
            {/* Halaman umum */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Login khusus Admin */}
            <Route path="/admin/login" element={<AdminLogin />} />

            {/* Halaman User */}
            <Route
                path="/cart"
                element={
                    <ProtectedRoute user={user} loading={loading} allowedRoles={['user']}>
                        <Cart />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/checkout"
                element={
                    <ProtectedRoute user={user} loading={loading} allowedRoles={['user']}>
                        <Checkout />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/my-orders"
                element={
                    <ProtectedRoute user={user}  loading={loading} allowedRoles={['user']}>
                        <MyOrders />
                    </ProtectedRoute>
                }
            />

            {/* Halaman Admin */}
            <Route
                path="/admin"
                element={
                    <ProtectedRoute user={user} loading={loading} allowedRoles={['admin']}>
                        <Dashboard />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/admin/firestore-products"
                element={
                    <ProtectedRoute user={user} loading={loading} allowedRoles={['admin']}>
                        <Products />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/admin/orders"
                element={
                    <ProtectedRoute user={user} loading={loading} allowedRoles={['admin']}>
                        <Orders />
                    </ProtectedRoute>
                }
            />

            <Route
                path="/admin/users"
                element={
                    <ProtectedRoute user={user} loading={loading} allowedRoles={['admin']}>
                        <Users />
                    </ProtectedRoute>
                }
            />

            {/* Halaman akses ditolak */}
            <Route
                path="/403"
                element={<h1>403 - Akses Ditolak</h1>}
            />

            {/* Halaman tidak ditemukan */}
            <Route
                path="*"
                element={<h1>404 - Halaman Tidak Ditemukan</h1>}
            />
        </Routes>
    );
}

export default App;
