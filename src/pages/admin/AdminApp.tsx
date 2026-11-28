import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/admin/AuthContext';
import { AdminLayout } from './AdminLayout';
import { LoginPage } from './LoginPage';
import { ResetPasswordPage } from './ResetPasswordPage';
import { DashboardPage } from './DashboardPage';
import { AppointmentsPage } from './AppointmentsPage';
import { SchedulePage } from './SchedulePage';
import { ServicesPage } from './ServicesPage';

/** Área administrativa: pacote separado, fora dos buscadores e protegido por login. */
export default function AdminApp() {
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  return (
    <AuthProvider>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route path="redefinir-senha" element={<ResetPasswordPage />} />
        <Route element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="agendamentos" element={<AppointmentsPage />} />
          <Route path="agenda" element={<SchedulePage />} />
          <Route path="servicos" element={<ServicesPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AuthProvider>
  );
}
