"use client";

import { useState } from "react";
import { List, RESOURCE_LABELS, ResourceIcon } from "../parts";

type Resource = { id: string; title: string; description: string | null; type: string; url: string; category: string | null };

const lower = (s: string) => s.toLocaleLowerCase("tr");

export function ResourcesBrowser({ resources }: { resources: Resource[] }) {
  const [q, setQ] = useState("");
  const found = resources.filter((r) => lower(`${r.title} ${r.description ?? ""} ${r.category ?? ""}`).includes(lower(q.trim())));
  const byCategory = Map.groupBy(found, (r) => r.category ?? "Genel");

  return (
    <div className="space-y-5">
      <input type="search" aria-label="Kaynak ara" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kaynak ara…" className="field-input max-w-sm" />
      {found.length === 0 && <p className="text-sm text-muted">Bu aramaya uyan kaynak yok.</p>}
      {[...byCategory].map(([category, items]) => (
        <List key={category} title={category} empty="">
          {items.map((r) => (
            <a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-4 py-3 transition-colors hover-surface">
              <ResourceIcon type={r.type} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-primary">{r.title}</span>
                {r.description && <span className="line-clamp-2 text-xs text-muted">{r.description}</span>}
              </span>
              <span className="shrink-0 text-xs text-muted">{RESOURCE_LABELS[r.type]}</span>
            </a>
          ))}
        </List>
      ))}
    </div>
  );
}
