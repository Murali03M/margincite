import { content } from "../content";

/**
 * The hero illustration: an example site drawn as terrain, with the first
 * three fixes marked as an orienteering course. The terrain is a static SVG
 * built by scripts/generate-map.mjs; the course is drawn on top here.
 */
type Point = { x: number; y: number };
type CourseMapProps = {
	viewBox: string;
	/** Draw each fix's title beside its control. Off where the map is small. */
	tags?: boolean;
	/** Lettering size in map units. */
	labelSize?: number;
	className?: string;
};

const RADIUS = 31;
const START: Point = { x: 722, y: 505 };
const CONTROLS: readonly Point[] = [
	{ x: 980, y: 250 },
	{ x: 1214, y: 404 },
	{ x: 1090, y: 690 },
];
const EXIT: Point = { x: 936, y: 912 };
const PLACES: readonly Point[] = [
	{ x: 858, y: 132 },
	{ x: 1380, y: 500 },
	{ x: 1484, y: 262 },
	{ x: 972, y: 594 },
];

/** A straight leg between two marks, stopping short of both, as map convention has it. */
function leg(from: Point, to: Point, gapFrom: number, gapTo: number) {
	const length = Math.hypot(to.x - from.x, to.y - from.y);
	const ux = (to.x - from.x) / length;
	const uy = (to.y - from.y) / length;
	return {
		x1: from.x + ux * gapFrom,
		y1: from.y + uy * gapFrom,
		x2: to.x - ux * gapTo,
		y2: to.y - uy * gapTo,
	};
}

const step = (index: number) => ({ ["--step" as string]: index });

export function CourseMap({ viewBox, tags = false, labelSize = 21, className }: CourseMapProps) {
	const stops = [START, ...CONTROLS];
	const tagHeight = labelSize * 2.05;
	const tagWidth = (text: string) => text.length * labelSize * 0.455 + labelSize * 1.5;

	return (
		<svg
			viewBox={viewBox}
			preserveAspectRatio="xMidYMid slice"
			className={className}
			role="img"
			aria-label={content.hero.mapLabel}
		>
			<image href="/map/terrain.svg" width="1600" height="900" />

			<g
				fontFamily="var(--font-body)"
				fontSize={labelSize * 1.05}
				fontWeight="600"
				letterSpacing="0.06em"
				fill="var(--color-ink)"
				stroke="#fff"
				strokeWidth={labelSize * 0.32}
				strokeLinejoin="round"
				paintOrder="stroke"
				textAnchor="middle"
			>
				{content.hero.places.map((place, i) => (
					<text key={place} x={PLACES[i].x} y={PLACES[i].y}>
						{place}
					</text>
				))}
			</g>

			<g fill="none" stroke="var(--color-course)" strokeWidth="6" strokeLinecap="round">
				{CONTROLS.map((control, i) => (
					<line
						key={i}
						className="course-leg"
						pathLength={1}
						style={step(i)}
						{...leg(stops[i], control, i === 0 ? 40 : RADIUS, RADIUS)}
					/>
				))}
				<line
					className="course-leg"
					pathLength={1}
					style={step(CONTROLS.length)}
					{...leg(CONTROLS[CONTROLS.length - 1], EXIT, RADIUS, 0)}
				/>

				<path
					d={`M${START.x} ${START.y - 36}l31 54h-62Z`}
					strokeLinejoin="round"
					fill="#fff"
					fillOpacity="0.55"
				/>
				{CONTROLS.map((control, i) => (
					<circle
						key={i}
						data-control={i + 1}
						className="course-mark"
						style={step(i)}
						cx={control.x}
						cy={control.y}
						r={RADIUS}
						fill="#fff"
						fillOpacity="0.35"
					/>
				))}
			</g>

			<text
				x={START.x}
				y={START.y + 58}
				textAnchor="middle"
				fontFamily="var(--font-body)"
				fontSize={labelSize * 0.92}
				fontWeight="600"
				letterSpacing="0.09em"
				fill="var(--color-course-deep)"
				stroke="#fff"
				strokeWidth={labelSize * 0.3}
				strokeLinejoin="round"
				paintOrder="stroke"
				style={{ textTransform: "uppercase" }}
			>
				{content.hero.arrowNote}
			</text>

			{CONTROLS.map((control, i) => {
				const note = content.hero.sketchNotes[i];
				const width = tagWidth(note);
				const tagX = control.x + RADIUS + 16;
				const tagY = control.y - tagHeight / 2 - (i === 0 ? 14 : 0);
				return (
					<g key={note}>
						<text
							className="course-mark"
							style={step(i)}
							x={i === 1 ? control.x : control.x - RADIUS - 12}
							y={i === 1 ? control.y - RADIUS - 14 : control.y - RADIUS + 14}
							textAnchor={i === 1 ? "middle" : "end"}
							fontFamily="var(--font-display)"
							fontSize={labelSize * 3.3}
							fill="var(--color-course)"
							stroke="#fff"
							strokeWidth={labelSize * 0.42}
							strokeLinejoin="round"
							paintOrder="stroke"
						>
							{i + 1}
						</text>
						{tags && (
							<g className="course-tag" style={step(i)}>
								<rect
									x={tagX}
									y={tagY}
									width={width}
									height={tagHeight}
									rx="4"
									fill="#fff"
									stroke="var(--color-course)"
									strokeWidth="2.5"
								/>
								<text
									x={tagX + labelSize * 0.75}
									y={tagY + tagHeight / 2 + labelSize * 0.35}
									textLength={width - labelSize * 1.5}
									lengthAdjust="spacingAndGlyphs"
									fontFamily="var(--font-body)"
									fontSize={labelSize}
									fontWeight="600"
									fill="var(--color-ink)"
								>
									{note}
								</text>
							</g>
						)}
					</g>
				);
			})}
		</svg>
	);
}
