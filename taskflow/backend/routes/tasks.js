const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../db/database');
const { authenticate, requireProjectAccess } = require('../middleware/auth');

const router = express.Router();

// GET /api/tasks - get all tasks for current user
router.get('/', authenticate, (req, res) => {
  let tasks;
  if (req.user.role === 'admin') {
    tasks = db.prepare(`
      SELECT t.*, p.name as project_name,
        u1.name as assignee_name, u2.name as creator_name
      FROM tasks t
      JOIN projects p ON t.project_id = p.id
      LEFT JOIN users u1 ON t.assignee_id = u1.id
      JOIN users u2 ON t.creator_id = u2.id
      ORDER BY t.created_at DESC
    `).all();
  } else {
    tasks = db.prepare(`
      SELECT t.*, p.name as project_name,
        u1.name as assignee_name, u2.name as creator_name
      FROM tasks t
      JOIN projects p ON t.project_id = p.id
      LEFT JOIN users u1 ON t.assignee_id = u1.id
      JOIN users u2 ON t.creator_id = u2.id
      JOIN project_members pm ON pm.project_id = t.project_id AND pm.user_id = ?
      ORDER BY t.created_at DESC
    `).all(req.user.id);
  }
  res.json(tasks);
});

// GET /api/tasks/dashboard - summary stats
router.get('/dashboard', authenticate, (req, res) => {
  let base;
  if (req.user.role === 'admin') {
    base = db.prepare(`SELECT t.* FROM tasks t`).all();
  } else {
    base = db.prepare(`
      SELECT t.* FROM tasks t
      JOIN project_members pm ON pm.project_id = t.project_id AND pm.user_id = ?
    `).all(req.user.id);
  }

  const today = new Date().toISOString().split('T')[0];
  const stats = {
    total: base.length,
    todo: base.filter(t => t.status === 'todo').length,
    in_progress: base.filter(t => t.status === 'in_progress').length,
    done: base.filter(t => t.status === 'done').length,
    overdue: base.filter(t => t.due_date && t.due_date < today && t.status !== 'done').length,
    assigned_to_me: base.filter(t => t.assignee_id === req.user.id).length,
  };

  // Recent activity
  const recent = db.prepare(`
    SELECT t.*, p.name as project_name, u.name as assignee_name
    FROM tasks t JOIN projects p ON t.project_id = p.id
    LEFT JOIN users u ON t.assignee_id = u.id
    ${req.user.role === 'admin' ? '' : 'JOIN project_members pm ON pm.project_id = t.project_id AND pm.user_id = ' + req.user.id}
    ORDER BY t.updated_at DESC LIMIT 5
  `).all();

  // Overdue tasks
  const overdue = db.prepare(`
    SELECT t.*, p.name as project_name, u.name as assignee_name
    FROM tasks t JOIN projects p ON t.project_id = p.id
    LEFT JOIN users u ON t.assignee_id = u.id
    ${req.user.role === 'admin' ? '' : 'JOIN project_members pm ON pm.project_id = t.project_id AND pm.user_id = ' + req.user.id}
    WHERE t.due_date < ? AND t.status != 'done'
    ORDER BY t.due_date ASC LIMIT 5
  `).all(today);

  res.json({ stats, recent, overdue });
});

// GET /api/tasks/project/:projectId
router.get('/project/:projectId', authenticate, requireProjectAccess, (req, res) => {
  const tasks = db.prepare(`
    SELECT t.*, u1.name as assignee_name, u2.name as creator_name
    FROM tasks t
    LEFT JOIN users u1 ON t.assignee_id = u1.id
    JOIN users u2 ON t.creator_id = u2.id
    WHERE t.project_id = ?
    ORDER BY
      CASE t.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 WHEN 'low' THEN 3 END,
      t.created_at DESC
  `).all(req.params.projectId);
  res.json(tasks);
});

// POST /api/tasks
router.post('/', authenticate, [
  body('title').trim().notEmpty().withMessage('Title required'),
  body('project_id').isInt().withMessage('Valid project_id required'),
  body('status').optional().isIn(['todo', 'in_progress', 'done']),
  body('priority').optional().isIn(['low', 'medium', 'high']),
  body('due_date').optional().isDate(),
  body('assignee_id').optional().isInt(),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { title, description, project_id, status, priority, due_date, assignee_id } = req.body;

  // Check project access
  const membership = db.prepare(
    'SELECT * FROM project_members WHERE project_id = ? AND user_id = ?'
  ).get(project_id, req.user.id);
  if (!membership && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'No access to this project' });
  }

  const result = db.prepare(`
    INSERT INTO tasks (title, description, project_id, status, priority, due_date, assignee_id, creator_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    title, description || null, project_id,
    status || 'todo', priority || 'medium',
    due_date || null, assignee_id || null, req.user.id
  );

  const task = db.prepare(`
    SELECT t.*, u1.name as assignee_name, u2.name as creator_name
    FROM tasks t LEFT JOIN users u1 ON t.assignee_id = u1.id
    JOIN users u2 ON t.creator_id = u2.id WHERE t.id = ?
  `).get(result.lastInsertRowid);
  res.status(201).json(task);
});

// PUT /api/tasks/:id
router.put('/:id', authenticate, (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const membership = db.prepare(
    'SELECT * FROM project_members WHERE project_id = ? AND user_id = ?'
  ).get(task.project_id, req.user.id);
  if (!membership && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'No access' });
  }

  const { title, description, status, priority, due_date, assignee_id } = req.body;
  db.prepare(`
    UPDATE tasks SET
      title = COALESCE(?, title),
      description = COALESCE(?, description),
      status = COALESCE(?, status),
      priority = COALESCE(?, priority),
      due_date = ?,
      assignee_id = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    title || null, description || null, status || null, priority || null,
    due_date !== undefined ? due_date : task.due_date,
    assignee_id !== undefined ? assignee_id : task.assignee_id,
    req.params.id
  );

  const updated = db.prepare(`
    SELECT t.*, u1.name as assignee_name, u2.name as creator_name, p.name as project_name
    FROM tasks t LEFT JOIN users u1 ON t.assignee_id = u1.id
    JOIN users u2 ON t.creator_id = u2.id
    JOIN projects p ON t.project_id = p.id
    WHERE t.id = ?
  `).get(req.params.id);
  res.json(updated);
});

// DELETE /api/tasks/:id
router.delete('/:id', authenticate, (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const isCreator = task.creator_id === req.user.id;
  const isAdmin = req.user.role === 'admin';
  const membership = db.prepare(
    'SELECT * FROM project_members WHERE project_id = ? AND user_id = ?'
  ).get(task.project_id, req.user.id);
  const isProjectAdmin = membership?.role === 'admin';

  if (!isCreator && !isAdmin && !isProjectAdmin) {
    return res.status(403).json({ error: 'Cannot delete this task' });
  }
  db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
  res.json({ message: 'Task deleted' });
});

module.exports = router;
