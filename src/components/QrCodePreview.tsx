import React, { useEffect, useRef, useState } from 'react';
import QRCodeStyling, {
  DotType,
  CornerSquareType,
  CornerDotType,
} from 'qr-code-styling';
import { QRCodeItem, QRDesignStyle } from '../types/qr';
import { qrStorage } from '../services/qrStorage';
import { Download, Copy, Check, X, Palette, Shapes, Tag, Globe, Frame } from 'lucide-react';

interface Props {
  item: QRCodeItem;
  baseUrl: string;
  onClose: () => void;
}

const DEFAULT_STYLE: QRDesignStyle = {
  qrColor: '#0f172a',
  isGradient: false,
  gradientColor2: '#3b82f6',
  gradientType: 'linear',
  isTransparent: false,
  bgColor: '#ffffff',
  syncCorners: true,
  cornerSquareColor: '#0f172a',
  cornerDotColor: '#0f172a',
  dotStyle: 'rounded',
  cornerSquareStyle: 'extra-rounded',
  cornerDotStyle: 'dot',
  showCenterCode: false,
  badgeBgColor: '#ffffff',
  badgeTextColor: '#0f172a',
  showBottomLabel: true,
  labelPrefix: 'CÓDIGO: ',
  labelTextColor: '#0f172a',
  showFrame: true,
  frameColor: '#e2e8f0',
};

const getItemSavedStyle = (item: QRCodeItem): QRDesignStyle => {
  if (item.design) {
    return { ...DEFAULT_STYLE, ...item.design };
  }
  try {
    const saved = localStorage.getItem(`qr_design_item_${item.id}`);
    if (saved) return { ...DEFAULT_STYLE, ...JSON.parse(saved) };
  } catch (e) {
    console.error('Error al leer diseño individual del QR:', e);
  }
  return DEFAULT_STYLE;
};

export const QrCodePreviewModal: React.FC<Props> = ({ item, baseUrl: initialBaseUrl, onClose }) => {
  const qrRef = useRef<HTMLDivElement>(null);
  const qrCodeInstance = useRef<QRCodeStyling | null>(null);

  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'colors' | 'shapes' | 'label' | 'domain'>('label');

  // Dominio base del QR
  const [customDomain, setCustomDomain] = useState<string>(() => {
    const savedDomain = localStorage.getItem('qr_admin_custom_base_url');
    if (savedDomain) return savedDomain;
    if (initialBaseUrl.includes('localhost') || initialBaseUrl.includes('127.0.0.1')) {
      return 'https://aikonyx.com';
    }
    return initialBaseUrl;
  });

  // URL pública grabada en el gráfico del QR
  const publicUrl = `${customDomain.replace(/\/$/, '')}/${item.code.toLowerCase()}`;

  // Cargar diseño específico asignado a ESTE código QR único
  const initialConfig = getItemSavedStyle(item);

  // Estados de Personalización del QR
  const [qrColor, setQrColor] = useState(initialConfig.qrColor);
  const [isGradient, setIsGradient] = useState(initialConfig.isGradient);
  const [gradientColor2, setGradientColor2] = useState(initialConfig.gradientColor2);
  const [gradientType, setGradientType] = useState<'linear' | 'radial'>(initialConfig.gradientType as 'linear' | 'radial');

  const [isTransparent, setIsTransparent] = useState(initialConfig.isTransparent);
  const [bgColor, setBgColor] = useState(initialConfig.bgColor);

  // Ojos / Esquinas
  const [syncCorners, setSyncCorners] = useState(initialConfig.syncCorners);
  const [cornerSquareColor, setCornerSquareColor] = useState(initialConfig.cornerSquareColor);
  const [cornerDotColor, setCornerDotColor] = useState(initialConfig.cornerDotColor);

  // Formas
  const [dotStyle, setDotStyle] = useState<DotType>(initialConfig.dotStyle as DotType);
  const [cornerSquareStyle, setCornerSquareStyle] = useState<CornerSquareType>(initialConfig.cornerSquareStyle as CornerSquareType);
  const [cornerDotStyle, setCornerDotStyle] = useState<CornerDotType>(initialConfig.cornerDotStyle as CornerDotType);

  // Etiqueta Inferior (Código de Serie Debajo) & Marco Exterior
  const [showBottomLabel, setShowBottomLabel] = useState(initialConfig.showBottomLabel ?? true);
  const [labelPrefix, setLabelPrefix] = useState(initialConfig.labelPrefix ?? 'CÓDIGO: ');
  const [labelTextColor, setLabelTextColor] = useState(initialConfig.labelTextColor ?? '#0f172a');
  const [showFrame, setShowFrame] = useState(initialConfig.showFrame ?? true);
  const [frameColor, setFrameColor] = useState(initialConfig.frameColor ?? '#e2e8f0');

  // Guardar dominio personalizado preferido
  const handleDomainChange = (newDomain: string) => {
    setCustomDomain(newDomain);
    localStorage.setItem('qr_admin_custom_base_url', newDomain);
  };

  // Guardar diseño EXCLUSIVAMENTE para este QR (item.id)
  useEffect(() => {
    const currentDesign: QRDesignStyle = {
      qrColor,
      isGradient,
      gradientColor2,
      gradientType,
      isTransparent,
      bgColor,
      syncCorners,
      cornerSquareColor,
      cornerDotColor,
      dotStyle,
      cornerSquareStyle,
      cornerDotStyle,
      showCenterCode: false,
      badgeBgColor: '#ffffff',
      badgeTextColor: '#0f172a',
      showBottomLabel,
      labelPrefix,
      labelTextColor,
      showFrame,
      frameColor,
    };

    try {
      localStorage.setItem(`qr_design_item_${item.id}`, JSON.stringify(currentDesign));
      qrStorage.update(item.id, { design: currentDesign }).catch((err) => console.warn(err));
    } catch (e) {
      console.error('Error al guardar diseño individual:', e);
    }
  }, [
    item.id,
    qrColor,
    isGradient,
    gradientColor2,
    gradientType,
    isTransparent,
    bgColor,
    syncCorners,
    cornerSquareColor,
    cornerDotColor,
    dotStyle,
    cornerSquareStyle,
    cornerDotStyle,
    showBottomLabel,
    labelPrefix,
    labelTextColor,
    showFrame,
    frameColor,
  ]);

  // Inicializar y actualizar QRCodeStyling (Matriz QR 100% limpia)
  useEffect(() => {
    const qrColorMain = qrColor;
    const sqColor = syncCorners ? qrColorMain : cornerSquareColor;
    const dotColor = syncCorners ? qrColorMain : cornerDotColor;

    const options = {
      width: 250,
      height: 250,
      type: 'canvas' as const,
      data: publicUrl,
      margin: 2,
      qrOptions: {
        typeNumber: 0 as const,
        mode: 'Byte' as const,
        errorCorrectionLevel: 'H' as const, // Máxima redundancia (30%)
      },
      dotsOptions: {
        type: dotStyle,
        color: qrColorMain,
        gradient: isGradient
          ? {
              type: gradientType,
              rotation: 0,
              colorStops: [
                { offset: 0, color: qrColorMain },
                { offset: 1, color: gradientColor2 },
              ],
            }
          : undefined,
      },
      backgroundOptions: {
        color: isTransparent ? 'transparent' : bgColor,
      },
      cornersSquareOptions: {
        type: cornerSquareStyle,
        color: sqColor,
      },
      cornersDotOptions: {
        type: cornerDotStyle,
        color: dotColor,
      },
    };

    if (!qrCodeInstance.current) {
      qrCodeInstance.current = new QRCodeStyling(options);
      if (qrRef.current) {
        qrRef.current.innerHTML = '';
        qrCodeInstance.current.append(qrRef.current);
      }
    } else {
      qrCodeInstance.current.update(options);
    }
  }, [
    publicUrl,
    qrColor,
    isGradient,
    gradientColor2,
    gradientType,
    isTransparent,
    bgColor,
    syncCorners,
    cornerSquareColor,
    cornerDotColor,
    dotStyle,
    cornerSquareStyle,
    cornerDotStyle,
  ]);

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Descarga en PNG HD compuesto (QR + Marco + Etiqueta de Serie en la base)
  const handleDownloadPNG = async () => {
    if (!qrCodeInstance.current) return;
    const qrCanvas = qrRef.current?.querySelector('canvas');
    if (!qrCanvas) return;

    const exportScale = 4; // HD DPI 4x
    const qrWidth = qrCanvas.width * exportScale;
    const qrHeight = qrCanvas.height * exportScale;

    const labelHeight = showBottomLabel ? 90 * exportScale : 0;
    const padding = 24 * exportScale;
    const totalWidth = qrWidth + padding * 2;
    const totalHeight = qrHeight + padding * 2 + labelHeight;

    const canvas = document.createElement('canvas');
    canvas.width = totalWidth;
    canvas.height = totalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 1. Fondo de la Tarjeta
    if (!isTransparent) {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, totalWidth, totalHeight);
    }

    // 2. Marco Exterior
    if (showFrame) {
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = 4 * exportScale;
      ctx.strokeRect(
        padding / 2,
        padding / 2,
        totalWidth - padding,
        totalHeight - padding
      );
    }

    // 3. Dibujar Canvas QR centrado arriba
    ctx.drawImage(qrCanvas, padding, padding, qrWidth, qrHeight);

    // 4. Dibujar Etiqueta Inferior (Código de Serie)
    if (showBottomLabel) {
      const fullText = `${labelPrefix}${item.code}`;
      const textY = padding + qrHeight + 52 * exportScale;

      ctx.fillStyle = labelTextColor;
      ctx.font = `800 ${22 * exportScale}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.letterSpacing = `${1.5 * exportScale}px`;
      ctx.fillText(fullText, totalWidth / 2, textY);
    }

    const link = document.createElement('a');
    link.download = `QR-${item.code}-${item.project || 'code'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  // Descarga en SVG Vectorial para Imprenta / Canva
  const handleDownloadSVG = async () => {
    if (!qrCodeInstance.current) return;
    try {
      const svgBlob = await qrCodeInstance.current.getRawData('svg');
      if (!svgBlob) return;
      const svgText = await new Response(svgBlob as any).text();

      // Construir la etiqueta de texto en la base si corresponde
      const fullText = showBottomLabel ? `${labelPrefix}${item.code}` : '';
      const labelSvgText = showBottomLabel
        ? `<text x="50%" y="285" text-anchor="middle" dominant-baseline="middle" fill="${labelTextColor}" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="800" letter-spacing="1.5">${fullText}</text>`
        : '';

      const frameSvgRect = showFrame
        ? `<rect x="6" y="6" width="288" height="${showBottomLabel ? '298' : '268'}" rx="12" fill="none" stroke="${frameColor}" stroke-width="3" />`
        : '';

      const heightSvg = showBottomLabel ? 310 : 280;

      // Inyectar marco y texto en el wrapper SVG
      const wrapperSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 ${heightSvg}" width="1200" height="${heightSvg * 4}">
        ${!isTransparent ? `<rect width="300" height="${heightSvg}" fill="${bgColor}" />` : ''}
        ${frameSvgRect}
        <g transform="translate(10, 10)">
          ${svgText.replace(/<svg[^>]*>/, '').replace(/<\/svg>/, '')}
        </g>
        ${labelSvgText}
      </svg>`;

      const blob = new Blob([wrapperSvg], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `QR-${item.code}-${item.project || 'code'}.svg`;
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Error al generar SVG:', e);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content animate-fade-in"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '680px', width: '95%' }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '24px' }}>🖼️</span>
            <div>
              <h3 className="heading" style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>
                Código QR Físico: <span className="code-pill">{item.code}</span>
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '12px', margin: 0 }}>
                Generación automática de serie visible debajo del gráfico
              </p>
            </div>
          </div>
          <button onClick={onClose} className="btn btn-ghost btn-sm">
            <X size={18} />
          </button>
        </div>

        {/* Layout Principal: 2 Columnas (Previsualización + Editor) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
          
          {/* COLUMNA IZQUIERDA: Tarjetacompuesta con QR + Serie abajo */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', alignItems: 'center' }}>
            <div
              style={{
                background: isTransparent ? 'repeating-conic-gradient(#cbd5e1 0% 25%, #f1f5f9 0% 50%) 50% / 16px 16px' : bgColor,
                padding: '16px',
                borderRadius: '12px',
                boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
                border: showFrame ? `2px solid ${frameColor}` : '1px solid var(--border-color)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                minHeight: '290px',
                width: '100%',
                maxWidth: '280px',
                transition: 'all 0.2s ease',
              }}
            >
              {/* QR Render Canvas */}
              <div ref={qrRef} style={{ lineHeight: 0 }} />

              {/* Etiqueta Inferior (Código de serie tomado automáticamente de BDD) */}
              {showBottomLabel && (
                <div style={{
                  marginTop: '10px',
                  paddingTop: '6px',
                  borderTop: showFrame ? `1px solid ${frameColor}` : '1px dashed var(--border-color)',
                  width: '100%',
                  textAlign: 'center',
                  fontFamily: 'system-ui, -apple-system, sans-serif',
                  fontWeight: 800,
                  fontSize: '13px',
                  letterSpacing: '1px',
                  color: labelTextColor,
                }}>
                  {labelPrefix}{item.code}
                </div>
              )}
            </div>

            {/* Display / Copy URL */}
            <div style={{ width: '100%' }}>
              <div className="input-label" style={{ marginBottom: '4px', textAlign: 'center', fontSize: '11px' }}>
                URL codificada en el gráfico QR
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '4px 8px',
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11px',
                    color: 'var(--text-main)',
                    flex: 1,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {publicUrl}
                </span>
                <button onClick={handleCopyUrl} className="btn btn-ghost btn-sm" style={{ marginLeft: '4px', padding: '2px 6px' }}>
                  {copied ? <Check size={13} color="var(--tag-green-text)" /> : <Copy size={13} />}
                  {copied ? 'Copiado' : 'Copiar'}
                </button>
              </div>
            </div>

            {/* Botones de Descarga */}
            <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
              <button onClick={handleDownloadPNG} className="btn btn-primary" style={{ flex: 1, gap: '6px' }}>
                <Download size={15} /> PNG HD
              </button>
              <button onClick={handleDownloadSVG} className="btn btn-secondary" style={{ flex: 1, gap: '6px' }}>
                <Download size={15} /> SVG Imprenta
              </button>
            </div>
          </div>

          {/* COLUMNA DERECHA: Pestañas de Edición */}
          <div style={{ display: 'flex', flexDirection: 'column', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '14px', background: 'var(--bg-subtle)' }}>
            
            {/* Nav Tabs */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
              <div style={{ display: 'flex', gap: '4px' }}>
                <button
                  className={`btn btn-sm ${activeTab === 'label' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setActiveTab('label')}
                  style={{ fontSize: '11px', padding: '4px 6px', gap: '3px' }}
                >
                  <Tag size={12} /> Serie & Marco
                </button>
                <button
                  className={`btn btn-sm ${activeTab === 'colors' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setActiveTab('colors')}
                  style={{ fontSize: '11px', padding: '4px 6px', gap: '3px' }}
                >
                  <Palette size={12} /> Colores
                </button>
                <button
                  className={`btn btn-sm ${activeTab === 'shapes' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setActiveTab('shapes')}
                  style={{ fontSize: '11px', padding: '4px 6px', gap: '3px' }}
                >
                  <Shapes size={12} /> Formas
                </button>
                <button
                  className={`btn btn-sm ${activeTab === 'domain' ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setActiveTab('domain')}
                  style={{ fontSize: '11px', padding: '4px 6px', gap: '3px' }}
                >
                  <Globe size={12} /> Dominio
                </button>
              </div>
            </div>

            {/* PESTAÑA 1: CÓDIGO DE SERIE DEBAJO & MARCO */}
            {activeTab === 'label' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '12px' }}>
                {/* Toggle Serie Abajo */}
                <div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={showBottomLabel}
                      onChange={(e) => setShowBottomLabel(e.target.checked)}
                    />
                    <span style={{ fontWeight: 600 }}>Mostrar Código de Serie debajo del QR</span>
                  </label>
                  <p style={{ color: 'var(--text-muted)', fontSize: '11px', margin: '2px 0 0 24px' }}>
                    El código se toma automáticamente del valor en base de datos (<code>{item.code}</code>).
                  </p>

                  {showBottomLabel && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px', paddingLeft: '24px' }}>
                      <div>
                        <label className="input-label">Texto / Prefijo del Código:</label>
                        <input
                          type="text"
                          className="form-input"
                          value={labelPrefix}
                          onChange={(e) => setLabelPrefix(e.target.value)}
                          placeholder="Ej. CÓDIGO:  ó SERIE: "
                          style={{ fontSize: '12px', marginTop: '2px' }}
                        />
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          Vista final: <strong>{labelPrefix}{item.code}</strong>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <label>Color del Texto:</label>
                        <input
                          type="color"
                          value={labelTextColor}
                          onChange={(e) => setLabelTextColor(e.target.value)}
                          style={{ cursor: 'pointer', border: 'none', background: 'none', width: '28px', height: '28px' }}
                        />
                        <span style={{ fontFamily: 'var(--font-mono)' }}>{labelTextColor}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Toggle Marco Exterior */}
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '10px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={showFrame}
                      onChange={(e) => setShowFrame(e.target.checked)}
                    />
                    <span style={{ fontWeight: 600 }}>Mostrar Marco Exterior Alrededor</span>
                  </label>

                  {showFrame && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px', paddingLeft: '24px' }}>
                      <label>Color del Marco:</label>
                      <input
                        type="color"
                        value={frameColor}
                        onChange={(e) => setFrameColor(e.target.value)}
                        style={{ cursor: 'pointer', border: 'none', background: 'none', width: '28px', height: '28px' }}
                      />
                      <span style={{ fontFamily: 'var(--font-mono)' }}>{frameColor}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* PESTAÑA 2: COLORES */}
            {activeTab === 'colors' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '12px' }}>
                <div>
                  <label className="input-label" style={{ fontWeight: 600 }}>Color del Código QR:</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                    <input
                      type="color"
                      value={qrColor}
                      onChange={(e) => setQrColor(e.target.value)}
                      style={{ cursor: 'pointer', border: 'none', background: 'none', width: '32px', height: '32px' }}
                    />
                    <span style={{ fontFamily: 'var(--font-mono)' }}>{qrColor}</span>
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '10px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={isGradient}
                      onChange={(e) => setIsGradient(e.target.checked)}
                    />
                    <span style={{ fontWeight: 600 }}>Activar Degradado de Color</span>
                  </label>

                  {isGradient && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px', paddingLeft: '20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <label>Segundo Color:</label>
                        <input
                          type="color"
                          value={gradientColor2}
                          onChange={(e) => setGradientColor2(e.target.value)}
                          style={{ cursor: 'pointer', border: 'none', background: 'none', width: '28px', height: '28px' }}
                        />
                        <span style={{ fontFamily: 'var(--font-mono)' }}>{gradientColor2}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <label>Tipo:</label>
                        <select
                          className="form-input"
                          value={gradientType}
                          onChange={(e) => setGradientType(e.target.value as 'linear' | 'radial')}
                          style={{ padding: '2px 6px', fontSize: '12px', width: 'auto' }}
                        >
                          <option value="linear">Lineal</option>
                          <option value="radial">Radial</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>

                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '10px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginBottom: '6px' }}>
                    <input
                      type="checkbox"
                      checked={isTransparent}
                      onChange={(e) => setIsTransparent(e.target.checked)}
                    />
                    <span style={{ fontWeight: 600 }}>Fondo Transparente</span>
                  </label>

                  {!isTransparent && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                      <label>Color de Fondo:</label>
                      <input
                        type="color"
                        value={bgColor}
                        onChange={(e) => setBgColor(e.target.value)}
                        style={{ cursor: 'pointer', border: 'none', background: 'none', width: '28px', height: '28px' }}
                      />
                      <span style={{ fontFamily: 'var(--font-mono)' }}>{bgColor}</span>
                    </div>
                  )}
                </div>

                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '10px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginBottom: '6px' }}>
                    <input
                      type="checkbox"
                      checked={syncCorners}
                      onChange={(e) => setSyncCorners(e.target.checked)}
                    />
                    <span>Mismo color para esquinas/ojos</span>
                  </label>

                  {!syncCorners && (
                    <div style={{ display: 'flex', gap: '12px', marginTop: '6px' }}>
                      <div style={{ flex: 1 }}>
                        <label style={{ fontSize: '11px' }}>Marco Ojo:</label>
                        <input
                          type="color"
                          value={cornerSquareColor}
                          onChange={(e) => setCornerSquareColor(e.target.value)}
                          style={{ cursor: 'pointer', display: 'block', border: 'none', background: 'none', width: '28px', height: '28px' }}
                        />
                      </div>
                      <div style={{ flex: 1 }}>
                        <label style={{ fontSize: '11px' }}>Centro Ojo:</label>
                        <input
                          type="color"
                          value={cornerDotColor}
                          onChange={(e) => setCornerDotColor(e.target.value)}
                          style={{ cursor: 'pointer', display: 'block', border: 'none', background: 'none', width: '28px', height: '28px' }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* PESTAÑA 3: FORMAS */}
            {activeTab === 'shapes' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '12px' }}>
                <div>
                  <label className="input-label" style={{ fontWeight: 600 }}>Estilo de Puntos del Cuerpo:</label>
                  <select
                    className="form-input"
                    value={dotStyle}
                    onChange={(e) => setDotStyle(e.target.value as DotType)}
                    style={{ marginTop: '4px', width: '100%', fontSize: '12px' }}
                  >
                    <option value="rounded">Redondeado (Rounded)</option>
                    <option value="square">Cuadrado Clásico (Square)</option>
                    <option value="dots">Puntos Circulares (Dots)</option>
                    <option value="classy">Elegante (Classy)</option>
                    <option value="classy-rounded">Elegante Suave (Classy Rounded)</option>
                    <option value="extra-rounded">Extra Redondeado (Extra Rounded)</option>
                  </select>
                </div>

                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '10px' }}>
                  <label className="input-label" style={{ fontWeight: 600 }}>Marco de Esquinas (Square):</label>
                  <select
                    className="form-input"
                    value={cornerSquareStyle}
                    onChange={(e) => setCornerSquareStyle(e.target.value as CornerSquareType)}
                    style={{ marginTop: '4px', width: '100%', fontSize: '12px' }}
                  >
                    <option value="extra-rounded">Esquinas Redondeadas</option>
                    <option value="square">Cuadrado Tradicional</option>
                    <option value="dot">Circular / Puntuado</option>
                  </select>
                </div>

                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '10px' }}>
                  <label className="input-label" style={{ fontWeight: 600 }}>Centro de Esquinas (Dot):</label>
                  <select
                    className="form-input"
                    value={cornerDotStyle}
                    onChange={(e) => setCornerDotStyle(e.target.value as CornerDotType)}
                    style={{ marginTop: '4px', width: '100%', fontSize: '12px' }}
                  >
                    <option value="dot">Punto Circular (Dot)</option>
                    <option value="square">Cuadrado (Square)</option>
                  </select>
                </div>
              </div>
            )}

            {/* PESTAÑA 4: DOMINIO / URL BASE */}
            {activeTab === 'domain' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '12px' }}>
                <div>
                  <label className="input-label" style={{ fontWeight: 600 }}>Dominio Principal grabado en el QR:</label>
                  <p style={{ color: 'var(--text-muted)', fontSize: '11px', margin: '2px 0 8px' }}>
                    Para escaneo público en el mundo real, selecciona tu dominio de producción.
                  </p>

                  <input
                    type="text"
                    className="form-input"
                    value={customDomain}
                    onChange={(e) => handleDomainChange(e.target.value)}
                    placeholder="https://aikonyx.com"
                    style={{ fontSize: '12px', width: '100%', marginBottom: '8px' }}
                  />

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleDomainChange('https://aikonyx.com')}
                      style={{ justifyContent: 'flex-start', fontSize: '11px' }}
                    >
                      🌐 Dominio Producción: <code>https://aikonyx.com</code>
                    </button>
                    {initialBaseUrl.includes('localhost') && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleDomainChange(initialBaseUrl)}
                        style={{ justifyContent: 'flex-start', fontSize: '11px' }}
                      >
                        💻 Servidor Local: <code>{initialBaseUrl}</code>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
};
