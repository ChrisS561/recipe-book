import React, { useEffect, useRef } from 'react';

const GROUPS = [
	['have', 'You have'],
	['need', 'You’ll need'],
	['pantry', 'Pantry basics'],
];

export default function RecipeDialog({ recipe, groups, onClose }) {
	const ref = useRef(null);

	useEffect(() => {
		const dialog = ref.current;
		dialog.showModal();
		document.body.classList.add('dialog-open');
		return () => {
			document.body.classList.remove('dialog-open');
			dialog.close();
		};
	}, []);

	return (
		<dialog
			ref={ref}
			className="recipe"
			aria-labelledby="recipe-title"
			onCancel={(event) => {
				event.preventDefault();
				onClose();
			}}
			onClick={(event) => event.target === ref.current && onClose()}
		>
			<div className="recipe-inner">
				<button type="button" className="close" onClick={onClose}>
					Close
				</button>
				<div className="recipe-head">
					{recipe.image && <img src={recipe.image} alt="" width="700" height="700" />}
					<div>
						<h2 id="recipe-title">{recipe.title}</h2>
						<p>{[recipe.origin, recipe.category].filter(Boolean).join(', ')}</p>
						{(recipe.video || recipe.source) && (
							<p className="links">
								{recipe.video && (
									<a href={recipe.video} target="_blank" rel="noreferrer">
										Watch the video
									</a>
								)}
								{recipe.source && (
									<a href={recipe.source} target="_blank" rel="noreferrer">
										Original recipe
									</a>
								)}
							</p>
						)}
					</div>
				</div>
				<div className="recipe-body">
					<div className="ingredients">
						{GROUPS.filter(([key]) => groups[key].length).map(([key, label]) => (
							<section key={key} className={key}>
								<h3>{label}</h3>
								<ul>
									{groups[key].map((item, index) => (
										<li key={index}>
											<span>{item.name}</span> <span className="measure">{item.measure}</span>
										</li>
									))}
								</ul>
							</section>
						))}
					</div>
					<section className="steps">
						<h3>Method</h3>
						{recipe.steps.length > 1 ? (
							<ol>
								{recipe.steps.map((step, index) => (
									<li key={index}>{step}</li>
								))}
							</ol>
						) : (
							<p>{recipe.steps[0] || 'This recipe has no written steps. Use the links above.'}</p>
						)}
					</section>
				</div>
			</div>
		</dialog>
	);
}
