import React from 'react';

export default function RecipeCard({ recipe, used, need, onOpen }) {
	return (
		<article className="card">
			{recipe.image && <img src={`${recipe.image}/medium`} alt="" loading="lazy" width="350" height="350" />}
			<div className="card-body">
				<h3>
					<button type="button" onClick={onOpen}>
						{recipe.title}
					</button>
				</h3>
				{used.length > 0 && (
					<p className="have">Uses your {used.join(', ')}</p>
				)}
				<p>{need.length ? `${need.length} more to get` : 'You have everything'}</p>
			</div>
		</article>
	);
}
