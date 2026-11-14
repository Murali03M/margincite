import { Link } from "react-router-dom";
import { errorMessage } from "../api/client";
import { useMetrics } from "../api/hooks";
import { Button } from "../ui/Button";
import { Loading } from "../ui/States";
import { buildTiles, type Tile } from "./tiles";

const CHANGE_CLASS = {
	up: "text-emerald-700",
	down: "text-rose-700",
	flat: "text-slate-500",
} as const;

function TileView({ tile }: { tile: Tile }) {
	const missing = tile.value === null;
	return (
		<li title={tile.source} className="flex flex-col gap-1 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
			<span data-tile-label className="label font-semibold">
				{tile.label}
			</span>
			{missing ? (
				<>
					<span className="text-2xl font-extrabold tracking-tight text-slate-400">n/a</span>
					{tile.reason && <p className="text-xs leading-relaxed text-slate-500">{tile.reason}</p>}
					{tile.fix && (
						<Link to={tile.fix.to} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
							{tile.fix.label} →
						</Link>
					)}
				</>
			) : (
				<>
					<span className="text-3xl font-extrabold tracking-tight text-slate-900">{tile.value}</span>
					{tile.change && (
						<span className={`text-xs font-semibold ${CHANGE_CLASS[tile.change.direction]}`}>{tile.change.text}</span>
					)}
					<span className="text-xs leading-relaxed text-slate-500">{tile.caption}</span>
				</>
			)}
		</li>
	);
}

/**
 * The project card: seven numbers for one site. Each says where it comes from; a number that
 * cannot be shown says n/a, why, and where to fix it.
 */
export function MetricCards({ siteId, label = "Project card" }: { siteId: string; label?: string }) {
	const metrics = useMetrics(siteId);

	if (metrics.isPending) return <Loading label="Loading the numbers…" />;
	if (metrics.isError) {
		return (
			<div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-rose-200 bg-rose-50/50 p-4">
				<p className="text-sm font-semibold text-rose-800">{errorMessage(metrics.error)}</p>
				<Button variant="line" compact onClick={() => void metrics.refetch()}>
					Retry
				</Button>
			</div>
		);
	}
	return (
		<ul aria-label={label} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
			{buildTiles(siteId, metrics.data).map((tile) => (
				<TileView key={tile.label} tile={tile} />
			))}
		</ul>
	);
}
