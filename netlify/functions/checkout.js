/* Stripe Checkout for The Gallery of Kyle Fitzgerald (a Netlify Function).
   The browser sends only what was chosen (painting, format, size, quantity).
   Prices are looked up HERE from data.js, so nobody can change a price in their browser.
   Setup: see README.md, "Connect real payments". Needs the STRIPE_SECRET_KEY environment variable. */
globalThis.window = globalThis.window || {};
require('../../assets/js/data.js');
const KFG = globalThis.window.KFG;
const Stripe = require('stripe');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method not allowed' };
  try {
    const stripe = Stripe(process.env.STRIPE_SECRET_KEY);
    const { items, customer, successUrl, cancelUrl } = JSON.parse(event.body || '{}');
    if (!Array.isArray(items) || !items.length || items.length > 50) throw new Error('Your cart is empty.');
    const site = process.env.URL || new URL(successUrl).origin;      // Netlify sets URL to your site's address

    const line_items = items.map((i) => {
      const work = KFG.work(i.id), format = KFG.format(i.format), size = Number(i.size);
      const price = work && format && format.prices[size];
      if (!price) throw new Error('One of the items is no longer available.');
      return {
        quantity: Math.max(1, Math.min(20, Number(i.qty) || 1)),
        price_data: {
          currency: KFG.config.currency.toLowerCase(),
          unit_amount: Math.round(price * 100),
          product_data: {
            name: KFG.fullTitle(work) + ' · ' + format.name,
            description: KFG.dims(work, size) + ' · Kyle Fitzgerald',
            images: [site + '/' + KFG.img(work)],
            metadata: { work: work.id, format: format.id, size: String(size) }
          }
        }
      };
    });
    const subtotal = line_items.reduce((s, l) => s + l.price_data.unit_amount * l.quantity, 0) / 100;
    const shipping = subtotal >= KFG.config.freeShippingOver ? 0 : KFG.config.shippingFlat;

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items,
      customer_email: customer && customer.email ? String(customer.email).slice(0, 200) : undefined,
      shipping_address_collection: { allowed_countries: ['US', 'CA'] },
      shipping_options: [{ shipping_rate_data: { display_name: shipping ? 'Standard shipping' : 'Free shipping', type: 'fixed_amount',
        fixed_amount: { amount: Math.round(shipping * 100), currency: KFG.config.currency.toLowerCase() },
        delivery_estimate: { minimum: { unit: 'business_day', value: 5 }, maximum: { unit: 'business_day', value: 10 } } } }],
      automatic_tax: { enabled: process.env.STRIPE_AUTOMATIC_TAX === 'on' },
      success_url: site + '/checkout.html?status=success',
      cancel_url: site + '/cart.html'
    });
    return { statusCode: 200, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: session.url }) };
  } catch (e) {
    return { statusCode: 400, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ error: e.message || 'Checkout could not start.' }) };
  }
};
