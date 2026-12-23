import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { compare, findRecipes, getRecipe, normalize, rank, toBuy, usedTerms } from '../api/recipes';
import IngredientForm from '../components/IngredientForm';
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

	const [search, setSearch] = useState({ status: 'idle' });
	const [attempt, setAttempt] = useState(0);
	const [open, setOpen] = useState(null);

	const setTerms = (next) => setParams(next.length ? { i: next.join(',') } : {});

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
			<section className={terms.length ? 'hero compact' : 'hero'}>
				<div className="hero-inner">
					<div className="hero-copy">
						<h1>What’s in your kitchen?</h1>
						<p>Add what you have and get recipes that use it.</p>
						<IngredientForm
							hasTerms={terms.length > 0}
							onAdd={(text) => setTerms(parse([...terms, text].join(',')))}
						/>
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
				<Results
					search={search}
					terms={terms}
					onOpen={setOpen}
					onRetry={() => setAttempt(attempt + 1)}
					onMore={showMore}
					onClear={() => setTerms([])}
				/>
				<Weather />
			</div>

			{open && <RecipeDialog recipe={open} groups={compare(open, terms)} onClose={() => setOpen(null)} />}
		</main>
	);
}

function groupTitle(count, total) {
	if (count === total) return total === 2 ? 'Uses both your ingredients' : `Uses all ${total} of your ingredients`;
	return count ? `Uses ${count} of your ${total}` : 'Close matches';
}

function Results({ search, terms, onOpen, onRetry, onMore, onClear }) {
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
	const matches = recipes.map((recipe) => ({ recipe, used: usedTerms(recipe, terms) }));
	const groups = [...new Set(matches.map((match) => match.used.length))]
		.sort((a, b) => b - a)
		.map((count) => ({ count, items: matches.filter((match) => match.used.length === count) }));

	return (
		<section>
			<div className="results-head">
				<h2 role="status">
					{ids.length} {ids.length === 1 ? 'recipe' : 'recipes'}
				</h2>
				<button type="button" className="text-button" onClick={onClear}>
					Start over
				</button>
			</div>
			{unknown.length > 0 && <p>Nothing found for {unknown.join(', ')}, so these use your other ingredients.</p>}
			{groups.map(({ count, items }) => (
				<section key={count} className="group">
					{terms.length > 1 && <h3>{groupTitle(count, terms.length)}</h3>}
					<ul className="grid">
						{items.map(({ recipe, used }) => (
							<RecipeCard
								key={recipe.id}
								recipe={recipe}
								used={used}
								showUsed={count > 0 && count < terms.length}
								need={toBuy(recipe, terms)}
								onOpen={() => onOpen(recipe)}
							/>
						))}
					</ul>
				</section>
			))}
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
