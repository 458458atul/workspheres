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

const taskSchema = z.object({
  title: z.string().min(2),
  description: z.string().optional(),
  status: z.enum(['todo', 'in_progress', 'review', 'done']).optional()
});

// GET TASKS for a specific project
router.get('/project/:projectId', authenticateToken, async (req: any, res: Response): Promise<void> => {
  try {
    const { projectId } = req.params;
    const result = await pool.query(
      'SELECT * FROM project_tasks WHERE project_id = $1 ORDER BY created_at DESC',
      [projectId]
    );
    res.json(result.rows);
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// CREATE TASK in a project
router.post('/project/:projectId', authenticateToken, async (req: any, res: Response): Promise<void> => {
  try {
    const { projectId } = req.params;
    const validatedData = taskSchema.parse(req.body);
    const userId = req.user.userId;
    const status = validatedData.status || 'todo';

    const result = await pool.query(
      'INSERT INTO project_tasks (project_id, title, description, status, assigned_to) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [projectId, validatedData.title, validatedData.description || '', status, userId]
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

// UPDATE TASK STATUS (for Kanban Board)
router.patch('/:taskId/status', authenticateToken, async (req: any, res: Response): Promise<void> => {
  try {
    const { taskId } = req.params;
    const { status } = req.body;
    
    if (!['todo', 'in_progress', 'review', 'done'].includes(status)) {
      res.status(400).json({ error: 'Invalid status' });
      return;
    }

    const result = await pool.query(
      'UPDATE project_tasks SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [status, taskId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }

    res.json(result.rows[0]);
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// UPDATE TASK (With Optimistic Locking / Conflict Detection)
const updateTaskSchema = z.object({
  title: z.string().min(2).optional(),
  description: z.string().optional(),
  version: z.number() // Required to check if data is stale
});

router.put('/:taskId', authenticateToken, async (req: any, res: Response): Promise<void> => {
  try {
    const { taskId } = req.params;
    const validatedData = updateTaskSchema.parse(req.body);

    // Check current version in DB
    const currentTask = await pool.query('SELECT version FROM project_tasks WHERE id = $1', [taskId]);
    if (currentTask.rows.length === 0) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }

    const currentVersion = currentTask.rows[0].version;

    // CONFLICT CHECK: Agar client ka version DB ke version se match nahi karta
    if (currentVersion !== validatedData.version) {
      res.status(409).json({ error: 'Conflict: Task was updated by someone else. Please refresh.' });
      return;
    }

    // Update Task and increment version
    const result = await pool.query(
      'UPDATE project_tasks SET title = COALESCE($1, title), description = COALESCE($2, description), version = version + 1, updated_at = NOW() WHERE id = $3 RETURNING *',
      [validatedData.title, validatedData.description, taskId]
    );

    res.json(result.rows[0]);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation failed', details: error.errors });
    } else {
      res.status(500).json({ error: 'Internal server error', details: error.message });
    }
  }
});

export default router;