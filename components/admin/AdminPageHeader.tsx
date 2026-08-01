import Link from "next/link";

export default function AdminPageHeader({ eyebrow, title, description, actionHref, actionLabel }: { eyebrow: string; title: string; description: string; actionHref?: string; actionLabel?: string }) {
  return <header className="admin-page-head"><div><p className="studio-kicker">{eyebrow}</p><h1>{title}</h1><p>{description}</p></div>{actionHref && actionLabel && <Link className="studio-button studio-button--primary" href={actionHref}>{actionLabel}</Link>}</header>;
}
