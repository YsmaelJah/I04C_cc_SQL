const express = require('express');
const mysql = require('mysql2');
const myConnection = require('express-myconnection');
const path = require('path');
const app = express();

app.use(myConnection(mysql, { host: 'localhost', user: 'root', password: '', port: 3306, database: 'gestion_football' }, 'single'));
app.set('frontend', 'ejs');
app.set('frontend', path.join(__dirname, 'frontend'));
app.use(express.urlencoded({ extended: false }));


// SECTIONS CLUBS (Affichage, Recherche, Ajout, Modification)

app.route('/clubs')
    .get((request, response) => {
        const search = request.query.search || '';
        request.getConnection((error, connection) => {
            connection.query('SELECT * FROM table_club WHERE Nom_club LIKE ?', [`%${search}%`], (error, clubs) => {
                response.render('clubs', { clubs: clubs, search: search });
            });
        });
    })
    .post((request, response) => {
        const { Id, Nom_club } = request.body;
        request.getConnection((error, connection) => {
            // Si l'Id existe, on met à jour, sinon on insère (Code ultra dynamique)
            const query = Id ? 'UPDATE table_club SET Nom_club = ? WHERE Id = ?' : 'INSERT INTO table_club SET Nom_club = ?';
            const params = Id ? [Nom_club, Id] : [Nom_club];
            connection.query(query, params, () => response.redirect('/clubs'));
        });
    });

app.get('/clubs/delete/:id', (request, response) => {
    request.getConnection((error, connection) => {
        connection.query('DELETE FROM table_club WHERE Id = ?', [request.params.id], () => response.redirect('/clubs'));
    });
});


// SECTIONS FOOTBALLEURS (Affichage, Recherche, Ajout, Modification)

app.route('/footballeurs')
    .get((request, response) => {
        const search = request.query.search || '';
        request.getConnection((error, connection) => {
            const queryJOINS = `
                SELECT table_footballeurs.*, table_club.Nom_club FROM table_footballeurs 
                LEFT JOIN table_club ON table_footballeurs.Id_club = table_club.Id
                WHERE table_footballeurs.Nom LIKE ? OR table_footballeurs.Prenom LIKE ?`;
            
            connection.query(queryJOINS, [`%${search}%`, `%${search}%`], (error, footballeurs) => {
                connection.query('SELECT * FROM table_club', (error, clubs) => {
                    response.render('footballeurs', { footballeurs: footballeurs, clubs: clubs, search: search });
                });
            });
        });
    })
    .post((request, response) => {
        const { Id, Prenom, Nom, Id_club } = request.body;
        request.getConnection((error, connection) => {
            const query = Id ? 'UPDATE table_footballeurs SET Prenom = ?, Nom = ?, Id_club = ? WHERE Id = ?' : 'INSERT INTO table_footballeurs SET Prenom = ?, Nom = ?, Id_club = ?';
            const params = Id ? [Prenom, Nom, Id_club, Id] : [Prenom, Nom, Id_club];
            connection.query(query, params, () => response.redirect('/footballeurs'));
        });
    });

app.get('/footballeurs/delete/:id', (request, response) => {
    request.getConnection((error, connection) => {
        connection.query('DELETE FROM table_footballeurs WHERE Id = ?', [request.params.id], () => response.redirect('/footballeurs'));
    });
});


// STATISTIQUES

app.get('/stats', (request, response) => {
    request.getConnection((error, connection) => {
        const queryStats = `
            SELECT table_club.Nom_club, COUNT(table_footballeurs.Id) AS total_joueurs FROM table_club
            LEFT JOIN table_footballeurs ON table_club.Id = table_footballeurs.Id_club
            GROUP BY table_club.Id ORDER BY total_joueurs DESC`;
        
        connection.query(queryStats, (error, stats) => {
            response.render('stats', { 
                stats: stats, 
                clubPlus: stats[0] || null, 
                clubMoins: stats[stats.length - 1] || null 
            });
        });
    });
});

app.get('/', (request, response) => response.redirect('/clubs'));
app.listen(3001, () => console.log('Serveur actif sur http://localhost:3001'));