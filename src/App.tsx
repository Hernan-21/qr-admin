import React, { useState, useEffect } from 'react';
import { authService } from './services/auth';
import { AdminLogin } from './pages/AdminLogin';
import { AdminDashboard } from './pages/AdminDashboard';
import { PublicRedirectHandler } from './pages/PublicRedirectHandler';
import { QrCode, Lock, ArrowRight } from 'lucide-react';

export const App: React.FC = () => {
  const [pathname, setPathname] = useState<string>(window.location.pathname);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  useEffect(() => {
    // Escuchar cambios de URL/historial
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };

    window.addEventListener('popstate', handlePopState);
    setIsAuthenticated(authService.isAuthenticated());

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const cleanPath = pathname.replace(/^\//, '').trim();

  // Es una ruta de administración privada (ej. /admin, /admin-qr-portal)
  const isAdminRoute =
    cleanPath.toLowerCase().startsWith('admin') ||
    cleanPath.toLowerCase().startsWith('admin-qr-portal');

  if (isAdminRoute) {
    if (!isAuthenticated) {
      return (
        <AdminLogin
          onLoginSuccess={() => {
            setIsAuthenticated(true);
          }}
        />
      );
    }

    return (
      <AdminDashboard
        onLogout={() => {
          setIsAuthenticated(false);
        }}
      />
    );
  }

  // Si no hay código en la ruta raíz (ej. "/"), mostrar pantalla de inicio limpia con acceso privado directo
  if (!cleanPath) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        textAlign: 'center'
      }}>
        <div className="glass-panel animate-fade-in" style={{ padding: '48px 36px', maxWidth: '480px', width: '100%' }}>
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '20px',
            background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.2) 0%, rgba(99, 102, 241, 0.2) 100%)',
            border: '1px solid var(--primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px',
            boxShadow: '0 0 25px var(--primary-glow)'
          }}>
            <QrCode size={32} color="var(--primary)" />
          </div>

          <h1 className="heading gradient-text" style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: '10px' }}>
            Sistema de QR Dinámicos
          </h1>

          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: '28px', lineHeight: '1.6' }}>
            Servicio interno de redirección y gestión de códigos impresos para hologramas y proyectos.
          </p>

          <a
            href="/admin-qr-portal"
            className="btn btn-primary"
            style={{ width: '100%', padding: '12px' }}
          >
            <Lock size={18} /> Acceder al Panel Privado <ArrowRight size={18} />
          </a>
        </div>
      </div>
    );
  }

  // Manejo de código QR público dinámico (ej. /h001, /H002, /r/h003)
  const codeToMatch = cleanPath.replace(/^r\//, '');
  return <PublicRedirectHandler code={codeToMatch} />;
};

export default App;
