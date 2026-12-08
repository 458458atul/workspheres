import request from 'supertest';
import express from 'express';
import authRoutes from './auth';

const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);

describe('Auth API', () => {
  it('should register a new user', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'test' + Date.now() + '@example.com',
        password: 'password123',
        fullName: 'Test User',
        orgName: 'Test Org'
      });
    expect(res.statusCode).toEqual(201);
    expect(res.body).toHaveProperty('userId');
  });

  it('should not login with invalid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'wrong@example.com', password: 'wrong' });
    expect(res.statusCode).toEqual(401);
  });
});