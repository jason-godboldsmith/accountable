## 3. Design

The design follows the `brand` skill: Instrument Sans and Instrument Serif for text, JetBrains Mono for numbers and identifiers, and the brand colours. Light and dark modes are both supported; light is the default. It works offline.

### 3.1 Brand applied

**Fonts**

| Font | Used for |
|---|---|
| Instrument Sans | All interface text |
| JetBrains Mono | Money, dates, percentages and counts, in tables, cards and figures |
| Instrument Serif | Sparingly: the dashboard greeting and empty-state messages |

**Colors**

| Token | Value | Use |
|---|---|---|
| `page` | `#F0F4F5` | Page background |
| `panel` | `#FFFFFF` | Panels, cards, dialogs and tables |
| `ink` | Midnight `#073B4C` | Text and headings |
| `ink-muted` | `#4F6D77` | Labels and secondary text |
| `sea-green` | `#06D6A0`, Midnight text | Main buttons, active navigation, the revenue chart |
| `sea-green-text` | `#05775A` | Sea Green as text or links |
| `marigold` | `#FFC145`, Midnight text | Qualified stage and status |
| `marigold-text` | `#8A5D00` | Marigold as text |
| `coral` | `#F78C6B`, Midnight text | Proposal stage |
| `coral-text` | `#B44A2A` | Coral as text |
| `cerulean` | `#118AB2`, white text at 16px bold or larger | Negotiation stage |
| `cerulean-text` | `#0B6E8F` | Cerulean as text, and as a fill behind small white text |
| `raspberry` | `#EF476F` | Alerts: Late, Overdue |
| `raspberry-text` | `#C42850` | Alert text, and the fill of Delete buttons behind white text |
| `sea-mist` | `#CDD8DB`, Midnight text | Lost stage, Lead status, quiet fills |

**Dark mode.** The same tokens are redefined for dark mode, with light mode unchanged apart from the toggle. Surfaces and ink follow the brand: page background `#04232E`, panels and cards black, and text in Sea Mist `#CDD8DB`. Accent fills (Sea Green, Marigold, Coral, Cerulean, Raspberry, Sea Mist) keep their light values; their text variants are lightened so small text meets contrast on dark surfaces. The sidebar keeps its Midnight fill in both modes. Charts, dialogs and messages use the same tokens and follow the mode. Colors stay as tokens in one place, with no scattered overrides. The choice is toggled from a control available on every page and remembered across sessions.

**Stage colors.** The four open stages follow the brand's order for things side by side; Raspberry is kept for alerts and is never a stage color.

| Stage | Fill | Text |
|---|---|---|
| New | Sea Green | Midnight |
| Qualified | Marigold | Midnight |
| Proposal | Coral | Midnight |
| Negotiation | Cerulean | White (16px bold or larger) |
| Won | Midnight | White |
| Lost | Sea Mist | Midnight |

**Contact status colors.** Lead is Sea Mist, Qualified is Marigold, Customer is Sea Green.

**Charts**

- **Revenue won:** a line in `sea-green-text`, 2.5px wide, over a flat Sea Green tint with no gradient.
- **Deals won:** Midnight bars.
- **Funnel:** stage colors.
- **Gridlines:** pale and horizontal only. Axis labels use `ink-muted`.

**Shapes and spacing**

- **Panels:** rounded (12px), no outline and no shadow. White on the grey page is enough.
- **Cards:** 8px corners. A card lifts with a soft shadow only while it is dragged.
- **Buttons and inputs:** 8px corners. Inputs are filled `page` grey with no border, and show a 2px Sea Green ring when focused.
- **Spacing:** a 4/8/12/16/24/32px scale.
- **Type sizes:**
  - page titles: 22px semibold. The dashboard has a greeting instead.
  - panel titles: 16px semibold
  - body: 14px. The Pipeline board uses 13px so more cards fit.
  - small text: 12px
  - headline figures: 30px JetBrains Mono

**Never**

- Borders on one edge, such as a coloured stripe on a card or panel, or a line along the top of the page.
- Row dividers in tables. Rows use a faint alternate tint and a hover tint instead.
- Gradient fills.
- Exclamation marks.

**Tone.** Short, plain labels: "New deal", "Log activity", "Mark won", "Mark lost", "Save", "Cancel", "Delete". Money always shows its currency. Plain business English, no jargon, no exclamation marks.

**Fonts offline.** The brand names Google Fonts, but the app must work with no internet, so the same three fonts are installed as npm packages (Fontsource) and served with the app.

**Contrast for small text.** Sea Green and Marigold carry Midnight text as given and are darkened to `sea-green-text` / `marigold-text` when used as text or links. Cerulean and Raspberry are used for fills behind 16px bold white text or larger, with darker shades (`cerulean-text` / `raspberry-text`) for text and small buttons, so small text meets contrast. In dark mode the same rule applies with lightened text variants on dark surfaces.

