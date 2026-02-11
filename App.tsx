
import React, { useState, useEffect } from 'react';
import { User, Role } from './types';
import { getCurrentUser, setCurrentUser } from './services/mockFirebase';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import IncidentDetail from './components/IncidentDetail';
import CreateIncident from './components/CreateIncident';
import Header from './components/Header';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(getCurrentUser());
  const [view, setView] = useState<'LOGIN' | 'REGISTER' | 'DASHBOARD' | 'CREATE' | 'DETAIL'>('DASHBOARD');
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      if (view !== 'REGISTER') setView('LOGIN');
    } else {
      if (view === 'LOGIN' || view === 'REGISTER') setView('DASHBOARD');
    }
  }, [user]);

  const handleLogin = (u: User) => {
    setUser(u);
    setCurrentUser(u);
    setView('DASHBOARD');
  };

  const handleLogout = () => {
    setUser(null);
    setCurrentUser(null);
    setView('LOGIN');
  };

  const navigateToDetail = (id: string) => {
    setSelectedIncidentId(id);
    setView('DETAIL');
  };

  if (view === 'REGISTER') {
    return <Register onBack={() => setView('LOGIN')} onSuccess={() => setView('LOGIN')} />;
  }

  if (!user || view === 'LOGIN') {
    return <Login onLogin={handleLogin} onGoToRegister={() => setView('REGISTER')} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header user={user} onLogout={handleLogout} onGoHome={() => setView('DASHBOARD')} />
      
      <main className="flex-grow container mx-auto px-4 py-8 max-w-6xl">
        {view === 'DASHBOARD' && (
          <Dashboard 
            user={user} 
            onSelect={navigateToDetail} 
            onCreate={() => setView('CREATE')} 
          />
        )}
        
        {view === 'CREATE' && (
          <CreateIncident 
            user={user} 
            onCancel={() => setView('DASHBOARD')}
            onCreated={() => setView('DASHBOARD')} 
          />
        )}

        {view === 'DETAIL' && selectedIncidentId && (
          <IncidentDetail 
            id={selectedIncidentId} 
            user={user} 
            onBack={() => setView('DASHBOARD')} 
          />
        )}
      </main>

      <footer className="py-6 text-center text-slate-400 text-sm border-t border-slate-200 bg-white">
        &copy; 2025 PrintLog Systems - Gestión de Calidad Industrial
      </footer>
    </div>
  );
};

export default App;
