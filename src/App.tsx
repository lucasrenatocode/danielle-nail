import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { BookingProvider } from '@/booking/BookingContext';
import { SiteLayout } from '@/components/SiteLayout';
import { Spinner } from '@/components/ui/Spinner';
import { HomePage } from '@/pages/HomePage';
import { PrivacyPage } from '@/pages/PrivacyPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

// O painel é um pacote separado: quem só visita o site nunca baixa o código administrativo.
const AdminApp = lazy(() => import('@/pages/admin/AdminApp'));

export function App() {
  return (
    <Routes>
      <Route
        path="/admin/*"
        element={
          <Suspense
            fallback={
              <div style={{ minHeight: '60vh', display: 'grid', placeItems: 'center' }}>
                <Spinner label="Carregando painel" />
              </div>
            }
          >
            <AdminApp />
          </Suspense>
        }
      />
      <Route
        element={
          <BookingProvider>
            <SiteLayout />
          </BookingProvider>
        }
      >
        <Route index element={<HomePage />} />
        <Route path="privacidade" element={<PrivacyPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
