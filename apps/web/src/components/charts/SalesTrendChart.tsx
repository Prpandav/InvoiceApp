'use client';

import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { formatRupees } from '@invoice/shared';
import { useTheme } from '@/context/ThemeContext';

export interface SalesTrendPoint {
  date: string;
  label: string;
  totalPaise: number;
}

interface SalesTrendChartProps {
  data: SalesTrendPoint[];
}

export function SalesTrendChart({ data }: SalesTrendChartProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const chartData = data.map((d, idx) => ({
    ...d,
    rupees: Number((d.totalPaise / 100).toFixed(2)),
    isLast: idx === data.length - 1,
  }));

  const gridColor = isDark ? '#1e293b' : '#f1f5f9';
  const tickColor = isDark ? '#94a3b8' : '#64748b';
  const defaultBar = isDark ? '#475569' : '#cbd5e1';
  const activeBar = isDark ? '#3b82f6' : '#2563eb';
  const tooltipBg = isDark ? '#0f172a' : '#ffffff';
  const tooltipBorder = isDark ? '#334155' : '#e2e8f0';

  return (
    <div
      className="w-full h-56"
      role="img"
      aria-label="Interactive bar chart of daily sales revenue"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: tickColor, fontSize: 11, fontWeight: 600 }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            width={52}
            tick={{ fill: tickColor, fontSize: 11 }}
            tickFormatter={(v: number) => (v >= 1000 ? `₹${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : `₹${v}`)}
          />
          <Tooltip
            cursor={{ fill: isDark ? 'rgba(59,130,246,0.08)' : 'rgba(37,99,235,0.06)' }}
            contentStyle={{
              backgroundColor: tooltipBg,
              border: `1px solid ${tooltipBorder}`,
              borderRadius: '12px',
              fontSize: '12px',
              boxShadow: '0 8px 24px rgba(15,23,42,0.12)',
            }}
            labelStyle={{ color: isDark ? '#f8fafc' : '#0f172a', fontWeight: 700 }}
            formatter={(_value, _name, item) => {
              const paise = (item?.payload as SalesTrendPoint | undefined)?.totalPaise || 0;
              return [formatRupees(paise), 'Sales'];
            }}
          />
          <Bar dataKey="rupees" radius={[6, 6, 0, 0]} maxBarSize={44}>
            {chartData.map((entry) => (
              <Cell
                key={entry.date}
                fill={entry.totalPaise === 0 ? (isDark ? '#1e293b' : '#e2e8f0') : entry.isLast ? activeBar : defaultBar}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
