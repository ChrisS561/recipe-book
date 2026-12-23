import { compare, findRecipes, isMatch, namesFor, normalize, parseMeal, rank, suggest, toBuy } from './recipes';

test('normalizes plurals and case', () => {
	expect(normalize('Cherry Tomatoes')).toBe('cherry tomato');
	expect(normalize('Blueberries')).toBe('blueberry');
	expect(normalize('EGGS')).toBe('egg');
});

test('matches varieties but not products made from an ingredient', () => {
	expect(isMatch('onions', 'Red Onions')).toBe(true);
	expect(isMatch('onion', 'Onion Salt')).toBe(false);
	expect(isMatch('chicken', 'Chicken Stock')).toBe(false);
	expect(isMatch('chicken stock', 'Chicken Stock Cube')).toBe(false);
	expect(isMatch('chicken stock', 'Chicken Stock')).toBe(true);
	expect(isMatch('egg', 'Eggplant')).toBe(false);
});

test('puts the closest database name first', () => {
	const names = ['Chicken Stock', 'Chicken Breast', 'Chicken', 'Beef'];
	expect(namesFor('chicken', names)).toEqual(['Chicken', 'Chicken Breast']);
});

test('parses ingredients and steps, dropping blanks and step labels', () => {
	const meal = parseMeal({
		idMeal: '1',
		strMeal: 'Soup',
		strIngredient1: 'Onion',
		strMeasure1: '2 ',
		strIngredient2: '',
		strIngredient3: null,
		strInstructions: 'STEP 1\r\nChop.\r\n\r\n2. Boil 10 minutes.\r\n350 degrees works too.',
		strSource: 'javascript:alert(1)',
	});
	expect(meal.ingredients).toEqual([{ name: 'Onion', measure: '2' }]);
	expect(meal.steps).toEqual(['Chop.', 'Boil 10 minutes.', '350 degrees works too.']);
	expect(meal.source).toBeNull();
});

test('separates what you have, need and probably own', () => {
	const recipe = { ingredients: [{ name: 'Red Onions' }, { name: 'Salt' }, { name: 'Beef' }] };
	const { have, need, pantry } = compare(recipe, ['onion']);
	expect([have, need, pantry].map((g) => g.map((i) => i.name))).toEqual([['Red Onions'], ['Beef'], ['Salt']]);
});

test('ranks recipes by how many ingredients they use and reports misses', async () => {
	const replies = {
		'list.php?i=list': [{ strIngredient: 'Garlic' }, { strIngredient: 'Tomatoes' }],
		'filter.php?i=Garlic': [{ idMeal: '1' }, { idMeal: '2' }],
		'filter.php?i=Tomatoes': [{ idMeal: '2' }],
	};
	global.fetch = jest.fn(async (url) => ({
		ok: true,
		json: async () => ({ meals: replies[url.split('/1/')[1]] ?? null }),
	}));
	await expect(findRecipes(['garlic', 'tomato', 'plutonium'])).resolves.toEqual({
		ids: ['2', '1'],
		unknown: ['plutonium'],
	});
});

test('ranks a page by ingredients used, then by fewest to buy', () => {
	const recipe = (id, ...names) => ({ id, ingredients: names.map((name) => ({ name })) });
	const page = [recipe('a', 'Egg', 'Beef', 'Leek'), recipe('b', 'Eggs', 'Beef'), recipe('c', 'Egg', 'Rice', 'Leek', 'Kale')];
	expect(rank(page, ['egg', 'rice']).map((r) => r.id)).toEqual(['c', 'b', 'a']);
});

test('suggests a handful of names without near-duplicates', () => {
	const names = ['Chicken Breast', 'Chicken', 'Eggs', 'Egg', 'Chives', 'Chickpeas', 'Cumin', 'Corn', 'Celery'];
	expect(suggest(' C', names)).toEqual(['Corn', 'Cumin', 'Celery', 'Chives', 'Chicken']);
	expect(suggest('egg', names)).toEqual(['Eggs']);
	expect(suggest(' ', names)).toEqual([]);
});

test('lists a repeated ingredient once', () => {
	const recipe = { ingredients: ['Butter', 'Egg', 'Butter', 'Salt', 'Leeks'].map((name) => ({ name })) };
	expect(toBuy(recipe, ['egg'])).toEqual(['butter', 'leeks']);
});
