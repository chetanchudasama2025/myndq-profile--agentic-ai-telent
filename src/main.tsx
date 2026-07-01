import * as React from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider, Navigate } from "react-router-dom";
import App from "./App.tsx";
import { Dashboard } from "./components/dashboard/Dashboard";
import { LoginSuccess } from "./pages/LoginSuccess";
import { QrUpload } from "./pages/QrUpload";
import { PublicProfile } from "./components/dashboard/PublicProfile";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import "./index.css";

function DashboardWrapper() {
  const { getProfile } = useAuth();
  const [loading, setLoading] = React.useState(true);
  const [userData, setUserData] = React.useState<any>({});

  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res: any = await getProfile();
        if (mounted && res?.success) {
          setUserData(res.data || {});
        }
      } catch (_) {
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [getProfile]);

  const updateUserData = React.useCallback((next: any) => {
    setUserData((prev: any) => ({ ...prev, ...next }));
  }, []);

  if (loading) return null;
  return <Dashboard userData={userData} updateUserData={updateUserData} />;
}

function ProtectedRoute({ children }: { children: React.ReactElement }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/" replace />;
  return children;
}

function PublicOnlyRoute({ children }: { children: React.ReactElement }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return children;
}

const router = createBrowserRouter([
  {
    path: "/", element: (
      <PublicOnlyRoute>
        <App />
      </PublicOnlyRoute>
    )
  },
  {
    path: "/dashboard", element: (
      <ProtectedRoute>
        <DashboardWrapper />
      </ProtectedRoute>
    )
  },
  { path: "/login/success", element: <LoginSuccess /> },
  { path: "/qr-upload/:uploadId", element: <QrUpload /> },
  { path: "/profile/:email", element: <PublicProfile /> },
]);

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </React.StrictMode>
);
