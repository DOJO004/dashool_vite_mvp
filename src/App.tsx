import { useEffect, useState } from 'react';

type NotionRow = {
  name: string;
  method: string | null;
  step: string | null;
  image_url: string | null;
  glass_type: string | null;
  published: boolean;
  ingredients: {
    name: string;
    quantity: number | string | null;
    unit: string | null;
    type: string | null;
  }[];
};

function App() {
  const [rows, setRows] = useState<NotionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadNotionData() {
      try {
        const response = await fetch('/notion-data.json');
        if (!response.ok) {
          throw new Error(
            `Failed to load notion-data.json (${response.status})`,
          );
        }
        const data = (await response.json()) as NotionRow[];
        setRows(data);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        setError(message);
      } finally {
        setLoading(false);
      }
    }

    loadNotionData();
  }, []);

  return (
    <main>
      <h1>dashool</h1>
      {loading && <p>Loading...</p>}
      {error && <p>Error: {error}</p>}
      {!loading && !error && rows.length === 0 && <p>No data found.</p>}
      {!loading &&
        !error &&
        rows.map((row, index) => (
          <article key={`${row.name || 'cocktail'}-${index}`}>
            <h2>{row.name || `Cocktail ${index + 1}`}</h2>
            <p>Method: {row.method || '-'}</p>
            <p>Glass Type: {row.glass_type || '-'}</p>
            <p>Published: {String(row.published)}</p>
            <p>Step: {row.step || '-'}</p>
            <p>Image URL: {row.image_url || '-'}</p>
            {row.ingredients.length > 0 && (
              <>
                <h3>Ingredients</h3>
                <ul>
                  {row.ingredients.map((ingredient, ingredientIndex) => (
                    <li
                      key={`${ingredient.name || 'ingredient'}-${ingredientIndex}`}>
                      {ingredient.name || `Ingredient ${ingredientIndex + 1}`} /
                      Qty: {ingredient.quantity ?? '-'} / Unit:{' '}
                      {ingredient.unit || '-'} / Type: {ingredient.type || '-'}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </article>
        ))}
    </main>
  );
}

export default App;
