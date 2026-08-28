export type QRStatus = 'active' | 'preparing' | 'paused';

export interface QRCodeItem {
  id: string;
  code: string; // e.g. "H001", "H002", "H003"
  title: string; // e.g. "Holograma Mascota 001"
  targetUrl: string; // Destination URL when active
  status: QRStatus; // 'active' | 'preparing' | 'paused'
  project: string; // e.g. "Hologramas", "Balcones", "Generales"
  notes?: string;
  clickCount: number;
  lastClickedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface QRStats {
  total: number;
  active: number;
  preparing: number;
  paused: number;
  totalClicks: number;
}

export type SortOption = 'code_asc' | 'code_desc' | 'clicks_desc' | 'updated_desc';

export interface QRFilterOptions {
  search: string;
  project: string;
  status: QRStatus | 'all';
  sortBy: SortOption;
}

export interface SystemConfig {
  baseUrl: string; // e.g. "https://midominio.com" or window.location.origin
  adminPasswordHash: string; // sha256 or salt-hashed
  defaultPreparingMessage: string;
}
