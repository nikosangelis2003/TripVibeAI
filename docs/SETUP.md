# Οδηγίες ανεβάσματος στο repository

Οδηγίες με σειρά, για να μπει η δουλειά του recommender στο
`nikosangelis2003/TripVibeAI`. Διάβασε πρώτα το §0 — εκεί ορίζεται ποιος κάνει τι.

> Τα σχόλια μέσα στον κώδικα είναι στα αγγλικά, σκόπιμα: ο κώδικας είναι φορητός
> και μπορεί να τον διαβάσει οποιοσδήποτε. Αυτό το αρχείο είναι οδηγίες για εσάς
> δύο, γι' αυτό είναι στα ελληνικά. Οι τεχνικοί όροι (branch, commit, merge)
> μένουν αμετάφραστοι επειδή έτσι χρησιμοποιούνται στην πράξη.

---

## 0. Ποιος κάνει τι

Ο φθηνότερος καταμερισμός, που διατηρεί και το review:

| Βήμα | Ποιος |
|---|---|
| Push ενός branch με όλα τα αρχεία | ο συνεργάτης (collaborator) |
| Άνοιγμα pull request | ο συνεργάτης |
| Review του diff και merge | **ο ιδιοκτήτης του repo** |
| Ενεργοποίηση GitHub Pages (§6) | **ο ιδιοκτήτης του repo** |

Ο ιδιοκτήτης χρειάζεται μόνο να διαβάσει ένα diff και να κάνει δύο κλικ. Η
εναλλακτική — να ανεβάσει εκείνος εννέα αρχεία με το χέρι — είναι περισσότερη
δουλειά γι' αυτόν **και** χάνει το review.

**Μην κάνεις commit απευθείας στο default branch ενός repo που δεν είναι δικό σου.**

---

## 1. Προϋποθέσεις — έλεγξέ τις πριν ανεβάσεις οτιδήποτε

**Node 20.19 ή νεότερο.**

```bash
node --version
```

**`"type": "module"` στο `package.json`.** Τα modules μέσα στο `src/lib/` είναι
ES modules με κατάληξη `.js`. Το Node αποφασίζει πώς θα διαβάσει ένα `.js` από το
κοντινότερο `package.json`. Χωρίς αυτό το πεδίο, παλιότερες εκδόσεις Node σκάνε
με `SyntaxError: Unexpected token 'export'` όταν τρέχει το evaluation harness.

```json
{
  "type": "module"
}
```

Τα projects που φτιάχτηκαν με Vite το έχουν ήδη. Αν η προσθήκη χαλάσει το build
(το Create React App μπορεί να επηρεαστεί), πες το αντί να αφαιρέσεις το harness
— υπάρχουν άλλες λύσεις, αλλά εξαρτώνται από το toolchain.

**Επιβεβαίωσε τις διαδρομές.** Οι οδηγίες υποθέτουν ότι το κύριο component είναι
στο `src/App.jsx`. Αν είναι `src/App.tsx`, ή μέσα σε `src/components/`, οι δύο
γραμμές import στην αρχή του νέου `App.jsx` πρέπει να αλλάξουν:

| Το component βρίσκεται σε | Διαδρομή import |
|---|---|
| `src/App.jsx` | `./lib/catalog` ← όπως παραδίδεται |
| `src/components/App.jsx` | `../lib/catalog` |

---

## 2. Κατάλογος αρχείων

Δέκα αρχεία. **Εννέα είναι νέα. Ένα αντικαθιστά υπάρχον.**

| # | Διαδρομή | Νέο ή αντικατάσταση | Τι είναι |
|---|---|---|---|
| 1 | `src/lib/catalog.js` | νέο | Κατάλογος μερών, ταξινομία ενδιαφερόντων, κατηγορίες τιμής, συμβάσεις μονάδων. Μοναδική πηγή αλήθειας |
| 2 | `src/lib/recommender.js` | νέο | Το μοντέλο: υπολογισμός IDF, cosine scoring, εξηγήσεις, cold-start prior, και ο παλιός τύπος που κρατείται ως μετρημένο baseline |
| 3 | `eval/metrics.js` | νέο | NDCG@k, Precision@k, Average Precision, seeded PRNG |
| 4 | `eval/qrels.js` | νέο | 20 graded relevance judgments + το annotation protocol |
| 5 | `eval/run.mjs` | νέο | Το harness. Συγκρίνει κάθε κανόνα βαθμολόγησης με baselines |
| 6 | `src/App.jsx` | **ΑΝΤΙΚΑΤΑΣΤΑΣΗ** | Ενοποιημένο UI. Κάνει import τα 1 και 2 αντί να κρατά δικά του αντίγραφα |
| 7 | `demo/index.html` | νέο | Αυτόνομο prototype, χωρίς build step |
| 8 | `docs/RECOMMENDER.md` | νέο | Μεθοδολογία, αποτελέσματα, περιορισμοί |
| 9 | `README.md` | νέο **ή αντικατάσταση** | Επισκόπηση του project και δήλωση ειλικρίνειας για τα δεδομένα |
| 10 | `docs/SETUP.md` | νέο | Αυτό το αρχείο |

Το αρχείο 6 είναι η **μόνη** αλλαγή συμπεριφοράς στην εφαρμογή. Τα 1–5 και 7–10
προσθέτουν κώδικα και τεκμηρίωση χωρίς να αλλάξουν τι κάνει η τρέχουσα εφαρμογή.

Υπάρχει και ένα **ενδεκατο, προαιρετικό** αρχείο: το `verify.sh` στη ρίζα, που
ελέγχει ότι και τα δέκα υπάρχουν και είναι στην τρέχουσα εκδοχή τους. Τρέξε
`sh verify.sh` **πριν** το πρώτο commit. Δεν είναι υποχρεωτικό να μπει στο repo,
αλλά βοηθά αν κάποιος στήσει τον φάκελο ξανά από την αρχή.

---

## 3. Σειρά ανεβάσματος, και γιατί αυτή η σειρά

Η σειρά έχει σημασία για έναν λόγο: **σε κανένα commit δεν πρέπει η τεκμηρίωση να
περιγράφει κώδικα που δεν έχει μπει ακόμα στο repo.** Από την άλλη, ένα τεράστιο
commit δεν μπορεί να γίνει review. Η λύση είναι **ένα branch, πέντε αναγνώσιμα
commits, ένα merge** — ώστε το default branch να βλέπει μόνο την ολοκληρωμένη,
συνεπή κατάσταση.

```bash
git clone https://github.com/nikosangelis2003/TripVibeAI.git
cd TripVibeAI
git checkout -b recommender-eval
```

### Commit 1 — το μοντέλο

Αντίγραψε μέσα τα `src/lib/catalog.js` και `src/lib/recommender.js`.

```bash
git add src/lib/catalog.js src/lib/recommender.js
git commit -m "Add catalog and TF-IDF cosine recommender as shared modules"
```

Κανένα αρχείο δεν τα κάνει import ακόμα, άρα η εφαρμογή είναι αμετάβλητη. Αυτό
το commit είναι ασφαλές από μόνο του.

### Commit 2 — το evaluation harness

Αντίγραψε τα `eval/metrics.js`, `eval/qrels.js`, `eval/run.mjs` και **τρέξε το
πριν κάνεις commit**:

```bash
node eval/run.mjs
```

Αναμενόμενο: ένα metric self-test που γράφει `PASS`, μετά πίνακας με έξι
συστήματα. Αν βγει exit code διάφορο του μηδενός, **σταμάτα** — ή μια διαδρομή
είναι λάθος, ή δεν ισχύει το §1.

```bash
git add eval
git commit -m "Add offline evaluation harness with graded relevance judgments"
```

### Commit 3 — η ενοποίηση

Εδώ αντικαθίσταται το `src/App.jsx`. Έλεγξε πρώτα τις διαδρομές import κατά §1.

```bash
npm run dev        # επιβεβαίωσε ότι χτίζει και ότι το For You κατατάσσει
git add src/App.jsx
git commit -m "Wire UI to shared recommender; fix itinerary state and score display"
```

Έλεγξε με το χέρι **πριν** το commit:

- *For You* → άνοιξε το **Compare with the old formula**. Κάθε κάρτα πρέπει να
  δείχνει δύο νούμερα, και ένα μέρος πρέπει να γράφει `0% match` /
  `old formula: 70%`.
- *For You* → απενεργοποίησε **όλα** τα interest tags. Τα ποσοστά πρέπει να
  εξαφανιστούν και η λίστα να πέσει σε κατάταξη κατά βαθμολογία με badge
  «Top rated».
- *For You* → **+ Add to Itinerary**. Το μέρος πρέπει να **εμφανιστεί πραγματικά**
  στο *Itinerary*, με σήμανση «added by you» και λειτουργικό **Remove**.
- *Itinerary* → mode **Low Crowd**, φίλτρο **Food**. Πρέπει να εμφανιστεί κάρτα
  κενής κατάστασης με σύνδεσμο «Clear filter», **όχι** άδεια οθόνη.
- *Add Gem* → υπέβαλε ένα όνομα. Πρέπει να εμφανιστεί στη λίστα
  «Your submissions».

### Commit 4 — το αυτόνομο demo

```bash
git add demo/index.html
git commit -m "Add self-contained demo page for GitHub Pages"
```

### Commit 5 — η τεκμηρίωση

Τα `docs/RECOMMENDER.md`, `docs/SETUP.md` (αυτό το αρχείο) και `README.md`
**τελευταία**, γιατί τώρα κάθε ισχυρισμός τους στηρίζεται σε κώδικα που βρίσκεται
ήδη στο branch.

```bash
git add README.md docs
git commit -m "Document recommender method, results and limitations"
git push -u origin recommender-eval
```

Μετά άνοιξε το pull request από το link που τυπώνει το GitHub, και ζήτα από τον
ιδιοκτήτη να το κάνει review.

---

## 4. Χωρίς git, μέσα από το browser

Ίδια σειρά. Το GitHub δεν σου αφήνει να φτιάξεις άδειο φάκελο, αλλά όταν γράφεις
διαδρομή **με καθέτους** στο πεδίο ονόματος, φτιάχνει τους φακέλους μόνο του.

1. Repository → dropdown των branches → γράψε `recommender-eval` →
   **Create branch**. **Βεβαιώσου ότι είσαι σε αυτό το branch πριν συνεχίσεις.**
2. Για κάθε **νέο** αρχείο, με τη σειρά του §3: **Add file** →
   **Create new file** → γράψε την πλήρη διαδρομή από τον πίνακα του §2 → paste
   το περιεχόμενο → **Commit changes**. Μόλις γράψεις `src/lib/` εμφανίζονται τα
   breadcrumbs, που επιβεβαιώνει ότι το έπιασε.
3. Για το `src/App.jsx` και για τυχόν υπάρχον `README.md`, **μην** χρησιμοποιήσεις
   το «Create new file» — το GitHub απορρίπτει όνομα που υπάρχει ήδη. Άνοιξε το
   αρχείο, κλικ στο μολύβι, select all, paste την αντικατάσταση, commit.
4. **Compare & pull request**.

Γρηγορότερη εναλλακτική: **Add file → Upload files** και σύρε ολόκληρο τον φάκελο
μέσα από Chrome — διατηρεί τη δομή καταλόγων. Χάνεις τον χωρισμό σε commits του
§3, άρα προτίμησε την οργανωμένη διαδρομή αν ο ιδιοκτήτης σκοπεύει να κάνει review.

---

## 5. Μετά το merge — επαλήθευση

```bash
git checkout main && git pull
node eval/run.mjs       # πρέπει να βγει με exit code 0
npm run dev             # η εφαρμογή χτίζει, το For You κατατάσσει και εξηγεί
grep -rn "Math.max(70" src/   # πρέπει να μη βρει τίποτα
```

Ο τελευταίος έλεγχος είναι ο σημαντικός: επιβεβαιώνει ότι ο παλιός τύπος με το
clamp έχει φύγει από την εφαρμογή και υπάρχει **μόνο** μέσα στο
`recommender.js`, ως το τεκμηριωμένο baseline που μετράει το harness.

---

## 6. Δημοσίευση του demo (ο ιδιοκτήτης του repo)

1. **Settings** → **Pages**.
2. *Source*: `Deploy from a branch`.
3. Branch: το default branch. Folder: `/ (root)`. **Save**.
4. Μετά το πράσινο τικ: `https://nikosangelis2003.github.io/TripVibeAI/demo/`
5. Βάλε αυτό το URL στην αρχή του `README.md`.

**Πριν το ενεργοποιήσεις, κατάλαβε τι κάνει.** Σε δωρεάν προσωπικό λογαριασμό, το
GitHub Pages είναι διαθέσιμο **μόνο για public repositories**, άρα ένα private
repo πρέπει πρώτα να γίνει public — πράγμα που δημοσιοποιεί **ολόκληρο το
ιστορικό του κώδικα**, όχι μόνο το demo. Η *ιδιωτική* δημοσίευση του site, ώστε
να το βλέπουν μόνο όσοι έχουν πρόσβαση στο repo, απαιτεί organization account σε
GitHub Enterprise Cloud.

Αν το repo **πρέπει** να μείνει private, σύρε το `demo/index.html` στο Netlify ή
στο Cloudflare Pages. Παίρνεις δημόσιο URL για τη σελίδα χωρίς να εκθέσεις τον
κώδικα.

---

## 7. Αναίρεση (rollback)

Η δουλειά είναι ένα branch και ένα merge commit, άρα:

```bash
git revert -m 1 <merge-commit-sha>
```

Ή, πριν το merge, απλώς κλείσε το pull request. Τίποτα στο §3 δεν αγγίζει
υπάρχοντα αρχεία εκτός από το `src/App.jsx` (και πιθανώς το `README.md`), και τα
δύο ανακτώνται από το ιστορικό.
