"use client";
import { useRecipes } from "../../lib/recipes/client_side/useRecipes" ;
import { getRecipes } from "../../lib/recipes/client_side/getRecipes" ;
import React, { useState } from "react";
import { ArrowButton } from "./Arrow"

interface RecipeDisplayProps<T extends Record<string, any>> {
  fields?: (keyof T)[];
  where?: Record<string, any>;
}

export function RecipesFields<T extends Record<string, any>>({ fields = [], where }: RecipeDisplayProps<T>) {
  const { recipes = [], loading, error } = useRecipes<T>({ fields, where });

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;
  if (!fields.length) return <div>No fields specified</div>;

  return (
    <div className="space-y-4">
      {recipes.map((recipe) => (
        <div key={recipe.id} className="p-4 border rounded">
          {fields.map((field) => (
            <p key={String(field)}>
              <strong>{String(field)}:</strong> {String(recipe[field])}
            </p>
          ))}
        </div>
      ))}
    </div>
  );
}

export function SelectFields()
{
	const [id, setId] = useState(1);
	const [pendingId, setPendingId] = useState<number | null>(null);
 
       	const handleNext = async () => {
    	const nextId = id + 1;
    	setPendingId(nextId);

    try {
	const data = await getRecipes({ fields: ["id", "name"], where:{ id:{ equals : nextId} } });

      if (data.length > 0) {
        setId(nextId); 
      }
    } catch {
    } finally {
      setPendingId(null);
    }
  };
	return (
		<div>
			<ArrowButton onClick={handleNext}/>
			<RecipesFields 
				fields={["id", "name" ]}
				where={ {id : {equals : id} } }
					/>
		</div>);
};


