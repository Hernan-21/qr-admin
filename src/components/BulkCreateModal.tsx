import React, { useState } from 'react';
import { qrStorage } from '../services/qrStorage';
import { QRStatus } from '../types/qr';
import { Layers, Zap, X } from 'lucide-react';

interface Props {
  existingProjects: string[];
  onSave: () => void;
  onClose: () => void;
}

export const BulkCreateModal: React.FC<Props> = ({ existingProjects, onSave, onClose }) => {
  const [prefix, setPrefix] = useState('H');
  const [startNum, setStartNum] = useState(1);
  const [endNum, setEndNum] = useState(50);
  const [padding, setPadding] = useState(3);
  const [project, setProject] = useState(existingProjects[0] || 'Hologramas');
  const [status, setStatus] = useState<QRStatus>('preparing');
  const [error, setError] = useState('');

  const totalToCreate = Math.max(0, endNum - startNum + 1);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (startNum > endNum) {
      setError('El número inicial debe ser menor o igual al número final.');
      return;
    }

    if (totalToCreate > 200) {
      setError('Límite máximo por lote: 200 códigos QR.');
      return;
    }

    try {
      const result = await qrStorage.bulkCreate({
        prefix: prefix.trim().toUpperCase(),
        startNum,
        endNum,
        padding,
        project,
        status,
      });

      if (result.skippedCodes.length > 0) {
        alert(
          `Creados ${result.createdCount} códigos. Se omitieron ${result.skippedCodes.length} ya existentes.`
        );
      }

      onSave();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error al generar lote.');
    }
  };

  const sampleStart = `${prefix.trim().toUpperCase()}${startNum.toString().padStart(padding, '0')}`;
  const sampleEnd = `${prefix.trim().toUpperCase()}${endNum.toString().padStart(padding, '0')}`;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content animate-fade-in" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '440px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '20px' }}>⚡</span>
            <div>
              <h3 className="heading" style={{ fontSize: '1.15rem', fontWeight: 600 }}>
                Generar Lote de Códigos QR
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                Crea secuencias numéricas automáticamente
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
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div className="input-group">
              <label className="input-label">Prefijo</label>
              <input
                type="text"
                className="input-field"
                placeholder="ej. H"
                value={prefix}
                onChange={(e) => setPrefix(e.target.value)}
                style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, textTransform: 'uppercase' }}
                required
              />
            </div>
            <div className="input-group">
              <label className="input-label">Dígitos</label>
              <select
                className="input-field"
                value={padding}
                onChange={(e) => setPadding(Number(e.target.value))}
              >
                <option value={2}>2 (ej. H01)</option>
                <option value={3}>3 (ej. H001)</option>
                <option value={4}>4 (ej. H0001)</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div className="input-group">
              <label className="input-label">Desde</label>
              <input
                type="number"
                min={1}
                max={9999}
                className="input-field"
                value={startNum}
                onChange={(e) => setStartNum(Number(e.target.value))}
                required
              />
            </div>
            <div className="input-group">
              <label className="input-label">Hasta</label>
              <input
                type="number"
                min={startNum}
                max={9999}
                className="input-field"
                value={endNum}
                onChange={(e) => setEndNum(Number(e.target.value))}
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div className="input-group">
              <label className="input-label">Proyecto</label>
              <select
                className="input-field"
                value={project}
                onChange={(e) => setProject(e.target.value)}
              >
                {existingProjects.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Estado Inicial</label>
              <select
                className="input-field"
                value={status}
                onChange={(e) => setStatus(e.target.value as QRStatus)}
              >
                <option value="preparing">En Preparación</option>
                <option value="active">Activo</option>
                <option value="paused">Pausado</option>
              </select>
            </div>
          </div>

          {/* Sequence Preview Box */}
          <div style={{
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-sm)',
            padding: '10px 12px',
            fontSize: '12px',
            color: 'var(--text-muted)'
          }}>
            Se crearán <strong>{totalToCreate} códigos</strong> desde <span className="code-pill">{sampleStart}</span> hasta <span className="code-pill">{sampleEnd}</span>.
          </div>

          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '6px' }}>
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary">
              Generar {totalToCreate} Códigos
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
