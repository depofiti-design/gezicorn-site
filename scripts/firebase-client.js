import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { readFileSync, existsSync } from 'fs';

// Web anahtarı herkese açık olacak şekilde tasarlanmıştır; güvenlik Firestore kurallarıyla sağlanır.
const firebaseConfig = {
  apiKey: "AIzaSyBTMRufCWKbfrLBN3WiVDWCjzrpxMhrFmc",
  authDomain: "gezicorn.firebaseapp.com",
  projectId: "gezicorn",
  storageBucket: "gezicorn.firebasestorage.app",
  messagingSenderId: "542127745680",
  appId: "1:542127745680:web:c59e7919eb0e78865c0615"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

// Yazma yetkisi (8 Aralık 2026): Firestore kuralları yazmayı sadece "yazar" hesabına açıyor.
// Kimlik bilgisi sırasıyla: ortam değişkenleri (GitHub Actions / bulut rutini) ya da yerel gitignore'lu dosya.
// Bilgi yoksa sadece okuma yapılabilir, yazma denemesi "permission-denied" verir.
function creds() {
  if (process.env.GZ_WRITER_EMAIL && process.env.GZ_WRITER_PASSWORD) {
    return { email: process.env.GZ_WRITER_EMAIL, password: process.env.GZ_WRITER_PASSWORD };
  }
  const f = new URL('./firebase-writer.local.json', import.meta.url);
  if (existsSync(f)) {
    const j = JSON.parse(readFileSync(f, 'utf8'));
    return { email: j.email, password: j.password };
  }
  return null;
}
const c = creds();
if (c) {
  try { await signInWithEmailAndPassword(getAuth(app), c.email, c.password); }
  catch (e) { console.error('Firebase yazar girişi başarısız:', e.code || e.message); }
}
