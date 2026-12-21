import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.FRONTEND_URL = 'https://localhost:5173,http://localhost:5173';
process.env.RATE_LIMIT_MAX_REQUESTS = '1000';
process.env.RATE_LIMIT_AUTH_MAX = '10';

const { default: app } = await import('../src/app.js');
const { config } = await import('../src/config/index.js');
const { User } = await import('../src/models/index.js');

jest.setTimeout(120000);

let mongo;
let counter = 0;

const register = async () => {
  counter += 1;
  const credentials = { email: `user${counter}@example.com`, password: 'test-pass-123', name: 'Test User' };
  const res = await request(app).post('/api/auth/register').send(credentials);
  expect(res.body.accessToken).toBeTruthy();
  return { ...credentials, ...res.body };
};

const getMe = (token) => request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

beforeAll(async () => {
  mongo = await MongoMemoryServer.create({
    binary: { version: process.env.MONGOMS_VERSION || '6.0.18' },
  });
  await mongoose.connect(mongo.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

describe('CORS', () => {
  test.each(['https://localhost:5173', 'http://localhost:5173', 'https://localhost', 'capacitor://localhost'])(
    'allows %s',
    async (origin) => {
      const res = await request(app).get('/health').set('Origin', origin);
      expect(res.headers['access-control-allow-origin']).toBe(origin);
    }
  );

  test('gives an unknown origin no allow header', async () => {
    const res = await request(app).get('/health').set('Origin', 'https://evil.example');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('access tokens', () => {
  test('a registered user can log in and read their account', async () => {
    const { email, password } = await register();
    const login = await request(app).post('/api/auth/login').send({ email, password });
    expect(login.status).toBe(200);
    expect((await getMe(login.body.accessToken)).body.email).toBe(email);
  });

  test('a token signed with the old public default secret is rejected', async () => {
    const { user } = await register();
    const forged = jwt.sign({ userId: user._id }, 'dev-secret-change-in-production-min-32-chars-long');
    expect((await getMe(forged)).status).toBe(401);
  });

  test('a password reset token is not accepted as an access token', async () => {
    const { user } = await register();
    const reset = jwt.sign({ userId: user._id, type: 'password_reset' }, config.jwt.secret);
    expect((await getMe(reset)).status).toBe(401);
  });
});

describe('sessions', () => {
  test('logout revokes the refresh token', async () => {
    const { refreshToken } = await register();
    expect((await request(app).post('/api/auth/logout').send({ refreshToken })).status).toBe(200);
    expect((await request(app).post('/api/auth/refresh').send({ refreshToken })).status).toBe(401);
  });

  test('a refresh token works only once', async () => {
    const { refreshToken } = await register();
    expect((await request(app).post('/api/auth/refresh').send({ refreshToken })).status).toBe(200);
    expect((await request(app).post('/api/auth/refresh').send({ refreshToken })).status).toBe(401);
  });
});

describe('password reset', () => {
  test('forgot-password issues a token that resets the password', async () => {
    const { email, password } = await register();
    const forgot = await request(app).post('/api/auth/forgot-password').send({ email });
    expect(forgot.status).toBe(200);
    expect(forgot.body.resetToken).toBeUndefined();

    const { passwordResetToken: token } = await User.findOne({ email });
    const reset = await request(app).post('/api/auth/reset-password').send({ token, newPassword: 'new-pass-456' });
    expect(reset.status).toBe(200);

    const oldLogin = await request(app).post('/api/auth/login').send({ email, password });
    expect(oldLogin.status).toBe(401);
    const newLogin = await request(app).post('/api/auth/login').send({ email, password: 'new-pass-456' });
    expect(newLogin.status).toBe(200);
  });
});

// Keep last: it uses up this client's failed-attempt allowance.
describe('rate limiting', () => {
  test('repeated failed logins are blocked', async () => {
    let status;
    for (let i = 0; i < 11; i += 1) {
      ({ status } = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: 'wrong-password' }));
    }
    expect(status).toBe(429);
  });
});