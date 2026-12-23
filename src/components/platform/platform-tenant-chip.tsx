import { Link } from "@tanstack/react-router";
import { Building2 } from "lucide-react";

import { usePlatform } from "@/lib/platform/use-platform";

export function PlatformTenantChip() {
  const platform = usePlatform();

  if (!platform.ready) return null;

  if (platform.isAdmin) {
    if (platform.tenants.length === 0) {
      return (
        <Link
          to="/admin"
          search={{ seccion: "centros" }}
          className="hidden items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-gold sm:inline-flex"
        >
          <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
          Crear centro
        </Link>
      );
    }
    return (
      <label className="hidden items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground sm:inline-flex">
        <Building2 className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
        <span className="sr-only">Centro activo</span>
        <select
          value={platform.tenant?.id ?? ""}
          onChange={(event) => platform.setTenantId(event.target.value)}
          className="max-w-40 bg-transparent font-mono text-[10px] uppercase tracking-widest text-foreground outline-none"
        >
          {platform.tenants.map((tenant) => (
            <option key={tenant.id} value={tenant.id}>
              {tenant.name}
            </option>
          ))}
        </select>
      </label>
    );
  }

  if (!platform.tenant) {
    return (
      <Link
        to="/account"
        className="hidden items-center gap-1.5 rounded-full border border-gold/30 bg-gold/5 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-gold sm:inline-flex"
      >
        <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
        Sin centro
      </Link>
    );
  }

  return (
    <span className="hidden items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground sm:inline-flex">
      <Building2 className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
      {platform.tenant.name}
      <span className="text-gold/80">· {platform.role === "tutor" ? "Tutor" : "Alumno"}</span>
    </span>
  );
}
