import { useEffect, useState } from "react";

const GENRES = ["roman", "science-fiction", "policier", "essai"];

export default function App() {
  // États (liste, filtre, livre sélectionné, erreurs)
  const [livres, setLivres] = useState([]);
  const [filtre, setFiltre] = useState("");
  const [livreSelectionne, setLivreSelectionne] = useState(null);
  const [erreurs, setErreurs] = useState([]); // Tableau pour afficher les erreurs API

  // Champs du formulaire (genre initialisé sur la 1ère valeur valide)
  const [titre, setTitre] = useState("");
  const [auteur, setAuteur] = useState("");
  const [genre, setGenre] = useState(GENRES[0]);
  const [annee, setAnnee] = useState("");

  // Recharge la liste (GET /api/livres, avec ?genre= si un filtre est choisi)
  const chargerLivres = async () => {
    try {
      const url = filtre
        ? `/api/livres?genre=${encodeURIComponent(filtre)}`
        : "/api/livres";

      const res = await fetch(url);
      if (!res.ok) {
        throw new Error("Impossible de charger la liste des livres.");
      }

      const data = await res.json();
      setLivres(data);
    } catch (e) {
      setErreurs([e.message]);
    }
  };

  // Charge la liste au démarrage et à chaque changement du filtre
  useEffect(() => {
    chargerLivres();
  }, [filtre]);

  // Ajout d'un livre (POST /api/livres)
  const ajouterLivre = async (e) => {
    e.preventDefault(); // CORRECTION : empêche le rechargement de la page
    setErreurs([]);

    try {
      const res = await fetch("/api/livres", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titre,
          auteur,
          genre,
          annee: Number(annee),
        }),
      });

      const data = await res.json();

      // CORRECTION : récupération de la liste des erreurs renvoyée par le serveur
      if (!res.ok) {
        setErreurs(data.erreurs || [data.erreur || "Impossible d'ajouter un livre."]);
        return;
      }

      // Réinitialisation du formulaire et rechargement de la liste
      setTitre("");
      setAuteur("");
      setGenre(GENRES[0]);
      setAnnee("");
      await chargerLivres();
    } catch (e) {
      setErreurs([e.message]);
    }
  };

  // Changement de l'état de lecture (PATCH /api/livres/:id/lu)
  const changerEtatLecture = async (e, livre) => {
    e.stopPropagation(); // Évite de déclencher le clic sur le <li> (afficherDetail)
    setErreurs([]);

    try {
      // CORRECTION : backticks `` + envoi du body JSON { lu: !livre.lu }
      const res = await fetch(`/api/livres/${livre.id}/lu`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lu: !livre.lu }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.erreur || "Impossible de changer d'état.");
      }

      await chargerLivres();

      // Met à jour l'encadré de détail si ce livre est actuellement affiché
      if (livreSelectionne?.id === livre.id) {
        setLivreSelectionne(data);
      }
    } catch (e) {
      setErreurs([e.message]);
    }
  };

  // Suppression d'un livre (DELETE /api/livres/:id)
  const supprimerLivre = async (e, id) => {
    e.stopPropagation(); // Évite de déclencher le clic sur le <li>
    setErreurs([]);

    try {
      // CORRECTION : backticks `` et ${id}
      const res = await fetch(`/api/livres/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        throw new Error("Impossible de supprimer le livre.");
      }

      await chargerLivres();

      // Ferme l'encadré de détail si le livre supprimé y était affiché
      if (livreSelectionne?.id === id) {
        setLivreSelectionne(null);
      }
    } catch (e) {
      setErreurs([e.message]);
    }
  };

  // Affichage du détail complet (GET /api/livres/:id)
  const afficherDetail = async (id) => {
    setErreurs([]);

    try {
      // CORRECTION : backticks `` et ${id} au lieu de :id
      const res = await fetch(`/api/livres/${id}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.erreur || "Impossible d'afficher les détails.");
      }

      setLivreSelectionne(data);
    } catch (e) {
      setErreurs([e.message]);
    }
  };

  return (
    <div style={{ padding: "2rem", maxWidth: 700, fontFamily: "sans-serif" }}>
      <h1>Bibliothèque</h1>

      {/* 1. FORMULAIRE D'AJOUT */}
      <form onSubmit={ajouterLivre} style={{ marginBottom: "2rem" }}>
        <h2>Ajouter un livre</h2>

        {/* Affichage de la liste des erreurs API */}
        {erreurs.length > 0 && (
          <ul style={{ color: "red", fontWeight: "bold" }}>
            {erreurs.map((err, index) => (
              <li key={index}>{err}</li>
            ))}
          </ul>
        )}

        <div>
          <label htmlFor="titre">Titre : </label>
          <input
            id="titre"
            type="text"
            value={titre}
            onChange={(e) => setTitre(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="auteur">Auteur : </label>
          <input
            id="auteur"
            type="text"
            value={auteur}
            onChange={(e) => setAuteur(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="genre">Genre : </label>
          <select
            id="genre"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
          >
            {GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="annee">Année : </label>
          <input
            id="annee"
            type="number"
            value={annee}
            onChange={(e) => setAnnee(e.target.value)}
          />
        </div>

        {/* CORRECTION : pas de onClick ici, onSubmit sur <form> gère l'envoi */}
        <button type="submit">Ajouter</button>
      </form>

      {/* 2. FILTRE PAR GENRE */}
      <div style={{ marginBottom: "1rem" }}>
        <label htmlFor="filtre">Filtrer par genre : </label>
        <select
          id="filtre"
          value={filtre}
          onChange={(e) => setFiltre(e.target.value)}
        >
          <option value="">Tous</option>
          {GENRES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </div>

      {/* 3. LISTE DES LIVRES */}
      <h2>Livres</h2>
      {livres.length === 0 ? (
        <p>Aucun livre enregistré.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0 }}>
          {livres.map((livre) => (
            <li
              key={livre.id}
              onClick={() => afficherDetail(livre.id)}
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "0.5rem",
                marginBottom: "0.5rem",
                border: "1px solid #ccc",
                cursor: "pointer",
              }}
            >
              <span>
                <strong>{livre.titre}</strong> — {livre.auteur} (
                {livre.lu ? "Lu" : "Non lu"})
              </span>

              <div>
                <button
                  type="button"
                  onClick={(e) => changerEtatLecture(e, livre)}
                  style={{ marginRight: "0.5rem" }}
                >
                  {livre.lu ? "Marquer non lu" : "Marquer lu"}
                </button>
                <button
                  type="button"
                  onClick={(e) => supprimerLivre(e, livre.id)}
                >
                  Supprimer
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* 4. ENCADRÉ DE DÉTAIL DU LIVRE SÉLECTIONNÉ */}
      {livreSelectionne && (
        <div
          style={{
            marginTop: "2rem",
            padding: "1rem",
            border: "2px solid #333",
            backgroundColor: "#f5f5f5",
          }}
        >
          <h3>Détails du livre</h3>
          <p><strong>Titre :</strong> {livreSelectionne.titre}</p>
          <p><strong>Auteur :</strong> {livreSelectionne.auteur}</p>
          <p><strong>Genre :</strong> {livreSelectionne.genre}</p>
          <p><strong>Année :</strong> {livreSelectionne.annee}</p>
          <p><strong>État :</strong> {livreSelectionne.lu ? "Lu" : "Non lu"}</p>
          <p>
            <strong>Date d'ajout :</strong>{" "}
            {new Date(livreSelectionne.dateAjout).toLocaleString()}
          </p>
        </div>
      )}
    </div>
  );
}