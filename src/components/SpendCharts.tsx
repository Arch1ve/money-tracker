"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatExpense } from "@/lib/format";
import type { AnalyticsSummary } from "@/lib/types";

const QUALITY_COLORS = {
  bad: "#C2410C",
  necessary: "#0F766E",
  normal: "#3B6D8C",
};

export function TimelineChart({ data }: { data: AnalyticsSummary["timeline"] }) {
  if (!data.length) {
    return <div className="empty-block">Нет данных за выбранный период</div>;
  }

  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1B6B63" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#1B6B63" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(20,33,43,0.08)" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fill: "#64748B", fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            minTickGap={28}
          />
          <YAxis
            tick={{ fill: "#64748B", fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={(v) => `${Math.round(Number(v) / 1000)}к`}
          />
          <Tooltip
            contentStyle={{
              background: "#14212B",
              border: "none",
              borderRadius: 12,
              color: "#F8FAFC",
            }}
            formatter={(value) => formatExpense(Number(value ?? 0))}
            labelFormatter={(label) => String(label)}
          />
          <Area
            type="monotone"
            dataKey="expense"
            name="Расходы"
            stroke="#1B6B63"
            fill="url(#expenseFill)"
            strokeWidth={2.5}
            animationDuration={700}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function QualityPie({
  data,
}: {
  data: AnalyticsSummary["byQuality"];
}) {
  if (!data.length) {
    return <div className="empty-block">Нет расходов для разметки</div>;
  }

  const chartData = data.map((item) => ({
    ...item,
    name:
      item.quality === "bad"
        ? "Плохие"
        : item.quality === "necessary"
          ? "Необходимые"
          : "Нормальные",
  }));

  return (
    <div className="chart-wrap pie">
      <ResponsiveContainer width="100%" height={240}>
        <PieChart>
          <Pie
            data={chartData}
            dataKey="total"
            nameKey="name"
            innerRadius={58}
            outerRadius={88}
            paddingAngle={3}
            animationDuration={700}
          >
            {chartData.map((entry) => (
              <Cell
                key={entry.quality}
                fill={QUALITY_COLORS[entry.quality]}
                stroke="transparent"
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              background: "#14212B",
              border: "none",
              borderRadius: 12,
              color: "#F8FAFC",
            }}
            formatter={(value) => formatExpense(Number(value ?? 0))}
          />
        </PieChart>
      </ResponsiveContainer>
      <ul className="legend">
        {chartData.map((item) => (
          <li key={item.quality}>
            <span
              className="dot"
              style={{ background: QUALITY_COLORS[item.quality] }}
            />
            <span>{item.name}</span>
            <strong>{formatExpense(item.total)}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
