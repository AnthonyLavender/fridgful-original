'use strict';

const get = (id) => document.getElementById(id);

async function request(url, method = 'GET', body) {
    const options = { method };
    if (body !== undefined) {
        options.headers = { 'Content-Type': 'application/json' };
        options.body = JSON.stringify(body);
    }
    const response = await fetch(url, options);
    if (response.status === 204) return null;
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Request failed.');
    return data;
}

function initShopping() {
    const select = get('list-select');
    const listName = get('list-name');
    const rename = get('rename-list');
    const removeList = get('delete-list');
    const itemName = get('item-name');
    const quantity = get('item-quantity');
    const itemFields = get('item-fields');
    const cancel = get('cancel-edit');
    const items = get('shopping-items');
    const status = get('shop-status');
    let currentList = '';
    let editing = null;
    let busy = false;

    function resetEditor() {
        editing = null;
        get('item-form').reset();
        get('save-item').textContent = 'Add ingredient';
        cancel.hidden = true;
    }

    function controls() {
        get('list-form').querySelector('fieldset').disabled = busy;
        select.disabled = busy || !select.options.length;
        rename.disabled = removeList.disabled = itemFields.disabled = busy || !currentList;
        for (const button of items.querySelectorAll('button')) button.disabled = busy;
    }

    async function run(action) {
        if (busy) return;
        busy = true;
        controls();
        status.textContent = '';
        try {
            await action();
        } catch (error) {
            status.textContent = error.message;
        } finally {
            busy = false;
            controls();
        }
    }

    function itemPath() {
        return `/api/lists/${currentList}/items`;
    }

    function actionButton(label, handler) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'secondary';
        button.textContent = label;
        button.addEventListener('click', handler);
        return button;
    }

    async function loadItems() {
        items.replaceChildren();
        if (!currentList) return;
        const entries = await request(itemPath());
        for (const entry of entries) {
            const row = document.createElement('li');
            row.className = 'item';
            const description = document.createElement('span');
            description.textContent = `${entry.name} · ${entry.quantity}`;
            const actions = document.createElement('div');
            actions.className = 'inline';
            actions.append(
                actionButton('Edit', () => {
                    editing = entry.id;
                    itemName.value = entry.name;
                    quantity.value = entry.quantity;
                    get('save-item').textContent = 'Save edit';
                    cancel.hidden = false;
                    itemName.focus();
                }),
                actionButton('Remove', () => run(async () => {
                    await request(`${itemPath()}/${entry.id}`, 'DELETE');
                    if (editing === entry.id) resetEditor();
                    await loadItems();
                    status.textContent = 'Ingredient removed.';
                }))
            );
            row.append(description, actions);
            items.append(row);
        }
        if (!entries.length) status.textContent = 'This list is empty.';
    }

    async function loadLists(selected = '') {
        const lists = await request('/api/lists');
        select.replaceChildren(...lists.map((list) => new Option(list.name, list.id)));
        if (lists.some((list) => String(list.id) === String(selected))) select.value = selected;
        currentList = select.value;
        resetEditor();
        await loadItems();
        if (!currentList) status.textContent = 'Create a list to get started.';
    }

    get('list-form').addEventListener('submit', (event) => {
        event.preventDefault();
        run(async () => {
            const list = await request('/api/lists', 'POST', { name: listName.value });
            listName.value = '';
            await loadLists(list.id);
            status.textContent = 'Shopping list created.';
        });
    });
    select.addEventListener('change', () => run(async () => {
        currentList = select.value;
        resetEditor();
        await loadItems();
    }));
    rename.addEventListener('click', () => {
        const name = window.prompt('Shopping list name', select.selectedOptions[0].text);
        if (name === null) return;
        run(async () => {
            await request(`/api/lists/${currentList}`, 'PATCH', { name });
            await loadLists(currentList);
            status.textContent = 'Shopping list renamed.';
        });
    });
    removeList.addEventListener('click', () => {
        if (!window.confirm('Delete this list and its ingredients?')) return;
        run(async () => {
            await request(`/api/lists/${currentList}`, 'DELETE');
            await loadLists();
            status.textContent = 'Shopping list deleted.';
        });
    });
    cancel.addEventListener('click', resetEditor);
    get('item-form').addEventListener('submit', (event) => {
        event.preventDefault();
        run(async () => {
            const body = { name: itemName.value, quantity: quantity.value };
            const wasEditing = editing !== null;
            await request(wasEditing ? `${itemPath()}/${editing}` : itemPath(), wasEditing ? 'PATCH' : 'POST', body);
            resetEditor();
            await loadItems();
            status.textContent = wasEditing ? 'Ingredient updated.' : 'Ingredient added.';
        });
    });
    run(loadLists);
}

async function initRecipes() {
    const query = get('recipe-query');
    const meal = get('meal-type');
    const status = get('recipe-status');
    const results = get('recipe-results');
    const parameters = new URLSearchParams(location.search);
    query.value = (parameters.get('q') || '').slice(0, 120);
    meal.value = parameters.get('meal') || '';
    try {
        const recipes = await request('/recipes.json');
        function render() {
            const terms = query.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
            const filtered = recipes.filter((recipe) => {
                const searchable = [recipe.name, ...recipe.ingredients].join(' ').toLowerCase();
                return (!meal.value || meal.value === recipe.meal) && terms.every((term) => searchable.includes(term));
            });
            status.textContent = filtered.length ? `${filtered.length} recipe${filtered.length === 1 ? '' : 's'} found.` : 'No recipes match your search.';
            results.replaceChildren(...filtered.map((recipe) => {
                const article = document.createElement('article');
                article.className = 'recipe';
                const name = document.createElement('h2');
                name.textContent = recipe.name;
                const description = document.createElement('p');
                description.textContent = `${recipe.meal} · ${recipe.description}`;
                const ingredients = document.createElement('p');
                ingredients.textContent = `Ingredients: ${recipe.ingredients.join(', ')}`;
                article.append(name, description, ingredients);
                return article;
            }));
        }
        get('recipe-form').addEventListener('submit', (event) => {
            event.preventDefault();
            render();
        });
        render();
    } catch (error) {
        status.textContent = error.message;
    }
}

if (document.querySelector('[data-page="shopping"]')) initShopping();
if (document.querySelector('[data-page="recipes"]')) initRecipes();
