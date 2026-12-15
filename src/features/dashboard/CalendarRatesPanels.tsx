import React, { useState } from 'react';
import { authFetch } from '../../lib/firebase.ts';
import { formatEgp } from '../../domain/booking.ts';
import { Button, Input, Select, StatusBadge, toneForStatus, useToast } from '../../components/ui/index.ts';
import type { DashboardOverview, DashboardReservation } from './types.ts';

interface Props {
  data: DashboardOverview;
  locale: 'en' | 'ar';
  onRefresh: () => void;
  onSelectReservation: (r: DashboardReservation) => void;
}

export const CalendarPanel: React.FC<Props> = ({ data, onSelectReservation }) => {
  const days = data.occupancy14;
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card overflow-x-auto scroll-area">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              <th className="sticky start-0 z-10 bg-card p-3 text-start font-semibold min-w-[140px]">
                Room
              </th>
              {days.map((d) => (
                <th key={d.date} className="p-2 text-center font-medium min-w-[72px] ltr-digits">
                  {d.date.slice(5)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.rooms.map((room) => {
              const rt = data.roomTypes.find((t) => t.id === room.roomTypeId);
              return (
                <tr key={room.id} className="hover:bg-muted/20">
                  <td className="sticky start-0 bg-card p-3 font-medium border-e border-border">
                    <span className="ltr-digits font-semibold">#{room.number}</span>
                    <span className="block text-[11px] text-muted-foreground truncate max-w-[120px]">
                      {rt?.nameEn}
                    </span>
                  </td>
                  {days.map((d) => {
                    const booking = data.reservations.find(
                      (r) =>
                        r.status !== 'CANCELLED' &&
                        r.status !== 'NO_SHOW' &&
                        (r.assignedRoomId === room.id ||
                          (!r.assignedRoomId && r.roomTypeId === room.roomTypeId)) &&
                        r.checkIn <= d.date &&
                        r.checkOut > d.date,
                    );
                    return (
                      <td key={d.date} className="p-1 text-center border-e border-border/50">
                        {booking ? (
                          <button
                            type="button"
                            onClick={() => onSelectReservation(booking)}
                            className={`w-full py-1.5 px-1 rounded text-[11px] font-medium truncate cursor-pointer ${
                              booking.status === 'CHECKED_IN'
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-brass/25 text-foreground'
                            }`}
                          >
                            {booking.guestLastName}
                          </button>
                        ) : (
                          <span className="text-muted-foreground/30">·</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const RatesInventoryPanel: React.FC<{
  data: DashboardOverview;
  onRefresh: () => void;
}> = ({ data, onRefresh }) => {
  const { toast } = useToast();
  const [editing, setEditing] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  const saveRate = async (roomTypeId: number, roomName: string) => {
    const raw = editing[roomTypeId];
    const egp = Number(raw);
    if (Number.isNaN(egp) || egp < 0) return;
    setSavingId(roomTypeId);
    try {
      const res = await authFetch('/api/v1/dashboard/rates', {
        method: 'PUT',
        body: JSON.stringify({
          roomTypeId,
          nightlyRatePiastres: Math.round(egp * 100),
        }),
      });
      if (res.ok) {
        toast.success(`Saved nightly EGP rate for ${roomName}`);
        onRefresh();
      } else {
        toast.error('Failed to update rate');
      }
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
          <tr>
            <th className="p-3 text-start">Room Type</th>
            <th className="p-3 text-start">Public Baseline</th>
            <th className="p-3 text-start">Current EGP Nightly Rate</th>
            <th className="p-3 text-start">Set New EGP Rate</th>
            <th className="p-3 text-end">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {data.roomTypes.map((rt) => (
            <tr key={rt.id}>
              <td className="p-3 font-medium">
                {rt.nameEn}
                <span className="block text-xs text-muted-foreground ltr-digits">
                  {rt.sizeM2} m² · Sleeps {rt.sleeps}
                </span>
              </td>
              <td className="p-3 text-xs text-muted-foreground ltr-digits">
                {rt.priceFromUsd ? `From $${rt.priceFromUsd} USD` : 'Unset (Check availability)'}
              </td>
              <td className="p-3 font-medium ltr-digits">
                {rt.nightlyRatePiastres ? formatEgp(rt.nightlyRatePiastres) : 'Not configured'}
              </td>
              <td className="p-3">
                <Input
                  type="number"
                  min={0}
                  placeholder="EGP e.g. 1250"
                  value={
                    editing[rt.id] ??
                    (rt.nightlyRatePiastres ? String(Math.round(rt.nightlyRatePiastres / 100)) : '')
                  }
                  onChange={(e) => setEditing((p) => ({ ...p, [rt.id]: e.target.value }))}
                  className="w-36 min-h-[38px] text-xs ltr-digits"
                />
              </td>
              <td className="p-3 text-end">
                <Button
                  size="sm"
                  loading={savingId === rt.id}
                  onClick={() => saveRate(rt.id, rt.nameEn)}
                >
                  Save Rate
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export const RoomsBoardPanel: React.FC<{
  data: DashboardOverview;
  onRefresh: () => void;
}> = ({ data, onRefresh }) => {
  const { toast } = useToast();

  const updateStatus = async (roomId: number, roomNumber: string, status: string) => {
    const res = await authFetch(`/api/v1/dashboard/rooms/${roomId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast.success(`Room #${roomNumber} set to ${status}`);
      onRefresh();
    } else {
      toast.error(`Could not update Room #${roomNumber}`);
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {data.rooms.map((room) => {
        const rt = data.roomTypes.find((t) => t.id === room.roomTypeId);
        return (
          <div key={room.id} className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-display text-2xl ltr-digits">#{room.number}</span>
              <StatusBadge label={room.status} tone={toneForStatus(room.status)} />
            </div>
            <p className="text-xs text-muted-foreground">{rt?.nameEn}</p>
            <Select
              ariaLabel={`Status for room ${room.number}`}
              size="sm"
              value={room.status}
              onValueChange={(val) => updateStatus(room.id, room.number, val)}
              options={[
                { value: 'CLEAN', label: 'CLEAN' },
                { value: 'DIRTY', label: 'DIRTY' },
                { value: 'INSPECT', label: 'INSPECT' },
                { value: 'OOO', label: 'OUT OF ORDER' },
              ]}
            />
          </div>
        );
      })}
    </div>
  );
};
