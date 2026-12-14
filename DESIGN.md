# ServiceHub design system

The [design reference](docs/design/serviceHub-design-reference.png) governs visual direction. [Shared colors](packages/shared/src/theme/colors.ts) governs exact palette values. Use the [migration roadmap](docs/design/MIGRATION.md) to sequence changes. This document defines the target. The existing application theme is active until its migration phase.

## Color

| Shared token    | Value     | Application role                                                    |
| --------------- | --------- | ------------------------------------------------------------------- |
| `primary`       | `#6B3E2E` | Main actions, active navigation, brand icons and links              |
| `primaryDark`   | `#4E2D20` | Pressed actions, strong focus indicators and ink on light chocolate |
| `primaryLight`  | `#D7B7A8` | Decorative washes, illustrations and selected secondary surfaces    |
| `background`    | `#FBFAF9` | Page canvas beneath dotted texture                                  |
| `surface`       | `#F8F6F4` | Sidebar, secondary surfaces and subdued controls                    |
| `white`         | `#FFFFFF` | Cards, form controls and text on filled chocolate actions           |
| `text`          | `#292524` | Headings, values, labels and primary copy                           |
| `textSecondary` | `#4B4B4B` | Supporting copy, metadata and inactive navigation text              |
| `muted`         | `#9CA3AF` | Decorative indicators and unavailable states where appropriate      |
| `border`        | `#E7E5E4` | Card outlines and subtle dividers                                   |
| `success`       | `#15803D` | Successful or confirmed state                                       |
| `warning`       | `#B45309` | Attention or pending state where appropriate                        |
| `error`         | `#DC2626` | Error and destructive indication                                    |

White on primary measures 8.92:1 and secondary text on canvas measures 8.37:1. Muted on canvas measures 2.44:1, so use secondary text for readable hints and placeholders. Border on white measures 1.26:1. Use a stronger semantic boundary for controls where the outline identifies the control. Check actual composited pairs against 4.5:1 for ordinary text and 3:1 for large text, essential controls and meaningful graphics as applicable. Pair status color with text and use icons where they improve recognition.

## Typography, spacing and surfaces

- Use Inter across both apps. Keep the existing web variable font and mobile Inter faces. Start with 24–32 for page titles, 18–20 for section titles, 14–16 for body and controls, and 13–14 for secondary metadata. Use 700 for headings, 600 for controls and 400 for body. Preserve scaling and wrapping. Use tabular figures where values change repeatedly.
- Start with spacing steps of 4, 8, 12, 16, 24 and 32 in platform units. Align headings, controls and card edges on a shared grid. Use a compact 8–12 radius on controls and 12–16 on cards as starting points. Reserve soft elevation for distinct layers and use outlines or spacing for structure.
- Place sparse, low-opacity chocolate dots over the off-white canvas around dashboard cards, in onboarding and on the auth brand panel. Start with a roughly 12-unit pitch and tune against the reference. Keep form fields and dense data surfaces solid. Decorative texture and illustrations stay behind content and outside pointer and assistive-technology interaction.
- Use white text on chocolate primary buttons. Use a warm neutral fill or outline for secondary actions. Give buttons visible focus, press, loading and disabled states. Use compact pale badges with descriptive status text. Maintain consistent outline icon sizing and use accessible names for icon-only controls.

## Screen patterns

| Surface                         | Visual direction                                                                                                                                                                                                                                 |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Web admin shell and dashboard   | Light sidebar, chocolate active item and a compact page heading. Use aligned, lightly elevated cards on the dotted canvas. Apply the reference card hierarchy to existing provider review and connection content. Reflow cards as space narrows. |
| Mobile dashboards               | Keep native tabs and safe-area spacing. Use a clear greeting or page title, stacked cards, compact icons and existing role-specific data or actions.                                                                                             |
| Mobile onboarding               | Use the reference's warm illustration, centered headline and supporting copy, progress dots and bottom action hierarchy. Keep existing steps, Back behavior and completion persistence. Expose the active step with a readable accessible name.  |
| Web authentication              | Use a light dotted brand panel with an optional warm curved illustration and a solid form area at wide widths. Stack the panels on narrow screens. Keep visible labels, existing help links, validation and all supported flows.                 |
| Mobile sign-in and registration | Use the same brand treatment in a single keyboard-safe, scrollable column. Preserve registration roles, field requirements, password visibility and error recovery.                                                                              |

The reference uses example data and controls. Apply its layout and component styling to actions and data the product already supports. Charts, payment claims, review scores, messages, social sign-in, onboarding Skip and public web registration require separate scope where absent.

## Mobile customer and provider refinement

Use [Customer&Provider-UI.png](docs/design/Customer%26Provider-UI.png) for the customer and provider dashboards and account overview. Keep real category names, booking states, approval restrictions, and existing routes. Do not introduce unsupported settings or notification capabilities merely to match the mockup. Use static, accessible, content-shaped skeletons for initial query loading, retain existing data during background refresh, and show explicit empty and retry states.
