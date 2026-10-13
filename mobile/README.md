# CleanQo Mobile

The Expo app provides customer and staff workflows backed by CleanQo's Laravel API. Authentication selects the role-specific experience after sign-in.

[Project overview and screenshots](../README.md) · [Web and API setup](../web/README.md)

## Requirements

- Node.js 22.x, version 22.13 or newer, and npm.
- An Android device/emulator or iOS device/simulator with a compatible Expo client or development build.
- The Laravel API and Reverb server configured and running as described in the web guide.
- A backend OpenAI API key to use Bubbles text and voice.

The project uses **Expo SDK 57**, **React Native 0.86**, and **React 19**. Use a client/build compatible with the locked dependencies.

## Installation

From the repository root:

```sh
cd mobile
npm ci
```

Create `.env` from `.env.example` if it does not already exist. In PowerShell:

```powershell
Copy-Item .env.example .env
```

On macOS or Linux:

```sh
cp .env.example .env
```

### Backend connection

For an Android emulator on the same computer:

```dotenv
EXPO_PUBLIC_API_URL=http://10.0.2.2:8000/api/v1
```

For a physical phone, replace the host with your computer's actual LAN address, for example:

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.1.50:8000/api/v1
```

The phone and computer must be able to reach each other. Allow the local API and WebSocket ports through your firewall and keep the Laravel server listening on `0.0.0.0` for phone access.

| Target                                | Backend host                     |
| ------------------------------------- | -------------------------------- |
| Android emulator                      | `10.0.2.2`                       |
| iOS simulator on the backend computer | `localhost`                      |
| Physical Android or iOS device        | Computer's reachable LAN address |
| Expo web on the backend computer      | `localhost`                      |

`src/config/env.ts` rewrites `localhost` to `10.0.2.2` on Android. For a physical Android phone, set the LAN address explicitly. Keep `/api/v1` in the API URL.

The mobile client derives the WebSocket host from the API URL and uses port `8080` with HTTP by default. Before testing messaging, match the public app key used in [`src/utils/echo.ts`](src/utils/echo.ts) to the backend's `REVERB_APP_KEY`. The current fallback key is specific to the original installation; `php artisan reverb:install` generates a different key for a fresh installation. Also match the port and scheme if your server differs from the defaults. The Reverb app key is a public client identifier; keep the Reverb secret and OpenAI key on the backend.

## Development

Start the backend development processes first, then run from `mobile`:

```sh
npx expo start
```

Open the project with a compatible Expo client or development build. Other launch scripts are:

```sh
npm run android
npm run ios
npm run web
```

The iOS simulator requires macOS. `npm run web` is a browser preview; verify microphone, attachments, speech, keyboard behavior, and sharing on your intended native target.

After changing environment variables, stop Expo and restart it. To clear Metro's cache:

```sh
npx expo start --clear
```

### Demo accounts

After seeding the backend, use `customer@cleanqo.com` or `staff@cleanqo.com` with the local demo password `password`. Admin management is in the web dashboard. See the [backend account table](../web/README.md#initialize-local-data).

## Role experiences

### Customer

- Service selection and active laundry shortcuts.
- Self-service or drop-off requests with optional add-ons and a payment method.
- Laundry tickets with intake status, stages, assigned machines, and pickup estimates.
- Staff conversations with text, photos, files, typing indicators, and read receipts.
- History, receipt viewing/sharing, reviews, loyalty card, and account preferences.

Requests start awaiting staff weighing. Weight, final price, and machine assignment are confirmed at intake.

Customers can submit and edit reviews for their completed, paid bookings. Editing a review does not award additional loyalty points.

### Staff

- Booking queue and assigned work, with walk-in and customer intake.
- Measured weights and load counts, machine assignment, and service-stage actions.
- Washer and dryer monitoring, unloading, status changes, and pickup handover.
- Customer/admin messaging, booking reviews, and account preferences.
- Shop operation controls, interruption handling, and pickup estimate review.

### Bubbles

Both roles can ask about services and request bookings through text or recorded voice. Staff also has tools for booking, machine, supply, and shop-operation queries/actions. Backend tools enforce role-specific access.

Expo Audio records voice input, which is sent to Laravel for OpenAI transcription. Replies stream from the API; Expo Speech provides device speech synthesis. Grant microphone permission when requested. Voice quality depends on the installed device voices.

## Source structure

| Path                    | Responsibility                                                                |
| ----------------------- | ----------------------------------------------------------------------------- |
| `src/app`               | Expo Router entry points and auth/customer/staff routes                       |
| `src/features/customer` | Customer home, laundry, booking, and receipt UI                               |
| `src/features/staff`    | Staff home, intake, bookings, and machines                                    |
| `src/features/shared`   | Bubbles, chat, booking controls, reviews, and profile UI                      |
| `src/api`               | Axios client, bearer-token requests, and streamed AI endpoints                |
| `src/services`          | Account, booking, messaging, preferences, and voice workflows                 |
| `src/store`             | Zustand sessions, bookings, machines, chat, and Bubbles state                 |
| `src/localization`      | English/Tagalog text, preference persistence, and account synchronization     |
| `src/hooks`             | Realtime subscriptions, typing/read receipts, operation state, and navigation |
| `src/config`            | API and connection URL resolution                                             |
| `src/utils`             | SecureStore persistence, Echo, dates, and attachment URLs                     |

Authentication is persisted through Expo SecureStore on native devices and localStorage in the web preview. The app calls `/api/v1` using Sanctum bearer tokens and authorizes private Reverb channels through `/api/broadcasting/auth`.

## Checks

```sh
npm run lint
npx tsc --noEmit
npm run format:check
```

API and domain behavior is covered by the backend Pest tests in `web/tests`. There is currently no dedicated mobile automated test script in `package.json`.

## Troubleshooting

| Symptom                              | Check                                                                                                                      |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| Login or requests fail on a phone    | Confirm the LAN IP, `/api/v1` URL, running backend, and port 8000. Phone `localhost` refers to the phone itself.           |
| New messages do not arrive           | Check that Reverb is running and the public app key, host, port, and scheme used in `src/utils/echo.ts` match the backend. |
| Voice recording fails                | Check microphone permission and native client/build compatibility.                                                         |
| Attachments do not load              | Check the backend storage link and reachable `APP_URL`.                                                                    |
| Bubbles is busy or unavailable       | Check the backend OpenAI key and provider quota. Review existing bookings before repeating a booking prompt.                 |
| Old URLs remain after editing `.env` | Restart Expo with `npx expo start --clear`.                                                                                |
