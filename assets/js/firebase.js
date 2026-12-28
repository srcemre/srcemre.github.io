import { observeCard } from "./analytics/card.js";

export const firebaseConfig = {
  apiKey: "__FIREBASE_API_KEY__",
  authDomain: "__FIREBASE_AUTH_DOMAIN__",
  projectId: "__FIREBASE_PROJECT_ID__",
  storageBucket: "__FIREBASE_STORAGE_BUCKET__",
  messagingSenderId: "__FIREBASE_MESSAGING_SENDER_ID__",
  appId: "__FIREBASE_APP_ID__",
  measurementId: "__FIREBASE_MEASUREMENT_ID__"
};

async function connect() {
  const [{ initializeApp }, { getAnalytics, isSupported, logEvent }] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/12.5.0/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/12.5.0/firebase-analytics.js")
  ]);
  if (!await isSupported()) return null;
  const analytics = getAnalytics(initializeApp(firebaseConfig));
  return (name, params) => logEvent(analytics, name, params);
}

const { apiKey, appId, projectId } = firebaseConfig;
if ([apiKey, appId, projectId].every(value => value && !value.startsWith("__FIREBASE_"))) {
  // Listen immediately so early clicks aren't lost while the SDK downloads.
  const ready = connect().catch(() => null);
  observeCard((name, params) => {
    ready.then(send => send?.(name, params));
  });
}
