// Recipes come from TheMealDB, whose public key ("1") is meant to be shared,
// so there is no secret to hide. Its free tier only filters by one exact
// ingredient name at a time; this file turns "tomatoes, garlic" into those
// lookups and ranks the recipes by how many of the ingredients they use.
const API = 'https://www.themealdb.com/api/json/v1/1';
const MAX_NAMES_PER_TERM = 5;

// "Onion salt" isn't an onion: skip these unless the person typed the word.
const DERIVED = new Set([
	'cube', 'extract', 'flakes', 'flour', 'ketchup', 'milk', 'noodle', 'oil', 'paste', 'plant',
	'powder', 'puree', 'roll', 'salt', 'sauce', 'seasoning', 'seed', 'starch', 'stock', 'vinegar', 'wine',
].map(singular));

const PANTRY = new Set(['salt', 'water', 'pepper', 'black pepper', 'oil', 'olive oil', 'vegetable oil', 'sea salt']);

function singular(word) {
	if (word.length < 4 || word.endsWith('ss')) return word;
	if (word.endsWith('ies')) return `${word.slice(0, -3)}y`;
	if (/(o|sh|ch|x)es$/.test(word)) return word.slice(0, -2);
	return word.endsWith('s') ? word.slice(0, -1) : word;
}

export function normalize(text) {
	return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).map(singular).join(' ');
}

/** Does this ingredient name count as the thing the person typed? */
export function isMatch(term, name) {
	const wanted = normalize(term).split(' ');
	const words = normalize(name).split(' ');
	return wanted.every((w) => words.includes(w)) && !words.some((w) => DERIVED.has(w) && !wanted.includes(w));
}

/** The database's own names for a typed ingredient, closest first. */
export function namesFor(term, allNames) {
	const wanted = normalize(term);
	const distance = (name) => {
		const text = normalize(name);
		if (text === wanted) return 0;
		return (text.endsWith(wanted) ? 1 : 2) + text.length / 1000;
	};
	const matches = allNames.filter((name) => isMatch(term, name)).sort((a, b) => distance(a) - distance(b));
	return matches.slice(0, MAX_NAMES_PER_TERM);
}

/** A few ingredient names for what's been typed so far, shortest first. */
export function suggest(text, allNames, limit = 5) {
	const typed = text.trim().toLowerCase();
	if (!typed) return [];
	const found = new Map();
	allNames.forEach((name) => {
		const key = normalize(name);
		// "Egg" and "Eggs" are one suggestion.
		if (name.toLowerCase().startsWith(typed) && !found.has(key)) found.set(key, name);
	});
	return [...found.values()].sort((a, b) => a.length - b.length || a.localeCompare(b)).slice(0, limit);
}

const cache = new Map();

function get(path) {
	if (!cache.has(path)) {
		const request = fetch(`${API}/${path}`).then((response) => {
			if (!response.ok) throw new Error(`TheMealDB returned ${response.status}`);
			return response.json();
		});
		request.catch(() => cache.delete(path));
		cache.set(path, request);
	}
	return cache.get(path);
}

export async function listIngredients() {
	const { meals } = await get('list.php?i=list');
	return (meals || []).map((item) => item.strIngredient).filter(Boolean);
}

/**
 * Finds recipes using any of the terms, those using the most first.
 * Returns the ranked matches and the terms nothing was found for.
 */
export async function findRecipes(terms) {
	const allNames = await listIngredients();
	const found = new Map();
	const unknown = [];

	await Promise.all(
		terms.map(async (term) => {
			const names = namesFor(term, allNames);
			const lists = await Promise.all(names.map((name) => get(`filter.php?i=${encodeURIComponent(name)}`)));
			// With no hits, "meals" is null (or, at times, a message).
			const meals = lists.flatMap((list) => (Array.isArray(list.meals) ? list.meals : []));
			if (!meals.length) unknown.push(term);
			meals.forEach((meal) => {
				const entry = found.get(meal.idMeal) || { id: meal.idMeal, terms: new Set() };
				entry.terms.add(term);
				found.set(meal.idMeal, entry);
			});
		})
	);

	const ranked = [...found.values()].sort((a, b) => b.terms.size - a.terms.size || a.id - b.id);
	return { ids: ranked.map((entry) => entry.id), unknown: terms.filter((term) => unknown.includes(term)) };
}

const webLink = (url) => (/^https?:\/\//.test(url || '') ? url : null);

export function parseMeal(meal) {
	const ingredients = [];
	for (let i = 1; i <= 20; i += 1) {
		const name = meal[`strIngredient${i}`]?.trim();
		if (name) ingredients.push({ name, measure: meal[`strMeasure${i}`]?.trim() || '' });
	}
	const steps = (meal.strInstructions || '')
		.split(/\r?\n/)
		.map((line) => line.replace(/^\s*(?:▢|step\s*\d+\s*[:.)-]?|\d+\s*[.)])\s*/i, '').trim())
		.filter((line) => /[\p{L}]/u.test(line));
	return {
		id: meal.idMeal,
		title: meal.strMeal,
		image: webLink(meal.strMealThumb),
		origin: meal.strArea || meal.strCountry || '',
		category: meal.strCategory || '',
		ingredients,
		steps,
		video: webLink(meal.strYoutube),
		source: webLink(meal.strSource),
	};
}

export async function getRecipe(id) {
	const { meals } = await get(`lookup.php?i=${encodeURIComponent(id)}`);
	if (!Array.isArray(meals) || !meals.length) throw new Error('Recipe not found');
	return parseMeal(meals[0]);
}

/** Splits a recipe's ingredients by what the person already has. */
export function compare(recipe, terms) {
	const groups = { have: [], need: [], pantry: [] };
	recipe.ingredients.forEach((item) => {
		if (terms.some((term) => isMatch(term, item.name))) groups.have.push(item);
		else if (PANTRY.has(normalize(item.name))) groups.pantry.push(item);
		else groups.need.push(item);
	});
	return groups;
}

/** One page of results: most ingredients used first, then fewest left to buy. */
export function rank(recipes, terms) {
	const score = (recipe) => usedTerms(recipe, terms).length * 100 - toBuy(recipe, terms).length;
	return [...recipes].sort((a, b) => score(b) - score(a));
}

export function usedTerms(recipe, terms) {
	return terms.filter((term) => recipe.ingredients.some((item) => isMatch(term, item.name)));
}

/** Names left to buy, once each: recipes often list "butter" twice. */
export function toBuy(recipe, terms) {
	const names = new Map(compare(recipe, terms).need.map((item) => [normalize(item.name), item.name.toLowerCase()]));
	return [...names.values()];
}
