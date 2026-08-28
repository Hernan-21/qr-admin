import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { QRCodeItem } from '../types/qr';
import { Download, Copy, Check, X, QrCode } from 'lucide-react';

interface Props {
  item: QRCodeItem;
  baseUrl: string;
  onClose: () => void;
}

export const QrCodePreviewModal: React.FC<Props> = ({ item, baseUrl, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState(false);
  const [qrColor, setQrColor] = useState('#000000');
  const [bgColor, setBgColor] = useState('#ffffff');

  const publicUrl = `${baseUrl.replace(/\/$/, '')}/${item.code.toLowerCase()}`;

  useEffect(() => {
    if (canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, publicUrl, {
        width: 280,
        margin: 2,
        color: {
          dark: qrColor,
          light: bgColor,
        },
        errorCorrectionLevel: 'H',
      });
    }
  }, [publicUrl, qrColor, bgColor]);

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPNG = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `QR-${item.code}-${item.project || 'print'}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  const handleDownloadSVG = async () => {
    try {
      const svgString = await QRCode.toString(publicUrl, {
        type: 'svg',
        color: {
          dark: qrColor,
          light: bgColor,
        },
        errorCorrectionLevel: 'H',
      });
      const blob = new Blob([svgString], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `QR-${item.code}-${item.project || 'print'}.svg`;
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error al generar SVG:', err);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content animate-fade-in" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '440px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '20px' }}>🖼️</span>
            <div>
              <h3 className="heading" style={{ fontSize: '1.1rem', fontWeight: 600 }}>
                Código QR Físico: <span className="code-pill">{item.code}</span>
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                Imprimir/Grabar una sola vez para {item.title || item.code}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="btn btn-ghost btn-sm"
          >
            <X size={16} />
          </button>
        </div>

        {/* QR Preview Box */}
        <div style={{
          background: 'var(--bg-subtle)',
          padding: '20px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-color)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '14px',
          marginBottom: '16px'
        }}>
          <div style={{
            background: bgColor,
            padding: '12px',
            borderRadius: '8px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
            display: 'inline-block'
          }}>
            <canvas ref={canvasRef} />
          </div>

          <div style={{ width: '100%' }}>
            <div className="input-label" style={{ marginBottom: '4px', textAlign: 'center' }}>
              URL fija grabada en el QR físico
            </div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-sm)',
              padding: '4px 8px'
            }}>
              <span style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                color: 'var(--text-main)',
                flex: 1,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}>
                {publicUrl}
              </span>
              <button
                onClick={handleCopyUrl}
                className="btn btn-ghost btn-sm"
                style={{ marginLeft: '4px', padding: '2px 6px' }}
              >
                {copied ? <Check size={13} color="var(--tag-green-text)" /> : <Copy size={13} />}
                {copied ? 'Copiado' : 'Copiar'}
              </button>
            </div>
          </div>
        </div>

        {/* Color Customization */}
        <div style={{
          display: 'flex',
          gap: '12px',
          marginBottom: '20px',
          padding: '8px 12px',
          background: 'var(--bg-subtle)',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border-color)'
        }}>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '6px' }}>
            <label className="input-label" style={{ margin: 0, fontSize: '11px' }}>Color QR:</label>
            <input
              type="color"
              value={qrColor}
              onChange={(e) => setQrColor(e.target.value)}
              style={{ cursor: 'pointer', border: 'none', background: 'none', width: '24px', height: '24px' }}
            />
          </div>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '6px' }}>
            <label className="input-label" style={{ margin: 0, fontSize: '11px' }}>Fondo:</label>
            <input
              type="color"
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              style={{ cursor: 'pointer', border: 'none', background: 'none', width: '24px', height: '24px' }}
            />
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={handleDownloadPNG}
            className="btn btn-primary"
            style={{ flex: 1 }}
          >
            <Download size={14} /> PNG
          </button>
          <button
            onClick={handleDownloadSVG}
            className="btn btn-secondary"
            style={{ flex: 1 }}
          >
            <Download size={14} /> SVG Imprenta
          </button>
        </div>
      </div>
    </div>
  );
};
