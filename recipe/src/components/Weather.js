import React, { useState } from 'react';
import { getLocalWeather } from '../api/weather';

// Asks for the location only when the person wants the weather.
export default function Weather() {
	const [state, setState] = useState({ status: 'idle' });

	const load = async () => {
		setState({ status: 'loading' });
		try {
			setState({ status: 'done', ...(await getLocalWeather()) });
		} catch (error) {
			// Code 1 is the browser's "permission denied".
			setState({ status: 'error', denied: error.code === 1 });
		}
	};

	if (state.status === 'done') {
		return (
			<p className="weather" role="status">
				<strong>{state.temperature}°F</strong> near you, feels like {state.feelsLike}°F, {state.humidity}% humidity.{' '}
				{state.note}
			</p>
		);
	}
	return (
		<p className="weather">
			{state.status === 'error' && (
				<span role="alert">
					{state.denied ? 'Your browser blocked the location request. ' : 'The weather didn’t load. '}
				</span>
			)}
			<button type="button" className="text-button" onClick={load} disabled={state.status === 'loading'}>
				{state.status === 'loading' ? 'Checking the weather…' : 'Check my local weather'}
			</button>
		</p>
	);
}
