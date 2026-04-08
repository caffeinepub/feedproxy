# Design Brief: FeedProxy

## Purpose
Admin data tool for managing CORS proxy feeds, cache statistics, and caller access control on the Internet Computer.

## Tone
Utilitarian efficiency with premium tooling. Data-dense without overwhelming. Similar to Linear and financial dashboards — purposeful spacing, high contrast, clarity through structure.

## Differentiation
Live metrics dashboard (cache hit rate, cycle savings), inline status indicators (live/paused), data-driven UI without visual noise. Trust through performance transparency.

## Color Palette (OKLCH)

| Role | Light | Dark |
|------|-------|------|
| Background | `0.99 0 0` | `0.10 0 0` |
| Foreground | `0.15 0 0` | `0.93 0 0` |
| Primary (Electric Blue) | `0.52 0.23 261` | `0.68 0.22 261` |
| Accent (Emerald) | `0.65 0.19 134` | `0.72 0.18 134` |
| Destructive (Rose) | `0.55 0.22 25` | `0.65 0.19 22` |
| Muted | `0.95 0 0` | `0.18 0 0` |
| Border | `0.9 0 0` | `0.22 0 0` |

## Typography
- **Display**: Space Grotesk (geometric, tech-forward, bold headers)
- **Body**: Inter (clean, professional, highly legible)
- **Mono**: JetBrains Mono (metrics, code snippets, API details)

## Shape Language
- Radius: 4px (tight, utilitarian)
- Grid-based layout, minimal decoration
- Clean subtle shadows (card, elevated)
- No gradients, no blur effects

## Structural Zones
- **Header**: FeedProxy logo + navigation (dark background with border-b)
- **Sidebar**: Main navigation (feed sources, cache stats, whitelist) with active indicators
- **Main Content**: Card-based sections (feed table, metrics grid, whitelist panel)
- **Footer**: Minimal (optional branding + cycle count)

## Component Patterns
- **Tables**: Feed sources with status badges, last-refreshed timestamps, action buttons
- **Metrics Cards**: Live cache hit rate, total queries served, cycle savings
- **Status Badges**: Live (green), paused (gray), error (rose)
- **Buttons**: Primary (blue), secondary (muted), destructive (rose)

## Motion
- Smooth transitions: `all 0.3s cubic-bezier(0.4, 0, 0.2, 1)`
- No decorative animations; focus on interaction feedback

## Dark Mode
Default and only mode. High contrast (0.93 foreground on 0.10 background). Accent colors tuned for dark readability.

## Accessibility
- WCAG AA+ contrast ratios maintained in light and dark modes
- Primary interactive elements use electric blue (high saturation)
- Status indicators use color + shape (badges, icons) — not color alone

## Constraints
- No generic blue (#3B82F6) — use electric blue OKLCH token
- No rounded corners > 4px outside modals
- No full-page gradients — use layer depth (card backgrounds, borders)
- Data tables prioritize readability over decoration

## Signature Detail
Inline live status indicators with subtle pulse animation on active feeds. Cache hit rate displayed as a simple percentage with trend indicator (↑/↓/→).
