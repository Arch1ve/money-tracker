"use client";

import { useCallback, useEffect, useState } from "react";
import type { ImportBatch } from "@/lib/types";
import { formatDateTime } from "@/lib/format";

export default function UploadPage() {
  const [drag, setDrag] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [imports, setImports] = useState<ImportBatch[]>([]);

  const loadImports = useCallback(async () => {
    const res = await fetch("/api/import");
    const json = await res.json();
    setImports(json.imports ?? []);
  }, []);

  useEffect(() => {
    void loadImports();
  }, [loadImports]);

  const uploadFile = async (file: File) => {
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/import", { method: "POST", body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Не удалось импортировать");
      setMessage(
        `Импорт «${json.result.filename}»: добавлено ${json.result.rowsAdded}, пропущено дублей ${json.result.rowsSkipped} из ${json.result.rowsTotal}`,
      );
      await loadImports();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка импорта");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Импорт CSV</h1>
          <p>
            Выгрузка из Т-Банка: Операции → Выписка → CSV. Можно загружать
            пересекающиеся периоды — дубликаты отфильтруются автоматически.
          </p>
        </div>
      </header>

      {message && <div className="alert">{message}</div>}
      {error && <div className="alert error">{error}</div>}

      <div
        className={`upload-zone panel ${drag ? "drag" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const file = e.dataTransfer.files?.[0];
          if (file) void uploadFile(file);
        }}
      >
        <h2>Перетащите файл сюда</h2>
        <p>или выберите CSV с операциями Т-Банка</p>
        <label className="btn" style={{ display: "inline-block" }}>
          {loading ? "Импортируем…" : "Выбрать файл"}
          <input
            type="file"
            accept=".csv,text/csv"
            hidden
            disabled={loading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void uploadFile(file);
              e.currentTarget.value = "";
            }}
          />
        </label>
      </div>

      <section className="panel" style={{ marginTop: 16 }}>
        <h2>История импортов</h2>
        {imports.length === 0 ? (
          <div className="empty-block">Пока ничего не загружали</div>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Файл</th>
                  <th>Когда</th>
                  <th>Всего</th>
                  <th>Добавлено</th>
                  <th>Дублей</th>
                </tr>
              </thead>
              <tbody>
                {imports.map((item) => (
                  <tr key={item.id}>
                    <td>{item.filename}</td>
                    <td>{formatDateTime(item.importedAt)}</td>
                    <td>{item.rowsTotal}</td>
                    <td>{item.rowsAdded}</td>
                    <td>{item.rowsSkipped}</td>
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
