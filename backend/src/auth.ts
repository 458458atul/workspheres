import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Pool } from 'pg';
import { z } from 'zod';

const router = Router();

// Direct Connection string (No .env needed)
const pool = new Pool({ 
  connectionString: 'postgresql://worksphere:password@localhost:15432/worksphere' 
});

// Zod Validation Schemas
const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  fullName: z.string().min(2),
  orgName: z.string().min(2)
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string()
});

// REGISTER API
router.post('/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const validatedData = registerSchema.parse(req.body);
    
    const userExists = await pool.query('SELECT id FROM users WHERE email = $1', [validatedData.email]);
    if (userExists.rows.length > 0) {
      res.status(400).json({ error: 'User already exists' });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(validatedData.password, salt);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const orgResult = await client.query(
        'INSERT INTO organizations (name) VALUES ($1) RETURNING id',
        [validatedData.orgName]
      );
      const orgId = orgResult.rows[0].id;

      const userResult = await client.query(
        'INSERT INTO users (email, password_hash, full_name) VALUES ($1, $2, $3) RETURNING id',
        [validatedData.email, passwordHash, validatedData.fullName]
      );
      const userId = userResult.rows[0].id;

      await client.query(
        'INSERT INTO organization_members (organization_id, user_id, role) VALUES ($1, $2, $3)',
        [orgId, userId, 'owner']
      );

      await client.query('COMMIT');

      res.status(201).json({ message: 'User and Organization registered successfully', userId, orgId });
    } catch (dbError) {
      await client.query('ROLLBACK');
      throw dbError;
    } finally {
      client.release();
    }
  } catch (error: any) {
    console.error("\n❌ ASLI ERROR (REGISTER):", error); 
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation failed', details: error.errors });
    } else {
      res.status(500).json({ error: 'Internal server error', details: error.message });
    }
  }
});

// LOGIN API
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const validatedData = loginSchema.parse(req.body);

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [validatedData.email]);
    if (result.rows.length === 0) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const user = result.rows[0];

    const validPassword = await bcrypt.compare(validatedData.password, user.password_hash);
    if (!validPassword) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const orgResult = await pool.query(
      'SELECT organization_id, role FROM organization_members WHERE user_id = $1 LIMIT 1',
      [user.id]
    );
    const orgId = orgResult.rows.length > 0 ? orgResult.rows[0].organization_id : null;
    const role = orgResult.rows.length > 0 ? orgResult.rows[0].role : null;

    const token = jwt.sign(
      { userId: user.id, orgId, role },
      process.env.JWT_ACCESS_SECRET || 'secret',
      { expiresIn: '15m' }
    );

    const refreshToken = jwt.sign(
      { userId: user.id },
      process.env.JWT_REFRESH_SECRET || 'refresh-secret',
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      accessToken: token,
      refreshToken,
      user: { id: user.id, email: user.email, fullName: user.full_name }
    });
  } catch (error: any) {
    console.error("\n❌ ASLI ERROR (LOGIN):", error);
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation failed', details: error.errors });
    } else {
      res.status(500).json({ error: 'Internal server error', details: error.message });
    }
  }
});

export default router;