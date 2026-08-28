import React, { useState } from 'react';
import { authService } from '../services/auth';
import { KeyRound, Check, X } from 'lucide-react';

interface Props {
  onClose: () => void;
}

export const ChangePasswordModal: React.FC<Props> = ({ onClose }) => {
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPass !== confirmPass) {
      setError('La nueva contraseña y la confirmación no coinciden.');
      return;
    }

    const result = authService.changePassword(oldPass, newPass);
    if (!result.success) {
      setError(result.error || 'Error al cambiar la contraseña.');
      return;
    }

    setSuccess(true);
    setTimeout(() => {
      onClose();
    }, 1200);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content animate-fade-in" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '380px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '20px' }}>🔑</span>
            <div>
              <h3 className="heading" style={{ fontSize: '1.1rem', fontWeight: 600 }}>
                Cambiar Contraseña
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                Actualiza la clave de acceso al panel
              </p>
            </div>
          </div>
          <button onClick={onClose} className="btn btn-ghost btn-sm">
            <X size={16} />
          </button>
        </div>

        {error && (
          <div style={{
            background: 'var(--tag-red-bg)',
            color: 'var(--tag-red-text)',
            padding: '8px 12px',
            borderRadius: 'var(--radius-sm)',
            fontSize: '12px',
            marginBottom: '14px'
          }}>
            {error}
          </div>
        )}

        {success ? (
          <div style={{
            background: 'var(--tag-green-bg)',
            color: 'var(--tag-green-text)',
            padding: '16px',
            borderRadius: 'var(--radius-sm)',
            textAlign: 'center',
            fontWeight: 600,
            fontSize: '13px'
          }}>
            ¡Contraseña actualizada con éxito!
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="input-group">
              <label className="input-label">Contraseña Actual</label>
              <input
                type="password"
                className="input-field"
                placeholder="Clave actual"
                value={oldPass}
                onChange={(e) => setOldPass(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label className="input-label">Nueva Contraseña</label>
              <input
                type="password"
                className="input-field"
                placeholder="Mínimo 4 caracteres"
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label className="input-label">Confirmar Nueva Contraseña</label>
              <input
                type="password"
                className="input-field"
                placeholder="Repite la nueva clave"
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '6px' }}>
              <button type="button" onClick={onClose} className="btn btn-secondary">
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary">
                Guardar Clave
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
