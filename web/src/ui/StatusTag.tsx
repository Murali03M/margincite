import type { ReactNode } from "react";

export type Tone = "line" | "course" | "open" | "ink";

const TONE_CLASS: Record<Tone, string> = {
	line: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-600/10",
	course: "tag-course bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20",
	open: "tag-open bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20",
	ink: "tag-ink bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20",
};

const DOT_CLASS: Record<Tone, string> = {
	line: "bg-slate-400",
	course: "bg-emerald-500",
	open: "bg-amber-500",
	ink: "bg-rose-500",
};

/** A small ruled tag in one flat ink. Words carry the meaning; the ink only helps the eye. */
export function StatusTag({ tone = "line", children }: { tone?: Tone; children: ReactNode }) {
	return (
		<span className={`tag inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${TONE_CLASS[tone]}`}>
			<span className={`h-1.5 w-1.5 rounded-full ${DOT_CLASS[tone]}`} aria-hidden />
			{children}
		</span>
	);
}
