// TEMPORAL: todo gratis mientras se desarrolla. Poner en false para volver a cobrar los precios
// de weapons.ts y characters.ts (anotado en docs/ROADMAP.md, "Antes de publicar").
const FREE_SHOP = true;

export const priceOf = (item: { price: number }): number => (FREE_SHOP ? 0 : item.price);
