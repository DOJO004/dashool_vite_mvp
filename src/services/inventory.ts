import { getSupabaseClient } from '../lib/supabase';
import type { AuthSession } from './auth';

type InventoryRow = {
  ingredient_name: string;
};

type IngredientRow = {
  name: string;
  name_zhtw: string | null;
};

export type IngredientCatalogItem = {
  name: string;
  name_zhtw: string | null;
};

export async function fetchInventory(_session: AuthSession): Promise<string[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('user_inventory')
    .select('ingredient_name')
    .order('ingredient_name', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data as InventoryRow[]).map((row) => row.ingredient_name);
}

export async function upsertInventoryItem(
  session: AuthSession,
  ingredientName: string,
): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('user_inventory').upsert(
    {
      user_id: session.user.id,
      ingredient_name: ingredientName,
    },
    {
      onConflict: 'user_id,ingredient_name',
      ignoreDuplicates: false,
    },
  );

  if (error) {
    throw new Error(error.message);
  }
}

export async function deleteInventoryItem(
  _session: AuthSession,
  ingredientName: string,
): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('user_inventory')
    .delete()
    .eq('ingredient_name', ingredientName);

  if (error) {
    throw new Error(error.message);
  }
}

export async function fetchIngredientCatalog(
  _session: AuthSession,
): Promise<IngredientCatalogItem[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('ingredients')
    .select('name,name_zhtw')
    .order('name', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data as IngredientRow[]).map((row) => ({
    name: row.name,
    name_zhtw: row.name_zhtw,
  }));
}
