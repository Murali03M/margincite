import { Card, SquigglyLine } from "./primitives";
import { content } from "../content";
import { useReveal } from "../lib/reveal";
import { radius } from "../lib/tokens";

const how = content.how;

export function HowItWorks() {
	const { ref, shown } = useReveal<HTMLDivElement>();
	return (
		<section id="how" className="relative px-6 py-20">
			<div ref={ref} className="mx-auto max-w-5xl">
				<div className="mb-16 text-center">
					<h2 className="text-4xl text-ink md:text-5xl">{how.heading}</h2>
				</div>

				<div className="relative">
					<SquigglyLine className="absolute left-[20%] top-9 hidden h-9 w-[26%] md:block" />
					<SquigglyLine className="absolute right-[20%] top-9 hidden h-9 w-[26%] md:block" />

					<ol className="relative grid list-none gap-12 p-0 md:grid-cols-3 md:gap-8">
						{how.steps.map((step, i) => (
							<li
								key={step.title}
								className="relative flex flex-col items-center text-center transition-all duration-500"
								style={{
									opacity: shown ? 1 : 0,
									transform: shown ? "translateY(0)" : "translateY(24px)",
									transitionDelay: `${i * 140}ms`,
								}}
							>
								<span
									aria-hidden
									className="relative z-10 grid h-20 w-20 place-items-center border-[3px] border-ink bg-card font-[var(--font-marker)] text-4xl font-bold shadow-[var(--shadow-hard)]"
									style={{
										borderRadius: radius.blob,
										transform: i % 2 === 0 ? "rotate(-4deg)" : "rotate(4deg)",
									}}
								>
									{i + 1}
								</span>

								<Card
									tilt={i % 2 === 0 ? "rotate-1" : "-rotate-1"}
									hoverJiggle
									className="mt-8 w-full p-7"
									radiusValue={radius.wobblyLg}
								>
									<h3 className="text-2xl text-ink">{step.title}</h3>
									<p className="mt-3 text-lg text-ink/75">{step.body}</p>
								</Card>
							</li>
						))}
					</ol>
				</div>
			</div>
		</section>
	);
}
