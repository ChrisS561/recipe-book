import React from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import Home from './pages/Home';

export default function App() {
	return (
		<>
			<header className="site-header">
				<Link to="/" className="wordmark">
					CookBook Wizard
				</Link>
			</header>
			<Routes>
				<Route path="/" element={<Home />} />
				<Route path="*" element={<Navigate to="/" replace />} />
			</Routes>
			<footer className="site-footer">
				<p>
					Recipes from <a href="https://www.themealdb.com">TheMealDB</a>. Weather from{' '}
					<a href="https://open-meteo.com">Open-Meteo</a>.
				</p>
				<p>
					Built by Christopher Smith Jr. <a href="https://github.com/ChrisS561/recipe-book">See the code</a>
				</p>
			</footer>
		</>
	);
}
