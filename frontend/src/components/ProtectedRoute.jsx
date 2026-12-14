
import { Navigate, useLocation } from "react-router-dom";

export default function ProtectedRoute({
    user,
    loading,
    allowedRoles,
    children
}) {
    const location = useLocation();

    // Tunggu Firebase memeriksa sesi login.
    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#f3f6f8]">
                <p className="text-lg font-semibold text-[#087e83]">
                    Memeriksa sesi login...
                </p>
            </div>
        );
    }

    const loginPath = location.pathname.startsWith("/admin")
        ? "/admin/login"
        : "/login";

    if (!user) {
        return <Navigate to={loginPath} replace />;
    }

    if (!allowedRoles.includes(user.role)) {
        return <Navigate to="/403" replace />;
    }

    return children;
}
