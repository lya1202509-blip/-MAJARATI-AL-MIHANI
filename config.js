// Firebase configuration for Majarati Al-Mihani
const firebaseConfig = {
  apiKey: "AIzaSyAJaLb_d1jmaOKUjIgbojzV9uNilQ_EJsk",
  authDomain: "majarati-al-mihani-v2.firebaseapp.com",
  projectId: "majarati-al-mihani-v2",
  storageBucket: "majarati-al-mihani-v2.firebasestorage.app",
  messagingSenderId: "261365791887",
  appId: "1:261365791887:web:4fdc419698ff058364c4fa",
  measurementId: "G-158SLG3F83"
};
if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
window.firebaseAuth = firebase.auth();
window.firebaseDb = firebase.firestore();
