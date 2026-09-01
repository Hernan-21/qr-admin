import React, { useEffect, useState } from 'react';
import { qrStorage } from '../services/qrStorage';
import { QRCodeItem } from '../types/qr';
import { ExternalLink, RefreshCw, ArrowRight } from 'lucide-react';

interface Props {
  code: string;
}

export const PublicRedirectHandler: React.FC<Props> = ({ code }) => {
  const [item, setItem] = useState<QRCodeItem | null>(null);
  const [statusState, setStatusState] = useState<'loading' | 'redirecting' | 'preparing' | 'paused' | 'not_found'>('loading');

  useEffect(() => {
    let isSubscribed = true;

    if (!code) {
      setStatusState('not_found');
      return;
    }

    const cleanCode = code.split('?')[0].split('#')[0].replace(/\/$/, '').trim().toUpperCase();

    // Intentar primero con caché local para respuesta ultra rápida
    const cachedItem = qrStorage.getByCode(cleanCode);
    if (cachedItem) {
      setItem(cachedItem);
      if (cachedItem.status === 'active' && cachedItem.targetUrl.trim()) {
        setStatusState('redirecting');
        let finalUrl = cachedItem.targetUrl.trim();
        if (!finalUrl.startsWith('http://') && !finalUrl.startsWith('https://')) {
          finalUrl = `https://${finalUrl}`;
        }
        qrStorage.recordClick(cleanCode);
        window.location.replace(finalUrl);
        return;
      } else if (cachedItem.status === 'paused') {
        setStatusState('paused');
      } else {
        setStatusState('preparing');
      }
    }

    // Consulta en tiempo real a Supabase si no está en caché o para refrescar
    qrStorage.getByCodeAsync(cleanCode).then((qrItem) => {
      if (!isSubscribed) return;

      if (!qrItem) {
        if (!cachedItem) setStatusState('not_found');
        return;
      }

      setItem(qrItem);

      if (qrItem.status === 'active' && qrItem.targetUrl.trim()) {
        setStatusState('redirecting');
        qrStorage.recordClick(cleanCode);
        
        let finalUrl = qrItem.targetUrl.trim();
        if (!finalUrl.startsWith('http://') && !finalUrl.startsWith('https://')) {
          finalUrl = `https://${finalUrl}`;
        }
        window.location.replace(finalUrl);
      } else if (qrItem.status === 'paused') {
        setStatusState('paused');
      } else {
        setStatusState('preparing');
      }
    });

    return () => {
      isSubscribed = false;
    };
  }, [code]);

  if (statusState === 'loading' || statusState === 'redirecting') {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        textAlign: 'center'
      }}>
        <div className="notion-card animate-fade-in" style={{ padding: '36px', maxWidth: '400px', width: '100%' }}>
          <div style={{ fontSize: '32px', marginBottom: '12px' }}>🔗</div>
          <h2 className="heading" style={{ fontSize: '1.2rem', marginBottom: '8px' }}>
            Redirigiendo...
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
            Conectando al contenido para <span className="code-pill">{code.toUpperCase()}</span>
          </p>
          {item?.targetUrl && (
            <div style={{ marginTop: '16px' }}>
              <a
                href={item.targetUrl.startsWith('http') ? item.targetUrl : `https://${item.targetUrl}`}
                className="btn btn-primary btn-sm"
              >
                Abrir enlace <ArrowRight size={14} />
              </a>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (statusState === 'preparing') {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        textAlign: 'center'
      }}>
        <div className="notion-card animate-fade-in" style={{ padding: '40px 32px', maxWidth: '460px', width: '100%' }}>
          <div style={{ fontSize: '36px', marginBottom: '12px' }}>✨</div>

          <div style={{ marginBottom: '12px' }}>
            <span className="badge badge-grey">Auténtico • {item?.code || code.toUpperCase()}</span>
          </div>

          <h1 className="heading" style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '10px' }}>
            Contenido en Preparación
          </h1>

          <p style={{ color: 'var(--text-muted)', fontSize: '13.5px', lineHeight: '1.6', marginBottom: '24px' }}>
            El código QR <strong style={{ color: 'var(--text-main)' }}>{item?.code || code.toUpperCase()}</strong> se ha verificado correctamente. El contenido digital personalizado estará disponible muy pronto.
          </p>

          <button
            onClick={() => window.location.reload()}
            className="btn btn-secondary"
            style={{ width: '100%' }}
          >
            <RefreshCw size={14} /> Actualizar estado
          </button>
        </div>
      </div>
    );
  }

  if (statusState === 'paused') {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        textAlign: 'center'
      }}>
        <div className="notion-card animate-fade-in" style={{ padding: '36px 28px', maxWidth: '400px', width: '100%' }}>
          <div style={{ fontSize: '32px', marginBottom: '12px' }}>⏸️</div>
          <h2 className="heading" style={{ fontSize: '1.2rem', marginBottom: '8px' }}>
            Código Pausado
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
            El enlace para el código <span className="code-pill">{code.toUpperCase()}</span> se encuentra pausado temporalmente.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
      textAlign: 'center'
    }}>
      <div className="notion-card animate-fade-in" style={{ padding: '40px 32px', maxWidth: '400px', width: '100%' }}>
        <div style={{ fontSize: '32px', marginBottom: '12px' }}>🔍</div>
        <h2 className="heading" style={{ fontSize: '1.2rem', marginBottom: '8px' }}>
          Código QR No Encontrado
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
          El código <span className="code-pill">{code ? code.toUpperCase() : 'desconocido'}</span> no está registrado en el sistema.
        </p>
      </div>
    </div>
  );
};
