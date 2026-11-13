import { Clock } from "lucide-react";
import { Card, StickyTag, Tape } from "./primitives";
import { content } from "../content";
import { useReveal } from "../lib/reveal";
import { radius } from "../lib/tokens";

const product = content.product;

export function ProductDetail() {
	const { ref, shown } = useReveal<HTMLDivElement>();
	return (
		<section id="product" className="px-6 py-20">
			<div
				ref={ref}
				className="mx-auto grid max-w-5xl items-center gap-12 md:grid-cols-2"
			>
				<div
					className="transition-all duration-500"
					style={{
						opacity: shown ? 1 : 0,
						transform: shown ? "translateX(0)" : "translateX(-24px)",
					}}
				>
					<h2 className="text-4xl text-ink md:text-5xl">{product.heading}</h2>
					<p className="mt-6 text-lg text-ink/80 md:text-xl">{product.intro}</p>
					<p
						className="mt-6 border-l-4 border-accent pl-4 text-lg text-ink md:text-xl"
					>
						{product.honesty}
					</p>

					<h3 className="mt-10 inline-flex items-center gap-2 text-2xl text-ink">
						<Clock size={22} strokeWidth={2.75} aria-hidden />
						{product.coming.heading}
					</h3>
					<ul
						aria-label={product.coming.heading}
						className="mt-3 list-disc space-y-2 pl-6 text-lg text-ink/75"
					>
						{product.coming.items.map((item) => (
							<li key={item}>{item}</li>
						))}
					</ul>
				</div>

				<div
					className="relative transition-all duration-500"
					style={{
						opacity: shown ? 1 : 0,
						transform: shown ? "translateX(0)" : "translateX(24px)",
						transitionDelay: "120ms",
					}}
				>
					<StickyTag
						color="pen"
						tilt="-rotate-6"
						className="absolute -left-3 -top-5 z-10 font-[var(--font-marker)]"
					>
						{product.tag}
					</StickyTag>

					<Card
						postit
						hoverJiggle={false}
						tilt="rotate-1"
						className="p-8"
						radiusValue={radius.wobblyLg}
					>
						<Tape />
						<h3 className="text-2xl text-ink md:text-[1.7rem]">
							{product.note.title}
						</h3>
						<dl className="mt-5 space-y-4">
							{product.note.parts.map((part) => (
								<div key={part.label}>
									<dt className="font-[var(--font-marker)] text-lg text-pen">
										{part.label}
									</dt>
									<dd className="m-0 text-lg text-ink md:text-xl">{part.body}</dd>
								</div>
							))}
						</dl>
					</Card>
				</div>
			</div>
		</section>
	);
}
