const $ = id => document.getElementById(id);
const cart = [];
let catalog;

const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};

$('start').onsubmit = async e => {
  e.preventDefault();
  if ($('phone').value.replace(/\D/g, '').length < 10) return alert('Enter a 10 digit phone number.');
  try {
    if (!catalog) {
      catalog = await (await fetch('/api/catalog')).json();
      catalog.items.forEach(addProduct);
      render();
    }
  } catch { catalog = null; return alert('The shop did not load. Try again.'); }
  $('start').hidden = true;
  $('shop').hidden = false;
};

function addProduct(item) {
  const size = el('select', {}, el('option', { value: '', textContent: 'Choose size' }),
    ...catalog.sizes.map(s => el('option', { value: s, textContent: s })));
  const inputs = item.fields.map(f => el('input', f.type === 'number'
    ? { inputMode: 'numeric', maxLength: 2 } : { maxLength: 20 }));
  const note = el('p', { role: 'status' });
  const button = el('button', { type: 'button', textContent: 'Add to order' });
  button.onclick = () => {
    const custom = {};
    item.fields.forEach((f, i) => custom[f.key] = inputs[i].value.trim());
    const bad = !size.value || item.fields.some(f => !custom[f.key] || (f.type === 'number' && !/^\d{1,2}$/.test(custom[f.key])));
    if (bad) return note.textContent = 'Choose a size and fill in every field (numbers only for numbers).';
    cart.push({ item, size: size.value, custom });
    size.value = '';
    inputs.forEach(i => i.value = '');
    note.textContent = 'Added to your order.';
    render();
  };
  $('products').append(el('article', {},
    el('img', { src: `images/${item.id}.jpg`, alt: `${item.title}, front and back`, loading: 'lazy' }),
    el('div', {}, el('h3', { textContent: item.title }), el('p', { className: 'price', textContent: `$${item.price}` }), el('p', { textContent: item.fixed }),
      el('label', {}, 'Size', size),
      ...item.fields.map((f, i) => el('label', {}, f.label, inputs[i])), button, note)));
}

const total = () => cart.reduce((sum, c) => sum + c.item.price, 0);

function render() {
  $('cart').replaceChildren(...cart.map((c, n) => {
    const info = c.item.fields.map(f => `${f.label}: ${c.custom[f.key]}`).join(', ');
    const remove = el('button', { type: 'button', textContent: 'Remove' });
    remove.onclick = () => { cart.splice(n, 1); render(); };
    return el('li', {}, el('span', { textContent: `${c.item.title}, size ${c.size}, $${c.item.price}. ${info}` }), remove);
  }));
  if (!cart.length) $('cart').append(el('li', { textContent: 'Nothing added yet.' }));
  $('total').textContent = `$${total()}`;
}

$('shop').onkeydown = e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.preventDefault(); };
$('shop').onsubmit = async e => {
  e.preventDefault();
  if (!cart.length) return $('error').textContent = 'Add at least one item first.';
  $('send').disabled = true;
  $('error').textContent = '';
  try {
    const res = await fetch('/api/order', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: $('name').value, phone: $('phone').value, cashtag: $('cashtag').value,
        checked: $('checked').checked, paid: $('paid').checked, website: $('website').value,
        items: cart.map(c => ({ id: c.item.id, size: c.size, custom: c.custom }))
      }) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    $('receipt').textContent = `Thanks, ${$('name').value}. Order ${data.id} for $${data.total} was sent. Screenshot this page for your records.`;
    $('shop').hidden = true;
    $('done').hidden = false;
    scrollTo(0, 0);
  } catch (err) {
    $('error').textContent = err.message || 'Your order did not send. Try again.';
    $('send').disabled = false;
  }
};
