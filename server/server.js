import express from "express";
import session from "express-session";
import { randomUUID } from "node:crypto"; // CORRECTION 1 : Import indispensable

const app = express();
const PORT = 3000;

const GENRES = ["roman", "science-fiction", "policier", "essai"];

app.use(express.json());

// CORRECTION 2 : Ajout de resave et saveUninitialized
app.use(
  session({
    secret: "cle-secrete-bibliotheque-12345",
    resave: false,
    saveUninitialized: true,
    cookie: {
      maxAge: 1000 * 60 * 60 * 24, // 24 heures
    },
  })
);

// Initialisation de la session
app.use((req, res, next) => {
  if (!req.session.livres) {
    req.session.livres = [];
  }
  next();
});

// GET /api/livres?genre=...
app.get("/api/livres", (req, res) => {
  const { genre } = req.query;

  // CORRECTION 3 : Vérification que le genre demandé existe bien (400 sinon)
  if (genre && !GENRES.includes(genre)) {
    return res.status(400).json({ erreur: "Genre inconnu." });
  }

  const resultats = req.session.livres
    .filter((livre) => {
      if (!genre) return true;
      return livre.genre === genre;
    })
    .map(({ id, titre, auteur, lu }) => ({
      id,
      titre,
      auteur,
      lu,
    }));

  res.status(200).json(resultats);
});

// GET /api/livres/:id
app.get("/api/livres/:id", (req, res) => {
  const livre = req.session.livres.find((l) => l.id === req.params.id);

  // CORRECTION 4 : Ajout du return + envoi du JSON (sinon la requête bloque)
  if (!livre) {
    return res.status(404).json({ erreur: "Livre introuvable." });
  }

  res.status(200).json(livre);
});

// POST /api/livres
app.post("/api/livres", (req, res) => {
  const { titre, auteur, genre, annee } = req.body;
  const erreurs = []; // CORRECTION 5 : Accumulation de toutes les erreurs dans un tableau

  // Validation du titre (.length !)
  if (typeof titre !== "string") {
    erreurs.push("Le titre doit être une chaîne de caractères.");
  } else {
    const titrePropre = titre.trim();
    if (titrePropre.length < 1 || titrePropre.length > 150) {
      erreurs.push("Le titre doit contenir entre 1 et 150 caractères.");
    }
  }

  // Validation de l'auteur (.length !)
  if (typeof auteur !== "string") {
    erreurs.push("L'auteur doit être une chaîne de caractères.");
  } else {
    const auteurPropre = auteur.trim();
    if (auteurPropre.length < 1 || auteurPropre.length > 100) {
      erreurs.push("L'auteur doit contenir entre 1 et 100 caractères.");
    }
  }

  // Validation du genre
  if (typeof genre !== "string" || !GENRES.includes(genre.trim())) {
    erreurs.push("Le genre doit être : roman, science-fiction, policier ou essai.");
  }

  // Validation de l'année (entier uniquement avec Number.isInteger)
  const anneeCourante = new Date().getFullYear();
  if (!Number.isInteger(annee) || annee < 1000 || annee > anneeCourante) {
    erreurs.push(`L'année doit être un entier compris entre 1000 et ${anneeCourante}.`);
  }

  // Si on a au moins une erreur, on renvoie 400 avec la liste
  if (erreurs.length > 0) {
    return res.status(400).json({ erreurs });
  }

  const nouveauLivre = {
    id: randomUUID(),
    titre: titre.trim(),
    auteur: auteur.trim(),
    genre: genre.trim(),
    annee,
    lu: false,
    dateAjout: new Date().toISOString(), // CORRECTION 5 : Parenthèses () ajoutées !
  };

  req.session.livres.push(nouveauLivre);
  res.status(201).json(nouveauLivre); // CORRECTION 5 : nouveauLivre au lieu de livre
});

// PATCH /api/livres/:id/lu
app.patch("/api/livres/:id/lu", (req, res) => {
  const livre = req.session.livres.find((l) => l.id === req.params.id);

  if (!livre) {
    return res.status(404).json({ erreur: "Livre introuvable." });
  }

  const { lu } = req.body;

  // CORRECTION 6 : Ajout du return obligatoire pour stopper l'exécution
  if (typeof lu !== "boolean") {
    return res.status(400).json({ erreur: "Le champ 'lu' doit être un booléen." });
  }

  // CORRECTION 6 : On applique directement la valeur booléenne reçue
  livre.lu = lu;

  res.status(200).json(livre);
});

// DELETE /api/livres/:id
app.delete("/api/livres/:id", (req, res) => {
  const index = req.session.livres.findIndex((l) => l.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ erreur: "Livre introuvable." });
  }

  req.session.livres.splice(index, 1);

  // CORRECTION 7 : .send() pour finaliser l'envoi de la réponse 204
  res.status(204).send();
});

app.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
});