import { NavLink, Outlet, useParams } from "react-router-dom";
import { ApiError, errorMessage } from "../api/client";
import { useSite } from "../api/hooks";
import { NotFound } from "../ui/NotFound";
import { ErrorState, Loading } from "../ui/States";

/** The tabs of a site, in order. The first is the overview, which lives at the site's own address. */
const TABS = [
	{ to: "", label: "Overview" },
	{ to: "suggestions", label: "Suggestions" },
	{ to: "pages", label: "Pages" },
	{ to: "settings", label: "Settings" },
] as const;

/**
 * The frame of one site: its name, the tabs, and the tab's screen in the Outlet.
 * Declare a tab's screen as a child route in App.tsx.
 */
export function SitePage() {
	const { id = "" } = useParams();
	const site = useSite(id);

	if (site.isPending) return <Loading label="Loading the site…" />;
	if (site.isError) {
		if (site.error instanceof ApiError && site.error.status === 404) return <NotFound what="site" />;
		return <ErrorState message={errorMessage(site.error)} onRetry={() => void site.refetch()} />;
	}

	return (
		<div className="grid gap-8">
			<div className="grid gap-4">
				<h1 className="break-all">{site.data.host}</h1>
				<nav aria-label="Site sections">
					<ul className="flex flex-wrap gap-2">
						{TABS.map((tab) => (
							<li key={tab.label}>
								<NavLink
									to={tab.to ? `/sites/${id}/${tab.to}` : `/sites/${id}`}
									end={tab.to === ""}
									className="tab label"
								>
									{tab.label}
								</NavLink>
							</li>
						))}
					</ul>
				</nav>
			</div>
			<Outlet />
		</div>
	);
}
