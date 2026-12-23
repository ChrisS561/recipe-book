// Open-Meteo is free for non-commercial use and needs no key.
const locate = () =>
	new Promise((resolve, reject) => {
		if (!navigator.geolocation) reject(new Error('Geolocation is not supported'));
		else navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000, maximumAge: 600000 });
	});

export function describe(feelsLike, code) {
	if (code >= 51) return 'Stay in and cook something slow.';
	if (feelsLike < 50) return 'Soup weather.';
	if (feelsLike < 78) return 'Nice day to cook with the windows open.';
	return 'Too hot for the oven. Try something cold.';
}

export async function getLocalWeather() {
	const { coords } = await locate();
	const params = new URLSearchParams({
		// Two decimals is about a kilometre: enough for weather, not an address.
		latitude: coords.latitude.toFixed(2),
		longitude: coords.longitude.toFixed(2),
		current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code',
		temperature_unit: 'fahrenheit',
	});
	const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
	if (!response.ok) throw new Error(`Open-Meteo returned ${response.status}`);
	const { current } = await response.json();
	return {
		temperature: Math.round(current.temperature_2m),
		feelsLike: Math.round(current.apparent_temperature),
		humidity: current.relative_humidity_2m,
		note: describe(current.apparent_temperature, current.weather_code),
	};
}
