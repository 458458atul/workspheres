import { Router, Request, Response } from 'express';
import { Pool } from 'pg';
import { z } from 'zod';
import jwt from 'jsonwebtoken';

const router = Router();
const pool = new Pool({ 
  connectionString: 'postgresql://worksphere:password@localhost:15432/worksphere' 
});

const authenticateToken = (req: any, res: Response, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) { res.status(401).json({ error: 'Access denied' }); return; }
  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET || 'secret');
    req.user = decoded;
    next();
  } catch (err) {
    res.status(403).json({ error: 'Invalid token' });
  }
};

// Add member by email
const addMemberSchema = z.object({
  email: z.string().email(),
  role: z.enum(['manager', 'member', 'auditor'])
});

router.post('/invite', authenticateToken, async (req: any, res: Response): Promise<void> => {
  try {
    const validatedData = addMemberSchema.parse(req.body);
    const orgId = req.user.orgId;

    // Check if user exists (we will only add if they already registered)
    const userResult = await pool.query('SELECT id FROM users WHERE email = $1', [validatedData.email]);
    if (userResult.rows.length === 0) {
      res.status(404).json({ error: 'User not found. They must register first.' });
      return;
    }
    const userId = userResult.rows[0].id;

    // Check if already a member
    const memberCheck = await pool.query(
      'SELECT id FROM organization_members WHERE organization_id = $1 AND user_id = $2',
      [orgId, userId]
    );
    if (memberCheck.rows.length > 0) {
      res.status(400).json({ error: 'User is already a member' });
      return;
    }

    // Add to organization
    await pool.query(
      'INSERT INTO organization_members (organization_id, user_id, role) VALUES ($1, $2, $3)',
      [orgId, userId, validatedData.role]
    );

    res.status(201).json({ message: 'Member added successfully' });
  } catch (error: any) {
    console.error("ERROR INVITING MEMBER:", error);
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation failed', details: error.errors });
    } else {
      res.status(500).json({ error: 'Internal server error', details: error.message });
    }
  }
});

// Get all members of organization
router.get('/', authenticateToken, async (req: any, res: Response): Promise<void> => {
  try {
    const orgId = req.user.orgId;
    const result = await pool.query(`
      SELECT u.id, u.full_name, u.email, om.role 
      FROM organization_members om
      JOIN users u ON om.user_id = u.id
      WHERE om.organization_id = $1
    `, [orgId]);
    
    res.json(result.rows);
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

export default router;