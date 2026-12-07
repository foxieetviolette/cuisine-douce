# 🍓 Ma Cuisine Douce

Application mobile (PWA) pour gérer ton **planning repas**, tes **stocks**, tes **recettes halal** et ton **budget courses**.
React + Tailwind CSS + Lucide, sauvegarde cloud avec **Firebase (Firestore)**, mode local intégré.

---

## 1. Tester tout de suite sur ton ordinateur (mode local)

1. Installe **Node.js** (version LTS) : https://nodejs.org
2. Ouvre un terminal dans le dossier du projet, puis :
   ```bash
   npm install
   npm run dev
   ```
3. Ouvre l'adresse affichée (ex. `http://localhost:5173`).
   Tant que tu n'as pas configuré Firebase, l'app affiche **« Mode local »** et garde tes données dans le navigateur.

---

## 2. Créer ton cloud gratuit (Firebase)

1. Va sur https://console.firebase.google.com et connecte-toi avec un compte Google.
2. **Ajouter un projet** → donne-lui un nom (ex. `cuisine-douce`) → tu peux désactiver Google Analytics → **Créer**.
3. Dans le menu de gauche : **Build → Firestore Database → Créer une base de données**.
   - Choisis un emplacement proche (ex. `eur3` Europe).
   - Choisis **Mode production**, puis **Activer**.
4. Onglet **Règles** de Firestore : remplace tout par ceci, puis **Publier** :
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /spaces/{spaceId} {
         allow get, create, update: if true;
         allow list, delete: if false;
       }
     }
   }
   ```
5. Récupère tes clés : ⚙️ **Paramètres du projet** (roue dentée en haut à gauche) → onglet **Général** → section **Vos applications** → icône **`</>` (Web)** → donne un surnom → **Enregistrer l'application**.
   Firebase affiche un bloc `firebaseConfig = { ... }`.
6. Ouvre **`src/config.js`** et colle les valeurs :
   ```js
   export const firebaseConfig = {
     apiKey: '…',
     authDomain: '…',
     projectId: '…',
     storageBucket: '…',
     messagingSenderId: '…',
     appId: '…',
   };
   export const SPACE_CODE = 'mon-code-secret-long-et-unique-4821';
   ```
7. Relance `npm run dev` : le badge en haut passe à **« Synchronisé »** ✅.

> 🔐 **À propos de la sécurité** : cette version n'a pas de compte/mot de passe. Tes données sont stockées dans un document dont le nom est ton **`SPACE_CODE`**. Les règles ci-dessus empêchent de lister les documents : seule une personne qui connaît ton code peut lire ou écrire. Choisis donc un code **long, unique et secret** (ne le partage pas) et ne mets pas de données sensibles dans l'app. Utilise le **même code** sur tous tes appareils pour retrouver tes données.

---

## 3. Mettre l'app en ligne

### Option A — Vercel (recommandé)

1. Crée un compte gratuit sur https://github.com et un nouveau dépôt, puis envoie-y le projet (le dossier **sans** `node_modules`).
   Sans ligne de commande : sur GitHub, **Add file → Upload files**.
2. Va sur https://vercel.com, connecte-toi avec GitHub → **Add New… → Project** → importe ton dépôt.
3. Vercel détecte Vite tout seul (Build: `npm run build`, Output: `dist`). Clique **Deploy**.
4. Après ~1 minute, tu obtiens une adresse du type `https://cuisine-douce.vercel.app`.

### Option B — Netlify (glisser-déposer)

1. Dans le dossier du projet : `npm install` puis `npm run build` → un dossier **`dist`** est créé.
2. Va sur https://app.netlify.com/drop et **glisse le dossier `dist`** dans la page.
3. Netlify te donne tout de suite une adresse publique.

> Pour modifier tes clés plus tard : change `src/config.js`, refais `npm run build`, puis redéploie.

---

## 4. Installer sur l'écran d'accueil du téléphone

**iPhone (Safari obligatoire)** : ouvre ton adresse → bouton **Partager** ⬆️ → **Sur l'écran d'accueil** → **Ajouter**.

**Android (Chrome)** : ouvre ton adresse → menu ⋮ → **Installer l'application** (ou « Ajouter à l'écran d'accueil »).

L'app s'ouvre ensuite en plein écran, comme une application native.

---

## 5. Comment ça marche

- **Frigo & Placard** : ingrédients avec catégorie, quantité, unité et prix (€/kg, €/L ou €/pièce). Boutons **+ / −** : 100 g / 100 ml / 1 pièce par clic.
- **Recettes** :
  - *Mon carnet* : crée tes recettes ; le prix estimé se calcule avec ta base d'ingrédients.
  - *Idées* (« Que cuisiner avec mes restes ? ») : compare ton stock aux recettes de ton carnet et à la banque de 15 recettes halal, classées de « tout est là » à « il manque plus ».
  - **Contrôle halal** : l'enregistrement d'une recette est bloqué si elle contient un terme non halal (porc, lard, jambon, alcool, vin, gélatine non halal…). Une alerte ne remplace pas ta vigilance sur les produits transformés (bouillons, sauces, desserts…).
- **Planning** : Lundi → Dimanche, midi et soir ; recette ou repas libre ; nombre de parts ajustable. **« Valider »** retire les ingrédients du stock (proportionnellement aux parts) ; **« Annuler »** les remet.
- **Courses & Budget** : liste automatique de ce qu'il **manque** (stock déduit repas après repas), en vue *semaine* ou *par recette*. Prix modifiable directement (met à jour ta base). En haut : budget estimé, montant dans le panier, jauge vs budget cible. Un bouton range les articles cochés dans ton stock après les courses.

---

## 6. Structure du projet

```
src/
  config.js            ← tes clés Firebase + code d'espace
  store.jsx            ← données : localStorage + synchro Firestore temps réel
  App.jsx              ← barre d'onglets
  components/          ← Planning, Stock, Recipes, Shopping, UI
  data/seed.js         ← ingrédients de départ + banque de recettes halal
  lib/                 ← unités, dates, calculs recettes et courses
public/                ← manifest PWA, service worker, icônes
```

## 7. Problèmes fréquents

- **« Hors-ligne » / erreur** : vérifie les clés dans `src/config.js` et que les règles Firestore sont bien publiées.
- **Icône non mise à jour sur iPhone** : supprime l'app de l'écran d'accueil puis ré-ajoute-la.
- **Je ne vois pas mes données sur un autre appareil** : utilise exactement le même `SPACE_CODE` et les mêmes clés.
