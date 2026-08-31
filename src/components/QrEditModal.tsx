import React, { useState } from 'react';
import { QRCodeItem, QRStatus } from '../types/qr';
import { qrStorage } from '../services/qrStorage';
import { Save, X, Link, Folder, FileText, Globe } from 'lucide-react';

interface Props {
  itemToEdit?: QRCodeItem | null;
  existingProjects: string[];
  onSave: () => void;
  onClose: () => void;
}

export const QrEditModal: React.FC<Props> = ({ itemToEdit, existingProjects, onSave, onClose }) => {
  const isEditing = !!itemToEdit;

  const [code, setCode] = useState(itemToEdit?.code || '');
  const [title, setTitle] = useState(itemToEdit?.title || '');
  const [targetUrl, setTargetUrl] = useState(itemToEdit?.targetUrl || '');
  const [status, setStatus] = useState<QRStatus>(itemToEdit?.status || 'preparing');
  const [project, setProject] = useState(itemToEdit?.project || existingProjects[0] || 'Hologramas');
  const [customProject, setCustomProject] = useState('');
  const [notes, setNotes] = useState(itemToEdit?.notes || '');

  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const finalCode = code.trim().toUpperCase();
    if (!finalCode) {
      setError('El código QR es obligatorio (ej. H001).');
      return;
    }

    const finalProject = project === '__NEW__' ? customProject.trim() || 'General' : project;

    try {
      if (isEditing && itemToEdit) {
        await qrStorage.update(itemToEdit.id, {
          code: finalCode,
          title: title.trim() || `Código ${finalCode}`,
          targetUrl: targetUrl.trim(),
          status: status,
          project: finalProject,
          notes: notes.trim(),
        });
      } else {
        await qrStorage.create({
          code: finalCode,
          title: title.trim() || `Código ${finalCode}`,
          targetUrl: targetUrl.trim(),
          status: targetUrl.trim() ? status : 'preparing',
          project: finalProject,
          notes: notes.trim(),
        });
      }

      onSave();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error al guardar el código.');
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content animate-fade-in" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '20px' }}>{isEditing ? '📝' : '➕'}</span>
            <div>
              <h3 className="heading" style={{ fontSize: '1.15rem', fontWeight: 600 }}>
                {isEditing ? `Editar Código ${itemToEdit.code}` : 'Nuevo Código QR Dinámico'}
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                {isEditing ? 'Cambia el enlace de destino sin modificar el QR impreso' : 'Crea una redirección para tu holograma'}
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
            marginBottom: '16px'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '10px' }}>
            <div className="input-group">
              <label className="input-label">Código QR</label>
              <input
                type="text"
                className="input-field"
                placeholder="ej. H001"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                disabled={isEditing}
                style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, textTransform: 'uppercase' }}
                required
              />
            </div>
            <div className="input-group">
              <label className="input-label">Nombre / Etiqueta</label>
              <input
                type="text"
                className="input-field"
                placeholder="ej. Holograma Mascota #1"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
          </div>

          <div className="input-group">
            <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Link size={12} color="var(--primary)" /> Enlace de Destino (URL)
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="https://canva.com/... o https://drive.google.com/..."
              value={targetUrl}
              onChange={(e) => {
                setTargetUrl(e.target.value);
                if (e.target.value.trim() && status === 'preparing') {
                  setStatus('active');
                }
              }}
            />
            <span style={{ fontSize: '11px', color: 'var(--text-dim)' }}>
              Si se deja vacío, mostrará la pantalla "En Preparación".
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div className="input-group">
              <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Globe size={12} /> Estado
              </label>
              <select
                className="input-field"
                value={status}
                onChange={(e) => setStatus(e.target.value as QRStatus)}
              >
                <option value="active">Activo (Redirige)</option>
                <option value="preparing">En Preparación</option>
                <option value="paused">Pausado</option>
              </select>
            </div>

            <div className="input-group">
              <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Folder size={12} /> Proyecto
              </label>
              <select
                className="input-field"
                value={project}
                onChange={(e) => setProject(e.target.value)}
              >
                {existingProjects.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
                <option value="__NEW__">+ Crear nuevo...</option>
              </select>
            </div>
          </div>

          {project === '__NEW__' && (
            <div className="input-group">
              <label className="input-label">Nuevo Proyecto</label>
              <input
                type="text"
                className="input-field"
                placeholder="ej. Balcones 2026"
                value={customProject}
                onChange={(e) => setCustomProject(e.target.value)}
                required
              />
            </div>
          )}

          <div className="input-group">
            <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <FileText size={12} /> Notas
            </label>
            <textarea
              className="input-field"
              rows={2}
              placeholder="Detalles sobre el cliente, producto o fecha..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              style={{ resize: 'vertical' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '8px', marginTop: '10px', justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary">
              <Save size={14} /> Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
