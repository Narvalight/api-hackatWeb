const express = require('express');
const mysql = require('mysql2'); // ajouté : manquait, les routes /api ne pouvaient pas fonctionner
const fs = require('fs');
const app = express();
app.set('view engine', 'ejs');
app.use(express.static('public'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json()); // ajouté : nécessaire pour lire les body JSON des routes /api
const db = mysql.createConnection({
  host: 'localhost',
  user: 'sql_admin_dev',
  password: 'P@ssw0rd',
  database: 'HackatWeb',
  ssl: {
    rejectUnauthorized: false
}
});

// Lister tous les hackathons
app.get('/api/hackathons', (req, res) => {
  db.query('SELECT * FROM hackathon ORDER BY date_debut DESC', (err, results) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(results);
  });
});

// Récupérer un hackathon précis par son id
app.get('/api/hackathons/:id', (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'ID de hackathon invalide' });
  }

  db.query('SELECT * FROM hackathon WHERE id = ?', [id], (err, results) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (results.length === 0) {
      return res.status(404).json({ error: 'Hackathon introuvable' });
    }
    res.json(results[0]);
  });
});

// Récupérer tous les ateliers / événements correspondant à un hackathon
app.get('/api/hackathons/:id/ateliers', (req, res) => {
  const hackathonId = Number(req.params.id);

  if (!Number.isInteger(hackathonId) || hackathonId <= 0) {
    return res.status(400).json({ error: 'ID de hackathon invalide' });
  }

  // Si tu veux filtrer uniquement les lignes où type = 'atelier', utilise :
  // 'SELECT * FROM evenement WHERE hackathon_id = ? AND type = ?' avec [hackathonId, 'atelier']
  db.query(
    'SELECT * FROM evenement WHERE hackathon_id = ? ORDER BY id ASC',
    [hackathonId],
    (err, results) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json(results);
    }
  );
});

// Ajouter un hackathon
app.post('/api/add_hackathons', (req, res) => {
  const { nb_places, date_limite, date_debut, date_fin, ville, rue, code_postal } = req.body || {};

  if (!nb_places || !date_limite || !date_debut || !date_fin || !ville || !rue || !code_postal) {
    return res.status(400).json({ error: 'Tous les champs du hackathon sont requis' });
  }

  db.query(
    `INSERT INTO hackathon (nb_places, date_limite, date_debut, date_fin, ville, rue, code_postal)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [Number(nb_places), date_limite, date_debut, date_fin, ville.trim(), rue.trim(), Number(code_postal)],
    (err, result) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.status(201).json({
        id: result.insertId,
        nb_places: Number(nb_places),
        date_limite,
        date_debut,
        date_fin,
        ville: ville.trim(),
        rue: rue.trim(),
        code_postal: Number(code_postal)
      });
    }
  );
});

// Ajouter une inscription à un hackathon
app.post('/api/hackathons/:id/inscriptions', (req, res) => {
  const hackathonId = String(req.params.id);
  const { num_inscription, date_saisie, utilisateur_id } = req.body || {};

  if (!utilisateur_id) {
    return res.status(400).json({ error: 'utilisateur_id est requis' });
  }

  db.query(
    `INSERT INTO inscription (num_inscription, date_saisie, hackathon_id, utilisateur_id)
     VALUES (?, ?, ?, ?)`,
    [num_inscription ?? null, date_saisie ?? new Date().toISOString().slice(0, 10), hackathonId, String(utilisateur_id)],
    (err, result) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.status(201).json({
        id: result.insertId,
        num_inscription: num_inscription ?? null,
        date_saisie: date_saisie ?? new Date().toISOString().slice(0, 10),
        hackathon_id: hackathonId,
        utilisateur_id: String(utilisateur_id)
      });
    }
  );
});

// Démarrage du serveur en écoutant sur toutes les interfaces réseau
app.listen(3000, '0.0.0.0', () => {
  console.log(`API démarrée sur http://localhost:3000`);
});