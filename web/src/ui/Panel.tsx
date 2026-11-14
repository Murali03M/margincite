import type { ReactNode } from "react";

/** A framed block with a heading. The title also names the region for screen readers. */
export function Panel({ title, children }: { title: string; children: ReactNode }) {
	return (
		<section aria-label={title} className="grid gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
			<h2 className="border-b border-slate-100 pb-3 text-base font-bold text-slate-900">{title}</h2>
			{children}
		</section>
	);
}
