import { Layout } from "@/components/Layout";
import { DashboardPage } from "@/pages/Dashboard";
import { FeedViewerPage } from "@/pages/FeedViewer";
import { FeedsPage } from "@/pages/Feeds";
import { StatsPage } from "@/pages/Stats";
import { WhitelistPage } from "@/pages/Whitelist";
import {
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";

// ─── Root Route ────────────────────────────────────────────────────────────────

const rootRoute = createRootRoute({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
});

// ─── Page Routes ───────────────────────────────────────────────────────────────

const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: DashboardPage,
});

const feedsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/feeds",
  component: FeedsPage,
});

const feedViewerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/feed/$id",
  component: FeedViewerPage,
});

const whitelistRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/whitelist",
  component: WhitelistPage,
});

const statsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/stats",
  component: StatsPage,
});

// ─── Router ────────────────────────────────────────────────────────────────────

const routeTree = rootRoute.addChildren([
  dashboardRoute,
  feedsRoute,
  feedViewerRoute,
  whitelistRoute,
  statsRoute,
]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

// ─── App ───────────────────────────────────────────────────────────────────────

export default function App() {
  return <RouterProvider router={router} />;
}
