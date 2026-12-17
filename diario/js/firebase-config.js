export const firebaseConfig = Object.freeze({
  apiKey: '',
  authDomain: '',
  projectId: '',
  appId: '',
});

export const firebaseConfigured = Object.values(firebaseConfig).every(Boolean);
