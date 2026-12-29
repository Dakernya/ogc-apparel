// Single source of truth for items and prices. The page loads it from /api/catalog.
const name = (key, label) => ({ key, label, type: 'name' });
const num = (key, label) => ({ key, label, type: 'number' });
module.exports = {
  sizes: ['S', 'M', 'L', 'XL', '2XL'],
  items: [
    { id: 'friendship', title: 'OGC Friendship T', price: 35, fixed: 'Not customizable', fields: [] },
    { id: 'hockey', title: 'Gotham City Hockey Jersey (embroidered)', price: 65, fixed: 'Front: Gotham City',
      fields: [name('backName', 'Back name'), num('backNumber', 'Back number')] },
    { id: 'baseball', title: 'Rep Your Chapter OGC Baseball Jersey (embroidered)', price: 65, fixed: '',
      fields: [name('frontName', 'Front chapter name'), num('frontNumber', 'Front number'), name('backName', 'Back line name'), num('backNumber', 'Back number')] },
    { id: 'basketball', title: 'Retro Tampa Ques Basketball Jersey (embroidered)', price: 60, fixed: 'Front: Tampa Ques, 11',
      fields: [name('backName', 'Back name'), num('backNumber', 'Back number')] },
    { id: 'hoodie', title: 'UD Letterman Hoodie (embroidered)', price: 115, fixed: 'Front: Upsilon Delta, 72',
      fields: [name('backName', 'Back name'), num('backNumber', 'Back number')] }
  ]
};
