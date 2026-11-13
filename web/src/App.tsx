import { Route, Routes } from "react-router-dom";
import { RequireSession } from "./auth/RequireSession";
import { Shell } from "./ui/Shell";
import { NotFound } from "./ui/NotFound";
import { AddSitePage } from "./sites/AddSitePage";
import { NotBuilt } from "./ui/NotBuilt";
import { SiteOverview } from "./sites/SiteOverview";
import { SitePage } from "./sites/SitePage";
import { SitesPage } from "./sites/SitesPage";

/** Every route of the app. Add a screen by adding a <Route> here. */
export function App() {
	return (
		<RequireSession>
			<Shell>
				<Routes>
					<Route path="/" element={<SitesPage />} />
					<Route path="/sites/new" element={<AddSitePage />} />
					<Route path="/sites/:id" element={<SitePage />}>
						<Route index element={<SiteOverview />} />
						<Route path="suggestions" element={<NotBuilt />} />
						<Route path="suggestions/:suggestionId" element={<NotBuilt />} />
						<Route path="pages" element={<NotBuilt />} />
						<Route path="pages/:pageId" element={<NotBuilt />} />
						<Route path="settings" element={<NotBuilt />} />
					</Route>
					<Route path="*" element={<NotFound />} />
				</Routes>
			</Shell>
		</RequireSession>
	);
}
