import { content } from "../content";

export function Logo({ className }: { className?: string }) {
	return (
		<span className={"inline-flex items-center gap-2 " + (className ?? "")}>
			<svg viewBox="0 0 38 38" className="h-9 w-9 shrink-0" aria-hidden>
				<rect
					x="2"
					y="2"
					width="34"
					height="34"
					rx="9"
					fill="var(--color-postit)"
					stroke="var(--color-ink)"
					strokeWidth="2.5"
				/>
				<line
					x1="13"
					y1="5"
					x2="13"
					y2="33"
					stroke="var(--color-accent)"
					strokeWidth="2.5"
					strokeLinecap="round"
				/>
				<g stroke="var(--color-ink)" strokeWidth="2.5" strokeLinecap="round">
					<line x1="18" y1="13" x2="30" y2="13" />
					<line x1="18" y1="20" x2="28" y2="20" />
					<line x1="18" y1="27" x2="30" y2="27" />
				</g>
				<path
					d="M5 20 l3 3 l4 -6"
					fill="none"
					stroke="var(--color-pen)"
					strokeWidth="2.2"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
			</svg>
			<span className="font-[var(--font-marker)] text-2xl font-bold leading-none text-ink">
				{content.brand}
			</span>
		</span>
	);
}
