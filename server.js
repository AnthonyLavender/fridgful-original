'use strict'
// This make sure express is installed 
const express = require('express');

const app = express();

const mySQL = require('mysql');

const PORT = process.env.PORT || 8080;

app.use(express.static(__dirname));
app.use(express.static('js'));
app.use(express.json());

app.listen(PORT, (err) => {
    console.log(`App listening on http://localhost:${PORT}`);
});

app.get('/', function (req, res) {
    res.sendFile('index.html');
});

app.use(function (err, req, res, next) {
    console.log(err.stack)
    res.status(500).send('An error has occured!')
});

const connection = mySQL.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'password',
    database: 'fridgful',
    multipleStatements : true
});

connection.connect((err) => {
    if (!err) {
        console.log('Connected');
    } else {
        console.log(err);
        console.log("Error connecting");
    }
});

app.get('/loadList', (req, res) => {
    res.status(200);
    connection.query("SELECT * from fridgful.shopping_list", function (err, result, fields) {
        if (err) throw err;
        console.log(result);
        res.send(result);
    });
});