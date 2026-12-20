# Music Angels

A local, bilingual React Native and Expo community app for [Music Angels Inc.](https://www.musicangelsinc.com/). It runs in a centered 430-point frame on desktop web and in Expo Go on iOS. It uses TypeScript, Expo SDK 58, React 19 and React Native 0.88.

## GitHub Pages

[Open the web demo](https://claudelarper66-cloud.github.io/music-angels-app-test/). Changes stay in the current browser. Use sample data only.

The [Pages workflow](.github/workflows/pages.yml) checks and exports the app on pushes to `main`. In Settings → Pages, set the source to GitHub Actions. The workflow sets `PAGES_BASE_PATH` to the repository path for the web export. Local development uses the default Expo paths.

## Run the app

Open a terminal in this directory. Dependencies are already installed in the working copy. For a fresh checkout, use a current Node.js LTS release and run `npm ci` first.

```sh
npx expo start
```

- **PC web** — Press `w` in the Expo terminal. To open the web app directly, use `npm run web`.
- **iPhone** — Install [Expo Go compatible with SDK 58](https://expo.dev/go), connect the phone and PC to the same Wi-Fi network, and scan the terminal QR code with the iPhone Camera. Open the link in Expo Go. Keep Metro running.
- **If the phone cannot reach the PC** — Check that both devices are on the same network. A network with device isolation can prevent LAN connections. Expo also supports `npx expo start --tunnel`, which can require an additional package.
- **Stop** — Press Ctrl+C in the terminal running Expo.

No account, API key or hosted backend is needed. This demo uses fictional profiles, photographs, posts, notes, attendance and events. The demo switcher gives anyone on the device access to every profile. Use sample information only. Each browser origin and each phone has its own storage. Changes do not sync across devices.

## Explore in a few minutes

The first launch starts as **Hannah Park**, an Admin. Select **View as** in the header to switch members on the current tab. The first five choices cover all default roles. The rest let you inspect changes to any individual account.

1. In **Events**, RSVP to *The Art of Listening*. Open the event to reserve a performance slot, enter a piece and select a shift. Tap the attendee photos in the list to open the roster.
2. Join the waitlist for *Violin with Clara Lin*. Switch to **Julian Brooks** and cancel his RSVP. Switch back to **Hannah Park** to see her promoted to Going. Capacity increases also promote members in request order.
3. Choose **By date → Recommended for you**. Open the information icon for scoring details. Use **Event manager → Past → Finding a Singing Tone → Attendance**. Mark Hannah Present. Her verified service increases from 5.5 to 7 hours and the next masterclass moves up in her recommendations. The bulk action applies to the visible results. The CSV always includes the full event roster, walk-ins and waitlist.
4. Switch between **List** and **Calendar** and try **Month** or **Week**. The calendar download icon includes all upcoming events. Individual event pages export just that event. Times use the venue’s clock, Eastern time in Pennsylvania and local Madrid time for Spain. Calendar files store UTC instants.
5. As **Inés Molina**, publish a photo or a link from **Feed**. As **Mia Chen**, react or comment. Staff can remove posts and moderate comments.
6. In **Groups**, review the sample request for *Hospital & Senior Outreach Ensemble*. Try joining *Music Angels in Spain* as **Benjamin Reed** and approving the request as an Admin. Open any group to read updates, browse the roster, or see its events.
7. In **Members**, combine role, member type, chapter, instrument and group filters. Select a member for a service breakdown. **Mentorship** links students with adult mentors. Staff and the two participants can read and add session notes. Ending a pair preserves its notes. Changing a participant’s Student/Adult status prompts before ending their active pairs.
8. In **Settings**, edit your profile, change the language, or review roles. The language setting changes interface labels and date formatting immediately. User-authored content stays in the original language. **Members → Support** and **Settings** link to the official [Donate & Gifting](https://www.musicangelsinc.com/donate) and [Marketplace](https://www.musicangelsinc.com/music-angels-marketplace) pages. Payment takes place outside this app.
9. As Admin, **Settings → Export JSON backup** saves the whole local demo, including member-uploaded pictures and notes. **Reset demo data** replaces local changes with a fresh set of relative dates after confirmation. The backup is an export for inspection or migration. This version has no import workflow.

## Access

| Capability | Admin | Co-Admin | Approved Contributor | Student or Adult Member |
| --- | --- | --- | --- | --- |
| Participate, use groups, edit own profile, react and comment | Yes | Yes | Yes | Yes |
| Write, edit or pin feed posts | Yes | Yes | Feed flag, on by default | Feed flag |
| Manage events and attendance, export CSV | Yes | Yes | Attendance flag | Attendance flag |
| Manage groups, rosters, requests and announcements | Yes | Yes | Groups flag | Groups flag |
| Moderate the feed and manage mentorship pairs | Yes | Yes | No | No |
| View the access matrix | Yes | Yes | No | No |
| Assign roles and flags, export all data, reset | Yes | No | No | No |

The flags are `canPostToFeed`, `canTakeAttendance` and `canManageGroups`. Each can be granted or revoked independently for non-staff accounts. Admin and Co-Admin roles inherit the three capabilities. At least one Admin must remain. Admins manage access from **Settings → Roles & permissions**. Student/Adult status is separate from the administrative role.

## Recommendations and hours

[Recommendation scoring](src/domain/recommendations.ts) is a deterministic 100-point ranking. It does not report a probability. A completed, non-cancelled event has weight 3 for Present, 1 for a confirmed RSVP with no mark, and 0 for Absent, Excused or an unconfirmed place. A historical share divides matching weights by the sum of weights, with a minimum denominator of 3 to limit sparse-history effects.

| Factor | Maximum | How points are earned |
| --- | ---: | --- |
| Category | 30 | 24 × historical category share, plus 6 for a preferred type |
| Location | 20 | 8 for the profile chapter, 8 × chapter share, 4 × venue share |
| Group | 15 | 10 for membership and 5 × host group share |
| Skills | 15 | 10 for one matching instrument or skill, 12 for two or more, plus 3 × historical tag overlap |
| Schedule | 15 | 7.5 × weekday share plus 7.5 × time-of-day share, using the venue’s time zone |
| RSVP momentum | 5 | 3 × occupancy plus up to 2 for recent sign-ups, reaching the cap when the last seven days of active sign-ups equal half the capacity |

The highest contributing factor supplies the explanation. Ties in the total score favor the earlier event. Profile changes, memberships, attendance edits and RSVP changes recalculate the list. Only **completed, non-cancelled events marked Present** contribute to verified hours. The app totals minutes before converting to hours.

## Project structure

| Location | Responsibility |
| --- | --- |
| `index.ts`, `App.tsx`, `src/navigation.ts` | Expo entry, safe areas, tab and detail navigation, demo identity switcher |
| `src/screens/` | Event list, calendar, manager, attendance, publishing, groups, members, mentoring, support and settings |
| `src/components/` and `src/theme/` | Shared controls, date picker, avatars, roster, visual system and system serif fallbacks |
| `src/domain/` | Typed models, permissions, commands, reservations, promotion rules, recommendations and service history |
| `src/data/` | Context, reducer lifecycle, language selection and date-relative sample data |
| `src/repositories/` | AsyncStorage adapter, ordered saves, photo processing, browser downloads and native sharing |
| `src/utils/` | Bilingual labels, venue times and file serialization |
| `tests/` | Automated tests for domain rules, persistence, time zones and exports |
| [Artwork notes](assets/README.md) | Original demo images, generation prompts and local asset paths |

The provider accepts a `CommunityRepository`. The current implementation serializes a versioned snapshot under `@music-angels/community/v1` and queues writes. Member photos are compressed locally. Web downloads use a Blob. On iOS, Expo FileSystem writes a cache file and Expo Sharing opens the system share sheet.

For a hosted deployment, replace the demo identity switcher with Supabase Auth, provide a repository backed by Postgres and use Supabase Storage for uploaded photos. Apply permissions and transactional seat allocation on the server. The current role switcher and reducer checks are for local demonstration. The screens consume the same typed commands and selectors across platforms.

## Verification

```sh
npx tsc --noEmit
npm test
npx expo install --check
npx expo-doctor
npx expo export --platform ios --platform web --output-dir dist
```

`npm run check` combines strict TypeScript checking and the test suite. `npm run format` formats the project source. The iOS export verifies Hermes bundling. To check device-only interactions, open the app in Expo Go, choose a photo, and try the calendar, attendance CSV and backup share sheets on the phone.
