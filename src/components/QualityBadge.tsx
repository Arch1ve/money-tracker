import clsx from "clsx";
import { QUALITY_LABELS } from "@/lib/format";
import type { Quality } from "@/lib/types";

export function QualityBadge({
  quality,
  compact = false,
}: {
  quality: Quality | null | undefined;
  compact?: boolean;
}) {
  if (!quality) {
    return <span className="badge muted">Без метки</span>;
  }

  return (
    <span className={clsx("badge", `quality-${quality}`, compact && "compact")}>
      {QUALITY_LABELS[quality]}
    </span>
  );
}
