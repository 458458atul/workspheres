import { Router, Request, Response } from 'express';
import { Pool } from 'pg';
import { z } from 'zod';
import jwt from 'jsonwebtoken';

const router = Router();
const pool = new Pool({ 
  connectionString: 'postgresql://worksphere:password@localhost:15432/worksphere' 
});

// Middleware to check if user is logged in
const authenticateToken = (req: any, res: Response, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({ error: 'Access denied. No token provided.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET || 'secret');
    req.user = decoded;
    next();
  } catch (err) {
    res.status(403).json({ error: 'Invalid token' });
  }
};

const projectSchema = z.object({
  name: z.string().min(3),
  description: z.string().optional()
});

// GET ALL PROJECTS for current Organization
router.get('/', authenticateToken, async (req: any, res: Response): Promise<void> => {
  try {
    const orgId = req.user.orgId;
    const result = await pool.query(
      'SELECT * FROM projects WHERE organization_id = $1 ORDER BY created_at DESC',
      [orgId]
    );
    res.json(result.rows);
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// CREATE NEW PROJECT
router.post('/', authenticateToken, async (req: any, res: Response): Promise<void> => {
  try {
    const validatedData = projectSchema.parse(req.body);
    const orgId = req.user.orgId;
    const userId = req.user.userId;

    const result = await pool.query(
      'INSERT INTO projects (organization_id, name, description, created_by) VALUES ($1, $2, $3, $4) RETURNING *',
      [orgId, validatedData.name, validatedData.description || '', userId]
    );

    res.status(201).json(result.rows[0]);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation failed', details: error.errors });
    } else {
      res.status(500).json({ error: 'Internal server error', details: error.message });
    }
  }
});

export default router;