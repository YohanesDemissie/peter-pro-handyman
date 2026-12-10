# Good Hands Home & Repair Co. — starter website

A static, multi-page website starter for the Modern Independent Craftsman concept.

## Run locally
Run a simple local server from this directory (needed for browser modules):

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000. For the editor locally, open `http://localhost:8000/admin.html`; the `/signin` rewrite works after deploying to Firebase Hosting.

## Pages
- `index.html` — Home
- `about.html` — About
- `services.html` — Services
- `reviews.html` — Reviews
- `contact.html` — Contact

## Customize before launch
The site copy and service descriptions were supplied by the owner. Confirm project scope, licensing, insurance, and service area before publishing new claims. The Reviews page can display customer reviews added through the private editor. Only publish review text with the customer's permission.

The contact form opens the visitor's email application to Peter's professional email address. The site editor uses Firebase Authentication, Cloud Firestore, Cloud Storage, and Firebase Hosting.

## Design system
All theme colors, fonts, and layout tokens are in `assets/css/style.css` under `:root`.

## Images and fonts
The site uses locally stored owner-supplied photos and Google Fonts.

## Firebase content editor setup

The private content manager is served at `/signin` by Firebase Hosting. It manages customer reviews and Services entries. On the first authorized sign-in, it seeds the Services list into Firestore. The Services and Reviews pages read editable records from Firestore; the About page remains static HTML. Uploaded service photos are stored in Cloud Storage. Firestore rules are deployed; local Storage rules are configured to allow public image reads and restrict writes to the verified email/password account `peterprohandyman@gmail.com`. Deploy the Storage rules after initializing the default bucket. The editor URL is not the security boundary; Firebase rules enforce access.

Before the editor can sign in or upload photos:

1. Register a Firebase Web app. Its values from the root `.env` are copied into `assets/js/firebase-config.js`; update that browser config if the project values change. Firebase web config is client-side configuration; never put a service-account key in the site.
2. Enable Email/Password as a sign-in provider in Authentication and add the live site domain (and `localhost` when developing) to authorized domains.
3. Create a Cloud Firestore database and a default Cloud Storage bucket. Cloud Storage for Firebase currently requires the Blaze pay-as-you-go plan, so configure budget alerts before enabling uploads. [Firebase Storage plan requirement](https://firebase.google.com/docs/storage/gcp-integration).
4. Deploy the included Firestore and Storage rules: `firebase deploy --only firestore:rules,storage`.
5. Select the Firebase project with the Firebase CLI, then deploy Hosting: `firebase deploy --only hosting`. The Hosting rewrite maps `/signin` to the private editor page. If this site stays on a different hosting provider, configure an equivalent rewrite there.

On Peter's first authorized sign-in, the editor imports the Services list once. The editor then provides Edit Services and Edit Reviews links. About content remains in about.html and is not read from Firestore. Review text is not seeded.
