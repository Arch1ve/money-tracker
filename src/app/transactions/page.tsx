import { Suspense } from "react";
import TransactionsClient from "./TransactionsClient";

export default function TransactionsPage() {
  return (
    <Suspense fallback={<div className="page"><div className="panel empty-block">Загрузка…</div></div>}>
      <TransactionsClient />
    </Suspense>
  );
}
