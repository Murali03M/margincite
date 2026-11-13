import { content } from "../content";

const ROW_HEIGHT = 78;
const FIRST_ROW_Y = 36;
const NUMBER_FILLS = [
	"var(--color-accent)",
	"var(--color-postit)",
	"var(--color-card)",
];

export function SuggestionSketch({ className }: { className?: string }) {
	return (
		<svg
			viewBox="0 0 420 320"
			className={className}
			role="img"
			aria-label="Sketch of a Margincite suggestions list"
		>
			<g stroke="var(--color-muted)" strokeWidth="1.5">
				{[70, 140, 210, 280].map((y) => (
					<line key={y} x1="0" y1={y} x2="420" y2={y} />
				))}
			</g>
			<line
				x1="62"
				y1="0"
				x2="62"
				y2="320"
				stroke="var(--color-accent)"
				strokeWidth="2"
				strokeOpacity="0.55"
			/>

			{content.hero.sketchNotes.map((note, index) => {
				const y = FIRST_ROW_Y + index * ROW_HEIGHT;
				const tilt = index % 2 === 0 ? -1.2 : 1;
				return (
					<g key={note} transform={`rotate(${tilt} 210 ${y + 26})`}>
						<circle
							cx="32"
							cy={y + 26}
							r="17"
							fill={NUMBER_FILLS[index % NUMBER_FILLS.length]}
							stroke="var(--color-ink)"
							strokeWidth="2.5"
						/>
						<text
							x="32"
							y={y + 33}
							textAnchor="middle"
							fontSize="20"
							fontWeight="700"
							fontFamily="var(--font-marker)"
							fill={index === 0 ? "#ffffff" : "var(--color-ink)"}
						>
							{index + 1}
						</text>
						<rect
							x="78"
							y={y}
							width="322"
							height="52"
							rx="8"
							fill="var(--color-card)"
							stroke="var(--color-ink)"
							strokeWidth="2.5"
						/>
						<text
							x="94"
							y={y + 32}
							fontSize="17"
							fontFamily="var(--font-hand)"
							fill="var(--color-ink)"
						>
							{note}
						</text>
					</g>
				);
			})}

			<path
				d="M84 292 q40 -12 80 0 t80 0 t80 0"
				fill="none"
				stroke="var(--color-pen)"
				strokeWidth="3"
				strokeLinecap="round"
			/>
		</svg>
	);
}
