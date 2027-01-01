'use client';

import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { formatRupees } from '@invoice/shared';
import { useTheme } from '@/context/ThemeContext';

export interface PaymentChannelSlice {
  label: string;
  amount: number; // paise
  color: string;
}

interface PaymentSplitChartProps {
  data: PaymentChannelSlice[];
}

export function PaymentSplitChart({ data }: PaymentSplitChartProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const nonZero = data.filter((d) => d.amount > 0);
  if (nonZero.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
        No sales recorded in the selected period yet.
      </div>
    );
  }

  return (
    <div className="w-full h-44" role="img" aria-label="Donut chart of payment mode distribution">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={nonZero}
            dataKey="amount"
            nameKey="label"
            cx="50%"
            cy="50%"
            innerRadius={46}
            outerRadius={72}
            paddingAngle={3}
            stroke="none"
          >
            {nonZero.map((entry) => (
              <Cell key={entry.label} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: isDark ? '#0f172a' : '#ffffff',
              border: `1px solid ${isDark ? '#334155' : '#e2e8f0'}`,
              borderRadius: '12px',
              fontSize: '12px',
            }}
            formatter={(value) => [formatRupees(Number(value || 0)), 'Total']}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
