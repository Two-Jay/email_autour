import { useEffect, Suspense, lazy } from 'react';
import { Layout } from '@/components/layout';
import { useUIStore, useSettingsStore, useEmailStore } from '@/stores';
import { CardSkeleton } from '@/components/ui/Skeleton';
import type { TabId } from '@/lib/constants';

// Lazy load pages
const Dashboard = lazy(() => import('@/pages/Dashboard').then(m => ({ default: m.Dashboard })));
const Compose = lazy(() => import('@/pages/Compose').then(m => ({ default: m.Compose })));
const Templates = lazy(() => import('@/pages/Templates').then(m => ({ default: m.Templates })));
const Recipients = lazy(() => import('@/pages/Recipients').then(m => ({ default: m.Recipients })));
const History = lazy(() => import('@/pages/History').then(m => ({ default: m.History })));
const Monitor = lazy(() => import('@/pages/Monitor').then(m => ({ default: m.Monitor })));
const Settings = lazy(() => import('@/pages/Settings').then(m => ({ default: m.Settings })));

const PageLoader = () => (
  <div className="space-y-4">
    <CardSkeleton />
    <CardSkeleton />
  </div>
);

const App = () => {
  const { activeTab, setActiveTab } = useUIStore();
  const { loadSettings } = useSettingsStore();
  const { loadTemplates, loadRecipients, loadHistory } = useEmailStore();

  // 앱 초기화
  useEffect(() => {
    loadSettings();
    loadTemplates();
    loadRecipients();
    loadHistory({ limit: 10 });
  }, [loadSettings, loadTemplates, loadRecipients, loadHistory]);

  const renderPage = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'compose':
        return <Compose />;
      case 'templates':
        return <Templates />;
      case 'recipients':
        return <Recipients />;
      case 'history':
        return <History />;
      case 'monitor':
        return <Monitor />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <Layout activeTab={activeTab} onTabChange={(tab: TabId) => setActiveTab(tab)}>
      <Suspense fallback={<PageLoader />}>
        {renderPage()}
      </Suspense>
    </Layout>
  );
};

export default App;
