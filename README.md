# GenZ Boys Hostel — Website

Files:
- `index.html` + `style.css` + `app.js` — public homepage + resident portal
- `admin.html` + `admin.js` — admin panel (add/edit/delete residents, edit live notice board)
- `firebase-config.js` — your Firebase project config (already filled in)

Ye ek plain HTML/CSS/JS site hai — koi build step nahi chahiye. Bas files ko kisi bhi static host
(Firebase Hosting, Netlify, Vercel, GitHub Pages) par upload kar dein, ya local test ke liye
VS Code me "Live Server" extension use karein (seedha file:// khol ke Firebase modules kaam nahi karenge,
ek local/http server chahiye).

## 1. Firestore Database on karo

Firebase Console → **genz-boys-hostel** project → **Build → Firestore Database → Create database**
→ "Start in test mode" select karo (baad me rules change karenge).

Do collections banenge (automatically ban jayengi jab data save hoga):
- `residents` — har document ka ID resident ka number hai (e.g. `0042`), fields: `name`, `roomNo`, `rent`, `depositStatus`, `joinDate`, `payments` (array)
- `settings` — ek document `noticeBoard` jisme homepage ka live stat-board data hai (`roomsLeft`, `wifiSpeed`, `messTiming`, `curfew`)

Aapko manually kuch nahi banana — admin panel se add karoge to khud ban jayega.

## 2. Authentication on karo (admin login ke liye)

Firebase Console → **Build → Authentication → Get started → Sign-in method → Email/Password → Enable**

Phir **Authentication → Users → Add user** se apna admin email/password bana lo
(e.g. `admin@genzhostel.com`). Yehi credentials `admin.html` par login karne ke liye use honge.

## 3. Security Rules (IMPORTANT — production ke liye zaroori)

Test mode me rules 30 din baad expire ho jate hain aur sab kuch open rehta hai. Firestore Database →
**Rules** tab me jaake ye paste karo:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Residents: koi bhi apna record padh sakta hai (Resident ID pata hone par),
    // lekin sirf logged-in admin likh/edit/delete kar sakta hai.
    match /residents/{residentId} {
      allow read: if true;
      allow write: if request.auth != null;
    }

    // Notice board: sabko dikhega, sirf admin update kar sakta hai.
    match /settings/{doc} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

Ye rule ensure karta hai ki koi bhi random banda residents ka data delete/edit nahi kar sakta —
sirf login kiya hua admin.

**Note:** `allow read: if true` ka matlab hai koi bhi Resident ID guess/type karke uska data dekh
sakta hai (jaise CozyStay reference site me hota hai). Agar aap chahte ho ki sirf registered residents
hi apna data dekh paayein (extra security), bata dena — main OTP/phone-number based verification bhi
add kar sakta hoon.

## 4. Real photos daalna

`index.html` ke gallery section me abhi placeholder boxes hain. Real photos daalne ke liye:
1. Firebase Storage on karo, ya photos ko `/images` folder me daal ke host karo
2. `index.html` ke `.gallery-grid` wale div's ko `<img src="...">` se replace kar do

## 5. Deploy (sabse aasan tarika)

Firebase Hosting use karna best hai kyunki config already same project ka hai:

```
npm install -g firebase-tools
firebase login
firebase init hosting   # public directory: yahi folder select karo
firebase deploy
```

Isse aapko ek live `.web.app` URL mil jayega jo sabke saath share kar sakte ho.

## Kya kya kaam karta hai

✅ Homepage — hero, facilities, gallery, live notice board (Firestore-backed)
✅ Resident Portal — Resident ID daal ke deposit status + payment history dekhna
✅ Admin Panel (`admin.html`) — login required, residents add/edit/delete, notice board update
✅ Fully responsive (mobile/tablet/desktop)
