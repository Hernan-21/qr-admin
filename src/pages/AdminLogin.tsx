import React, { useState } from 'react';
import { authService } from '../services/auth';
import { Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';

interface Props {
  onLoginSuccess: () => void;
}

export const AdminLogin: React.FC<Props> = ({ onLoginSuccess }) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    setTimeout(() => {
      const ok = authService.login(password);
      setLoading(false);
      if (ok) {
        onLoginSuccess();
      } else {
        setError('Contraseña incorrecta.');
      }
    }, 200);
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px'
    }}>
      <div className="notion-card animate-fade-in" style={{ padding: '36px 32px', maxWidth: '380px', width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ fontSize: '32px', marginBottom: '8px' }}>🔐</div>
          <h1 className="heading" style={{ fontSize: '1.25rem', fontWeight: 700 }}>
            Acceso Privado QR
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '4px' }}>
            Panel de administración de hologramas
          </p>
        </div>

        {error && (
          <div style={{
            background: 'var(--tag-red-bg)',
            color: 'var(--tag-red-text)',
            padding: '8px 12px',
            borderRadius: 'var(--radius-sm)',
            fontSize: '12px',
            marginBottom: '16px',
            textAlign: 'center'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="input-group">
            <label className="input-label" htmlFor="password-input">
              Contraseña
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="password-input"
                type={showPassword ? 'text' : 'password'}
                className="input-field"
                placeholder="Ingresa la contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                required
                style={{ paddingRight: '36px' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-dim)',
                  cursor: 'pointer'
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{ width: '100%', padding: '8px' }}
          >
            {loading ? 'Verificando...' : (
              <>
                Ingresar <ArrowRight size={15} />
              </>
            )}
          </button>
        </form>

        <div style={{
          marginTop: '20px',
          paddingTop: '16px',
          borderTop: '1px solid var(--border-color)',
          textAlign: 'center',
          fontSize: '11px',
          color: 'var(--text-dim)'
        }}>
          Acceso protegido • Clave inicial: <code className="code-pill">admin123</code>
        </div>
      </div>
    </div>
  );
};
