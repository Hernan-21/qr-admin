import { QRCodeItem, QRStats, QRStatus } from '../types/qr';
import { supabase } from '../lib/supabase';

const STORAGE_KEY = 'qr_admin_items_v1';

// Datos iniciales demostrativos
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

function mapFromSupabase(row: any): QRCodeItem {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    targetUrl: row.target_url || '',
    status: row.status as QRStatus,
    project: row.project || 'Hologramas',
    notes: row.notes || '',
    clickCount: row.click_count || 0,
    lastClickedAt: row.last_clicked_at,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
  };
}

function mapToSupabase(item: QRCodeItem): any {
  return {
    id: item.id,
    code: item.code,
    title: item.title,
    target_url: item.targetUrl,
    status: item.status,
    project: item.project,
    notes: item.notes || '',
    click_count: item.clickCount || 0,
    last_clicked_at: item.lastClickedAt || null,
    created_at: item.createdAt,
    updated_at: item.updatedAt,
  };
}

class QRStorageService {
  private cache: QRCodeItem[] = [];
  private isInitialized = false;

  constructor() {
    this.init();
  }

  private init() {
    this.cache = this.getLocalStorage();
    this.isInitialized = true;
    // Sincronizar asíncronamente con Supabase
    this.fetchFromSupabase();
  }

  private getLocalStorage(): QRCodeItem[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (!data) {
        this.saveLocalStorage(INITIAL_ITEMS);
        return INITIAL_ITEMS;
      }
      return JSON.parse(data);
    } catch (e) {
      console.error('Error al leer de localStorage:', e);
      return INITIAL_ITEMS;
    }
  }

  private saveLocalStorage(items: QRCodeItem[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.error('Error al guardar en localStorage:', e);
    }
  }

  public async fetchFromSupabase(): Promise<QRCodeItem[]> {
    try {
      const { data, error } = await supabase
        .from('qr_codes')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('Supabase fetch error (usando datos locales):', error.message);
        return this.cache;
      }

      if (data && data.length > 0) {
        this.cache = data.map(mapFromSupabase);
        this.saveLocalStorage(this.cache);
      } else if (this.cache.length > 0) {
        // Si Supabase está vacío pero tenemos datos locales, subir los datos locales
        this.syncLocalToSupabase();
      }
    } catch (err) {
      console.warn('No se pudo conectar a Supabase, usando respaldo local:', err);
    }

    return this.cache;
  }

  private async syncLocalToSupabase() {
    try {
      const payload = this.cache.map(mapToSupabase);
      await supabase.from('qr_codes').upsert(payload, { onConflict: 'id' });
    } catch (err) {
      console.warn('Error al sincronizar local a Supabase:', err);
    }
  }

  public getAll(): QRCodeItem[] {
    return this.cache;
  }

  public getByCode(code: string): QRCodeItem | null {
    if (!code) return null;
    const cleanCode = code.trim().toUpperCase();
    return this.cache.find((item) => item.code.toUpperCase() === cleanCode) || null;
  }

  public getProjects(): string[] {
    const projectsSet = new Set<string>();
    this.cache.forEach((item) => {
      if (item.project) projectsSet.add(item.project);
    });
    if (!projectsSet.has('Hologramas')) projectsSet.add('Hologramas');
    if (!projectsSet.has('Balcones')) projectsSet.add('Balcones');
    return Array.from(projectsSet).sort();
  }

  public create(data: Omit<QRCodeItem, 'id' | 'createdAt' | 'updatedAt' | 'clickCount'>): QRCodeItem {
    const cleanCode = data.code.trim().toUpperCase();

    const existingIndex = this.cache.findIndex((i) => i.code.toUpperCase() === cleanCode);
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

    this.cache.unshift(newItem);
    this.saveLocalStorage(this.cache);

    // Sync to Supabase in background
    supabase
      .from('qr_codes')
      .insert(mapToSupabase(newItem))
      .then(({ error }) => {
        if (error) console.warn('Supabase insert warning:', error.message);
      });

    return newItem;
  }

  public update(id: string, data: Partial<QRCodeItem>): QRCodeItem {
    const index = this.cache.findIndex((item) => item.id === id);

    if (index === -1) {
      throw new Error('Código QR no encontrado.');
    }

    if (data.code && data.code.toUpperCase() !== this.cache[index].code.toUpperCase()) {
      const cleanCode = data.code.trim().toUpperCase();
      const codeExists = this.cache.some((i) => i.id !== id && i.code.toUpperCase() === cleanCode);
      if (codeExists) {
        throw new Error(`El código "${cleanCode}" ya está en uso por otro registro.`);
      }
      data.code = cleanCode;
    }

    const updatedItem: QRCodeItem = {
      ...this.cache[index],
      ...data,
      updatedAt: new Date().toISOString(),
    };

    this.cache[index] = updatedItem;
    this.saveLocalStorage(this.cache);

    // Sync to Supabase in background
    supabase
      .from('qr_codes')
      .upsert(mapToSupabase(updatedItem), { onConflict: 'id' })
      .then(({ error }) => {
        if (error) console.warn('Supabase update warning:', error.message);
      });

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
    this.cache = this.cache.filter((item) => item.id !== id);
    this.saveLocalStorage(this.cache);

    // Sync to Supabase in background
    supabase
      .from('qr_codes')
      .delete()
      .eq('id', id)
      .then(({ error }) => {
        if (error) console.warn('Supabase delete warning:', error.message);
      });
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
    const existingCodes = new Set(this.cache.map((i) => i.code.toUpperCase()));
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
      this.cache = [...newItems, ...this.cache];
      this.saveLocalStorage(this.cache);

      // Sync to Supabase in background
      const payload = newItems.map(mapToSupabase);
      supabase
        .from('qr_codes')
        .insert(payload)
        .then(({ error }) => {
          if (error) console.warn('Supabase bulk insert warning:', error.message);
        });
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
    return {
      total: this.cache.length,
      active: this.cache.filter((i) => i.status === 'active').length,
      preparing: this.cache.filter((i) => i.status === 'preparing').length,
      paused: this.cache.filter((i) => i.status === 'paused').length,
      totalClicks: this.cache.reduce((sum, i) => sum + (i.clickCount || 0), 0),
    };
  }

  public exportJSON(): string {
    return JSON.stringify(this.cache, null, 2);
  }

  public importJSON(jsonData: string): { success: boolean; count: number; error?: string } {
    try {
      const parsed = JSON.parse(jsonData);
      if (!Array.isArray(parsed)) {
        return { success: false, count: 0, error: 'El archivo JSON debe contener un arreglo de códigos QR.' };
      }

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

      this.cache = validItems;
      this.saveLocalStorage(validItems);
      this.syncLocalToSupabase();
      return { success: true, count: validItems.length };
    } catch (e: any) {
      return { success: false, count: 0, error: e.message || 'Error al procesar el archivo JSON.' };
    }
  }

  public resetToDefault(): void {
    this.cache = INITIAL_ITEMS;
    this.saveLocalStorage(INITIAL_ITEMS);
    this.syncLocalToSupabase();
  }
}

export const qrStorage = new QRStorageService();
