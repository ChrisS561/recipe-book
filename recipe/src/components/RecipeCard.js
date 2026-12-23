import React from 'react';

export default function RecipeCard({ recipe, used, showUsed, need, onOpen }) {
	return (
		<li className="card">
			{recipe.image && <img src={`${recipe.image}/medium`} alt="" loading="lazy" width="350" height="350" />}
			<div className="card-body">
				<h4>
					<button type="button" onClick={onOpen}>
						{recipe.title}
					</button>
				</h4>
				{showUsed && <p className="have">Uses your {used.join(', ')}</p>}
				<p className="need">
					{need.length ? (
						<>
							<strong>Need {need.length}:</strong> {need.join(', ')}
						</>
					) : (
						<strong>You have everything</strong>
					)}
				</p>
			</div>
		</li>
	);
}
