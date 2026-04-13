import React, { useEffect } from 'react';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Inbox from './pages/Inbox';
import Tasks from './pages/Tasks';
import Projects from './pages/Projects';
import Planner from './pages/Planner';
import WeeklyReview from './pages/WeeklyReview';
import Settings from './pages/Settings';
import { useAppStore } from './store/app-store';
import { Loader2 } from 'lucide-react';

function PageRouter() {
  const { currentPage } = useAppStore();

  switch (currentPage) {
    case 'dashboard': return <Dashboard />;
    case 'inbox': return <Inbox />;
    case 'tasks': return <Tasks />;
    case 'projects': return <Projects />;
    case 'planner': return <Planner />;
    case 'weekly-review': return <WeeklyReview />;
    case 'settings': return <Settings />;
    default: return <Dashboard />;
  }
}

export default function App() {
  const { initialized, initialize } = useAppStore();

  useEffect(() => {
    initialize();
  }, []);

  if (!initialized) {
    return (
      <div className="flex items-center justify-center h-screen bg-surface-0">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={24} className="animate-spin text-accent" />
          <p className="text-sm text-gray-500">Loading Work Planner...</p>
        </div>
      </div>
    );
  }

  return (
    <Layout>
      <PageRouter />
    </Layout>
  );
}
