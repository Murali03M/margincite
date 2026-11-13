import { ArrowRight, NotebookPen } from "lucide-react";
import {
	CornerFrames,
	LinkButton,
	ScribbleArrow,
	StickyTag,
} from "./primitives";
import { SuggestionSketch } from "./SuggestionSketch";
import { content } from "../content";
import { radius } from "../lib/tokens";

const hero = content.hero;

export function Hero() {
	return (
		<section id="top" className="relative px-6 pt-16 pb-20 md:pt-20">
			<div className="mx-auto grid max-w-5xl items-center gap-12 md:grid-cols-2">
				<div className="relative">
					<StickyTag color="postit" className="mb-6">
						<span className="inline-flex items-center gap-1.5">
							<NotebookPen size={18} strokeWidth={2.75} aria-hidden />
							{hero.tag}
						</span>
					</StickyTag>

					<h1 className="text-5xl leading-[1.04] text-ink md:text-6xl">
						{hero.titleLead}{" "}
						<span className="relative inline-block text-accent">
							{hero.titleAccent}
							<svg
								aria-hidden
								viewBox="0 0 220 30"
								preserveAspectRatio="none"
								className="absolute -bottom-2 left-0 h-4 w-full"
								fill="none"
								stroke="var(--color-accent)"
								strokeWidth="6"
								strokeLinecap="round"
							>
								<path d="M6 18 Q 110 4 214 16" />
							</svg>
						</span>{" "}
						{hero.titleTail}
					</h1>

					<p className="mt-7 max-w-md text-lg text-ink/75 md:text-xl">
						{hero.body}
					</p>

					<div className="relative mt-9 flex flex-wrap items-center gap-4">
						<LinkButton href={hero.primary.href} className="text-lg md:text-xl">
							{hero.primary.label}
							<ArrowRight size={22} strokeWidth={2.75} aria-hidden />
						</LinkButton>
						<LinkButton
							href={hero.secondary.href}
							variant="secondary"
							className="text-lg md:text-xl"
						>
							{hero.secondary.label}
						</LinkButton>

						<ScribbleArrow className="absolute -right-6 -top-20 hidden h-20 w-28 -scale-x-100 rotate-6 lg:block" />
						<span
							aria-hidden
							className="absolute -right-12 -top-24 hidden -rotate-6 font-[var(--font-marker)] text-lg text-ink/70 lg:block"
						>
							{hero.arrowNote}
						</span>
					</div>

					<p className="mt-10 inline-flex items-center gap-2.5 text-base text-ink/70 md:text-lg">
						<span
							aria-hidden
							className="h-3 w-3 rounded-full border-2 border-ink bg-accent"
						/>
						{hero.status}
					</p>
				</div>

				<div className="relative">
					<div
						className="relative rotate-2 border-[3px] border-ink bg-card p-5 shadow-[var(--shadow-hard-lg)]"
						style={{ borderRadius: radius.wobblyLg }}
					>
						<CornerFrames />
						<div
							className="overflow-hidden border-2 border-dashed border-ink/40 bg-paper"
							style={{ borderRadius: radius.wobblyMd }}
						>
							<SuggestionSketch className="h-auto w-full" />
						</div>
						<div className="mt-4 flex items-center justify-between px-1">
							<span className="font-[var(--font-marker)] text-lg text-ink">
								{hero.sketchCaption}
							</span>
							<span aria-hidden className="flex items-center gap-1.5">
								<span className="h-2.5 w-2.5 rounded-full bg-accent" />
								<span className="h-2.5 w-2.5 rounded-full bg-postit" />
								<span className="h-2.5 w-2.5 rounded-full bg-pen" />
							</span>
						</div>
					</div>

					<span
						className="absolute -bottom-6 -right-3 -rotate-6 border-2 border-ink bg-pen px-4 py-1.5 text-base text-white shadow-[var(--shadow-hard-sm)] md:text-lg"
						style={{ borderRadius: radius.wobblyMd }}
					>
						{hero.badge}
					</span>
				</div>
			</div>
		</section>
	);
}
