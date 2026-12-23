// Global configuration for GateMarks
window.APP_CONFIG = {
  APP_NAME: "GateIQ",
  DEFAULT_BRANCH: "CS",
  // Change this to your email when connecting Firebase Auth
  ADMIN_EMAIL: "admin@gatemarks.local",

  // Editable GATE timer baseline (Standard GATE: 65 questions in 180 minutes)
  DEFAULT_TIMER_BASELINE: {
    totalExamMinutes: 180,
    totalExamQuestions: 65
  },

  // Set USE_FIREBASE = true after pasting your Firebase config below
  USE_FIREBASE: false,
  firebaseConfig: {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
  }
};
