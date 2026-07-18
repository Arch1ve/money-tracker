"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PeriodSwitcher } from "@/components/PeriodSwitcher";
import { QualityBadge } from "@/components/QualityBadge";
import { QualityPie, TimelineChart } from "@/components/SpendCharts";
import { formatDate, formatExpense } from "@/lib/format";
import type { AnalyticsSummary, Period } from "@/lib/types";

interface AnalyticsResponse {
  overview: {
    transactions: number;
    categories: number;
    rules: number;
    imports: number;
    firstDate: string | null;
    lastDate: string | null;
  };
  analytics: AnalyticsSummary & { from: string; to: string; label: string };
}

export default function DashboardPage() {
  const [period, setPeriod] = useState<Period>("month");
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/analytics?period=${period}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Ошибка загрузки");
        if (!cancelled) {
          setData(json);
          setError(null);
        }
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [period]);

  const analytics = data?.analytics;
  const maxCategory = Math.max(
    ...(analytics?.byCategory.map((c) => c.total) ?? [1]),
    1,
  );
  const badTotal =
    analytics?.byQuality.find((q) => q.quality === "bad")?.total ?? 0;

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Срез расходов</h1>
          <p>
            Смотрите, куда уходят деньги: по качеству трат, категориям и
            магазинам. Импортируйте свежую выгрузку из Т-Банка — история
            дополнится без дублей.
          </p>
        </div>
        <PeriodSwitcher value={period} onChange={setPeriod} />
      </header>

      {error && <div className="alert error">{error}</div>}

      {loading && !data ? (
        <div className="panel empty-block">Загрузка…</div>
      ) : analytics && data ? (
        <>
          {data.overview.transactions === 0 ? (
            <div className="panel" style={{ marginBottom: 16 }}>
              <h2>Начните с импорта</h2>
              <p className="muted">
                Пока нет операций. Загрузите CSV из раздела «Операции» в
                приложении Т-Банка.
              </p>
              <Link className="btn" href="/upload" style={{ display: "inline-block", marginTop: 12 }}>
                Загрузить CSV
              </Link>
            </div>
          ) : null}

          <div className="stats-grid">
            <div className="stat expense">
              <span>Расходы · {analytics.label}</span>
              <strong>{formatExpense(analytics.totalExpense)}</strong>
            </div>
            <div className="stat income">
              <span>Доходы</span>
              <strong>{formatExpense(analytics.totalIncome)}</strong>
            </div>
            <div className="stat bad">
              <span>Плохие траты</span>
              <strong>{formatExpense(badTotal)}</strong>
            </div>
            <div className="stat">
              <span>Операций в базе</span>
              <strong>{data.overview.transactions}</strong>
            </div>
          </div>

          <div className="grid-2">
            <section className="panel">
              <h2>Динамика расходов</h2>
              <TimelineChart data={analytics.timeline} />
            </section>
            <section className="panel">
              <h2>По качеству</h2>
              <QualityPie data={analytics.byQuality} />
            </section>
          </div>

          <div className="grid-2">
            <section className="panel">
              <h2>Категории</h2>
              <div className="stack">
                {analytics.byCategory.length === 0 ? (
                  <div className="empty-block">Нет расходов</div>
                ) : (
                  analytics.byCategory.slice(0, 8).map((cat) => (
                    <div key={`${cat.categoryId}-${cat.name}`} className="row-item">
                      <div>
                        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                          <strong>{cat.name}</strong>
                          <QualityBadge quality={cat.quality} compact />
                        </div>
                        <div className="bar">
                          <i style={{ width: `${(cat.total / maxCategory) * 100}%` }} />
                        </div>
                        <small>{cat.count} операций</small>
                      </div>
                      <strong>{formatExpense(cat.total)}</strong>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="panel">
              <h2>Топ магазинов и получателей</h2>
              <div className="stack">
                {analytics.topMerchants.length === 0 ? (
                  <div className="empty-block">Нет данных</div>
                ) : (
                  analytics.topMerchants.slice(0, 8).map((m) => (
                    <div key={m.merchant} className="row-item">
                      <div>
                        <strong>{m.merchant}</strong>
                        <div>
                          <small>
                            {m.count}× · последний {formatDate(m.lastDate)}
                          </small>
                        </div>
                      </div>
                      <strong>{formatExpense(m.total)}</strong>
                    </div>
                  ))
                )}
              </div>
              <Link href="/merchants" className="btn secondary" style={{ marginTop: 12, display: "inline-block" }}>
                Все магазины
              </Link>
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}
