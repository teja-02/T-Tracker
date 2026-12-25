# T Tracker

**T Tracker** is a private, multi-format personal reading tracker built to log and manage reading progress across three distinct mediums—**Published Works**, **Manhwa**, and **Fanfiction**—without merging them into a single cluttered list.
Built with **React**, **Vite**, **Tailwind CSS**, and **Firebase**, and deployed on **Vercel** for seamless real-time syncing across desktop and mobile.

## Core Features

- **Three Siloed Workspaces:** Instant tab switching between **Published Works**, **Manhwa**, and **Fanfic**, each with isolated databases, custom shelves, tailored metadata fields, and dedicated KPI metrics.
- **Privacy-First Fanfic Tracking:** Designed specifically for non-profit fanworks with zero public feeds or social sharing—all ratings, word counts, and notes remain strictly private.
- **Fast Progress Logging:** One-tap +1 chapter/page increment buttons, flexible progress tracking (`Pages`, `Chapters`, `Percentage`, or `Current / ?` for ongoing works), and automatic finish-date prompts.
- **Real-Time Cross-Device Sync:** Powered by **Firebase Authentication (Google Sign-In)** and **Cloud Firestore**, keeping reading logs updated in real time across laptop and phone.
- **Data Portability & Offline Fallback:** Built-in **Export JSON** and **Import JSON** backup tools alongside `localStorage` fallback support.
- **Sleek Dark-First UI:** High-contrast dark mode by default (with a light mode toggle), tabular numbers (`tabular-nums`), and distinct workspace accent colors (Amber, Cyan, and Violet).

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS (`@tailwindcss/vite`), Lucide Icons
- **Backend & Auth:** Firebase Authentication (Google Provider), Cloud Firestore
- **Hosting & CI/CD:** GitHub + Vercel

## Local Development Setup


### 1. Prerequisites

- **Node.js** (v20+ recommended)
- A **Firebase** project with **Google Authentication** and **Cloud Firestore** enabled

### 2. Install Dependencies

Navigate into the `t-tracker` directory and install packages:
##### bash
```
cd t-tracker
npm install
```
###### Use code with caution.
*(Core dependencies include `react`, `lucide-react`, `firebase`, `tailwindcss`, and `@tailwindcss/vite`.)*


### 3. Configure Firebase

In `src/App.jsx`, ensure your `firebaseConfig` object contains your Firebase web app credentials:
##### javascript
```
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```
###### Use code with caution.

#### Recommended Firestore Security Rules

Ensure your Firestore database restricts read/write access strictly to the authenticated user:

##### javascript
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```
###### Use code with caution.

### 4. Run Locally

Start the Vite development server:

##### bash
```
npm run dev
```
###### Use code with caution.

Open `http://localhost:5173` in your browser.

### Deployment (Vercel)

1. Push changes to the private GitHub repository.
2. In Vercel, import the repository and set the Root Directory to `t-tracker`.
3. Deploy with default Vite build settings (`npm run build → dist`).
4. Add your live `.vercel.app` domain under **Firebase Console → Authentication → Settings → Authorized domains** to enable Google Sign-In on mobile and desktop.

### Future Roadmap (V2+)

- **Granular Review Engine:** Quarter-star ratings, mood tags, pacing sliders, and trope tagging.
- **Custom Sorting & Filtering:** Multi-tag filtering and word-count sorting for fanfiction and serialized series.
