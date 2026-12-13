import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { useVault, VaultProvider } from './context/VaultContext';
import { AllRecordsPage } from './pages/AllRecordsPage';
import { DailyExpensesPage } from './pages/DailyExpensesPage';
import { DashboardPage } from './pages/DashboardPage';
import { LegalPage } from './pages/LegalPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { RecordDetailPage } from './pages/RecordDetailPage';
import { ScanBillPage } from './pages/ScanBillPage';
import { SettingsPage } from './pages/SettingsPage';

const ProtectedVaultRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { vaultCode, loading } = useVault();

  if (!vaultCode) {
    return <Navigate to="/onboarding" replace />;
  }

  if (loading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center py-24 text-sm font-semibold text-[#475569]">
          Loading Family Vault #{vaultCode}...
        </div>
      </AppShell>
    );
  }

  return <AppShell>{children}</AppShell>;
};

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/onboarding" element={<OnboardingPage />} />
      <Route path="/privacy" element={<LegalPage type="privacy" />} />
      <Route path="/terms" element={<LegalPage type="terms" />} />
      <Route
        path="/"
        element={
          <ProtectedVaultRoute>
            <DashboardPage />
          </ProtectedVaultRoute>
        }
      />
      <Route
        path="/scan"
        element={
          <ProtectedVaultRoute>
            <ScanBillPage />
          </ProtectedVaultRoute>
        }
      />
      <Route
        path="/records"
        element={
          <ProtectedVaultRoute>
            <AllRecordsPage />
          </ProtectedVaultRoute>
        }
      />
      <Route
        path="/expenses"
        element={
          <ProtectedVaultRoute>
            <DailyExpensesPage />
          </ProtectedVaultRoute>
        }
      />
      <Route
        path="/record/:id"
        element={
          <ProtectedVaultRoute>
            <RecordDetailPage />
          </ProtectedVaultRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedVaultRoute>
            <SettingsPage />
          </ProtectedVaultRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

export function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <VaultProvider>
        <AppRoutes />
      </VaultProvider>
    </BrowserRouter>
  );
}

export default App;
