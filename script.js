import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";

// Sizin Firebase Bilgileriniz
const firebaseConfig = {
    apiKey: "AIzaSyDetu78ht16zc9Ijp47-KT9axVe6CpbSQc",
    authDomain: "lux-oto.firebaseapp.com",
    projectId: "lux-oto",
    storageBucket: "lux-oto.firebasestorage.app",
    messagingSenderId: "481313405000",
    appId: "1:481313405000:web:bad6bf30b713f8661ec07d"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// --- FONKSİYONLAR ---

window.openModal = (id) => {
    closeModals();
    document.getElementById(id).style.display = 'flex';
};

window.closeModals = () => {
    document.querySelectorAll('.modal').forEach(m => m.style.display = 'none');
};

function showAlert(text) {
    const box = document.getElementById('successBox');
    document.getElementById('msg').innerText = text;
    box.style.display = 'flex';
    setTimeout(() => { box.style.display = 'none'; }, 3000);
}

// --- KAYIT VE GİRİŞ ---

document.getElementById('btnReg').onclick = async () => {
    const email = document.getElementById('regEmail').value;
    const pass = document.getElementById('regPass').value;
    const phone = document.getElementById('regPhone').value;

    try {
        const res = await createUserWithEmailAndPassword(auth, email, pass);
        await addDoc(collection(db, "users"), {
            uid: res.user.uid,
            phone: phone,
            email: email
        });
        showAlert("Kayıt Başarılı! Hoşgeldin.");
        closeModals();
    } catch (err) {
        alert("Hata: " + err.message);
    }
};

document.getElementById('btnLog').onclick = async () => {
    const email = document.getElementById('logEmail').value;
    const pass = document.getElementById('logPass').value;
    try {
        await signInWithEmailAndPassword(auth, email, pass);
        showAlert("Giriş Başarılı!");
        closeModals();
    } catch (err) {
        alert("E-posta veya şifre hatalı!");
    }
};

// Google Giriş
document.getElementById('btnGoogle').onclick = async () => {
    const provider = new GoogleAuthProvider();
    try {
        await signInWithPopup(auth, provider);
        showAlert("Google ile Giriş Yapıldı!");
        closeModals();
    } catch (err) { console.error(err); }
};

// Çıkış
window.logout = () => {
    signOut(auth);
    showAlert("Çıkış Yapıldı.");
};

// Kullanıcı Durum Takibi
onAuthStateChanged(auth, (user) => {
    const authSection = document.getElementById('authSection');
    if (user) {
        authSection.innerHTML = `
            <span style="margin-right:10px; color:var(--yellow)">${user.email}</span>
            <button class="auth-btn" onclick="logout()">Çıkış</button>
        `;
    } else {
        authSection.innerHTML = `<button class="auth-btn" onclick="openModal('loginModal')">Giriş / Kaydol</button>`;
    }
});

// --- İLAN VERME ---

window.checkAuthForAd = () => {
    if (!auth.currentUser) {
        openModal('loginModal');
    } else {
        openModal('adModal');
    }
};

document.getElementById('btnUpload').onclick = async () => {
    const brand = document.getElementById('adBrand').value;
    const model = document.getElementById('adModel').value;
    const year = document.getElementById('adYear').value;
    const file = document.getElementById('adImg').files[0];

    if (!brand || !model || !file) {
        alert("Lütfen tüm alanları doldur kanka, fotoğraf altın kural!");
        return;
    }

    const btn = document.getElementById('btnUpload');
    btn.innerText = "Yükleniyor...";
    btn.disabled = true;

    try {
        // Fotoğrafı yükle
        const storageRef = ref(storage, `ilanlar/${Date.now()}_${file.name}`);
        await uploadBytes(storageRef, file);
        const downloadURL = await getDownloadURL(storageRef);

        // Firestore'a kaydet
        await addDoc(collection(db, "ads"), {
            brand,
            model,
            year,
            img: downloadURL,
            userId: auth.currentUser.uid,
            timestamp: serverTimestamp()
        });

        showAlert("İlanın Başarıyla Yayınlandı!");
        closeModals();
        loadAds();
    } catch (err) {
        alert("Hata oluştu: " + err.message);
    } finally {
        btn.innerText = "İlanı Yayınla";
        btn.disabled = false;
    }
};

// --- İLANLARI ÇEKME ---

async function loadAds() {
    const querySnapshot = await getDocs(collection(db, "ads"));
    const adList = document.getElementById('adList');
    adList.innerHTML = "";
    
    querySnapshot.forEach((doc) => {
        const ad = doc.data();
        adList.innerHTML += `
            <div class="ad-card">
                <img src="${ad.img}" alt="${ad.brand}">
                <div class="ad-card-info">
                    <h3 style="color:var(--yellow); margin:0;">${ad.brand} ${ad.model}</h3>
                    <p style="color:#aaa; margin:5px 0;">Yıl: ${ad.year}</p>
                </div>
            </div>
        `;
    });
}

// Sayfa açıldığında ilanları yükle
loadAds();