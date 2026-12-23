import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
	FacebookAuthProvider,
	GoogleAuthProvider,
	createUserWithEmailAndPassword,
	signInWithEmailAndPassword,
	signInWithPopup,
	updateProfile,
} from 'firebase/auth';
import { auth } from '../Firebase/Firebase';

const MESSAGES = {
	'auth/email-already-in-use': 'There’s already an account with that email. Sign in instead.',
	'auth/invalid-credential': 'That email and password don’t match an account.',
	'auth/invalid-email': 'Enter a full email address.',
	'auth/network-request-failed': 'Couldn’t connect. Check your connection and try again.',
	'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
	'auth/user-not-found': 'That email and password don’t match an account.',
	'auth/weak-password': 'Use at least 6 characters for the password.',
	'auth/wrong-password': 'That email and password don’t match an account.',
	'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups and try again.',
};
const DISMISSED = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];

export default function Account({ user, isNew = false }) {
	const [error, setError] = useState('');
	const [busy, setBusy] = useState(false);

	if (user && !busy) return <Navigate to="/" replace />;

	const attempt = async (action) => {
		setError('');
		setBusy(true);
		try {
			await action();
		} catch (problem) {
			console.error(problem);
			if (!DISMISSED.includes(problem.code)) {
				setError(MESSAGES[problem.code] || 'That didn’t work. Try again, or use the recipe search without an account.');
			}
		}
		setBusy(false);
	};

	const submit = (event) => {
		event.preventDefault();
		const { name, email, password } = Object.fromEntries(new FormData(event.currentTarget));
		attempt(async () => {
			if (!isNew) {
				await signInWithEmailAndPassword(auth, email, password);
				return;
			}
			const { user: created } = await createUserWithEmailAndPassword(auth, email, password);
			await updateProfile(created, { displayName: name.trim() });
		});
	};

	return (
		<main className="account-page">
			<div className="account-card">
				<h1>{isNew ? 'Create an account' : 'Sign in'}</h1>
				<p>
					You don’t need an account to <Link to="/">search recipes</Link>.
				</p>
				<form onSubmit={submit}>
					{isNew && (
						<>
							<label htmlFor="name">First name</label>
							<input id="name" name="name" autoComplete="given-name" required />
						</>
					)}
					<label htmlFor="email">Email</label>
					<input id="email" name="email" type="email" autoComplete="email" required />
					<label htmlFor="password">Password</label>
					<input
						id="password"
						name="password"
						type="password"
						autoComplete={isNew ? 'new-password' : 'current-password'}
						minLength={isNew ? 6 : undefined}
						required
					/>
					{error && (
						<p className="form-error" role="alert">
							{error}
						</p>
					)}
					<button type="submit" className="button" disabled={busy}>
						{isNew ? 'Create account' : 'Sign in'}
					</button>
				</form>
				<div className="providers">
					<button type="button" disabled={busy} onClick={() => attempt(() => signInWithPopup(auth, new GoogleAuthProvider()))}>
						Continue with Google
					</button>
					<button type="button" disabled={busy} onClick={() => attempt(() => signInWithPopup(auth, new FacebookAuthProvider()))}>
						Continue with Facebook
					</button>
				</div>
				<p>
					{isNew ? 'Already have an account? ' : 'New here? '}
					<Link to={isNew ? '/login' : '/signup'}>{isNew ? 'Sign in' : 'Create an account'}</Link>
				</p>
			</div>
		</main>
	);
}
