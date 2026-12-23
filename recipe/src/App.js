import React, { useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './Firebase/Firebase';
import Home from './pages/Home';
import Account from './pages/Account';

export default function App() {
	const [user, setUser] = useState(null);
	useEffect(() => onAuthStateChanged(auth, setUser), []);

	return (
		<>
			<header className="site-header">
				<Link to="/" className="wordmark">
					CookBook Wizard
				</Link>
				{user ? (
					<div className="account">
						<span className="account-name">Hi, {user.displayName || user.email}</span>
						<button type="button" className="text-button" onClick={() => signOut(auth)}>
							Sign out
						</button>
					</div>
				) : (
					<Link to="/login">Sign in</Link>
				)}
			</header>
			<Routes>
				<Route path="/" element={<Home />} />
				<Route path="/login" element={<Account key="login" user={user} />} />
				<Route path="/signup" element={<Account key="signup" user={user} isNew />} />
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
