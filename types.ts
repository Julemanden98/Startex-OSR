
export interface RawInventoryRecord {
  EAN: string;
  Description?: string;
  Location: string;
  Owner: string;
  available_qty: number;
  reserved_qty: number;
  snapshot_date: Date;
  filename: string;
}

export interface MovementRecord {
  EAN: string;
  outbound_date: Date;
}

export type ActivityStatus = 'Active' | 'Idle' | 'Inactive' | 'Depleted';

export interface DailySnapshot {
  date: Date;
  available_qty: number;
  delta: number;
  is_outbound: boolean;
  source_file?: string;
}

export interface ProcessedProduct {
  ean: string;
  owner: string;
  description?: string;
  current_stock: number;
  previous_stock: number;
  last_delta: number;
  last_outbound_date: Date;
  days_since_last_outbound: number;
  status: ActivityStatus;
  history: DailySnapshot[]; // Sorted chronological
  locations: string[];
}

export interface ThresholdConfig {
  activeDays: number; // Less than this is Active
  inactiveDays: number; // Greater than or equal to this is Inactive (Between is Idle)
}

export interface DashboardStats {
  totalProducts: number;
  activeCount: number;
  idleCount: number;
  inactiveCount: number;
  depletedCount: number;
  totalStock: number;
}

export interface FilterState {
  search: string;
  status: ActivityStatus | 'All';
}

export interface SharePointConfig {
  clientId: string;
  tenantId: string; // Optional, defaults to 'common'
  siteUrl: string; // e.g. startexdk.sharepoint.com
  sitePath: string; // e.g. /sites/Operations
  driveName: string; // e.g. Delte dokumenter
  folderPath: string; // e.g. OSR stock
}