export function Logo() {
	return (
		<span className="inline-flex items-center gap-3">
			<span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 shadow-md shadow-indigo-500/20 ring-1 ring-white/20">
				<svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
					<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z" />
					<path d="M9 7h6" />
					<path d="M9 11h6" />
					<path d="M9 15h4" />
				</svg>
			</span>
			<span className="flex items-center gap-2">
				<span className="text-xl font-bold tracking-tight text-slate-900">
					Margincite
				</span>
				<span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-indigo-600 ring-1 ring-inset ring-indigo-500/20">
					SEO + GEO
				</span>
			</span>
		</span>
	);
}
