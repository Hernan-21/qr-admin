import { QRCodeItem, QRStats, QRStatus } from '../types/qr';

const STORAGE_KEY = 'qr_admin_items_v1';
const CONFIG_KEY = 'qr_admin_config_v1';

// Datos iniciales demostrativos de acuerdo al requerimiento del usuario
const INITIAL_ITEMS: QRCodeItem[] = [
  {
    id: 'qr-h001',
    code: 'H001',
    title: 'Hologram Pet Tag #1',
    targetUrl: 'https://canva.com/design/example-pet-hologram',
    status: 'active',
    project: 'Hologramas',
    notes: 'QR físico grabado en acrílico holográfico.',
    clickCount: 14,
    lastClickedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: 'qr-h002',
    code: 'H002',
    title: 'Hologram Pet Tag #2',
    targetUrl: '',
    status: 'preparing',
    project: 'Hologramas',
    notes: 'Esperando activación por compra del cliente.',
    clickCount: 3,
    lastClickedAt: new Date(Date.now() - 86400000).toISOString(),
    createdAt: new Date(Date.now() - 86400000 * 8).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 8).toISOString(),
  },
  {
    id: 'qr-h003',
    code: 'H003',
    title: 'Hologram Pet Tag #3',
    targetUrl: 'https://drive.google.com/drive/folders/example-pet-photos',
    status: 'active',
    project: 'Hologramas',
    notes: 'Redirige a fotos y videos en Google Drive.',
    clickCount: 29,
    lastClickedAt: new Date(Date.now() - 1800000).toISOString(),
    createdAt: new Date(Date.now() - 86400000 * 7).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'qr-h004',
    code: 'H004',
    title: 'Hologram Pet Tag #4',
    targetUrl: '',
    status: 'preparing',
    project: 'Hologramas',
    notes: 'QR físico impreso. Pendiente de asignación.',
    clickCount: 0,
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
  {
    id: 'qr-b001',
    code: 'B001',
    title: 'Muestra Balcón Modelo A',
    targetUrl: 'https://ejemplo.com/balcones/modelo-a',
    status: 'active',
    project: 'Balcones',
    notes: 'Proyecto barras para balcones.',
    clickCount: 8,
    lastClickedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
  }
];

class QRStorageService {
  private getStorage(): QRCodeItem[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (!data) {
        this.saveStorage(INITIAL_ITEMS);
        return INITIAL_ITEMS;
      }
      return JSON.parse(data);
    } catch (e) {
      console.error('Error al leer de localStorage:', e);
      return INITIAL_ITEMS;
    }
  }

  private saveStorage(items: QRCodeItem[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.error('Error al guardar en localStorage:', e);
    }
  }

  public getAll(): QRCodeItem[] {
    return this.getStorage();
  }

  public getByCode(code: string): QRCodeItem | null {
    if (!code) return null;
    const cleanCode = code.trim().toUpperCase();
    const items = this.getStorage();
    return items.find((item) => item.code.toUpperCase() === cleanCode) || null;
  }

  public getProjects(): string[] {
    const items = this.getStorage();
    const projectsSet = new Set<string>();
    items.forEach((item) => {
      if (item.project) projectsSet.add(item.project);
    });
    if (!projectsSet.has('Hologramas')) projectsSet.add('Hologramas');
    if (!projectsSet.has('Balcones')) projectsSet.add('Balcones');
    return Array.from(projectsSet).sort();
  }

  public create(data: Omit<QRCodeItem, 'id' | 'createdAt' | 'updatedAt' | 'clickCount'>): QRCodeItem {
    const items = this.getStorage();
    const cleanCode = data.code.trim().toUpperCase();

    // Check if code exists
    const existingIndex = items.findIndex((i) => i.code.toUpperCase() === cleanCode);
    if (existingIndex !== -1) {
      throw new Error(`El código QR "${cleanCode}" ya existe. Por favor utiliza un código único.`);
    }

    const newItem: QRCodeItem = {
      ...data,
      id: `qr-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      code: cleanCode,
      targetUrl: data.targetUrl.trim(),
      clickCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    items.unshift(newItem);
    this.saveStorage(items);
    return newItem;
  }

  public update(id: string, data: Partial<QRCodeItem>): QRCodeItem {
    const items = this.getStorage();
    const index = items.findIndex((item) => item.id === id);

    if (index === -1) {
      throw new Error('Código QR no encontrado.');
    }

    // If code is being changed, check uniqueness
    if (data.code && data.code.toUpperCase() !== items[index].code.toUpperCase()) {
      const cleanCode = data.code.trim().toUpperCase();
      const codeExists = items.some((i) => i.id !== id && i.code.toUpperCase() === cleanCode);
      if (codeExists) {
        throw new Error(`El código "${cleanCode}" ya está en uso por otro registro.`);
      }
      data.code = cleanCode;
    }

    const updatedItem: QRCodeItem = {
      ...items[index],
      ...data,
      updatedAt: new Date().toISOString(),
    };

    items[index] = updatedItem;
    this.saveStorage(items);
    return updatedItem;
  }

  public updateTargetUrl(code: string, newUrl: string, status?: QRStatus): QRCodeItem {
    const item = this.getByCode(code);
    if (!item) {
      throw new Error(`El código "${code}" no existe.`);
    }

    const nextStatus = status || (newUrl.trim() ? 'active' : 'preparing');
    return this.update(item.id, {
      targetUrl: newUrl.trim(),
      status: nextStatus,
    });
  }

  public delete(id: string): void {
    const items = this.getStorage();
    const filtered = items.filter((item) => item.id !== id);
    this.saveStorage(filtered);
  }

  public bulkCreate(params: {
    prefix: string;
    startNum: number;
    endNum: number;
    padding: number;
    project: string;
    targetUrl?: string;
    status: QRStatus;
  }): { createdCount: number; skippedCodes: string[] } {
    const items = this.getStorage();
    const existingCodes = new Set(items.map((i) => i.code.toUpperCase()));
    const skippedCodes: string[] = [];
    let createdCount = 0;

    const newItems: QRCodeItem[] = [];
    for (let i = params.startNum; i <= params.endNum; i++) {
      const codeNum = i.toString().padStart(params.padding, '0');
      const code = `${params.prefix.toUpperCase()}${codeNum}`;

      if (existingCodes.has(code)) {
        skippedCodes.push(code);
        continue;
      }

      newItems.push({
        id: `qr-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 6)}`,
        code,
        title: `${params.project} ${code}`,
        targetUrl: params.targetUrl || '',
        status: params.status,
        project: params.project,
        notes: `Generado por creación masiva (${new Date().toLocaleDateString()})`,
        clickCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      createdCount++;
    }

    if (newItems.length > 0) {
      this.saveStorage([...newItems, ...items]);
    }

    return { createdCount, skippedCodes };
  }

  public recordClick(code: string): void {
    try {
      const item = this.getByCode(code);
      if (item) {
        this.update(item.id, {
          clickCount: (item.clickCount || 0) + 1,
          lastClickedAt: new Date().toISOString(),
        });
      }
    } catch (e) {
      console.error('Error al registrar click:', e);
    }
  }

  public getStats(): QRStats {
    const items = this.getStorage();
    return {
      total: items.length,
      active: items.filter((i) => i.status === 'active').length,
      preparing: items.filter((i) => i.status === 'preparing').length,
      paused: items.filter((i) => i.status === 'paused').length,
      totalClicks: items.reduce((sum, i) => sum + (i.clickCount || 0), 0),
    };
  }

  public exportJSON(): string {
    const items = this.getStorage();
    return JSON.stringify(items, null, 2);
  }

  public importJSON(jsonData: string): { success: boolean; count: number; error?: string } {
    try {
      const parsed = JSON.parse(jsonData);
      if (!Array.isArray(parsed)) {
        return { success: false, count: 0, error: 'El archivo JSON debe contener un arreglo de códigos QR.' };
      }

      // Validar estructura mínima
      const validItems: QRCodeItem[] = parsed.map((item, index) => ({
        id: item.id || `qr-imp-${index}-${Date.now()}`,
        code: (item.code || `CODE${index}`).toString().toUpperCase(),
        title: item.title || `QR ${item.code || index}`,
        targetUrl: item.targetUrl || '',
        status: ['active', 'preparing', 'paused'].includes(item.status) ? item.status : 'preparing',
        project: item.project || 'General',
        notes: item.notes || '',
        clickCount: typeof item.clickCount === 'number' ? item.clickCount : 0,
        lastClickedAt: item.lastClickedAt,
        createdAt: item.createdAt || new Date().toISOString(),
        updatedAt: item.updatedAt || new Date().toISOString(),
      }));

      this.saveStorage(validItems);
      return { success: true, count: validItems.length };
    } catch (e: any) {
      return { success: false, count: 0, error: e.message || 'Error al procesar el archivo JSON.' };
    }
  }

  public resetToDefault(): void {
    this.saveStorage(INITIAL_ITEMS);
  }
}

export const qrStorage = new QRStorageService();
