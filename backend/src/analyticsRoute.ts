import { Router, Request, Response } from 'express';
import { Pool } from 'pg';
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

// GET ANALYTICS for a project (Calls Python FastAPI)
router.get('/project/:projectId', authenticateToken, async (req: any, res: Response): Promise<void> => {
  try {
    const { projectId } = req.params;

    // 1. Fetch tasks from our PostgreSQL database
    const result = await pool.query(
      'SELECT * FROM project_tasks WHERE project_id = $1',
      [projectId]
    );
    const tasks = result.rows;

    // 2. Send this data to Python FastAPI for analysis
    const pythonResponse = await fetch('http://localhost:8005/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        project_id: projectId,
        tasks: tasks.map(t => ({
          id: t.id,
          title: t.title,
          status: t.status,
          created_at: t.created_at.toISOString(),
          updated_at: t.updated_at.toISOString(),
        }))
      })
    });

    if (!pythonResponse.ok) {
      throw new Error('Python service failed');
    }

    const analyticsData = await pythonResponse.json();
    
    // 3. Return the analysis to Frontend
    res.json(analyticsData);
  } catch (error: any) {
    console.error("Error in analytics:", error);
    res.status(500).json({ error: 'Analytics service unavailable', details: error.message });
  }
});

export default router;