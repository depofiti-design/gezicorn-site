import { initializeApp } from 'firebase/app';
import { initializeFirestore } from 'firebase/firestore';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'fs';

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
// GitHub Actions runner'larında varsayılan WebChannel akışı bazen hiç bağlanmadan asılı kalıyor
// (11 Aralık 2026: apply-pending.yml iki gün üst üste 6 saat sonra iptal edildi, build-static.js
// getDocs çağrısından sonra hiç çıktı vermedi). Long polling'e otomatik geçiş bunu engelliyor.
export const db = initializeFirestore(app, { experimentalAutoDetectLongPolling: true });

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
export let canWrite = false;
if (c) {
  try { await signInWithEmailAndPassword(getAuth(app), c.email, c.password); canWrite = true; }
  catch (e) { console.error('Firebase yazar girişi başarısız:', e.code || e.message); }
}

// Yazma yetkisi yoksa (bulut rutini gibi şifresiz ortam) kayıt scripts/pending/ altına bırakılır;
// GitHub Actions "apply-pending" işi şifreyle Firestore'a ekler, sayfaları üretir, push'lar.
export function queuePending(kind, name, data) {
  const dir = new URL('./pending/', import.meta.url);
  mkdirSync(dir, { recursive: true });
  const f = new URL(`./${kind}-${String(name).replace(/[^a-z0-9-]/gi, '-').slice(0, 80)}.json`, dir);
  writeFileSync(f, JSON.stringify(data, null, 2));
  console.log(`Yazma yetkisi yok: kayıt bekleme kuyruğuna alındı (scripts/pending/${kind}-...json). ` +
    'Bu dosyayı commit + push et; GitHub Actions ekleyip sayfayı yayınlar.');
}
