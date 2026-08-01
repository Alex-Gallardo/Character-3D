import type { ContentStatus } from "@/lib/domain";

const labels: Record<ContentStatus, string> = { draft: "Borrador", published: "Publicado", archived: "Archivado" };
export default function StatusBadge({ status }: { status: ContentStatus }) { return <span className={`status-badge is-${status}`}>{labels[status]}</span>; }
