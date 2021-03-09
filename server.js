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
    console.log("loadList");
    // res.status(200);
    connection.query("SELECT * from fridgful.shopping_list", function (err, result, fields) {
        if (err) {
            res.send(error);
        }
        else{
            console.log(result);
            res.send(result);
        }
    });
});

app.get('/returnListNames', (req, res) => {
    // res.status(200);
    connection.query("SELECT shoplist_id, shoplist_name from fridgful.shopping_list", function (err, result, fields) {
        if (err) {
            res.send(error);
        }
        else{
            console.log(result);
            res.send(result);
        }
    });
});

app.post('/test', (req, res) => {
    console.log('got body:', req.body);
    // res.sendStatus(200);

    console.log(JSON.stringify(req.body.listJSON));

    console.log("'"+ JSON.stringify(req.body.listJSON) + "'");

    connection.query("UPDATE fridgful.shopping_list SET shoplist_json = " + "'"+ JSON.stringify(req.body.listJSON) + "'" + " WHERE shoplist_id = " + req.body.listID + ";", function (err, result, fields) {
        if (err) {
            res.send(error);
        }
        else{
            console.log("success");
            res.send(result);
        }
    });
});

app.post('/updateListName', (req, res) => {
    console.log('got body:', req.body);

    connection.query("UPDATE fridgful.shopping_list SET shoplist_name = " + req.body.listName + " WHERE shoplist_id = " + req.body.listID + ";", function (err, result, fields) {
        if (err) {
            res.send(error);
        }
        else{
            console.log("success");
            res.send(result);
        }
    });
});