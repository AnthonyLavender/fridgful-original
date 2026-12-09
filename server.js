'use strict';

const express = require('express');
const { mkdirSync } = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const publicDirectory = path.join(__dirname, 'public');

function openDatabase(filename) {
    const database = new DatabaseSync(filename, { enableForeignKeyConstraints: true });
    database.exec(`
        CREATE TABLE IF NOT EXISTS shopping_lists (
            id INTEGER PRIMARY KEY,
            name TEXT NOT NULL COLLATE NOCASE UNIQUE
        );
        CREATE TABLE IF NOT EXISTS shopping_items (
            id INTEGER PRIMARY KEY,
            list_id INTEGER NOT NULL REFERENCES shopping_lists(id) ON DELETE CASCADE,
            name TEXT NOT NULL,
            quantity TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS shopping_items_list ON shopping_items(list_id);
    `);
    return database;
}

function validText(value, maxLength) {
    if (typeof value !== 'string') return null;
    const text = value.trim();
    return text.length > 0 && text.length <= maxLength ? text : null;
}

function createApp(database) {
    const app = express();
    app.disable('x-powered-by');
    app.use(express.json({ limit: '8kb' }));

    const listExists = database.prepare('SELECT id FROM shopping_lists WHERE id = ?');
    const lists = database.prepare('SELECT id, name FROM shopping_lists ORDER BY id');
    const insertList = database.prepare('INSERT INTO shopping_lists (name) VALUES (?) RETURNING id, name');
    const renameList = database.prepare('UPDATE shopping_lists SET name = ? WHERE id = ? RETURNING id, name');
    const deleteList = database.prepare('DELETE FROM shopping_lists WHERE id = ?');
    const items = database.prepare('SELECT id, name, quantity FROM shopping_items WHERE list_id = ? ORDER BY id');
    const insertItem = database.prepare(
        'INSERT INTO shopping_items (list_id, name, quantity) VALUES (?, ?, ?) RETURNING id, name, quantity'
    );
    const updateItem = database.prepare(
        'UPDATE shopping_items SET name = ?, quantity = ? WHERE list_id = ? AND id = ? RETURNING id, name, quantity'
    );
    const deleteItem = database.prepare('DELETE FROM shopping_items WHERE list_id = ? AND id = ?');
    const duplicateList = database.prepare('SELECT id FROM shopping_lists WHERE name = ?');

    const api = express.Router();

    api.param('listId', (req, res, next, value) => {
        const id = Number(value);
        if (!/^\d+$/.test(value) || !Number.isSafeInteger(id) || id < 1 || !listExists.get(id)) {
            return res.status(404).json({ error: 'Shopping list not found.' });
        }
        req.listId = id;
        return next();
    });

    api.get('/lists', (_req, res) => res.json(lists.all()));

    api.post('/lists', (req, res) => {
        const name = validText(req.body?.name, 60);
        if (!name) return res.status(400).json({ error: 'Enter a list name of up to 60 characters.' });
        if (duplicateList.get(name)) return res.status(409).json({ error: 'That list name is already in use.' });
        return res.status(201).json(insertList.get(name));
    });

    api.patch('/lists/:listId', (req, res) => {
        const name = validText(req.body?.name, 60);
        if (!name) return res.status(400).json({ error: 'Enter a list name of up to 60 characters.' });
        const existing = duplicateList.get(name);
        if (existing && existing.id !== req.listId) {
            return res.status(409).json({ error: 'That list name is already in use.' });
        }
        return res.json(renameList.get(name, req.listId));
    });

    api.delete('/lists/:listId', (req, res) => {
        deleteList.run(req.listId);
        res.sendStatus(204);
    });

    api.get('/lists/:listId/items', (req, res) => res.json(items.all(req.listId)));

    api.post('/lists/:listId/items', (req, res) => {
        const name = validText(req.body?.name, 80);
        const quantity = validText(req.body?.quantity, 40);
        if (!name || !quantity) return res.status(400).json({ error: 'Enter an ingredient and a quantity.' });
        return res.status(201).json(insertItem.get(req.listId, name, quantity));
    });

    api.patch('/lists/:listId/items/:itemId', (req, res) => {
        const name = validText(req.body?.name, 80);
        const quantity = validText(req.body?.quantity, 40);
        if (!name || !quantity) return res.status(400).json({ error: 'Enter an ingredient and a quantity.' });
        const item = updateItem.get(name, quantity, req.listId, req.params.itemId);
        if (!item) return res.status(404).json({ error: 'Ingredient not found.' });
        return res.json(item);
    });

    api.delete('/lists/:listId/items/:itemId', (req, res) => {
        const result = deleteItem.run(req.listId, req.params.itemId);
        if (!result.changes) return res.status(404).json({ error: 'Ingredient not found.' });
        return res.sendStatus(204);
    });

    api.use((_req, res) => res.status(404).json({ error: 'This API route does not exist.' }));
    app.use('/api', api);
    app.use(express.static(publicDirectory));
    app.use((error, _req, res, _next) => {
        if (error.status === 400 || error.status === 413) {
            return res.status(error.status).json({ error: 'The request body is invalid or too large.' });
        }
        console.error(error);
        return res.status(500).json({ error: 'Something went wrong while saving or loading the list.' });
    });
    return app;
}

if (require.main === module) {
    const filename = path.resolve(process.env.FRIDGFUL_DB_PATH || path.join(__dirname, 'data', 'fridgful.sqlite'));
    const port = Number(process.env.PORT || 8080);
    mkdirSync(path.dirname(filename), { recursive: true });
    const database = openDatabase(filename);
    createApp(database).listen(port, '127.0.0.1', () => {
        console.log(`Fridgful Original is running at http://127.0.0.1:${port}`);
    });
}

module.exports = { createApp, openDatabase };
