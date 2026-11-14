import type { ReactNode } from "react";
import { Button } from "./Button";

/** Shown while a request is running. Say what is loading. */
export function Loading({ label = "Loading…" }: { label?: string }) {
	return (
		<div role="status" className="flex items-center justify-center gap-3 py-12 text-slate-500">
			<svg className="h-5 w-5 animate-spin text-indigo-600" fill="none" viewBox="0 0 24 24" aria-hidden>
				<circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
				<path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
			</svg>
			<span className="text-sm font-medium">{label}</span>
		</div>
	);
}

/** Shown when there is nothing yet. Say what to do next, and offer the action. */
export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
	return (
		<section className="mx-auto grid max-w-lg justify-items-center rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-xs">
			<div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 mb-2">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="h-6 w-6" aria-hidden>
					<path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
				</svg>
			</div>
			<h2 className="text-lg font-bold text-slate-900">{title}</h2>
			{children && <p className="mt-1 text-sm text-slate-500 max-w-sm leading-relaxed">{children}</p>}
			{action && <div className="mt-5">{action}</div>}
		</section>
	);
}

/** Shown when a request failed. The message says what happened; Retry runs it again. */
export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
	return (
		<div role="alert" className="mx-auto grid max-w-lg justify-items-center rounded-2xl border border-rose-200 bg-rose-50/50 p-6 text-center shadow-xs">
			<div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-100 text-rose-600 mb-2">
				<svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5" aria-hidden>
					<path fillRule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM8.28 7.22a.75.75 0 0 0-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 1 0 1.06 1.06L10 11.06l1.72 1.72a.75.75 0 1 0 1.06-1.06L11.06 10l1.72-1.72a.75.75 0 0 0-1.06-1.06L10 8.94 8.28 7.22Z" clipRule="evenodd" />
				</svg>
			</div>
			<p className="notice bg-transparent border-0 p-0 text-rose-800 text-sm font-semibold">{message}</p>
			<div className="mt-4">
				<Button variant="line" onClick={onRetry}>
					Retry
				</Button>
			</div>
		</div>
	);
}
