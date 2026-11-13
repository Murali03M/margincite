import { CourseMap } from "./CourseMap";
import { ArrowIcon, ControlSymbol, KeySwatch, type KeySymbol } from "./symbols";
import { content } from "../content";

const hero = content.hero;

/** The strip a printed map keeps in its margin: what sheet this is and how to read it. */
function MapMargin() {
	return (
		<div className="border-t-2 border-course bg-sheet xl:absolute xl:inset-x-0 xl:bottom-0">
			<div className="hero-pad flex flex-col gap-x-10 gap-y-3 py-3.5 xl:flex-row xl:items-center">
				<p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
					<span className="label text-course-deep">{hero.sketchCaption}</span>
					<span className="label rounded-[3px] bg-course px-2 py-0.5 text-white">{hero.badge}</span>
					<span className="text-[0.9375rem] text-ink-soft">{hero.mapNote}</span>
				</p>
				<ul aria-label="Map key" className="m-0 flex list-none flex-wrap gap-x-6 gap-y-2 p-0 xl:ml-auto">
					{hero.key.map((entry) => (
						<li key={entry.label} className="flex items-center gap-2 text-[0.9375rem] leading-tight">
							<KeySwatch symbol={entry.symbol as KeySymbol} className="h-[1.15rem] w-auto shrink-0" />
							{entry.label}
						</li>
					))}
				</ul>
			</div>
		</div>
	);
}

export function Hero() {
	return (
		<section id="top" className="hero relative mx-auto max-w-[100rem] overflow-hidden">
			<CourseMap
				viewBox="0 0 1600 900"
				tags
				className="absolute inset-0 hidden h-full w-full xl:block"
			/>

			<div className="hero-copy hero-pad relative z-10 flex flex-col justify-center py-12 xl:h-full xl:pb-28 xl:pt-10">
				<div className="max-w-[34rem] xl:w-[34%] xl:min-w-[27rem]">
					<h1>
						{hero.titleLead} <span className="text-ink">{hero.titleAccent}</span> {hero.titleTail}
					</h1>

					<p className="lead mt-7 max-w-[32rem]">{hero.body}</p>

					<div className="mt-8 flex flex-wrap gap-3">
						<a href={hero.primary.href} className="btn">
							{hero.primary.label}
							<ArrowIcon />
						</a>
						<a href={hero.secondary.href} className="btn btn-line">
							{hero.secondary.label}
						</a>
					</div>

					<p className="mt-7 flex items-center gap-2.5 text-ink-soft">
						<span aria-hidden className="h-2.5 w-2.5 rounded-full bg-course" />
						{hero.status}
					</p>
				</div>
			</div>

			<figure className="m-0 border-t-2 border-course xl:hidden">
				<CourseMap
					viewBox="620 110 980 700"
					labelSize={32}
					className="block aspect-[980/700] w-full"
				/>
			</figure>

			<ol
				aria-label={hero.sketchCaption}
				className="hero-pad m-0 grid list-none gap-3 border-t-2 border-course p-0 py-6 sm:grid-cols-3 xl:hidden"
			>
				{hero.sketchNotes.map((note, i) => (
					<li key={note} className="flex items-center gap-3 font-medium leading-snug">
						<ControlSymbol label={String(i + 1)} className="h-11 w-11 shrink-0 text-course" />
						{note}
					</li>
				))}
			</ol>

			<MapMargin />
		</section>
	);
}
