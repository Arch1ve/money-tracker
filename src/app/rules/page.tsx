"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { QualityBadge } from "@/components/QualityBadge";
import { QUALITY_LABELS } from "@/lib/format";
import type { Category, Quality, Rule } from "@/lib/types";

const EMPTY_FORM = {
  name: "",
  matchField: "description" as Rule["matchField"],
  matchType: "contains" as Rule["matchType"],
  matchValue: "",
  categoryId: "",
  quality: "" as "" | Quality,
  customLabel: "",
  exclude: false,
  priority: "100",
  applyToExisting: true,
};

export default function RulesPage() {
  const [items, setItems] = useState<Rule[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const flatCategories = useMemo(() => {
    const list: Category[] = [];
    for (const cat of categories) {
      list.push(cat);
      for (const child of cat.children ?? []) list.push(child);
    }
    return list;
  }, [categories]);

  const load = useCallback(async () => {
    const [rulesRes, catsRes] = await Promise.all([
      fetch("/api/rules"),
      fetch("/api/categories"),
    ]);
    const rulesJson = await rulesRes.json();
    const catsJson = await catsRes.json();
    if (!rulesRes.ok) {
      setError(rulesJson.error || "Ошибка загрузки");
      return;
    }
    setItems(rulesJson.items ?? []);
    setCategories(catsJson.items ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async () => {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          matchField: form.matchField,
          matchType: form.matchType,
          matchValue: form.matchValue,
          categoryId: form.categoryId ? Number(form.categoryId) : null,
          quality: form.quality || null,
          customLabel: form.customLabel.trim() || null,
          exclude: form.exclude,
          priority: Number(form.priority || 100),
          applyToExisting: form.applyToExisting,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Не удалось создать правило");
      setMessage(
        `Правило создано${typeof json.applied === "number" ? `, применено к ${json.applied} операциям` : ""}`,
      );
      setForm(EMPTY_FORM);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка");
    } finally {
      setSaving(false);
    }
  };

  const toggleEnabled = async (rule: Rule) => {
    const res = await fetch("/api/rules", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: rule.id, enabled: !rule.enabled }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Не удалось обновить");
      return;
    }
    await load();
  };

  const reapply = async (rule: Rule) => {
    const res = await fetch("/api/rules", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: rule.id, applyToExisting: true }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Не удалось применить");
      return;
    }
    setMessage(`Правило «${rule.name}» применено к ${json.applied} операциям`);
    await load();
  };

  const remove = async (id: number) => {
    if (!confirm("Удалить правило?")) return;
    const res = await fetch(`/api/rules?id=${id}`, { method: "DELETE" });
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
          <h1>Правила авторазметки</h1>
          <p>
            Например: перевод «Марина Г.» → категория «Жильё», метка «Аренда»,
            качество «Необходимые». Новые импорты и прошлые операции подхватят
            правило автоматически.
          </p>
        </div>
      </header>

      {message && <div className="alert">{message}</div>}
      {error && <div className="alert error">{error}</div>}

      <section className="panel" style={{ marginBottom: 16 }}>
        <h2>Новое правило</h2>
        <div className="form-grid">
          <label className="label">
            Название правила
            <input
              className="field"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Аренда квартиры"
            />
          </label>
          <label className="label">
            Метка на операции
            <input
              className="field"
              value={form.customLabel}
              onChange={(e) => setForm({ ...form, customLabel: e.target.value })}
              placeholder="Аренда"
            />
          </label>
          <label className="label">
            Поле
            <select
              className="select"
              value={form.matchField}
              onChange={(e) =>
                setForm({ ...form, matchField: e.target.value as Rule["matchField"] })
              }
            >
              <option value="description">Описание</option>
              <option value="merchant">Магазин/получатель</option>
              <option value="bank_category">Категория банка</option>
            </select>
          </label>
          <label className="label">
            Тип совпадения
            <select
              className="select"
              value={form.matchType}
              onChange={(e) =>
                setForm({ ...form, matchType: e.target.value as Rule["matchType"] })
              }
            >
              <option value="contains">Содержит</option>
              <option value="exact">Точное</option>
              <option value="starts_with">Начинается с</option>
            </select>
          </label>
          <label className="label full">
            Значение для поиска
            <input
              className="field"
              value={form.matchValue}
              onChange={(e) => setForm({ ...form, matchValue: e.target.value })}
              placeholder="Марина Г."
            />
          </label>
          <label className="label">
            Категория
            <select
              className="select"
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            >
              <option value="">Не менять</option>
              {flatCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.parentId ? `↳ ${cat.name}` : cat.name}
                </option>
              ))}
            </select>
          </label>
          <label className="label">
            Качество
            <select
              className="select"
              value={form.quality}
              onChange={(e) =>
                setForm({ ...form, quality: e.target.value as "" | Quality })
              }
            >
              <option value="">Не менять</option>
              {(Object.keys(QUALITY_LABELS) as Quality[]).map((q) => (
                <option key={q} value={q}>
                  {QUALITY_LABELS[q]}
                </option>
              ))}
            </select>
          </label>
          <label className="label">
            Приоритет
            <input
              className="field"
              type="number"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            />
          </label>
          <label className="label" style={{ justifyContent: "flex-end" }}>
            <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="checkbox"
                checked={form.exclude}
                onChange={(e) => setForm({ ...form, exclude: e.target.checked })}
              />
              Исключать из аналитики
            </span>
            <span style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 10 }}>
              <input
                type="checkbox"
                checked={form.applyToExisting}
                onChange={(e) =>
                  setForm({ ...form, applyToExisting: e.target.checked })
                }
              />
              Применить к уже загруженным
            </span>
          </label>
        </div>
        <button
          className="btn"
          type="button"
          style={{ marginTop: 14 }}
          disabled={saving || !form.name.trim() || !form.matchValue.trim()}
          onClick={() => void create()}
        >
          Создать правило
        </button>
      </section>

      <section className="panel">
        <h2>Список правил</h2>
        {items.length === 0 ? (
          <div className="empty-block">
            Правил пока нет. Создайте первое — например для аренды или психолога.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Правило</th>
                  <th>Условие</th>
                  <th>Результат</th>
                  <th>Приоритет</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((rule) => (
                  <tr key={rule.id} style={{ opacity: rule.enabled ? 1 : 0.55 }}>
                    <td>
                      <strong>{rule.name}</strong>
                      {!rule.enabled && (
                        <div>
                          <small className="muted">выключено</small>
                        </div>
                      )}
                    </td>
                    <td>
                      {rule.matchField} {rule.matchType} «{rule.matchValue}»
                    </td>
                    <td>
                      <div className="stack" style={{ gap: 6 }}>
                        {rule.customLabel && <span>{rule.customLabel}</span>}
                        {rule.categoryName && <span>{rule.categoryName}</span>}
                        {rule.quality && <QualityBadge quality={rule.quality} />}
                        {rule.exclude && <span className="hint">исключать</span>}
                      </div>
                    </td>
                    <td>{rule.priority}</td>
                    <td>
                      <div className="inline-actions">
                        <button
                          className="btn secondary"
                          type="button"
                          onClick={() => void toggleEnabled(rule)}
                        >
                          {rule.enabled ? "Выкл" : "Вкл"}
                        </button>
                        <button
                          className="btn ghost"
                          type="button"
                          onClick={() => void reapply(rule)}
                        >
                          Применить
                        </button>
                        <button
                          className="btn danger"
                          type="button"
                          onClick={() => void remove(rule.id)}
                        >
                          Удалить
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
