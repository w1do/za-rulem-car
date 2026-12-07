import {
  Banknote,
  CalendarDays,
  ClipboardList,
  CreditCard,
  Flame,
  MessageSquare,
  MousePointerClick,
  RefreshCw,
} from 'lucide-react';
import { useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { useAdminDashboard } from '@/entities/admin/model/use-admin-dashboard';
import type { AdminDashboardQuery } from '@/shared/api/types/admin';
import { formatDate, formatDateRange, formatMoney, formatNumber } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { Input } from '@/shared/ui/input';
import { MetricCard } from '@/shared/ui/metric-card';
import { Skeleton } from '@/shared/ui/skeleton';

const periodPresets = [
  { label: '7 дней', days: 7 },
  { label: '30 дней', days: 30 },
  { label: '90 дней', days: 90 },
];

const chartDateFormatter = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: 'short' });

function formatChartDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : chartDateFormatter.format(date);
}

function formatCompactMoney(minor: number): string {
  return `${formatNumber(Math.round(minor / 100))} ₽`;
}

function shiftIsoDate(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function AdminDashboardOverview() {
  const [presetDays, setPresetDays] = useState<number | null>(30);
  const [range, setRange] = useState<AdminDashboardQuery | null>(null);
  const query = useAdminDashboard(range ?? {});

  if (query.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 rounded-xl" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-24 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-xl" />
      </div>
    );
  }

  if (query.isError) {
    return (
      <ErrorState
        error={query.error}
        title="Не удалось загрузить статистику"
        onRetry={() => void query.refetch()}
      />
    );
  }

  const { period, requests, responses, subscriptions, partners, series } = query.data;
  const viewFrom = range?.from ?? period.from;
  const viewTo = range?.to ?? period.to;

  const applyPreset = (days: number) => {
    setPresetDays(days);
    setRange({ from: shiftIsoDate(period.to, -(days - 1)), to: period.to });
  };

  const updateFrom = (value: string) => {
    if (!value) {
      return;
    }
    setPresetDays(null);
    setRange({ from: value, to: viewTo });
  };

  const updateTo = (value: string) => {
    if (!value) {
      return;
    }
    setPresetDays(null);
    setRange({ from: viewFrom, to: value });
  };

  return (
    <div className="space-y-5">
      <Card className="flex flex-col gap-3 p-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <label htmlFor="dashboard-from" className="text-xs text-muted-foreground">
              С
            </label>
            <Input
              id="dashboard-from"
              type="date"
              className="w-40"
              value={viewFrom}
              max={viewTo}
              onChange={(event) => updateFrom(event.target.value)}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="dashboard-to" className="text-xs text-muted-foreground">
              По
            </label>
            <Input
              id="dashboard-to"
              type="date"
              className="w-40"
              value={viewTo}
              min={viewFrom}
              onChange={(event) => updateTo(event.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {periodPresets.map((preset) => (
              <Button
                key={preset.days}
                variant={presetDays === preset.days ? 'default' : 'outline'}
                size="sm"
                onClick={() => applyPreset(preset.days)}
              >
                <CalendarDays className="size-3.5" />
                {preset.label}
              </Button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {formatDateRange(period.from, period.to)}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void query.refetch()}
            disabled={query.isFetching}
          >
            <RefreshCw className={query.isFetching ? 'size-4 animate-spin' : 'size-4'} />
            Обновить
          </Button>
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          icon={ClipboardList}
          label="Заявки за период"
          value={formatNumber(requests.total)}
          hint={`Новых: ${formatNumber(requests.new)}`}
        />
        <MetricCard
          icon={MessageSquare}
          tone="primary"
          label="Отклики исполнителей"
          value={formatNumber(responses.total)}
          hint={`Принято: ${formatNumber(responses.accepted)}`}
        />
        <MetricCard
          icon={Flame}
          tone="warning"
          label="Горячие заявки"
          value={formatNumber(requests.hot)}
          hint={`Без отклика дольше порога: ${formatNumber(requests.overdue)}`}
        />
        <MetricCard
          icon={CreditCard}
          tone="success"
          label="Платежи за период"
          value={formatMoney(subscriptions.payments_minor)}
          hint={`Подписок действует: ${formatNumber(subscriptions.active)}`}
        />
        <MetricCard
          icon={Banknote}
          tone="primary"
          label="Новые подписки"
          value={formatNumber(subscriptions.new)}
          hint="Оформлено за выбранный период"
        />
        <MetricCard
          icon={MousePointerClick}
          tone="muted"
          label="Партнёрские переходы"
          value={formatNumber(partners.clicks)}
          hint={`Показов рекламы: ${formatNumber(partners.impressions)}`}
        />
      </div>

      <Card className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-base font-semibold">Динамика за период</p>
            <p className="text-xs text-muted-foreground">
              Заявки, отклики и платежи по дням
            </p>
          </div>
        </div>

        {series.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="Нет данных за период"
            description="Выберите другой диапазон дат или дождитесь новых заявок."
          />
        ) : (
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="4 4" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatChartDate}
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                  axisLine={{ stroke: 'hsl(var(--border))' }}
                  tickLine={false}
                  minTickGap={24}
                />
                <YAxis
                  yAxisId="counts"
                  allowDecimals={false}
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <YAxis
                  yAxisId="money"
                  orientation="right"
                  tickFormatter={formatCompactMoney}
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={64}
                />
                <Tooltip
                  labelFormatter={(value) => formatDate(String(value))}
                  formatter={(value, name) => {
                    const numeric = typeof value === 'string' ? Number(value) : value;
                    return [
                      typeof numeric === 'number' && name === 'Платежи'
                        ? formatMoney(numeric)
                        : typeof numeric === 'number'
                          ? formatNumber(numeric)
                          : String(value),
                      name,
                    ];
                  }}
                  contentStyle={{
                    background: 'hsl(var(--popover))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: 12,
                    color: 'hsl(var(--popover-foreground))',
                    fontSize: 12,
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: 12, color: 'hsl(var(--muted-foreground))' }}
                />
                <Line
                  yAxisId="counts"
                  type="monotone"
                  dataKey="requests"
                  name="Заявки"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
                <Line
                  yAxisId="counts"
                  type="monotone"
                  dataKey="responses"
                  name="Отклики"
                  stroke="hsl(var(--foreground) / 0.6)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
                <Line
                  yAxisId="money"
                  type="monotone"
                  dataKey="payments_minor"
                  name="Платежи"
                  stroke="hsl(var(--success))"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    </div>
  );
}
