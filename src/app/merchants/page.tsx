"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PeriodSwitcher } from "@/components/PeriodSwitcher";
import { formatDate, formatExpense } from "@/lib/format";
import type { MerchantSpend, Period } from "@/lib/types";

export default function MerchantsPage() {
  const [period, setPeriod] = useState<Period>("month");
  const [search, setSearch] = useState("");
  const [label, setLabel] = useState("");
  const [items, setItems] = useState<MerchantSpend[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams({ period });
    if (search) params.set("search", search);

    fetch(`/api/merchants?${params}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Ошибка");
        if (!cancelled) {
          setItems(json.items ?? []);
          setLabel(json.label ?? "");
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
  }, [period, search]);

  const max = Math.max(...items.map((i) => i.total), 1);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Магазины и организации</h1>
          <p>
            Сколько ушло в конкретный магазин, сервис или человеку за неделю,
            месяц, квартал или год.
          </p>
        </div>
        <PeriodSwitcher value={period} onChange={setPeriod} />
      </header>

      {error && <div className="alert error">{error}</div>}

      <div className="toolbar">
        <input
          className="field"
          placeholder="Найти магазин или получателя…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ flex: 1, minWidth: 240 }}
        />
        <span className="hint">{label}</span>
      </div>

      <section className="panel">
        {loading ? (
          <div className="empty-block">Загрузка…</div>
        ) : items.length === 0 ? (
          <div className="empty-block">Нет расходов за период</div>
        ) : (
          <div className="stack">
            {items.map((item) => (
              <div key={item.merchant} className="row-item">
                <div style={{ width: "100%" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                    <div>
                      <strong>{item.merchant}</strong>
                      <div>
                        <small className="muted">
                          {item.count} операций · в среднем {formatExpense(item.avgAmount)} ·
                          последний {formatDate(item.lastDate)}
                        </small>
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <strong>{formatExpense(item.total)}</strong>
                      <div>
                        <Link
                          className="hint"
                          href={`/transactions?merchant=${encodeURIComponent(item.merchant)}`}
                        >
                          операции →
                        </Link>
                      </div>
                    </div>
                  </div>
                  <div className="bar">
                    <i style={{ width: `${(item.total / max) * 100}%` }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
