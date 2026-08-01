"use client";

import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

type Props = {
  user: User;
  backHref?: string;
  backLabel?: string;
};

function getDisplayName(user: User) {
  return (
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email ||
    "Usuario"
  );
}

export default function AppHeader({ user, backHref, backLabel }: Props) {
  const userName = getDisplayName(user);

  return (
    <header className="app-header">
      <div className="app-header__inner">
        {backHref ? (
          <Link className="app-header__back" href={backHref}>
            <span aria-hidden="true">&lt;</span>
            {backLabel}
          </Link>
        ) : (
          <Link className="app-brand" href="/" aria-label="Ir a la biblioteca">
            <span className="app-brand__mark">3D</span>
            <span>GLB Studio</span>
          </Link>
        )}

        <div className="app-header__account">
          <div className="app-header__user">
            <span className="app-header__avatar">
              {userName.charAt(0).toUpperCase()}
            </span>
            <span className="app-header__user-copy">
              <strong>{userName}</strong>
              <small>{user.email}</small>
            </span>
          </div>
          <button
            className="app-header__logout"
            type="button"
            onClick={() => void supabase.auth.signOut()}
          >
            Salir
          </button>
        </div>
      </div>
    </header>
  );
}
