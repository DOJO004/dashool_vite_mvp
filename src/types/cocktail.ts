export type Ingredient = {
  name: string;
  name_zhtw: string | null;
  quantity: number | string | null;
  unit: string | null;
  type: string | null;
};

export type Cocktail = {
  name: string;
  prep_time?: string | null;
  strength?: string | null;
  method: string | null;
  step: string[] | string | null;
  image_url: string | null;
  glass_type: string | null;
  published: boolean;
  ingredients: Ingredient[];
};
