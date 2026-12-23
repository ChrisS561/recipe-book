import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { compare, findRecipes, getRecipe, listIngredients, normalize, rank, usedTerms } from '../api/recipes';
import RecipeCard from '../components/RecipeCard';
import RecipeDialog from '../components/RecipeDialog';
import Weather from '../components/Weather';
import chef from '../chef.png';

const PAGE_SIZE = 12;
const EXAMPLES = ['chicken, garlic, lemon', 'eggs, potatoes, onion', 'salmon, rice'];

const parse = (text) => {
	const seen = new Set();
	return text
		.split(',')
		.map((term) => term.trim().toLowerCase())
		.filter((term) => {
			const key = normalize(term);
			return key && !seen.has(key) && seen.add(key);
		});
};

export default function Home() {
	const [params, setParams] = useSearchParams();
	const query = parse(params.get('i') || '').join(',');
	const terms = query ? query.split(',') : [];

	const [draft, setDraft] = useState('');
	const [names, setNames] = useState([]);
	const [search, setSearch] = useState({ status: 'idle' });
	const [attempt, setAttempt] = useState(0);
	const [open, setOpen] = useState(null);

	const setTerms = (next) => setParams(next.length ? { i: next.join(',') } : {});

	// Suggestions are a bonus: the search reports its own errors.
	useEffect(() => {
		listIngredients().then(setNames, () => {});
	}, []);

	useEffect(() => {
		if (!query) {
			setSearch({ status: 'idle' });
			return undefined;
		}
		let current = true;
		setSearch({ status: 'loading' });
		findRecipes(query.split(','))
			.then(async ({ ids, unknown }) => {
				const recipes = await Promise.all(ids.slice(0, PAGE_SIZE).map(getRecipe));
				if (current) setSearch({ status: 'done', ids, unknown, recipes: rank(recipes, query.split(',')) });
			})
			.catch((error) => {
				console.error(error);
				if (current) setSearch({ status: 'error' });
			});
		return () => {
			current = false;
		};
	}, [query, attempt]);

	const submit = (event) => {
		event.preventDefault();
		setTerms(parse([...terms, draft].join(',')));
		setDraft('');
	};

	const showMore = async () => {
		const { ids, recipes } = search;
		setSearch({ ...search, more: 'loading' });
		try {
			const next = await Promise.all(ids.slice(recipes.length, recipes.length + PAGE_SIZE).map(getRecipe));
			setSearch((now) => (now.ids === ids ? { ...now, recipes: [...recipes, ...rank(next, terms)], more: null } : now));
		} catch (error) {
			console.error(error);
			setSearch((now) => (now.ids === ids ? { ...now, more: 'error' } : now));
		}
	};

	return (
		<main>
			<section className="hero">
				<div className="hero-inner">
					<div className="hero-copy">
						<h1>What’s in your kitchen?</h1>
						<p>Add what you have and get recipes that use it.</p>
						<form className="search" onSubmit={submit}>
							<label htmlFor="ingredient">Ingredients, separated by commas</label>
							<div className="search-row">
								<input
									id="ingredient"
									value={draft}
									onChange={(event) => setDraft(event.target.value)}
									placeholder={terms.length ? 'Add another' : 'tomatoes, onions, garlic'}
									list="ingredient-names"
									autoComplete="off"
									autoCapitalize="none"
									enterKeyHint="search"
								/>
								<button type="submit" className="button" disabled={!parse(draft).length && !terms.length}>
									Find recipes
								</button>
							</div>
							<datalist id="ingredient-names">
								{draft.trim().length > 1 && names.map((name) => <option key={name} value={name} />)}
							</datalist>
						</form>
						{terms.length > 0 ? (
							<ul className="chips" aria-label="Your ingredients">
								{terms.map((term) => (
									<li key={term}>
										<button
											type="button"
											className="chip"
											aria-label={`Remove ${term}`}
											onClick={() => setTerms(terms.filter((other) => other !== term))}
										>
											{term} <span aria-hidden="true">×</span>
										</button>
									</li>
								))}
								<li>
									<button type="button" className="text-button" onClick={() => setTerms([])}>
										Clear all
									</button>
								</li>
							</ul>
						) : (
							<div className="examples">
								<span>Or try</span>
								{EXAMPLES.map((example) => (
									<button key={example} type="button" className="chip" onClick={() => setTerms(parse(example))}>
										{example}
									</button>
								))}
							</div>
						)}
					</div>
					<img className="chef" src={chef} alt="" width="384" height="388" />
				</div>
			</section>

			<div className="content">
				<Weather />
				<Results
					search={search}
					terms={terms}
					onOpen={setOpen}
					onRetry={() => setAttempt(attempt + 1)}
					onMore={showMore}
				/>
			</div>

			{open && <RecipeDialog recipe={open} groups={compare(open, terms)} onClose={() => setOpen(null)} />}
		</main>
	);
}

function Results({ search, terms, onOpen, onRetry, onMore }) {
	const { status, ids, unknown, recipes, more } = search;
	if (status === 'idle' || !terms.length) return null;
	if (status === 'error') {
		return (
			<div className="message" role="alert">
				<h2>The recipes didn’t load</h2>
				<p>The recipe service didn’t answer. Check your connection and try again.</p>
				<button type="button" className="button" onClick={onRetry}>
					Try again
				</button>
			</div>
		);
	}
	if (status === 'loading') {
		return (
			<section aria-busy="true">
				<h2 role="status">Finding recipes…</h2>
				<div className="grid" aria-hidden="true">
					{[1, 2, 3, 4, 5, 6].map((n) => (
						<div key={n} className="card placeholder" />
					))}
				</div>
			</section>
		);
	}
	if (!ids.length) {
		return (
			<div className="message" role="status">
				<h2>No recipes use {terms.join(' or ')}</h2>
				<p>Check the spelling, or try a simpler name, such as “beef” instead of “ribeye steak”.</p>
			</div>
		);
	}
	return (
		<section>
			<h2 role="status">
				{ids.length} {ids.length === 1 ? 'recipe' : 'recipes'}
				{terms.length > 1 && ', best matches first'}
			</h2>
			{unknown.length > 0 && <p>Nothing found for {unknown.join(', ')}, so these use your other ingredients.</p>}
			<div className="grid">
				{recipes.map((recipe) => (
					<RecipeCard
						key={recipe.id}
						recipe={recipe}
						used={usedTerms(recipe, terms)}
						need={compare(recipe, terms).need}
						onOpen={() => onOpen(recipe)}
					/>
				))}
			</div>
			{recipes.length < ids.length && (
				<div className="more">
					{more === 'error' && <p role="alert">Those didn’t load. Try again.</p>}
					<button type="button" className="button" onClick={onMore} disabled={more === 'loading'}>
						{more === 'loading' ? 'Loading…' : 'Show more recipes'}
					</button>
				</div>
			)}
		</section>
	);
}
