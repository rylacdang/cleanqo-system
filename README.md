<h1 align="center">
  <img src="web/public/img/cleanqo.avif" width="48" align="absmiddle" alt="CleanQo icon">
  CleanQo
</h1>

Laundry management for customers, staff, and administrators—with a web dashboard, a mobile app, and **Bubbles**, an AI assistant for text and voice.

CleanQo connects a customer's laundry request to staff intake, washer and dryer assignment, processing, and pickup. One Laravel backend powers the admin web dashboard and the customer and staff mobile experiences.

![CleanQo web welcome page introducing laundry booking, tracking, and Bubbles](docs/screenshots/welcome-web.png)

[Features](#features) · [Screenshots](#screenshots) · [Architecture](#architecture) · [Run locally](#run-locally)

## Features

| Area | What it supports |
| --- | --- |
| Customer mobile app | Request self-service or drop-off laundry, select optional supplies, track stages, view history and receipts, submit reviews, and view loyalty points. |
| Staff mobile app | Record walk-in intake, receive and weigh laundry, claim bookings, manage washer and dryer stages, and complete pickup handover. |
| Admin web dashboard | View intake and sales metrics, manage bookings and staff, monitor machines and activity logs, maintain supplies, review feedback, and export CSV reports. |
| Messaging | Customer-to-staff and staff-to-admin conversations with photos and files, typing indicators, unread counts, and read receipts. |
| Bubbles | Streamed text replies, voice transcription and spoken responses, service information, booking creation, and role-specific booking, machine, and supply lookups. |
| Inventory forecasting | Consumption-based restock estimates, AI assessment for at-risk supplies, and a historical-average fallback when the provider is unavailable. |
| Shop operations | Pause and reopen processing, preserve interrupted cycle time, flag affected pickup estimates for review, and assign waiting laundry as machines become available. |
| Preferences and rewards | English and Tagalog mobile UI, saved account preferences, loyalty rewards for eligible paid bookings and reviews, and loyalty-aware queue priority. |

### Booking workflow

1. A customer requests **Wash Only**, **Dry Only**, **Wash & Dry**, or **Wash, Dry & Fold**, with a service mode and optional add-ons.
2. Staff receives the laundry and confirms measured weight, load count, final total, and pickup estimate. A customer request alone does not reserve machines or deduct stock.
3. Available machines are assigned. Confirmed laundry waits in the assignment queue when the required machines are unavailable.
4. Staff or the self-service customer advances the applicable washing, drying, and folding stages.
5. Laundry is marked ready for pickup. Staff completes drop-off handover, or the customer completes their self-service session; completion records pickup and marks payment as paid. Eligible paid completions and reviews earn loyalty points.

Machine monitoring uses application timers and recorded user actions. Cash and GCash are recorded payment methods; the app does not process payment transactions. Bubbles uses backend tools for booking actions and current data, with access determined by the signed-in user's role.

## Screenshots

Nine selected screenshots cover the main workflows, including the web welcome page above. Click a mobile screenshot to view it at full size. Values and availability reflect the captured session.

### Admin: dashboard overview

![CleanQo admin dashboard showing daily intake, machine bays, staff, and supply stock](docs/screenshots/admin-dashboard.png)

### Admin: inventory and restock forecasting

![Supply forecast with stock levels, consumption, run-out estimates, and restock suggestions](docs/screenshots/admin-inventory-forecasting.png)

### Customer: request a service and follow its progress

<table>
  <tr><th>Customer home</th><th>Laundry ticket</th></tr>
  <tr>
    <td align="center"><a href="docs/screenshots/customer-home.jpg"><img src="docs/screenshots/customer-home.jpg" width="250" alt="Customer home with laundry services, active booking, and shortcuts"></a></td>
    <td align="center"><a href="docs/screenshots/customer-laundry-detail.jpg"><img src="docs/screenshots/customer-laundry-detail.jpg" width="250" alt="Customer ticket awaiting weighing, with stage tracking and staff contact actions"></a></td>
  </tr>
</table>

### Staff: process bookings and manage machines

<table>
  <tr><th>Staff bookings</th><th>Machine management</th></tr>
  <tr>
    <td align="center"><a href="docs/screenshots/staff-bookings.jpg"><img src="docs/screenshots/staff-bookings.jpg" width="250" alt="Staff booking queue with assignments and a start-washer action"></a></td>
    <td align="center"><a href="docs/screenshots/staff-machines.jpg"><img src="docs/screenshots/staff-machines.jpg" width="250" alt="Staff machine bays with reserved and completed states, unload and status controls"></a></td>
  </tr>
</table>

### Bubbles: booking assistance through text and voice

<table>
  <tr><th>Text booking request</th><th>Voice response</th></tr>
  <tr>
    <td align="center"><a href="docs/screenshots/mobile-chatbot-5.jpg"><img src="docs/screenshots/mobile-chatbot-5.jpg" width="250" alt="Bubbles creates a customer request and explains that staff must weigh and assign machines"></a></td>
    <td align="center"><a href="docs/screenshots/mobile-voice-3.jpg"><img src="docs/screenshots/mobile-voice-3.jpg" width="250" alt="Bubbles voice screen speaking a response about washer and dryer availability"></a></td>
  </tr>
</table>

## Architecture

```mermaid
flowchart LR
    Admin[Admin web app] -->|Inertia and session auth| Backend[Laravel backend]
    Mobile[Customer and staff mobile app] -->|REST API and Sanctum tokens| Backend
    Backend -->|Services and repositories| Database[(MySQL)]
    Backend -->|Machine assignment jobs| Worker[Queue worker]
    Worker --> Database
    Backend -->|Chat, operation, loyalty events| Reverb[Laravel Reverb]
    Reverb --> Admin
    Reverb --> Mobile
    Backend -->|AI tools and transcription| Groq[Groq]
```

| Layer | Stack |
| --- | --- |
| Backend | Laravel 13, PHP, Eloquent, Sanctum, Fortify, Reverb, Laravel AI SDK |
| Web | React 19, TypeScript, Inertia 3, Tailwind CSS 4, Vite Plus, Laravel Wayfinder |
| Mobile | Expo SDK 57, React Native 0.86, Expo Router, TypeScript, NativeWind, Zustand, Axios, Expo SecureStore |
| AI | Groq with `openai/gpt-oss-120b` for Bubbles and forecasting; Groq transcription and device speech synthesis for voice |
| Database | MySQL, versioned migrations, factories, and demo seeders |

Controllers coordinate requests, services handle domain workflows, and repositories encapsulate database queries. Mobile clients use `/api/v1`; Bubbles replies stream from the backend through server-sent events.

```text
cleanqo-system/
├── README.md
├── docs/screenshots/       # Selected application screenshots
├── web/
│   ├── app/                # Domain logic, API, AI agents, and jobs
│   ├── database/           # Migrations, factories, and seeders
│   ├── resources/js/       # Admin UI and public welcome page
│   ├── routes/             # Web routes and versioned API
│   ├── tests/              # Pest tests
│   └── README.md           # Backend and web setup
└── mobile/
    ├── src/app/            # Auth, customer, and staff routes
    ├── src/features/       # Role-specific and shared screens
    ├── src/api/            # HTTP client and endpoint adapters
    ├── src/services/       # Client workflows and voice support
    ├── src/store/          # Zustand state
    └── README.md           # Mobile setup and connection guide
```

## Run locally

Use **PHP 8.4**, **Composer 2**, and **Node.js 22.x (22.13 or newer)** with npm.

1. Run `composer run setup` from `web` as described in the [web and backend guide](web/README.md). The script installs PHP and web dependencies, generates the application key, runs migrations, and builds the frontend.
2. Configure and migrate MySQL, then complete the remaining backend steps in that guide: install Reverb, seed demo data, create the storage link, and rebuild with the Reverb environment values.
3. Start the development processes from `web` with `composer run dev`.
4. Follow the [mobile guide](mobile/README.md) to connect to the backend and start Expo.

The seeders include local admin, staff, and customer accounts for exploring each role. AI features require a server-side Groq key; the booking and management screens can be explored without one.

## Validation

From `web`:

```sh
composer ci:check
npm run build
```

From `mobile`:

```sh
npm run lint
npx tsc --noEmit
```

The backend tests cover authentication and authorization, booking intake and transitions, machine assignment, operation interruptions, messaging, loyalty, reviews, reports, and mocked AI interactions. See the component guides for individual checks.

## License

There is no root `LICENSE` file. `web/composer.json` declares MIT, and `mobile/LICENSE` contains the Expo MIT notice.
