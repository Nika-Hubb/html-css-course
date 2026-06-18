const functions = require('firebase-functions');
const admin = require('firebase-admin');
const express = require('express');
const cors = require('cors');

admin.initializeApp();
const app = express();
app.use(cors({ origin: true }));
app.use(express.json());

// Load Stripe key from environment
// Support both process.env and Firebase functions config
const stripeSecret = process.env.STRIPE_SECRET_KEY || (functions.config && functions.config().stripe && functions.config().stripe.secret) || '';
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || (functions.config && functions.config().stripe && functions.config().stripe.webhook_secret) || '';
const clientUrl = process.env.CLIENT_URL || (functions.config && functions.config().app && functions.config().app.client_url) || '';

const stripe = require('stripe')(stripeSecret);

app.post('/create-checkout-session', async (req, res) => {
  try {
    if (!stripeSecret) {
      console.error('Missing Stripe secret key (STRIPE_SECRET_KEY or functions.config.stripe.secret)');
      return res.status(500).json({ error: 'Payment provider not configured.' });
    }
    if (!clientUrl) {
      console.error('Missing CLIENT_URL (process.env.CLIENT_URL or functions.config.app.client_url)');
      return res.status(500).json({ error: 'Client URL not configured.' });
    }
    const { items, userId, orderId } = req.body;
    // items: [{name, price, quantity}]
    const line_items = items.map(i => ({
      price_data: {
        currency: 'usd',
        product_data: { name: i.name },
        unit_amount: Math.round(i.price * 100),
      },
      quantity: i.quantity,
    }));

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items,
      mode: 'payment',
      success_url: `${clientUrl}/?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientUrl}/checkout-cancelled`,
      metadata: { orderId, userId },
    });

    res.json({ id: session.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;
  try {
    if (!webhookSecret) {
      console.error('Missing Stripe webhook secret (STRIPE_WEBHOOK_SECRET or functions.config.stripe.webhook_secret)');
      return res.status(500).send('Webhook not configured.');
    }
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed.', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const orderId = session.metadata.orderId;
    const userId = session.metadata.userId;
    // Update Firestore order status
    const db = admin.firestore();
    try {
      await db.collection('orders').where('order_id', '==', orderId).get().then(async snap => {
        const batch = db.batch();
        snap.forEach(doc => {
          batch.update(doc.ref, { status: 'paid', payment_intent: session.payment_intent });
        });
        await batch.commit();
      });
    } catch (err) {
      console.error('Failed to update order status:', err);
    }
  }

  res.json({ received: true });
});

exports.api = functions.https.onRequest(app);
