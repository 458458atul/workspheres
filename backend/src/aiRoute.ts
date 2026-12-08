import { Router, Request, Response } from 'express';
import { Pool } from 'pg';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const router = Router();
const pool = new Pool({ 
  connectionString: 'postgresql://worksphere:password@localhost:15432/worksphere' 
});

const GROQ_API_KEY = process.env.GROQ_API_KEY;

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

router.post('/chat', authenticateToken, async (req: any, res: Response): Promise<void> => {
  try {
    console.log("\n--- NAYA REQUEST AAYA ---");
    const { message, projectId } = req.body;
    
    console.log("1. Message:", message);
    console.log("2. Project ID:", projectId);
    console.log("3. User ID (from token):", req.user?.userId);
    console.log("4. Org ID (from token):", req.user?.orgId);

    if (!projectId) {
        throw new Error("Project ID missing hai request mein!");
    }

    console.log("5. Database se tasks la rahe hain...");
    const taskResult = await pool.query(
      'SELECT title, status FROM project_tasks WHERE project_id = $1',
      [projectId]
    );
    console.log("6. Tasks mile:", taskResult.rows.length);

    const tasks = taskResult.rows;
    const contextData = tasks.map(t => `- ${t.title} (${t.status})`).join('\n');
    const systemPrompt = `You are an AI assistant for WorkSphere. Current project tasks:\n${contextData || 'No tasks found.'}\nAnswer the user's question based on this data.`;

    console.log("7. Groq API call kar rahe hain...");
    const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-20b",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: message }
        ],
        temperature: 0.5,
        max_tokens: 500
      })
    });

    console.log("8. Groq Response Status:", groqResponse.status);
    const data = await groqResponse.json();

    if (!groqResponse.ok) {
      console.error("❌ GROQ ERROR:", data);
      throw new Error(data.error?.message || 'Groq Failed');
    }

    console.log("9. AI Jawab mil gaya!");
    const aiMessage = data.choices[0].message.content;
    res.json({ reply: aiMessage });

  } catch (error: any) {
    console.error("\n❌ BACKEND ERROR:", error.message);
    res.status(500).json({ error: 'AI service failed', details: error.message });
  }
});

export default router;