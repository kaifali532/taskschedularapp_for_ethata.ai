import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import TaskModal from '../components/TaskModal';

export default function Tasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [taskModal, setTaskModal] = useState(null);
  const [filter, setFilter] = useState({ status: '', priority: '', project: '' });

  useEffect(() => {
    Promise.all([
      axios.get('/api/tasks').then(r => setTasks(r.data)),
      axios.get('/api/projects').then(r => setProjects(r.data)),
    ]).finally(() => setLoading(false));
  }, []);

  const handleTaskSave = (savedTask) => {
    setTasks(ts => {
      const idx = ts.findIndex(t => t.id === savedTask.id);
      if (idx >= 0) { const next = [...ts]; next[idx] = savedTask; return next; }
      return [savedTask, ...ts];
    });
    setTaskModal(null);
  };

  const handleDelete = async (taskId) => {
    if (!window.confirm('Delete this task?')) return;
    await axios.delete(`/api/tasks/${taskId}`);
    setTasks(ts => ts.filter(t => t.id !== taskId));
  };

  const handleStatusToggle = async (task) => {
    const newStatus = task.status === 'done' ? 'todo' : task.status === 'todo' ? 'in_progress' : 'done';
    const updated = (await axios.put(`/api/tasks/${task.id}`, { ...task, status: newStatus })).data;
    setTasks(ts => ts.map(t => t.id === updated.id ? updated : t));
  };

  const filtered = tasks.filter(t => {
    if (filter.status && t.status !== filter.status) return false;
    if (filter.priority && t.priority !== filter.priority) return false;
    if (filter.project && String(t.project_id) !== filter.project) return false;
    return true;
  });

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Tasks</h1>
          <p className="page-subtitle">{filtered.length} task{filtered.length !== 1 ? 's' : ''}</p>
        </div>
        {projects.length > 0 && (
          <button className="btn btn-primary" onClick={() => setTaskModal('new')}>+ New Task</button>
        )}
      </div>
      <div className="page-body">
        {/* Filters */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
          <select className="form-select" style={{ width: 'auto' }} value={filter.status} onChange={e => setFilter(f => ({ ...f, status: e.target.value }))}>
            <option value="">All Statuses</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="done">Done</option>
          </select>
          <select className="form-select" style={{ width: 'auto' }} value={filter.priority} onChange={e => setFilter(f => ({ ...f, priority: e.target.value }))}>
            <option value="">All Priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select className="form-select" style={{ width: 'auto' }} value={filter.project} onChange={e => setFilter(f => ({ ...f, project: e.target.value }))}>
            <option value="">All Projects</option>
            {projects.map(p => <option key={p.id} value={String(p.id)}>{p.name}</option>)}
          </select>
          {(filter.status || filter.priority || filter.project) && (
            <button className="btn btn-ghost btn-sm" onClick={() => setFilter({ status: '', priority: '', project: '' })}>Clear filters</button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">✓</div>
            <div className="empty-title">No tasks found</div>
            <div className="empty-desc">Try adjusting your filters or create a new task</div>
          </div>
        ) : (
          <div className="task-list">
            {filtered.map(task => {
              const isOverdue = task.due_date && task.due_date < new Date().toISOString().split('T')[0] && task.status !== 'done';
              return (
                <div className="task-item" key={task.id} style={isOverdue ? { borderColor: 'rgba(248,113,113,0.3)' } : {}}>
                  <div className={`task-check ${task.status}`} onClick={() => handleStatusToggle(task)}>
                    {task.status === 'done' && '✓'}
                    {task.status === 'in_progress' && '◐'}
                  </div>
                  <div className="task-info">
                    <div className={`task-title ${task.status}`}>{task.title}</div>
                    <div className="task-meta">
                      <span style={{ color: 'var(--accent2)' }}>{task.project_name}</span>
                      {task.assignee_name && <span>→ {task.assignee_name}</span>}
                      {task.due_date && (
                        <span style={{ color: isOverdue ? 'var(--red)' : 'inherit' }}>
                          {isOverdue ? '⚠️ ' : ''}Due {new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                    <span className={`badge badge-${task.status}`}>{task.status.replace('_', ' ')}</span>
                  </div>
                  <div className="task-actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => setTaskModal(task)}>✏️</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(task.id)}>🗑️</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {taskModal && (
        <TaskModal
          task={taskModal !== 'new' ? taskModal : null}
          projects={projects}
          onClose={() => setTaskModal(null)}
          onSave={handleTaskSave}
        />
      )}
    </>
  );
}
