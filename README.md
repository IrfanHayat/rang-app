# rang

rang is a mobile social app: photo feed, stories, reels, explore, profiles, chat, and a teal verification subscription. The interface follows the product mockups — warm cream surfaces, teal actions, a sunflower-gold petal on the mark, and the line “See the world in colour.”

```
server/     Express + Mongoose + Socket.io API
mobile/     Expo (SDK 58) + TypeScript app
render.yaml Render web service for the API
```

## Requirements

- Node.js 20 or newer
- A MongoDB database (local, or [MongoDB Atlas](https://www.mongodb.com/atlas))
- For a device build: [Expo](https://docs.expo.dev/) and an [EAS](https://docs.expo.dev/eas/) account

## Run it locally

### API

```bash
cd server
cp .env.example .env
# set MONGODB_URI and JWT_SECRET
npm install
npm run seed
npm start
```

The API listens on `0.0.0.0:$PORT` (default `4000`). On startup it seeds the demo accounts only when the `users` collection is empty, so a fresh Render database is populated once and later boots leave existing data alone.

`npm run seed` clears the rang collections in that database and loads the sample people, posts, stories, reels, a sponsored post, notifications, and chats. It refuses to run when `NODE_ENV=production` unless you also set `SEED_CONFIRM=yes`.

### App

```bash
cd mobile
cp .env.example .env
npm install
npx expo start
```

If `EXPO_PUBLIC_API_URL` is unset, the app uses `https://rang-api.onrender.com`. Set it when the API is on your machine:

| Where the app runs | API URL |
| --- | --- |
| iOS simulator | `http://localhost:4000` |
| Android emulator | `http://10.0.2.2:4000` |
| A physical phone | `http://<your-lan-ip>:4000` |

Android cleartext HTTP is enabled so a local API works. Point a release build at the HTTPS Render URL instead.

### Demo login

Every sample account uses the password `RangDemo123`. The login screen is filled in for Hira.

| Username | Who |
| --- | --- |
| `hira.malik` | You — photographer in Lahore |
| `bilal.trails` | Verified travel creator |
| `mehr.draws` | Verified, story “chasing the last light” |
| `sana.eats` | Sunday biryani |
| `hamza.frames` | Hunza post and the open chat |
| `zain.moves` | Paratha reel |
| `stridelab.pk` | Sponsored Feather Run 2 |

## Checks

```bash
cd server && npm test
cd mobile && npx tsc --noEmit
```

The API tests boot Express on a real port, hit `/health`, and cover auth, feed (including a sponsored post), likes, comments, bookmarks, boosts, follow, explore, stories (including expiry), chat, and the RevenueCat webhook. They use `mongodb-memory-server`, so they do not touch your Atlas cluster.

## API

Authenticated routes expect `Authorization: Bearer <jwt>`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | `{ ok, db }` — `db` is `connected` or `disconnected` |
| POST | `/api/auth/signup` | Create an account |
| POST | `/api/auth/login` | Username or email, plus password |
| POST | `/api/auth/forgot` | Generic reset acknowledgement (no mailer) |
| GET | `/api/auth/me` | Current user |
| GET | `/api/auth/username/:username` | Availability |
| GET | `/api/feed` | Posts from people you follow, with a sponsored slot |
| GET | `/api/reels` | Reels. `?filter=following` limits to people you follow |
| GET/POST | `/api/stories` | Active stories (24h). `POST /:id/view` records a view |
| POST | `/api/posts` | Create a photo or reel |
| GET/PATCH/DELETE | `/api/posts/:id` | Read (with comments), edit, delete |
| POST | `/api/posts/:id/like` | Toggle like |
| POST | `/api/posts/:id/bookmark` | Toggle bookmark |
| POST | `/api/posts/:id/share` | Increment shares |
| POST | `/api/posts/:id/boost` | Author-only boost |
| GET/POST | `/api/posts/:id/comments` | List and add comments |
| POST | `/api/comments/:id/like` | Toggle a comment like |
| GET | `/api/explore` | `?q=` and `?topic=` (`food`, `travel`, `art`, `pets`) |
| GET | `/api/media/library` | Sample camera roll for the create flow |
| GET/PATCH | `/api/users/me` | Edit profile, settings, `revenueCatAppUserId` |
| POST | `/api/users/me/password` | Change password |
| GET | `/api/users/suggested` | People to follow |
| GET | `/api/users/:username` | Profile and recent posts |
| POST/DELETE | `/api/users/:username/follow` | Follow or unfollow. Private accounts create a request |
| POST | `/api/users/:username/accept` | Accept a follow request |
| DELETE | `/api/users/:username/follower` | Remove someone from your followers |
| GET | `/api/users/:username/followers` | Followers |
| GET | `/api/users/:username/following` | Following |
| GET | `/api/users/:username/subscribers` | Creator subscribers |
| POST | `/api/users/:username/subscribe` | Toggle a creator subscription |
| GET | `/api/notifications` | Activity, unread count, follow requests |
| POST | `/api/notifications/read-all` | Mark activity read |
| GET/POST | `/api/conversations` | Inbox, or open a chat with `{ username }` |
| GET/POST | `/api/conversations/:id/messages` | History and send |
| POST | `/api/webhooks/revenuecat` | Subscription webhook |

Chat is also live over Socket.io. Connect with `auth.token` set to the JWT, `conversation:join` a conversation id, and listen for `message:new` and `typing`.

## MongoDB Atlas

1. Create a free cluster and a database user.
2. Network access: allow your IP for local development. For Render, allow `0.0.0.0/0` or the [Render egress ranges](https://render.com/docs/static-outbound-ip-addresses).
3. Copy the SRV connection string into `MONGODB_URI`, with the database name `rang`:

```
mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/rang?retryWrites=true&w=majority
```

4. From `server/`, run `npm run seed`, then `npm start`.

## Render

`render.yaml` at the repo root defines one Node web service, `rang-api`, with `rootDir: server`.

| Variable | How it’s set |
| --- | --- |
| `MONGODB_URI` | You paste the Atlas string (`sync: false`) |
| `JWT_SECRET` | Generated by Render |
| `REVENUECAT_WEBHOOK_SECRET` | Generated by Render — copy the same value into the RevenueCat webhook |

Health check path is `/health`. The process binds `0.0.0.0:$PORT`.

After the first successful deploy, set the app’s `EXPO_PUBLIC_API_URL` to the service URL, for example `https://rang-api.onrender.com`.

## RevenueCat

The verified screen sells the entitlement **`verified`**, with a monthly package and a yearly package (`$rc_monthly` / `$rc_annual`, or any monthly and annual packages in the current offering).

1. Create a project and add the Android app id `com.techbotnet.rang` (iOS bundle id is the same).
2. Add the entitlement `verified`, attach the monthly and yearly products, and put both packages in the current offering.
3. Android builds already fall back to the public rang SDK key (`goog_FTTdwXFukjjoMaiwXNubPQdLWmP`, project `7662f31f`, package `com.techbotnet.rang`). Set `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` only to override it. iOS still needs its own public key:

```
EXPO_PUBLIC_REVENUECAT_IOS_KEY=appl_...
```

4. Webhook URL: `https://<your-service>/api/webhooks/revenuecat`
   Authorization header: `Bearer <REVENUECAT_WEBHOOK_SECRET>`

The app calls `Purchases.logIn` with the user’s id and stores that id on `revenueCatAppUserId`. The webhook is what sets `isVerified` and `verifiedUntil`.

| Event | Effect |
| --- | --- |
| `INITIAL_PURCHASE`, `RENEWAL`, `UNCANCELLATION`, `PRODUCT_CHANGE`, `NON_RENEWING_PURCHASE`, `SUBSCRIPTION_EXTENDED`, `TEMPORARY_ENTITLEMENT_GRANT` | `isVerified: true` |
| `CANCELLATION` | Access stays until `EXPIRATION` |
| `EXPIRATION` | `isVerified: false` |

Events for a different entitlement are ignored. Unknown app user ids return 200 so RevenueCat does not retry forever.

If the keys are empty, or the binary is Expo Go (the native store module is absent), the verified screen still shows the Rs 999 / Rs 8,999 plans and a short notice. Subscribe and Restore do not throw. Purchases themselves need a [development or preview build](https://docs.expo.dev/develop/development-builds/introduction/).

Restore is on the verified screen. Cancelling the store sheet does not show an error. The teal tick on your own profile follows `customerInfo.entitlements.active.verified` as well as the server flag.

## Android APK

`mobile/app.json` sets the Android package and iOS bundle id to `com.techbotnet.rang`. The display name is `rang`. `mobile/eas.json` builds an APK for the `preview` and `production` profiles.

```bash
cd mobile
npx eas-cli login
npx eas-cli build --platform android --profile preview
```

Put `EXPO_PUBLIC_API_URL` and the RevenueCat keys in an EAS environment (or a committed-free `.env` that EAS can read) before the build. Install the APK from the EAS build page.

`npx expo start` is enough for UI work in Expo Go. Account creation, the feed, chat, and the verified screen’s fallback all run there. The store purchase button needs the EAS build.

A push to `main` also runs `.github/workflows/build-android-apk.yml`, which prebuilds the Android project and uploads a signed `app-release.apk` artifact named `rang-app-apk`. The workflow bakes in `EXPO_PUBLIC_API_URL` (default `https://rang-api.onrender.com`) and `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` (default `goog_FTTdwXFukjjoMaiwXNubPQdLWmP`). A workflow input or the repository variable of the same name overrides that key.
