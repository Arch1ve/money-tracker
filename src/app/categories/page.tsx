"use client";

import { useCallback, useEffect, useState } from "react";
import { QualityBadge } from "@/components/QualityBadge";
import { QUALITY_HINTS, QUALITY_LABELS } from "@/lib/format";
import type { Category, Quality } from "@/lib/types";

export default function CategoriesPage() {
  const [items, setItems] = useState<Category[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [quality, setQuality] = useState<Quality>("normal");
  const [parentId, setParentId] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/categories");
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Ошибка загрузки");
      return;
    }
    setItems(json.items ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async () => {
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          quality,
          parentId: parentId ? Number(parentId) : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Не удалось создать");
      setName("");
      setParentId("");
      setQuality("normal");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка");
    } finally {
      setSaving(false);
    }
  };

  const updateQuality = async (id: number, next: Quality) => {
    const res = await fetch("/api/categories", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, quality: next }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Не удалось обновить");
      return;
    }
    await load();
  };

  const remove = async (id: number) => {
    if (!confirm("Удалить категорию?")) return;
    const res = await fetch(`/api/categories?id=${id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Не удалось удалить");
      return;
    }
    await load();
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Категории</h1>
          <p>
            Создавайте свои категории и подкатегории, помечайте их как плохие,
            необходимые или нормальные — это основа для анализа «куда уходят
            деньги».
          </p>
        </div>
      </header>

      {error && <div className="alert error">{error}</div>}

      <section className="panel" style={{ marginBottom: 16 }}>
        <h2>Новая категория</h2>
        <div className="form-grid">
          <label className="label">
            Название
            <input
              className="field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например, Аренда"
            />
          </label>
          <label className="label">
            Качество
            <select
              className="select"
              value={quality}
              onChange={(e) => setQuality(e.target.value as Quality)}
            >
              {(Object.keys(QUALITY_LABELS) as Quality[]).map((q) => (
                <option key={q} value={q}>
                  {QUALITY_LABELS[q]} — {QUALITY_HINTS[q]}
                </option>
              ))}
            </select>
          </label>
          <label className="label full">
            Родительская категория (для подкатегории)
            <select
              className="select"
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
            >
              <option value="">Без родителя</option>
              {items.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button
          className="btn"
          type="button"
          style={{ marginTop: 14 }}
          disabled={saving || !name.trim()}
          onClick={() => void create()}
        >
          Создать
        </button>
      </section>

      <section className="panel">
        <h2>Дерево категорий</h2>
        <div className="category-tree">
          {items.map((cat) => (
            <div key={cat.id} className="category-card">
              <div className="meta">
                <div>
                  <strong>{cat.name}</strong>
                  <div className="hint">
                    {cat.transactionCount ?? 0} операций
                    {cat.isSystem ? " · из банка" : ""}
                  </div>
                </div>
                <div className="inline-actions">
                  <QualityBadge quality={cat.quality} />
                  <select
                    className="select"
                    value={cat.quality}
                    onChange={(e) =>
                      void updateQuality(cat.id, e.target.value as Quality)
                    }
                  >
                    {(Object.keys(QUALITY_LABELS) as Quality[]).map((q) => (
                      <option key={q} value={q}>
                        {QUALITY_LABELS[q]}
                      </option>
                    ))}
                  </select>
                  {!cat.isSystem && (
                    <button className="btn danger" type="button" onClick={() => void remove(cat.id)}>
                      Удалить
                    </button>
                  )}
                </div>
              </div>

              {(cat.children?.length ?? 0) > 0 && (
                <div className="subcats">
                  {cat.children!.map((child) => (
                    <div key={child.id} className="meta">
                      <div>
                        <strong>{child.name}</strong>
                        <div className="hint">{child.transactionCount ?? 0} операций</div>
                      </div>
                      <div className="inline-actions">
                        <QualityBadge quality={child.quality} />
                        <select
                          className="select"
                          value={child.quality}
                          onChange={(e) =>
                            void updateQuality(child.id, e.target.value as Quality)
                          }
                        >
                          {(Object.keys(QUALITY_LABELS) as Quality[]).map((q) => (
                            <option key={q} value={q}>
                              {QUALITY_LABELS[q]}
                            </option>
                          ))}
                        </select>
                        <button
                          className="btn danger"
                          type="button"
                          onClick={() => void remove(child.id)}
                        >
                          Удалить
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
