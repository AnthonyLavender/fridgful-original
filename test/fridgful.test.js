'use strict';

const assert = require('node:assert/strict');
const { once } = require('node:events');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');
const { createApp, openDatabase } = require('../server');

async function start(database) {
    const server = createApp(database).listen(0, '127.0.0.1');
    await once(server, 'listening');
    return {
        base: `http://127.0.0.1:${server.address().port}`,
        close: () => new Promise((resolve, reject) => server.close((error) => {
            if (error) reject(error);
            else resolve();
        }))
    };
}

async function call(base, route, method = 'GET', body) {
    return fetch(base + route, {
        method,
        ...(body === undefined ? {} : {
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        })
    });
}

test('shopping lists and ingredients support their complete lifecycle', async (t) => {
    const database = openDatabase(':memory:');
    const server = await start(database);
    t.after(async () => {
        await server.close();
        database.close();
    });

    assert.deepEqual(await (await call(server.base, '/api/lists')).json(), []);
    const create = await call(server.base, '/api/lists', 'POST', { name: "Anthony's shop" });
    assert.equal(create.status, 201);
    const list = await create.json();
    const listPath = `/api/lists/${list.id}`;
    const itemPath = `${listPath}/items`;
    assert.equal((await call(server.base, '/api/lists', 'POST', { name: "anthony's shop" })).status, 409);
    assert.equal((await call(server.base, itemPath, 'POST', { name: ' ', quantity: '2' })).status, 400);
    const add = await call(server.base, itemPath, 'POST', { name: 'Chickpeas', quantity: '1 tin' });
    assert.equal(add.status, 201);
    const item = await add.json();
    const edit = await call(server.base, `${itemPath}/${item.id}`, 'PATCH', { name: 'Chickpeas', quantity: '2 tins' });
    assert.equal(edit.status, 200);
    assert.deepEqual(await (await call(server.base, itemPath)).json(), [{ ...item, quantity: '2 tins' }]);

    const rename = await call(server.base, listPath, 'PATCH', { name: 'Weekend' });
    assert.equal(rename.status, 200);
    assert.equal((await rename.json()).name, 'Weekend');
    assert.equal((await call(server.base, `${itemPath}/${item.id}`, 'DELETE')).status, 204);
    assert.deepEqual(await (await call(server.base, itemPath)).json(), []);
    await call(server.base, itemPath, 'POST', { name: 'Tomatoes', quantity: '4' });
    assert.equal((await call(server.base, listPath, 'DELETE')).status, 204);
    assert.equal((await call(server.base, itemPath)).status, 404);
    assert.equal(database.prepare('SELECT count(*) AS n FROM shopping_items').get().n, 0);
});

test('lists persist when the database is reopened', async (t) => {
    const directory = await mkdtemp(join(tmpdir(), 'fridgful-'));
    t.after(() => rm(directory, { recursive: true, force: true }));
    const filename = join(directory, 'test.sqlite');
    const database = openDatabase(filename);
    const original = await start(database);
    try {
        const list = await (await call(original.base, '/api/lists', 'POST', { name: 'Saturday' })).json();
        assert.equal((await call(original.base, `/api/lists/${list.id}/items`, 'POST', {name: 'Apples', quantity: '3'})).status, 201);
    } finally {
        await original.close();
        database.close();
    }
    const reopened = openDatabase(filename);
    const restarted = await start(reopened);
    try {
        const [list] = await (await call(restarted.base, '/api/lists')).json();
        const [item] = await (await call(restarted.base, `/api/lists/${list.id}/items`)).json();
        assert.equal(list.name, 'Saturday');
        assert.equal(item.name, 'Apples');
    } finally {
        await restarted.close();
        reopened.close();
    }
});

test('the app serves the public pages without exposing server files', async (t) => {
    const database = openDatabase(':memory:');
    const server = await start(database);
    t.after(async () => {
        await server.close();
        database.close();
    });
    for (const route of ['/', '/ShopList.html', '/RecipeSearch.html', '/recipes.json', '/img/logo.png']) {
        assert.equal((await call(server.base, route)).status, 200, route);
    }
    for (const route of ['/server.js', '/package.json', '/.env', '/data/fridgful.sqlite']) {
        assert.equal((await call(server.base, route)).status, 404, route);
    }
});
