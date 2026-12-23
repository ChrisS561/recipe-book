// Looks up recipes by ingredient. The RapidAPI key stays on the server:
// set RAPIDAPI_KEY in the Netlify environment variables, never in the code.
const HOST = 'spoonacular-recipe-food-nutrition-v1.p.rapidapi.com';

export default async (req) => {
	const ingredients = new URL(req.url).searchParams.get('ingredients')?.trim();
	if (!ingredients) {
		return Response.json({ error: 'Enter at least one ingredient' }, { status: 400 });
	}

	const params = new URLSearchParams({
		ingredients,
		number: '5',
		ignorePantry: 'true',
		ranking: '1',
	});

	try {
		const response = await fetch(`https://${HOST}/recipes/findByIngredients?${params}`, {
			headers: { 'X-RapidAPI-Key': process.env.RAPIDAPI_KEY, 'X-RapidAPI-Host': HOST },
		});
		if (!response.ok) throw new Error(`Recipe API returned ${response.status}`);
		return Response.json(await response.json());
	} catch (error) {
		console.error(error);
		return Response.json({ error: 'Failed to fetch recipes' }, { status: 502 });
	}
};
