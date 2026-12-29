const { app } = require('@azure/functions');
const PDFDocument = require('pdfkit');
const nodemailer = require('nodemailer');
const catalog = require('../catalog');

const ORDER_TO = process.env.ORDER_TO || '3dudques@gmail.com';
const fail = (error, status = 400) => ({ status, jsonBody: { error } });
const clean = (v, max) => String(v ?? '').replace(/[^\x20-\x7E\u00C0-\u00FF]/g, '').trim().slice(0, max);

app.http('catalog', { methods: ['GET'], authLevel: 'anonymous', handler: async () => ({ jsonBody: catalog }) });

function validate(body) {
  const order = { name: clean(body.name, 60), phone: clean(body.phone, 20), cashtag: clean(body.cashtag, 30), items: [] };
  if (!order.name) throw new Error('Enter your name.');
  if (order.phone.replace(/\D/g, '').length < 10) throw new Error('Enter a 10 digit phone number.');
  if (body.paid !== true || body.checked !== true) throw new Error('Check both confirmation boxes.');
  if (!Array.isArray(body.items) || !body.items.length || body.items.length > 20) throw new Error('Add 1 to 20 items.');
  for (const line of body.items) {
    const item = catalog.items.find(i => i.id === line?.id);
    if (!item || !catalog.sizes.includes(line.size)) throw new Error('Choose a size for every item.');
    const details = item.fields.map(f => {
      const value = clean(line.custom?.[f.key], 20);
      if (!value) throw new Error(`Fill in ${f.label.toLowerCase()} for ${item.title}.`);
      if (f.type === 'number' && !/^\d{1,2}$/.test(value)) throw new Error(`${f.label} must be 1 or 2 digits.`);
      return `${f.label}: ${value}`;
    });
    order.items.push({ title: item.title, price: item.price, size: line.size, fixed: item.fixed, details });
  }
  order.total = order.items.reduce((sum, i) => sum + i.price, 0);
  return order;
}

function makePdf(o) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks = [];
    doc.on('data', c => chunks.push(c)).on('end', () => resolve(Buffer.concat(chunks))).on('error', reject);
    doc.fontSize(20).text('OGC Apparel Order').moveDown();
    doc.fontSize(12).text(`Order: ${o.id}`).text(`Date: ${o.date}`).text(`Name: ${o.name}`).text(`Phone: ${o.phone}`)
      .text(`Buyer CashApp: ${o.cashtag || 'not given'}`).moveDown();
    o.items.forEach((i, n) => {
      doc.fontSize(14).text(`${n + 1}. ${i.title} - $${i.price}`).fontSize(12).text(`Size: ${i.size}`);
      if (i.fixed) doc.text(i.fixed);
      i.details.forEach(d => doc.text(d));
      doc.moveDown();
    });
    doc.fontSize(16).text(`Total: $${o.total}`).moveDown()
      .fontSize(11).text('Buyer checked the box saying payment was sent to $3dudques. Verify it in CashApp.');
    doc.end();
  });
}

app.http('order', {
  methods: ['POST'], authLevel: 'anonymous',
  handler: async (request, context) => {
    let order;
    try {
      const body = await request.json();
      if (body.website) return fail('Order rejected.');
      order = validate(body);
    } catch (e) { return fail(e.message); }
    order.id = 'OGC-' + Date.now().toString(36).toUpperCase();
    order.date = new Date().toLocaleString('en-US', { timeZone: 'America/New_York' });
    try {
      const mail = nodemailer.createTransport({ service: 'gmail',
        auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD } });
      await mail.sendMail({
        from: process.env.GMAIL_USER, to: ORDER_TO,
        subject: `Order ${order.id}: ${order.name} ($${order.total})`,
        text: `New order from ${order.name}, ${order.phone}. PDF attached.`,
        attachments: [{ filename: `${order.id}.pdf`, content: await makePdf(order) }]
      });
    } catch (e) {
      context.error(e);
      return fail('Your order did not send. Do not pay again; try submitting once more.', 500);
    }
    return { jsonBody: { id: order.id, total: order.total } };
  }
});
