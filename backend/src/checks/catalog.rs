//! Every check Margincite can make, with the words a person reads.

use super::context::Category;

#[derive(Debug, Clone, Copy)]
pub struct CheckDef {
    pub id: &'static str,
    pub category: Category,
    /// 1 (minor) to 3 (serious).
    pub severity: u8,
    /// 1 (minutes) to 3 (a project).
    pub effort: u8,
    pub title: &'static str,
    pub why: &'static str,
    pub fix: &'static str,
}

pub fn all() -> &'static [CheckDef] {
    CHECKS
}

pub fn get(id: &str) -> Option<&'static CheckDef> {
    CHECKS.iter().find(|check| check.id == id)
}

const fn def(
    id: &'static str,
    category: Category,
    severity: u8,
    effort: u8,
    title: &'static str,
    why: &'static str,
    fix: &'static str,
) -> CheckDef {
    CheckDef {
        id,
        category,
        severity,
        effort,
        title,
        why,
        fix,
    }
}

use Category::Technical as T;

static CHECKS: &[CheckDef] = &[
    def(
        "broken_page", T, 3, 2,
        "Pages that return an error",
        "These pages did not load, so visitors and search engines hit a dead end.",
        "Restore the page, or redirect its address to the closest working page.",
    ),
    def(
        "broken_internal_link", T, 3, 1,
        "Pages linking to broken pages",
        "These pages send visitors to addresses on your site that show an error.",
        "Edit each link to point at a working page, or remove it.",
    ),
    def(
        "redirect_chain", T, 1, 1,
        "Pages reached through several redirects",
        "Each extra redirect slows the page down and can lose visitors on the way.",
        "Point links and redirects straight at the final address.",
    ),
    def(
        "title_missing", T, 3, 1,
        "Pages with no title",
        "The title is the headline people see in search results and browser tabs, and these pages have none.",
        "Give each page a short title that says what the page is about.",
    ),
    def(
        "title_duplicate", T, 2, 2,
        "Pages sharing the same title",
        "When pages share a title, people and search engines cannot tell them apart.",
        "Write a different title for each page that describes what is unique about it.",
    ),
    def(
        "title_length", T, 1, 1,
        "Titles that are too short or too long",
        "Very short titles say little, and long ones are cut off in search results.",
        "Aim for a title of about 10 to 65 characters that puts the main idea first.",
    ),
    def(
        "description_missing", T, 2, 1,
        "Pages with no meta description",
        "Without a description, search engines pick their own snippet, which may not say what you want.",
        "Add a meta description of one or two sentences that tells a reader why to visit.",
    ),
    def(
        "description_duplicate", T, 1, 2,
        "Pages sharing the same description",
        "Identical descriptions give no reason to choose one page over another.",
        "Write a description specific to each page.",
    ),
    def(
        "description_length", T, 1, 1,
        "Descriptions that are too short or too long",
        "Short descriptions say little, and long ones are cut off in search results.",
        "Aim for a description of about 50 to 160 characters.",
    ),
    def(
        "h1_missing", T, 2, 1,
        "Pages with no main heading",
        "The main heading tells readers and machines what the page is about, and these pages have none.",
        "Add one clear main heading (H1) near the top of the page.",
    ),
    def(
        "h1_multiple", T, 1, 1,
        "Pages with more than one main heading",
        "Several main headings blur what the page is mainly about.",
        "Keep one main heading (H1) and turn the others into smaller headings.",
    ),
    def(
        "canonical_broken", T, 2, 2,
        "Pages whose canonical address is broken",
        "The canonical address tells search engines which page to keep, and here it points at a page that shows an error.",
        "Change the canonical address to a working page, usually the page itself.",
    ),
    def(
        "noindex_in_sitemap", T, 3, 1,
        "Pages in the sitemap that tell search engines to ignore them",
        "The sitemap asks search engines to list these pages while the pages ask not to be listed. They are told two opposite things.",
        "Decide which is right: remove the noindex instruction, or take the page out of the sitemap.",
    ),
    def(
        "sitemap_missing", T, 2, 2,
        "No sitemap found",
        "A sitemap is a list of your pages that helps search engines and AI tools find all of them.",
        "Publish a sitemap at /sitemap.xml and list it in your robots.txt file.",
    ),
    def(
        "not_in_sitemap", T, 1, 2,
        "Working pages missing from the sitemap",
        "These pages load fine but are not in your sitemap, so they may be found late or not at all.",
        "Add these pages to the sitemap, or make the sitemap generate itself from your pages.",
    ),
    def(
        "image_alt_missing", T, 1, 2,
        "Images with no alt text",
        "Alt text describes an image for people who cannot see it and for search engines and AI tools that read the page.",
        "Add a short alt description to each meaningful image. Decorative images can have an empty one.",
    ),
    def(
        "viewport_missing", T, 2, 1,
        "Pages with no mobile viewport setting",
        "Without it, phones show a shrunken desktop page that is hard to read.",
        "Add the viewport meta tag to the page template.",
    ),
    def(
        "not_https", T, 3, 2,
        "Pages served without HTTPS",
        "Browsers warn visitors about pages that are not secure, and many will turn away.",
        "Install a certificate and redirect every http address to its https version.",
    ),
    def(
        "slow_response", T, 2, 3,
        "Pages that respond slowly",
        "These pages took longer than a second and a half to answer, and slow pages lose visitors.",
        "Ask your developer or host to look at caching, image sizes and server speed for these pages.",
    ),
    def(
        "heavy_page", T, 1, 3,
        "Pages with very large HTML",
        "The page code alone is over 2 MB, which is slow to download and hard for crawlers to read in full.",
        "Cut repeated or unused markup, and split very long pages into several.",
    ),
];
