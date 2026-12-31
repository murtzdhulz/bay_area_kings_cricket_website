// "Aziz Khilawala" -> "aziz-khilawala": the end of the link that opens a player's card on their team page.
export const playerId = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
