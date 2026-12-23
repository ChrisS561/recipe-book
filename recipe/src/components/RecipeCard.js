import React from 'react';

export default function RecipeCard({ recipe, groups, onOpen }) {
	const { have, need } = groups;
	return (
		<article className="card">
			{recipe.image && <img src={`${recipe.image}/medium`} alt="" loading="lazy" width="350" height="350" />}
			<div className="card-body">
				<h3>
					<button type="button" onClick={onOpen}>
						{recipe.title}
					</button>
				</h3>
				{have.length > 0 && (
					<p className="have">Uses your {have.map((item) => item.name.toLowerCase()).join(', ')}</p>
				)}
				<p>{need.length ? `${need.length} more to get` : 'You have everything'}</p>
			</div>
		</article>
	);
}
