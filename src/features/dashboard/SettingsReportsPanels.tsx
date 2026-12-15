import React, { useState } from 'react';
import { MEDIA_SLOTS, OWNER_ONBOARDING_TODOS } from '../../content/canonical.ts';
import { authFetch } from '../../lib/firebase.ts';
import { formatEgp } from '../../domain/booking.ts';
import {
  Button,
  Input,
  Progress,
  StatCard,
  StatusBadge,
  Switch,
  useToast,
} from '../../components/ui/index.ts';
import type { DashboardOverview } from './types.ts';

export const MediaChecklistPanel: React.FC<{ locale: 'en' | 'ar' }> = ({ locale }) => {
  const filledCount = MEDIA_SLOTS.filter((s) => s.src !== null).length;
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card p-5 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">Appendix D Photo Slot Inventory</h2>
            <p className="text-xs text-muted-foreground">
              {filledCount} of {MEDIA_SLOTS.length} groups have provisional generated previews. Upload verified on-site photography after shoot (B-20).
            </p>
          </div>
          <span className="text-sm font-semibold text-brass ltr-digits shrink-0">
            {filledCount} / {MEDIA_SLOTS.length}
          </span>
        </div>
        <Progress value={filledCount} max={MEDIA_SLOTS.length} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {MEDIA_SLOTS.map((slot) => (
          <div key={slot.id} className="rounded-xl border border-border bg-card p-4 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                {locale === 'ar' ? slot.labelAr : slot.labelEn}
              </p>
              <p className="text-xs text-muted-foreground ltr-digits">
                Slot: {slot.id} · Ratio {slot.aspect} · Target {slot.requiredCount} photo(s)
              </p>
            </div>
            <span className="text-xs font-medium text-brass whitespace-nowrap">
              {slot.src ? 'Provisional preview' : 'Awaiting shoot'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ReportsPanel: React.FC<{ data: DashboardOverview; locale?: 'en' | 'ar' }> = ({
  data,
  locale = 'en',
}) => {
  const { toast } = useToast();
  const isAr = locale === 'ar';
  const active = data.reservations.filter((r) => r.status !== 'CANCELLED');
  const totalRevenue = active.reduce((s, r) => s + r.totalMinor, 0);
  const directCount = active.filter((r) => r.source === 'DIRECT').length;
  const avgOccupancy =
    data.occupancy14.reduce((s, d) => s + d.pct, 0) / Math.max(1, data.occupancy14.length);

  const paymentBreakdown = ['PAYMOB', 'CASH_ON_ARRIVAL', 'CARD_AT_PROPERTY'].map((method) => {
    const matching = active.filter((r) => r.paymentMethod === method);
    return {
      method,
      count: matching.length,
      sumMinor: matching.reduce((s, r) => s + r.totalMinor, 0),
    };
  });

  const exportCsv = () => {
    const header = 'Code,Status,Guest,CheckIn,CheckOut,Nights,Source,PaymentMethod,TotalEGP\n';
    const rows = data.reservations
      .map(
        (r) =>
          `${r.code},${r.status},"${r.guestName} ${r.guestLastName}",${r.checkIn},${r.checkOut},${r.nights},${r.source},${r.paymentMethod},${Math.round(r.totalMinor / 100)}`,
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `new-midtown-reservations-${data.today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(isAr ? 'بدأ تحميل ملف CSV' : 'CSV export started');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label={isAr ? 'متوسط الإشغال (١٤ يوم)' : '14-Day Avg Occupancy'}
          value={`${Math.round(avgOccupancy)}%`}
        />
        <StatCard
          label={isAr ? 'إجمالي الإيرادات (EGP)' : 'Confirmed Revenue (EGP)'}
          value={formatEgp(totalRevenue)}
        />
        <StatCard
          label={isAr ? 'نسبة الحجز المباشر' : 'Direct Booking Share'}
          value={`${active.length ? Math.round((directCount / active.length) * 100) : 0}%`}
        />
      </div>

      <div className="rounded-xl border border-border bg-card p-5 space-y-3">
        <h3 className="text-sm font-semibold text-foreground">
          {isAr ? 'تفصيل وسائل الدفع' : 'Payment Channel Mix'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {paymentBreakdown.map((item) => (
            <div key={item.method} className="rounded-lg border border-border p-3 space-y-1">
              <span className="text-xs text-muted-foreground block">{item.method}</span>
              <span className="text-base font-semibold text-foreground ltr-digits block">
                {formatEgp(item.sumMinor)}
              </span>
              <span className="text-[11px] text-brass ltr-digits">
                {item.count} {isAr ? 'حجز' : 'booking(s)'}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={exportCsv}>
          {isAr ? 'تحميل تقرير الحجوزات CSV' : 'Download Reservations CSV'}
        </Button>
      </div>
    </div>
  );
};

export const SettingsConflictsPanel: React.FC<{
  data: DashboardOverview;
  locale: 'en' | 'ar';
  onRefresh: () => void;
}> = ({ data, locale, onRefresh }) => {
  const { toast } = useToast();
  const [drafts, setDrafts] = useState<Record<string, unknown>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const saveSetting = async (key: string, currentVal: unknown, overrideVal?: unknown) => {
    setSavingKey(key);
    try {
      const raw = overrideVal !== undefined ? overrideVal : drafts[key];
      let parsed: unknown = currentVal;
      if (raw !== undefined) {
        if (typeof raw === 'string') {
          try {
            parsed = JSON.parse(raw);
          } catch {
            parsed = raw;
          }
        } else {
          parsed = raw;
        }
      }
      const res = await authFetch('/api/v1/dashboard/settings', {
        method: 'PUT',
        body: JSON.stringify({
          key,
          value: parsed,
          provisional: false,
          reason: 'Owner verified in Operations Console',
        }),
      });
      if (res.ok) {
        toast.success(`Confirmed ${key}`);
        onRefresh();
      } else {
        toast.error(`Failed to update ${key}`);
      }
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Owner Onboarding TODO Checklist */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-3">
        <h2 className="text-base font-semibold text-foreground">
          Owner Pre-Launch Onboarding Checklist (TODO owner)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
          {OWNER_ONBOARDING_TODOS.map((item) => (
            <div key={item.id} className="rounded-lg border border-border/80 p-3 text-muted-foreground">
              · {locale === 'ar' ? item.labelAr : item.labelEn}
            </div>
          ))}
        </div>
      </div>

      {/* B-1..B-25 Conflict Settings */}
      <div className="rounded-xl border border-border bg-card overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="border-b border-border bg-muted/40 text-muted-foreground">
            <tr>
              <th className="p-3 text-start">Setting Key</th>
              <th className="p-3 text-start">Conflict / Source</th>
              <th className="p-3 text-start">Value</th>
              <th className="p-3 text-start">Status</th>
              <th className="p-3 text-end">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.settings.map((s) => {
              const currentDraft = drafts[s.key];
              const isBooleanSetting = typeof s.value === 'boolean' && currentDraft === undefined
                ? true
                : typeof (currentDraft ?? s.value) === 'boolean';
              const displayVal =
                currentDraft !== undefined
                  ? String(currentDraft)
                  : typeof s.value === 'string'
                  ? s.value
                  : JSON.stringify(s.value);

              return (
                <tr key={s.key}>
                  <td className="p-3 font-medium text-foreground ltr-digits">{s.key}</td>
                  <td className="p-3 text-muted-foreground max-w-[260px]">
                    {s.conflictId ? <strong className="text-brass me-1">{s.conflictId}</strong> : null}
                    {s.source}
                  </td>
                  <td className="p-3">
                    {isBooleanSetting ? (
                      <Switch
                        checked={Boolean(currentDraft ?? s.value)}
                        onCheckedChange={(next) => {
                          setDrafts((p) => ({ ...p, [s.key]: next }));
                          saveSetting(s.key, s.value, next);
                        }}
                        label={Boolean(currentDraft ?? s.value) ? 'Enabled' : 'Disabled'}
                      />
                    ) : (
                      <Input
                        value={displayVal}
                        onChange={(e) => setDrafts((p) => ({ ...p, [s.key]: e.target.value }))}
                        className="w-52 min-h-[36px] text-xs"
                      />
                    )}
                  </td>
                  <td className="p-3">
                    <StatusBadge
                      label={s.provisional ? 'Provisional' : 'Confirmed'}
                      tone={s.provisional ? 'brass' : 'success'}
                    />
                  </td>
                  <td className="p-3 text-end">
                    <Button
                      size="sm"
                      loading={savingKey === s.key}
                      onClick={() => saveSetting(s.key, s.value)}
                    >
                      Confirm
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Audit Log */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-3">
        <h3 className="text-sm font-semibold text-foreground">Recent Audit Log</h3>
        <div className="divide-y divide-border text-xs">
          {data.auditLogs.slice(0, 12).map((log) => (
            <div key={log.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-medium text-foreground">{log.action}</span>
                <span className="text-muted-foreground mx-2">·</span>
                <span className="text-muted-foreground">{log.targetType}:{log.targetId}</span>
                {log.reason && <span className="text-muted-foreground"> — {log.reason}</span>}
              </div>
              <span className="text-muted-foreground ltr-digits">
                {log.actorEmail} · {log.createdAt.slice(0, 16)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
