// Looks up the current weather. The RapidAPI key stays on the server:
// set RAPIDAPI_KEY in the Netlify environment variables, never in the code.
const HOST = 'weatherapi-com.p.rapidapi.com';

export default async (req) => {
	const search = new URL(req.url).searchParams;
	const latitude = parseFloat(search.get('latitude'));
	const longitude = parseFloat(search.get('longitude'));
	if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
		return Response.json({ error: 'A latitude and longitude are required' }, { status: 400 });
	}

	const params = new URLSearchParams({ q: `${latitude},${longitude}` });

	try {
		const response = await fetch(`https://${HOST}/current.json?${params}`, {
			headers: { 'X-RapidAPI-Key': process.env.RAPIDAPI_KEY, 'X-RapidAPI-Host': HOST },
		});
		if (!response.ok) throw new Error(`Weather API returned ${response.status}`);
		return Response.json(await response.json());
	} catch (error) {
		console.error(error);
		return Response.json({ error: 'Failed to fetch weather data' }, { status: 502 });
	}
};
