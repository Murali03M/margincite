import { NavLink, Outlet, useParams } from "react-router-dom";
import { ApiError, errorMessage } from "../api/client";
import { useSite } from "../api/hooks";
import { NotFound } from "../ui/NotFound";
import { ErrorState, Loading } from "../ui/States";

const TABS = [
	{
		to: "",
		label: "Overview",
		icon: (
			<svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 shrink-0" aria-hidden>
				<path d="M2 10a8 8 0 0 1 8-8v8h8a8 8 0 1 1-16 0Z" />
				<path d="M12 2.252A8.014 8.014 0 0 1 17.748 8H12V2.252Z" />
			</svg>
		),
	},
	{
		to: "suggestions",
		label: "Suggestions",
		icon: (
			<svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 shrink-0" aria-hidden>
				<path fillRule="evenodd" d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z" clipRule="evenodd" />
			</svg>
		),
	},
	{
		to: "pages",
		label: "Pages",
		icon: (
			<svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 shrink-0" aria-hidden>
				<path d="M3 3.5A1.5 1.5 0 0 1 4.5 2h6.879a1.5 1.5 0 0 1 1.06.44l4.122 4.12A1.5 1.5 0 0 1 17 7.622V16.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 16.5v-13Z" />
			</svg>
		),
	},
	{
		to: "settings",
		label: "Settings",
		icon: (
			<svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 shrink-0" aria-hidden>
				<path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 0 1-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 0 1 .947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 0 1 2.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 0 1 2.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 0 1 .947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 0 1-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 0 1-2.287-.947ZM10 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" clipRule="evenodd" />
			</svg>
		),
	},
] as const;

/**
 * The frame of one site: its name, the tabs, and the tab's screen in the Outlet.
 */
export function SitePage() {
	const { id = "" } = useParams();
	const site = useSite(id);

	if (site.isPending) return <Loading label="Loading the site…" />;
	if (site.isError) {
		if (site.error instanceof ApiError && site.error.status === 404) return <NotFound what="site" />;
		return <ErrorState message={errorMessage(site.error)} onRetry={() => void site.refetch()} />;
	}

	const host = site.data.host;
	const externalUrl = site.data.root_url || `https://${host}`;

	return (
		<div className="grid gap-8">
			<div className="flex flex-col gap-5 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-center sm:justify-between">
				<div className="flex items-center gap-3">
					<div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-100 text-indigo-600 ring-1 ring-indigo-200/50 shadow-xs">
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden>
							<circle cx="12" cy="12" r="10" />
							<path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
							<path d="M2 12h20" />
						</svg>
					</div>
					<div>
						<div className="flex items-center gap-2.5">
							<h1 className="break-all text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
								{host}
							</h1>
							<a
								href={externalUrl}
								target="_blank"
								rel="noreferrer noopener"
								className="inline-flex items-center justify-center rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
								title={`Visit ${host}`}
								aria-label={`Visit ${host} in a new tab`}
							>
								<svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden>
									<path fillRule="evenodd" d="M4.25 5.5a.75.75 0 0 0-.75.75v8.5c0 .414.336.75.75.75h8.5a.75.75 0 0 0 .75-.75v-4a.75.75 0 0 1 1.5 0v4A2.25 2.25 0 0 1 12.75 17h-8.5A2.25 2.25 0 0 1 2 14.75v-8.5A2.25 2.25 0 0 1 4.25 4h4a.75.75 0 0 1 0 1.5h-4Z" clipRule="evenodd" />
									<path fillRule="evenodd" d="M6.194 12.753a.75.75 0 0 0 1.06 1.06L14.5 6.56v3.19a.75.75 0 0 0 1.5 0v-5a.75.75 0 0 0-.75-.75h-5a.75.75 0 0 0 0 1.5h3.19l-7.246 7.253Z" clipRule="evenodd" />
								</svg>
							</a>
						</div>
						<p className="text-xs text-slate-500 font-medium mt-0.5">Website SEO & GEO Analysis</p>
					</div>
				</div>
				<nav aria-label="Site sections" className="inline-flex max-w-fit rounded-xl bg-slate-100/90 p-1 border border-slate-200/70 shadow-2xs">
					<ul className="flex flex-wrap items-center gap-1">
						{TABS.map((tab) => (
							<li key={tab.label}>
								<NavLink
									to={tab.to ? `/sites/${id}/${tab.to}` : `/sites/${id}`}
									end={tab.to === ""}
									className="tab label flex items-center gap-1.5"
								>
									{tab.icon}
									<span>{tab.label}</span>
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
