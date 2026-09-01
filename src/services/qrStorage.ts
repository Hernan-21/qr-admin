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
  let designObj = undefined;
  if (row.design) {
    try {
      designObj = typeof row.design === 'string' ? JSON.parse(row.design) : row.design;
    } catch (e) {
      console.warn('Error parsing row.design:', e);
    }
  }
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    targetUrl: row.target_url || '',
    status: (row.status as QRStatus) || 'preparing',
    project: row.project || 'Hologramas',
    notes: row.notes || '',
    clickCount: row.click_count || 0,
    lastClickedAt: row.last_clicked_at,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
    design: designObj,
  };
}

function mapToSupabase(item: QRCodeItem): any {
  const payload: any = {
    id: item.id,
    code: item.code.toUpperCase(),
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
  if (item.design) {
    payload.design = item.design;
  }
  return payload;
}

class QRStorageService {
  private cache: QRCodeItem[] = [];
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.init();
  }

  private init() {
    this.cache = [...this.getLocalStorage()];
    this.fetchFromSupabase();
    this.subscribeRealtime();
  }

  public subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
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

  private subscribeRealtime() {
    try {
      supabase
        .channel('public:qr_codes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'qr_codes' }, (payload) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            const newItem = mapFromSupabase(payload.new);
            const nextCache = [...this.cache];
            const index = nextCache.findIndex((i) => i.id === newItem.id);
            if (index !== -1) {
              nextCache[index] = newItem;
            } else {
              nextCache.unshift(newItem);
            }
            this.cache = nextCache;
            this.saveLocalStorage(this.cache);
            this.notify();
          } else if (payload.eventType === 'DELETE') {
            const oldId = payload.old?.id;
            if (oldId) {
              this.cache = this.cache.filter((i) => i.id !== oldId);
              this.saveLocalStorage(this.cache);
              this.notify();
            }
          }
        })
        .subscribe();
    } catch (err) {
      console.warn('Realtime subscription no disponible:', err);
    }
  }

  public async fetchFromSupabase(): Promise<QRCodeItem[]> {
    try {
      const { data, error } = await supabase
        .from('qr_codes')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('Supabase fetch notice:', error.message);
        return [...this.cache];
      }

      if (data && data.length > 0) {
        this.cache = data.map(mapFromSupabase);
        this.saveLocalStorage(this.cache);
        this.notify();
      } else if (this.cache.length > 0) {
        await this.syncLocalToSupabase();
      }
    } catch (err) {
      console.warn('No se pudo conectar a Supabase, usando datos locales:', err);
    }

    return [...this.cache];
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
    return [...this.cache];
  }

  public getByCode(code: string): QRCodeItem | null {
    if (!code) return null;
    const cleanCode = code.trim().toUpperCase();
    return this.cache.find((item) => item.code.toUpperCase() === cleanCode) || null;
  }

  public async getByCodeAsync(code: string): Promise<QRCodeItem | null> {
    if (!code) return null;
    const cleanCode = code.trim().toUpperCase();

    try {
      // Usar eq con índice btree exacto para máxima velocidad (< 5ms)
      const { data, error } = await supabase
        .from('qr_codes')
        .select('*')
        .eq('code', cleanCode)
        .maybeSingle();

      if (!error && data) {
        const item = mapFromSupabase(data);
        const nextCache = [...this.cache];
        const index = nextCache.findIndex((i) => i.id === item.id);
        if (index !== -1) {
          nextCache[index] = item;
        } else {
          nextCache.unshift(item);
        }
        this.cache = nextCache;
        this.saveLocalStorage(this.cache);
        return item;
      }
    } catch (err) {
      console.warn('Error al obtener código desde Supabase, usando respaldo cache:', err);
    }

    return this.getByCode(cleanCode);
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

  public async create(data: Omit<QRCodeItem, 'id' | 'createdAt' | 'updatedAt' | 'clickCount'>): Promise<QRCodeItem> {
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

    this.cache = [newItem, ...this.cache];
    this.saveLocalStorage(this.cache);
    this.notify();

    // Guardar inmediatamente en Supabase (Awaited)
    try {
      const { error } = await supabase
        .from('qr_codes')
        .insert(mapToSupabase(newItem));

      if (error) {
        console.warn('Supabase insert warning:', error.message);
      }
    } catch (e) {
      console.warn('Error al insertar en Supabase:', e);
    }

    return newItem;
  }

  public async update(id: string, data: Partial<QRCodeItem>): Promise<QRCodeItem> {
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

    const nextCache = [...this.cache];
    nextCache[index] = updatedItem;
    this.cache = nextCache;

    this.saveLocalStorage(this.cache);
    this.notify();

    // Guardar inmediatamente en Supabase (Awaited)
    try {
      const { error } = await supabase
        .from('qr_codes')
        .upsert(mapToSupabase(updatedItem), { onConflict: 'id' });

      if (error) {
        console.warn('Supabase update warning:', error.message);
      }
    } catch (e) {
      console.warn('Error al actualizar en Supabase:', e);
    }

    return updatedItem;
  }

  public async updateTargetUrl(code: string, newUrl: string, status?: QRStatus): Promise<QRCodeItem> {
    const item = this.getByCode(code);
    if (!item) {
      throw new Error(`El código "${code}" no existe.`);
    }

    const nextStatus = status || (newUrl.trim() ? 'active' : 'preparing');
    return await this.update(item.id, {
      targetUrl: newUrl.trim(),
      status: nextStatus,
    });
  }

  public async delete(id: string): Promise<void> {
    this.cache = this.cache.filter((item) => item.id !== id);
    this.saveLocalStorage(this.cache);
    this.notify();

    try {
      const { error } = await supabase
        .from('qr_codes')
        .delete()
        .eq('id', id);

      if (error) console.warn('Supabase delete warning:', error.message);
    } catch (e) {
      console.warn('Error al eliminar en Supabase:', e);
    }
  }

  public async bulkCreate(params: {
    prefix: string;
    startNum: number;
    endNum: number;
    padding: number;
    project: string;
    targetUrl?: string;
    status: QRStatus;
  }): Promise<{ createdCount: number; skippedCodes: string[] }> {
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
      this.notify();

      try {
        const payload = newItems.map(mapToSupabase);
        await supabase.from('qr_codes').insert(payload);
      } catch (e) {
        console.warn('Supabase bulk insert warning:', e);
      }
    }

    return { createdCount, skippedCodes };
  }

  public async recordClick(code: string): Promise<void> {
    try {
      const item = this.getByCode(code);
      if (item) {
        const newCount = (item.clickCount || 0) + 1;
        const nowStr = new Date().toISOString();
        
        const nextCache = [...this.cache];
        const idx = nextCache.findIndex((i) => i.id === item.id);
        if (idx !== -1) {
          nextCache[idx] = {
            ...nextCache[idx],
            clickCount: newCount,
            lastClickedAt: nowStr
          };
          this.cache = nextCache;
          this.saveLocalStorage(this.cache);
        }

        await supabase
          .from('qr_codes')
          .update({ click_count: newCount, last_clicked_at: nowStr })
          .eq('id', item.id);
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

  public async importJSON(jsonData: string): Promise<{ success: boolean; count: number; error?: string }> {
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
        design: item.design || undefined,
      }));

      this.cache = validItems;
      this.saveLocalStorage(validItems);
      this.notify();
      await this.syncLocalToSupabase();
      return { success: true, count: validItems.length };
    } catch (e: any) {
      return { success: false, count: 0, error: e.message || 'Error al procesar el archivo JSON.' };
    }
  }

  public async resetToDefault(): Promise<void> {
    this.cache = INITIAL_ITEMS;
    this.saveLocalStorage(INITIAL_ITEMS);
    this.notify();
    await this.syncLocalToSupabase();
  }
}

export const qrStorage = new QRStorageService();
