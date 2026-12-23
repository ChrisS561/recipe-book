import React, { useEffect, useState } from 'react';
import { listIngredients, suggest } from '../api/recipes';

// Our own short list, not a <datalist>: handing the browser all ~1,000
// ingredient names on each keystroke can lock up the page on a phone.
export default function IngredientForm({ hasTerms, onAdd }) {
	const [draft, setDraft] = useState('');
	const [names, setNames] = useState([]);

	// Suggestions are a bonus: the search reports its own errors.
	useEffect(() => {
		listIngredients().then(setNames, () => {});
	}, []);

	const typed = draft.split(',');
	const last = typed[typed.length - 1];
	const suggestions = suggest(last, names);

	const add = (text) => {
		onAdd(text);
		setDraft('');
	};

	return (
		<form
			className="search"
			onSubmit={(event) => {
				event.preventDefault();
				add(draft);
			}}
		>
			<label htmlFor="ingredient">Ingredients, separated by commas</label>
			<div className="search-row">
				<input
					id="ingredient"
					value={draft}
					onChange={(event) => setDraft(event.target.value)}
					placeholder={hasTerms ? 'Add another ingredient' : 'tomatoes, onions, garlic'}
					autoComplete="off"
					autoCapitalize="none"
					enterKeyHint="search"
				/>
				<button type="submit" className="button" disabled={!draft.trim()}>
					{hasTerms ? 'Add' : 'Find recipes'}
				</button>
			</div>
			{suggestions.length > 0 && (
				<ul className="suggestions" aria-label="Suggestions">
					{suggestions.map((name) => (
						<li key={name}>
							<button type="button" className="chip" onClick={() => add([...typed.slice(0, -1), name].join(','))}>
								{name.toLowerCase()}
							</button>
						</li>
					))}
				</ul>
			)}
		</form>
	);
}
