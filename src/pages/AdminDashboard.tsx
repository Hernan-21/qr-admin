import React, { useState, useEffect, useMemo } from 'react';
import { QRCodeItem, QRStats, QRStatus, SortOption } from '../types/qr';
import { qrStorage } from '../services/qrStorage';
import { authService } from '../services/auth';
import { QrCodePreviewModal } from '../components/QrCodePreview';
import { QrEditModal } from '../components/QrEditModal';
import { BulkCreateModal } from '../components/BulkCreateModal';
import { ChangePasswordModal } from '../components/ChangePasswordModal';

import {
  QrCode,
  Plus,
  Layers,
  Search,
  Filter,
  Download,
  Upload,
  LogOut,
  ExternalLink,
  Edit2,
  Trash2,
  CheckCircle2,
  Clock,
  BarChart2,
  Key,
  Copy,
  Check,
  Folder,
  Sun,
  Moon,
  ChevronDown
} from 'lucide-react';

interface Props {
  onLogout: () => void;
}

export const AdminDashboard: React.FC<Props> = ({ onLogout }) => {
  const [items, setItems] = useState<QRCodeItem[]>([]);
  const [stats, setStats] = useState<QRStats>({ total: 0, active: 0, preparing: 0, paused: 0, totalClicks: 0 });
  const [projects, setProjects] = useState<string[]>([]);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  // Search & Filters
  const [search, setSearch] = useState('');
  const [selectedProject, setSelectedProject] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('code_asc');

  // Modals state
  const [previewItem, setPreviewItem] = useState<QRCodeItem | null>(null);
  const [editItem, setEditItem] = useState<QRCodeItem | null | 'NEW'>(null);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  // In-line quick edit target URL
  const [inlineEditingId, setInlineEditingId] = useState<string | null>(null);
  const [inlineUrlValue, setInlineUrlValue] = useState<string>('');

  // Copy code notification
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const loadData = () => {
    const allItems = qrStorage.getAll();
    setItems([...allItems]);
    setStats(qrStorage.getStats());
    setProjects(qrStorage.getProjects());
  };

  useEffect(() => {
    loadData();
    const unsubscribe = qrStorage.subscribe(() => {
      loadData();
    });

    // Intervalo de actualización automática cada 2 segundos para sincronización en tiempo real
    const pollInterval = setInterval(() => {
      loadData();
    }, 2000);

    const savedTheme = localStorage.getItem('qr_admin_theme') as 'light' | 'dark' | null;
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.setAttribute('data-theme', savedTheme);
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
    }

    return () => {
      unsubscribe();
      clearInterval(pollInterval);
    };
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('qr_admin_theme', nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  const handleCopyCodeUrl = (code: string) => {
    const fullUrl = `${window.location.origin}/${code.toLowerCase()}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleQuickUrlSave = async (id: string) => {
    if (!inlineUrlValue.trim()) return;
    try {
      await qrStorage.update(id, {
        targetUrl: inlineUrlValue.trim(),
        status: 'active',
      });
      loadData();
    } catch (e) {
      console.error(e);
    } finally {
      setInlineEditingId(null);
    }
  };

  const handleToggleStatus = async (item: QRCodeItem) => {
    const nextStatus: QRStatus =
      item.status === 'active' ? 'preparing' : item.status === 'preparing' ? 'paused' : 'active';
    await qrStorage.update(item.id, { status: nextStatus });
    loadData();
  };

  const handleDelete = async (item: QRCodeItem) => {
    if (window.confirm(`¿Eliminar el código ${item.code}?`)) {
      await qrStorage.delete(item.id);
      loadData();
    }
  };

  const handleExportJSON = () => {
    const jsonStr = qrStorage.exportJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-qr-codes-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      if (content) {
        const res = await qrStorage.importJSON(content);
        if (res.success) {
          alert(`Cargados ${res.count} códigos QR.`);
          loadData();
        } else {
          alert(`Error: ${res.error}`);
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const filteredItems = useMemo(() => {
    return items
      .filter((item) => {
        const matchesSearch =
          item.code.toLowerCase().includes(search.toLowerCase()) ||
          item.title.toLowerCase().includes(search.toLowerCase()) ||
          item.targetUrl.toLowerCase().includes(search.toLowerCase()) ||
          (item.notes && item.notes.toLowerCase().includes(search.toLowerCase()));

        const matchesProject = selectedProject === 'all' || item.project === selectedProject;
        const matchesStatus = selectedStatus === 'all' || item.status === selectedStatus;

        return matchesSearch && matchesProject && matchesStatus;
      })
      .sort((a, b) => {
        if (sortBy === 'code_asc') {
          return a.code.localeCompare(b.code, undefined, { numeric: true, sensitivity: 'base' });
        }
        if (sortBy === 'code_desc') {
          return b.code.localeCompare(a.code, undefined, { numeric: true, sensitivity: 'base' });
        }
        if (sortBy === 'clicks_desc') {
          return (b.clickCount || 0) - (a.clickCount || 0);
        }
        if (sortBy === 'updated_desc') {
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        }
        return 0;
      });
  }, [items, search, selectedProject, selectedStatus, sortBy]);

  return (
    <div style={{ minHeight: '100vh', padding: '24px 32px 48px', maxWidth: '1200px', margin: '0 auto' }}>
      
      {/* Notion Breadcrumb & Header Bar */}
      <header style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-muted)' }}>
            <span>Workspace</span>
            <span>/</span>
            <span style={{ color: 'var(--text-main)', fontWeight: 500 }}>Gestor QR</span>
            <span className="badge badge-grey" style={{ marginLeft: '4px', fontSize: '11px' }}>Privado</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={toggleTheme}
              className="btn btn-ghost btn-sm"
              title="Cambiar tema claro/oscuro"
            >
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>
            <button
              onClick={() => setShowPasswordModal(true)}
              className="btn btn-ghost btn-sm"
              title="Cambiar clave de acceso"
            >
              <Key size={15} /> Clave
            </button>
            <button
              onClick={() => {
                authService.logout();
                onLogout();
              }}
              className="btn btn-ghost btn-sm"
              style={{ color: 'var(--tag-red-text)' }}
            >
              <LogOut size={15} /> Salir
            </button>
          </div>
        </div>

        {/* Title Notion style with Icon */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '28px', lineHeight: 1 }}>⚡</span>
            <div>
              <h1 className="heading" style={{ fontSize: '24px', fontWeight: 700 }}>
                Administrador de QR Dinámicos
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                Redirecciones dinámicas para hologramas y productos sin cambiar el código grabado
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={() => setShowBulkModal(true)}
              className="btn btn-secondary"
            >
              <Layers size={14} /> Generar Lote
            </button>
            <button
              onClick={() => setEditItem('NEW')}
              className="btn btn-primary"
            >
              <Plus size={15} /> Nuevo QR
            </button>
          </div>
        </div>
      </header>

      {/* Notion Minimal Stat Cards */}
      <div className="grid-stats">
        <div className="stat-card">
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase' }}>Total Códigos</div>
            <div className="stat-value">{stats.total}</div>
          </div>
          <QrCode size={20} color="var(--text-muted)" />
        </div>

        <div className="stat-card">
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase' }}>Activos</div>
            <div className="stat-value" style={{ color: 'var(--tag-green-text)' }}>{stats.active}</div>
          </div>
          <CheckCircle2 size={20} color="var(--tag-green-text)" />
        </div>

        <div className="stat-card">
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase' }}>En Preparación</div>
            <div className="stat-value" style={{ color: 'var(--tag-amber-text)' }}>{stats.preparing}</div>
          </div>
          <Clock size={20} color="var(--tag-amber-text)" />
        </div>

        <div className="stat-card">
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase' }}>Total Clics</div>
            <div className="stat-value" style={{ color: 'var(--primary)' }}>{stats.totalClicks}</div>
          </div>
          <BarChart2 size={20} color="var(--primary)" />
        </div>
      </div>

      {/* Notion Database Controls Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
        paddingBottom: '12px',
        borderBottom: '1px solid var(--border-color)',
        marginBottom: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '240px' }}>
          {/* Search */}
          <div style={{ position: 'relative', width: '100%', maxWidth: '280px' }}>
            <Search size={14} color="var(--text-dim)" style={{ position: 'absolute', left: '9px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              className="input-field"
              placeholder="Buscar por código, título o enlace..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '30px', height: '30px', fontSize: '12px' }}
            />
          </div>

          {/* Project Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Folder size={13} color="var(--text-muted)" />
            <select
              className="input-field"
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              style={{ height: '30px', fontSize: '12px', width: 'auto', paddingRight: '20px' }}
            >
              <option value="all">Todos los proyectos ({projects.length})</option>
              {projects.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Filter size={13} color="var(--text-muted)" />
            <select
              className="input-field"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              style={{ height: '30px', fontSize: '12px', width: 'auto', paddingRight: '20px' }}
            >
              <option value="all">Todos los estados</option>
              <option value="active">Activos</option>
              <option value="preparing">En Preparación</option>
              <option value="paused">Pausados</option>
            </select>
          </div>
        </div>

        {/* Sort selector */}
        <div>
          <select
            className="input-field"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            style={{ height: '30px', fontSize: '12px', width: 'auto' }}
          >
            <option value="code_asc">Orden: Código (A-Z)</option>
            <option value="code_desc">Orden: Código (Z-A)</option>
            <option value="clicks_desc">Más Escaneados</option>
            <option value="updated_desc">Última Modificación</option>
          </select>
        </div>
      </div>

      {/* Notion Database Table */}
      <div className="notion-card" style={{ overflow: 'hidden', marginBottom: '16px' }}>
        <div className="table-container">
          <table className="qr-table">
            <thead>
              <tr>
                <th style={{ width: '130px' }}>Código QR</th>
                <th>Nombre / Referencia</th>
                <th>URL de Destino</th>
                <th style={{ width: '140px' }}>Estado</th>
                <th style={{ width: '120px' }}>Proyecto</th>
                <th style={{ width: '80px', textAlign: 'center' }}>Clics</th>
                <th style={{ width: '130px', textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '36px 16px', color: 'var(--text-muted)' }}>
                    No se encontraron códigos QR con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const isInline = inlineEditingId === item.id;
                  const fullPublicUrl = `${window.location.origin}/${item.code.toLowerCase()}`;

                  return (
                    <tr key={item.id}>
                      {/* Code pill */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span className="code-pill">{item.code}</span>
                          <button
                            onClick={() => handleCopyCodeUrl(item.code)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-dim)' }}
                            title="Copiar URL del QR impreso"
                          >
                            {copiedCode === item.code ? <Check size={13} color="var(--tag-green-text)" /> : <Copy size={13} />}
                          </button>
                        </div>
                      </td>

                      {/* Title */}
                      <td>
                        <div style={{ fontWeight: 500, color: 'var(--text-main)' }}>{item.title || item.code}</div>
                        {item.notes && (
                          <div style={{ fontSize: '11px', color: 'var(--text-dim)', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.notes}
                          </div>
                        )}
                      </td>

                      {/* Target URL */}
                      <td>
                        {isInline ? (
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <input
                              type="text"
                              className="input-field"
                              style={{ height: '26px', fontSize: '12px' }}
                              value={inlineUrlValue}
                              onChange={(e) => setInlineUrlValue(e.target.value)}
                              placeholder="Pegar URL..."
                              autoFocus
                            />
                            <button
                              onClick={() => handleQuickUrlSave(item.id)}
                              className="btn btn-primary btn-sm"
                              style={{ padding: '2px 6px', fontSize: '11px' }}
                            >
                              Guardar
                            </button>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            {item.targetUrl ? (
                              <a
                                href={item.targetUrl.startsWith('http') ? item.targetUrl : `https://${item.targetUrl}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  color: 'var(--text-link)',
                                  textDecoration: 'none',
                                  maxWidth: '220px',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                  display: 'inline-block'
                                }}
                              >
                                {item.targetUrl}
                              </a>
                            ) : (
                              <span style={{ color: 'var(--tag-amber-text)', fontStyle: 'italic', fontSize: '12px' }}>
                                (Muestra En Preparación)
                              </span>
                            )}
                            <button
                              onClick={() => {
                                setInlineEditingId(item.id);
                                setInlineUrlValue(item.targetUrl || '');
                              }}
                              style={{ background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}
                              title="Editar URL"
                            >
                              <Edit2 size={12} />
                            </button>
                          </div>
                        )}
                      </td>

                      {/* Status Tag */}
                      <td>
                        <button
                          onClick={() => handleToggleStatus(item)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                          title="Alternar estado"
                        >
                          {item.status === 'active' && <span className="badge badge-active">Activo</span>}
                          {item.status === 'preparing' && <span className="badge badge-preparing">En Preparación</span>}
                          {item.status === 'paused' && <span className="badge badge-paused">Pausado</span>}
                        </button>
                      </td>

                      {/* Project Tag */}
                      <td>
                        <span className="badge badge-grey">
                          {item.project || 'General'}
                        </span>
                      </td>

                      {/* Clics */}
                      <td style={{ textAlign: 'center', fontWeight: 600, color: 'var(--text-muted)' }}>
                        {item.clickCount || 0}
                      </td>

                      {/* Actions */}
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '4px' }}>
                          <a
                            href={fullPublicUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-ghost btn-sm"
                            title="Probar en nueva pestaña"
                          >
                            <ExternalLink size={13} />
                          </a>

                          <button
                            onClick={() => setPreviewItem(item)}
                            className="btn btn-ghost btn-sm"
                            title="Ver / Descargar QR para imprenta"
                          >
                            <QrCode size={13} color="var(--primary)" />
                          </button>

                          <button
                            onClick={() => setEditItem(item)}
                            className="btn btn-ghost btn-sm"
                            title="Editar completo"
                          >
                            <Edit2 size={13} />
                          </button>

                          <button
                            onClick={() => handleDelete(item)}
                            className="btn btn-ghost btn-sm"
                            style={{ color: 'var(--tag-red-text)' }}
                            title="Eliminar"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Database Footer with Backups */}
        <div style={{
          padding: '10px 16px',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          fontSize: '12px',
          color: 'var(--text-muted)',
          background: 'var(--bg-subtle)'
        }}>
          <div>
            Mostrando <strong>{filteredItems.length}</strong> de {items.length} elementos
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button onClick={handleExportJSON} className="btn btn-ghost btn-sm">
              <Download size={13} /> Exportar JSON
            </button>
            <label className="btn btn-ghost btn-sm" style={{ cursor: 'pointer', margin: 0 }}>
              <Upload size={13} /> Importar JSON
              <input type="file" accept=".json" onChange={handleImportJSON} style={{ display: 'none' }} />
            </label>
          </div>
        </div>
      </div>

      {/* Modals Container */}
      {previewItem && (
        <QrCodePreviewModal
          item={previewItem}
          baseUrl={window.location.origin}
          onClose={() => setPreviewItem(null)}
        />
      )}

      {editItem && (
        <QrEditModal
          itemToEdit={editItem === 'NEW' ? null : editItem}
          existingProjects={projects}
          onSave={loadData}
          onClose={() => setEditItem(null)}
        />
      )}

      {showBulkModal && (
        <BulkCreateModal
          existingProjects={projects}
          onSave={loadData}
          onClose={() => setShowBulkModal(false)}
        />
      )}

      {showPasswordModal && (
        <ChangePasswordModal
          onClose={() => setShowPasswordModal(false)}
        />
      )}
    </div>
  );
};
