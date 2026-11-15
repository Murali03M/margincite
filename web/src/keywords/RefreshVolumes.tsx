import { useRefreshVolumes } from "../api/researchHooks";
import { Button } from "../ui/Button";
import { Refusal } from "../ui/Missing";

/** Asks for fresh search volumes. They arrive in the background, so the screen only says it started. */
export function RefreshVolumes({ siteId }: { siteId: string }) {
	const refresh = useRefreshVolumes(siteId);
	return (
		<div className="grid justify-items-start gap-2">
			<Button variant="line" compact busy={refresh.isPending} onClick={() => refresh.mutate()}>
				Refresh volumes
			</Button>
			{refresh.isSuccess && (
				<p role="status" className="text-xs font-semibold text-emerald-700">
					Refreshing the search numbers. They appear in the table in a minute or two; reload the page to see them.
				</p>
			)}
			<Refusal error={refresh.error} />
		</div>
	);
}
