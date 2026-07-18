"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { QualityBadge } from "@/components/QualityBadge";
import { formatDateTime, formatMoney, QUALITY_LABELS } from "@/lib/format";
import type { Category, Quality, Transaction } from "@/lib/types";

export default function TransactionsClient() {
  const searchParams = useSearchParams();
  const merchantFilter = searchParams.get("merchant") ?? "";
  const [items, setItems] = useState<Transaction[]>([]);
  const [total, setTotal] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState(merchantFilter);
  const [quality, setQuality] = useState<"" | Quality | "unset">("");
  const [includeExcluded, setIncludeExcluded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<{
    categoryId: string;
    quality: string;
    customLabel: string;
    excluded: boolean;
  } | null>(null);

  const flatCategories = useMemo(() => {
    const list: Category[] = [];
    for (const cat of categories) {
      list.push(cat);
      for (const child of cat.children ?? []) list.push(child);
    }
    return list;
  }, [categories]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        limit: "150",
        includeExcluded: includeExcluded ? "1" : "0",
      });
      if (search) params.set("search", search);
      if (quality) params.set("quality", quality);
      if (merchantFilter && !search) params.set("merchant", merchantFilter);

      const [txRes, catRes] = await Promise.all([
        fetch(`/api/transactions?${params}`),
        fetch("/api/categories"),
      ]);
      const txJson = await txRes.json();
      const catJson = await catRes.json();
      if (!txRes.ok) throw new Error(txJson.error || "Ошибка загрузки");
      setItems(txJson.items);
      setTotal(txJson.total);
      setCategories(catJson.items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка");
    } finally {
      setLoading(false);
    }
  }, [search, quality, includeExcluded, merchantFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const startEdit = (tx: Transaction) => {
    setEditingId(tx.id);
    setDraft({
      categoryId: tx.categoryId?.toString() ?? "",
      quality: tx.quality ?? tx.categoryQuality ?? "",
      customLabel: tx.customLabel ?? "",
      excluded: tx.excluded,
    });
  };

  const saveEdit = async () => {
    if (!editingId || !draft) return;
    const res = await fetch("/api/transactions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editingId,
        categoryId: draft.categoryId ? Number(draft.categoryId) : null,
        quality: draft.quality || null,
        customLabel: draft.customLabel.trim() || null,
        excluded: draft.excluded,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Не удалось сохранить");
      return;
    }
    setEditingId(null);
    setDraft(null);
    await load();
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Операции</h1>
          <p>
            История всех загруженных транзакций. Меняйте категорию, метку
            качества и название — для повторяющихся переводов лучше создать
            правило.
          </p>
        </div>
      </header>

      {error && <div className="alert error">{error}</div>}

      <div className="toolbar">
        <input
          className="field"
          placeholder="Поиск по описанию, магазину, метке…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ flex: 1, minWidth: 220 }}
        />
        <select
          className="select"
          value={quality}
          onChange={(e) => setQuality(e.target.value as typeof quality)}
        >
          <option value="">Все метки</option>
          <option value="bad">{QUALITY_LABELS.bad}</option>
          <option value="necessary">{QUALITY_LABELS.necessary}</option>
          <option value="normal">{QUALITY_LABELS.normal}</option>
          <option value="unset">Без метки</option>
        </select>
        <label className="hint" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input
            type="checkbox"
            checked={includeExcluded}
            onChange={(e) => setIncludeExcluded(e.target.checked)}
          />
          Показать исключённые
        </label>
      </div>

      <section className="panel">
        <div className="hint" style={{ marginBottom: 10 }}>
          Найдено: {total}
        </div>
        {loading ? (
          <div className="empty-block">Загрузка…</div>
        ) : items.length === 0 ? (
          <div className="empty-block">Операций нет — сначала загрузите CSV</div>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Описание</th>
                  <th>Категория</th>
                  <th>Метка</th>
                  <th>Сумма</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((tx) => {
                  const editing = editingId === tx.id;
                  return (
                    <tr key={tx.id}>
                      <td>{formatDateTime(tx.operationDate)}</td>
                      <td>
                        {editing && draft ? (
                          <input
                            className="field"
                            value={draft.customLabel}
                            placeholder={tx.description}
                            onChange={(e) =>
                              setDraft({ ...draft, customLabel: e.target.value })
                            }
                          />
                        ) : (
                          <>
                            <strong>{tx.customLabel || tx.description}</strong>
                            {tx.customLabel ? (
                              <div>
                                <small className="muted">{tx.description}</small>
                              </div>
                            ) : null}
                            {tx.excluded ? (
                              <div>
                                <small className="muted">исключено из аналитики</small>
                              </div>
                            ) : null}
                          </>
                        )}
                      </td>
                      <td>
                        {editing && draft ? (
                          <select
                            className="select"
                            value={draft.categoryId}
                            onChange={(e) =>
                              setDraft({ ...draft, categoryId: e.target.value })
                            }
                          >
                            <option value="">Без категории</option>
                            {flatCategories.map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.parentId ? `↳ ${cat.name}` : cat.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          tx.categoryName || tx.bankCategory || "—"
                        )}
                      </td>
                      <td>
                        {editing && draft ? (
                          <select
                            className="select"
                            value={draft.quality}
                            onChange={(e) =>
                              setDraft({ ...draft, quality: e.target.value })
                            }
                          >
                            <option value="">Как у категории</option>
                            <option value="bad">{QUALITY_LABELS.bad}</option>
                            <option value="necessary">{QUALITY_LABELS.necessary}</option>
                            <option value="normal">{QUALITY_LABELS.normal}</option>
                          </select>
                        ) : (
                          <QualityBadge quality={tx.quality ?? tx.categoryQuality} />
                        )}
                      </td>
                      <td className={tx.amount < 0 ? "amount-neg" : "amount-pos"}>
                        {formatMoney(tx.amount, tx.currency)}
                      </td>
                      <td>
                        {editing && draft ? (
                          <div className="inline-actions">
                            <label className="hint" style={{ display: "flex", gap: 6, alignItems: "center" }}>
                              <input
                                type="checkbox"
                                checked={draft.excluded}
                                onChange={(e) =>
                                  setDraft({ ...draft, excluded: e.target.checked })
                                }
                              />
                              Искл.
                            </label>
                            <button className="btn" type="button" onClick={() => void saveEdit()}>
                              Сохранить
                            </button>
                            <button
                              className="btn ghost"
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setDraft(null);
                              }}
                            >
                              Отмена
                            </button>
                          </div>
                        ) : (
                          <button className="btn secondary" type="button" onClick={() => startEdit(tx)}>
                            Изменить
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
