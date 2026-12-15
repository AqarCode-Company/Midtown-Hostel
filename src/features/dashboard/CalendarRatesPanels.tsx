import React, { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import { formatEgp } from '../../domain/booking.ts';
import {
  Button,
  Card,
  DatePicker,
  Input,
  Label,
  Select,
  StatusBadge,
  Switch,
  toneForStatus,
  useToast,
} from '../../components/ui/index.ts';
import type { DashboardOverview, DashboardReservation } from './types.ts';

interface Props {
  data: DashboardOverview;
  locale: 'en' | 'ar';
  onRefresh: () => void;
  onSelectReservation: (r: DashboardReservation) => void;
}

export const CalendarPanel: React.FC<Props> = ({ data, locale, onSelectReservation }) => {
  const days = data.occupancy14;
  const isAr = locale === 'ar';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {isAr
            ? 'اضغط على أي حجز في الجدول لإدارة تسجيل الدخول أو تعيين الغرفة.'
            : 'Click any guest block on the grid to inspect, assign a physical room, or check in/out.'}
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-primary inline-block" />
            <span>{isAr ? 'مقيم حاليًا' : 'Checked-in'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-brass/30 border border-brass/60 inline-block" />
            <span>{isAr ? 'مؤكد / محجوز' : 'Confirmed / Held'}</span>
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-x-auto scroll-area">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              <th className="sticky start-0 z-10 bg-card p-3 text-start font-semibold min-w-[140px]">
                {isAr ? 'الغرفة' : 'Room'}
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
                      {isAr ? rt?.nameAr : rt?.nameEn}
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
  locale: 'en' | 'ar';
  onRefresh: () => void;
}> = ({ data, locale, onRefresh }) => {
  const { toast } = useToast();
  const isAr = locale === 'ar';
  const [editing, setEditing] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  // Per-date override / stop-sell state
  const [overrideRoomTypeId, setOverrideRoomTypeId] = useState<string>(
    data.roomTypes[0] ? String(data.roomTypes[0].id) : '',
  );
  const [overrideDate, setOverrideDate] = useState(data.today);
  const [overrideRateEgp, setOverrideRateEgp] = useState('');
  const [overrideAllotment, setOverrideAllotment] = useState('1');
  const [overrideClosed, setOverrideClosed] = useState(false);
  const [savingOverride, setSavingOverride] = useState(false);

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
        toast.success(
          isAr ? `تم حفظ السعر الليلي لـ ${roomName}` : `Saved nightly EGP rate for ${roomName}`,
        );
        onRefresh();
      } else {
        toast.error(isAr ? 'فشل تحديث السعر' : 'Failed to update rate');
      }
    } finally {
      setSavingId(null);
    }
  };

  const saveDateOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    const roomTypeId = Number(overrideRoomTypeId);
    if (!roomTypeId || !overrideDate) return;
    const rateNum = overrideRateEgp.trim() === '' ? null : Math.round(Number(overrideRateEgp) * 100);
    if (rateNum !== null && Number.isNaN(rateNum)) return;
    const allot = Math.max(0, Math.min(8, Number(overrideAllotment) || 0));

    setSavingOverride(true);
    try {
      const res = await authFetch('/api/v1/dashboard/rates', {
        method: 'PUT',
        body: JSON.stringify({
          roomTypeId,
          date: overrideDate,
          nightlyRatePiastres: rateNum,
          allotment: allot,
          closed: overrideClosed,
        }),
      });
      if (res.ok) {
        toast.success(
          isAr
            ? `تم تطبيق التعديل على تاريخ ${overrideDate}`
            : `Date rule saved for ${overrideDate}`,
        );
        onRefresh();
      } else {
        toast.error(isAr ? 'تعذر حفظ تعديل التاريخ' : 'Could not save date override');
      }
    } finally {
      setSavingOverride(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="p-3 text-start">{isAr ? 'نوع الغرفة' : 'Room Type'}</th>
              <th className="p-3 text-start">{isAr ? 'المرجع العام' : 'Public Baseline'}</th>
              <th className="p-3 text-start">{isAr ? 'السعر الحالي (EGP)' : 'Current EGP Rate'}</th>
              <th className="p-3 text-start">{isAr ? 'تحديد السعر الجديد' : 'Set New EGP Rate'}</th>
              <th className="p-3 text-end">{isAr ? 'حفظ' : 'Action'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.roomTypes.map((rt) => (
              <tr key={rt.id}>
                <td className="p-3 font-medium">
                  {isAr ? rt.nameAr : rt.nameEn}
                  <span className="block text-xs text-muted-foreground ltr-digits">
                    {rt.sizeM2} m² · {isAr ? 'تسع' : 'Sleeps'} {rt.sleeps}
                  </span>
                </td>
                <td className="p-3 text-xs text-muted-foreground ltr-digits">
                  {rt.priceFromUsd ? `From $${rt.priceFromUsd} USD` : isAr ? 'غير محدد' : 'Unset (Check availability)'}
                </td>
                <td className="p-3 font-medium ltr-digits">
                  {rt.nightlyRatePiastres
                    ? formatEgp(rt.nightlyRatePiastres)
                    : isAr
                      ? 'غير مُعد بعد'
                      : 'Not configured'}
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
                    onClick={() => saveRate(rt.id, isAr ? rt.nameAr : rt.nameEn)}
                  >
                    {isAr ? 'حفظ السعر' : 'Save Rate'}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Per-Date Override & Stop-Sell Control */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-brass">
          <CalendarDays className="w-4 h-4" aria-hidden="true" />
          <span>{isAr ? 'تعديل سعر يوم محدد أو إغلاق الإتاحة (Stop-Sell)' : 'Per-Date Rate Override & Stop-Sell'}</span>
        </div>
        <form onSubmit={saveDateOverride} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <Label htmlFor="ov-room">{isAr ? 'نوع الغرفة' : 'Room type'}</Label>
            <Select
              id="ov-room"
              ariaLabel="Room type override"
              size="sm"
              value={overrideRoomTypeId}
              onValueChange={setOverrideRoomTypeId}
              options={data.roomTypes.map((rt) => ({
                value: String(rt.id),
                label: isAr ? rt.nameAr : rt.nameEn,
              }))}
            />
          </div>
          <div>
            <Label htmlFor="ov-date">{isAr ? 'التاريخ' : 'Target date'}</Label>
            <DatePicker
              id="ov-date"
              size="sm"
              locale={locale}
              minDate={data.today}
              value={overrideDate}
              onValueChange={setOverrideDate}
            />
          </div>
          <div>
            <Label htmlFor="ov-rate">{isAr ? 'السعر لليوم (EGP)' : 'Override EGP (blank = base)'}</Label>
            <Input
              id="ov-rate"
              type="number"
              min={0}
              placeholder="e.g. 1600"
              value={overrideRateEgp}
              onChange={(e) => setOverrideRateEgp(e.target.value)}
              className="min-h-[40px] text-xs ltr-digits"
            />
          </div>
          <div>
            <Label htmlFor="ov-allot">{isAr ? 'الوحدات المتاحة' : 'Allotment'}</Label>
            <Input
              id="ov-allot"
              type="number"
              min={0}
              max={8}
              value={overrideAllotment}
              onChange={(e) => setOverrideAllotment(e.target.value)}
              className="min-h-[40px] text-xs ltr-digits"
            />
          </div>
          <div className="flex items-center justify-between gap-2 pt-1">
            <Switch
              checked={overrideClosed}
              onCheckedChange={setOverrideClosed}
              label={isAr ? 'إغلاق البيع' : 'Stop-sell'}
            />
            <Button type="submit" size="sm" loading={savingOverride}>
              {isAr ? 'تطبيق' : 'Apply'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export const RoomsBoardPanel: React.FC<{
  data: DashboardOverview;
  locale: 'en' | 'ar';
  onRefresh: () => void;
}> = ({ data, locale, onRefresh }) => {
  const { toast } = useToast();
  const isAr = locale === 'ar';

  const updateStatus = async (roomId: number, roomNumber: string, status: string) => {
    const res = await authFetch(`/api/v1/dashboard/rooms/${roomId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast.success(
        isAr ? `تم تحديث حالة غرفة #${roomNumber}` : `Room #${roomNumber} set to ${status}`,
      );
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
            <p className="text-xs text-muted-foreground">{isAr ? rt?.nameAr : rt?.nameEn}</p>
            <Select
              ariaLabel={`Status for room ${room.number}`}
              size="sm"
              value={room.status}
              onValueChange={(val) => updateStatus(room.id, room.number, val)}
              options={[
                { value: 'CLEAN', label: isAr ? 'نظيفة (CLEAN)' : 'CLEAN' },
                { value: 'DIRTY', label: isAr ? 'تحتاج تنظيف (DIRTY)' : 'DIRTY' },
                { value: 'INSPECT', label: isAr ? 'مراجعة (INSPECT)' : 'INSPECT' },
                { value: 'OOO', label: isAr ? 'خارج الخدمة (OOO)' : 'OUT OF ORDER' },
              ]}
            />
          </div>
        );
      })}
    </div>
  );
};
