import { jest } from '@jest/globals';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.RATE_LIMIT_MAX_REQUESTS = '1000';

const { default: app } = await import('../src/app.js');
const { SupplementSchedule, Coupon } = await import('../src/models/index.js');

jest.setTimeout(120000);

let mongo;
let token;
let userId;
let item;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create({
    binary: { version: process.env.MONGOMS_VERSION || '6.0.18' },
  });
  await mongoose.connect(mongo.getUri());

  const res = await request(app)
    .post('/api/auth/register')
    .send({ email: 'buyer@example.com', password: 'test-pass-123', name: 'Buyer' });
  token = res.body.accessToken;
  userId = res.body.user._id;
  item = await SupplementSchedule.create({
    userId, name: 'Whey', dosage: '30g', category: 'Protein', price: 50,
  });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

const order = (body) =>
  request(app).post('/api/checkout/order').set('Authorization', `Bearer ${token}`).send(body);

const cart = (quantity = 2) => [{ supplement: { id: String(item._id), price: 0 }, quantity }];

test('ignores prices, discount and total sent by the client', async () => {
  const res = await order({ cartItems: cart(), subtotal: 0, discount: 100, total: 0 });
  expect(res.status).toBe(201);
  expect(res.body.order).toMatchObject({ subtotal: 100, discount: 0, total: 100, paymentStatus: 'pending' });
});

test('applies a stored coupon and stops at its usage limit', async () => {
  await Coupon.create({ userId, code: 'SAVE10', type: 'percentage', value: 10, usageLimit: 1 });
  const first = await order({ cartItems: cart(), couponCode: 'save10' });
  expect(first.body.order).toMatchObject({ discount: 10, total: 90 });
  expect((await order({ cartItems: cart(), couponCode: 'SAVE10' })).status).toBe(400);
});

test('rejects a step reward without recorded steps, and an unknown coupon', async () => {
  for (const couponCode of ['STEP20', 'FREE100']) {
    expect((await order({ cartItems: cart(), couponCode })).status).toBe(400);
  }
});

test('rejects a negative quantity and an empty cart', async () => {
  expect((await order({ cartItems: cart(-1) })).status).toBe(400);
  expect((await order({ cartItems: [] })).status).toBe(400);
});

test("rejects another user's item and a made-up one", async () => {
  const other = await SupplementSchedule.create({
    userId: new mongoose.Types.ObjectId(), name: 'Other', dosage: '1', category: 'Protein', price: 1,
  });
  for (const id of [String(other._id), '2']) {
    expect((await order({ cartItems: [{ supplement: { id }, quantity: 1 }] })).status).toBe(400);
  }
});

test('step offers ignore a step count sent by the client', async () => {
  const res = await request(app)
    .get('/api/coupons/step-offers?steps=20000')
    .set('Authorization', `Bearer ${token}`);
  expect(res.body.steps).toBe(0);
  expect(res.body.bestOffer).toBeNull();
});
