export interface DashboardRoomType {
  id: number;
  slug: string;
  nameEn: string;
  nameAr: string;
  sizeM2: number;
  sleeps: number;
  nightlyRatePiastres: number | null;
  priceFromUsd: number | null;
  allotment: number;
}

export interface DashboardRoom {
  id: number;
  number: string;
  floor: number;
  roomTypeId: number;
  status: string;
}

export interface DashboardReservation {
  id: number;
  code: string;
  status: string;
  roomTypeId: number;
  assignedRoomId: number | null;
  checkIn: string;
  checkOut: string;
  nights: number;
  adults: number;
  children: number;
  guestName: string;
  guestLastName: string;
  guestPhone: string;
  guestCountry: string;
  totalMinor: number;
  paymentMethod: string;
  paymentStatus: string;
  source: string;
  notes: string;
  cancellationFeeMinor: number;
}

export interface DashboardRequest {
  id: number;
  reservationCode: string;
  guestName: string;
  roomNumber: string;
  type: string;
  status: string;
  details: string;
  slaMinutes: number;
}

export interface DashboardMaintenance {
  id: number;
  roomNumber: string;
  category: string;
  severity: string;
  title: string;
  status: string;
}

export interface DashboardSetting {
  key: string;
  value: unknown;
  provisional: boolean;
  conflictId: string | null;
  source: string;
  updatedBy: string;
}

export interface DashboardAudit {
  id: number;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  reason: string;
  createdAt: string;
}

export interface DashboardContact {
  id: number;
  name: string;
  phone: string;
  topic: string;
  message: string;
  createdAt: string;
}

export interface DashboardOverview {
  staffUser: { email: string; name: string; role: string };
  today: string;
  kpis: {
    arrivalsToday: number;
    departuresToday: number;
    inHouse: number;
    unassigned: number;
    openRequests: number;
    openMaintenance: number;
  };
  occupancy14: Array<{ date: string; occupied: number; capacity: number; pct: number }>;
  roomTypes: DashboardRoomType[];
  rooms: DashboardRoom[];
  reservations: DashboardReservation[];
  requests: DashboardRequest[];
  maintenance: DashboardMaintenance[];
  settings: DashboardSetting[];
  auditLogs: DashboardAudit[];
  contacts?: DashboardContact[];
}
