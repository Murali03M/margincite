import { Route, Routes } from "react-router-dom";
import { RequireSession } from "./auth/RequireSession";
import { Shell } from "./ui/Shell";
import { NotFound } from "./ui/NotFound";
import { AddSitePage } from "./sites/AddSitePage";
import { NotBuilt } from "./ui/NotBuilt";
import { SuggestionPage } from "./suggestions/SuggestionPage";
import { SuggestionsPage } from "./suggestions/SuggestionsPage";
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
						<Route path="suggestions" element={<SuggestionsPage />} />
						<Route path="pages" element={<NotBuilt />} />
						<Route path="settings" element={<NotBuilt />} />
					</Route>
					<Route path="/suggestions/:id" element={<SuggestionPage />} />
					<Route path="*" element={<NotFound />} />
				</Routes>
			</Shell>
		</RequireSession>
	);
}
