Design a professional, dark-themed web application UI for a "Delivery Route Optimizer" 
dashboard. The app allows logistics managers to plan, optimize, and visualize multi-truck 
delivery routes on an interactive map.

VISUAL STYLE:
- Dark UI: primary background #0F1117, surface cards #1A1D27, elevated panels #222536
- Accent color: Electric teal #00D4AA for primary actions, highlights, active states
- Secondary accent: Amber #F59E0B for warnings, truck markers, distance stats
- Danger/alerts: Coral #F87171
- Typography: Inter font family — 600 weight headings, 400 body, 500 labels
- Border radius: 12px for cards, 8px for inputs/buttons, 6px for badges/chips
- Subtle borders: 1px solid rgba(255,255,255,0.08) on all cards
- No gradients on backgrounds — flat dark surfaces only
- Thin glowing teal border (1px, 30% opacity) on active/selected elements

LAYOUT — Three-panel dashboard (1440px wide, 900px tall):

LEFT PANEL (320px wide, full height):
  Header:
  - App logo: small truck icon + "RouteOptimizer" wordmark in white, 18px bold
  - Subtitle: "Multi-truck delivery planner" in muted gray #6B7280
  - Thin divider line

  Section 1 — "Delivery Stops" (collapsible):
  - Section label in uppercase, 11px, letter-spacing 1.5px, teal color
  - Add Stop form:
      * Text input: "Enter address or click map..." with map pin icon prefix
      * Two side-by-side inputs: Lat (number) and Lng (number), smaller
      * "+ Add Stop" button: full width, teal background, truck icon, 44px height
  - Stop list (scrollable, max 5 visible):
      * Each stop: colored numbered badge (01, 02...) + address label + drag handle icon
      * Small red trash icon on hover
      * Subtle reorder handle on left edge
      * Active stop highlighted with teal left border

  Section 2 — "Truck Fleet" (below stops):
  - Section label same style
  - Truck count stepper: minus button, number display (default 3), plus button
  - Fleet list: 3 truck cards side by side
      * Each card: truck color swatch (amber/blue/coral), "Truck 1" label, stop count badge
      * Selected truck card has teal outline

  CTA Button:
  - "Optimize Routes" — large, full width, 52px height
  - Teal to slightly lighter teal — subtle 2-stop gradient allowed here only
  - Bold white text, lightning bolt icon on left, arrow icon on right
  - Below it: small muted text "Uses nearest-neighbour + 2-opt algorithm"

CENTER PANEL (fills remaining width):
  Map area (full height minus top bar):
  - Dark map style (simulate with #1A2035 background, #252D45 for land, #0F1520 for water)
  - Show a realistic city grid: thin gray road lines on dark background
  - Multiple route polylines drawn on map, each truck a different color:
      * Truck 1: Amber #F59E0B dashed animated line
      * Truck 2: Blue #60A5FA dashed line
      * Truck 3: Coral #F87171 dashed line
  - Delivery stop markers: white circle with colored number inside, subtle white glow
  - Depot/warehouse marker: larger star or house icon, teal color, pulse ring animation
  - Truck position markers: small truck SVG icons in respective colors, mid-route
  - Map controls (top right): zoom in/out buttons, dark rounded cards

  Top bar overlay (floating above map, top of center panel):
  - Breadcrumb: "Dashboard / Route Planner"
  - Center: "12 stops · 3 trucks · Optimizing..." status chip with spinning loader
  - Right: "Export PDF" ghost button + "Share Route" teal button

  Bottom overlay bar (floating above map bottom):
  - Horizontal route timeline: truck icon → stop dots → truck icon
  - Current step label: "Truck 2 → Stop 4: Koregaon Park"
  - Play/pause/skip animation controls in pill shape
  - Progress bar teal fill

RIGHT PANEL (300px wide, full height):
  Stats header:
  - "Route Analytics" title
  - Live badge: green dot + "Live" text

  Stat cards (2x2 grid):
  - Card 1: Total distance "142.3 km" large number, teal, "↓ 23% vs unoptimized" green chip
  - Card 2: Total stops "12" amber large number, "Across 3 trucks"
  - Card 3: Est. time "4h 32m" white large number, clock icon
  - Card 4: Efficiency "87%" with circular progress ring, teal fill

  Chart section:
  - "Distance per truck" bar chart (Recharts style):
      * 3 bars: Truck 1 (amber), Truck 2 (blue), Truck 3 (coral)
      * Dark chart background, no gridlines except subtle horizontal lines
      * X-axis: truck labels, Y-axis: km values in muted gray
  
  Stop distribution:
  - Small horizontal stacked bar showing stops per truck with truck colors
  - Labels: "T1: 4 stops · T2: 4 stops · T3: 4 stops"

  Route comparison card (bottom):
  - Two-row comparison: "Optimized" vs "Unoptimized"
  - Progress bars side by side, teal vs gray
  - Distance saved chip: "+23% saved" in green badge

MICRO-DETAILS TO INCLUDE:
- All cards have very subtle inner shadow (inset 0 1px 0 rgba(255,255,255,0.05))
- Icon style: Lucide icons, 16px, stroke-width 1.5
- All number stats use tabular-nums font feature
- Scrollbars: thin, dark, teal thumb on hover
- Empty states shown for stop list if no stops added yet (dashed border box, map pin icon, muted text)
- Loading skeleton shimmer shown on stats cards while optimizing
- Badge style for stop numbers: 20x20px circle, font-weight 600, 11px

COMPONENT STATES TO SHOW:
- One stop in "dragging" state (slightly elevated, shadow, rotated 2deg)
- "Optimize" button in default, hover (lighter teal), and loading (spinner) states
- One stat card in "updated/flash" state (brief teal border flash)
- Map marker in "selected" state (enlarged, white ring)

SCREEN SIZE: Desktop 1440x900. Show at 100% zoom in Figma.
Deliver as: Full master frame + individual component variants in a component panel below.