import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get('/api/tasks/dashboard')
      .then(r => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;

  const { stats, recent, overdue } = data || { stats: {}, recent: [], overdue: [] };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Good day, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="page-subtitle">Here's what's happening across your projects</p>
        </div>
      </div>
      <div className="page-body">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Tasks</div>
            <div className="stat-value accent">{stats.total || 0}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">To Do</div>
            <div className="stat-value">{stats.todo || 0}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">In Progress</div>
            <div className="stat-value yellow">{stats.in_progress || 0}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Completed</div>
            <div className="stat-value green">{stats.done || 0}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Overdue</div>
            <div className="stat-value red">{stats.overdue || 0}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Assigned to Me</div>
            <div className="stat-value blue">{stats.assigned_to_me || 0}</div>
          </div>
        </div>

        <div className="two-col">
          <div>
            <div className="section-header">
              <h2 className="section-title">Recent Activity</h2>
              <Link to="/tasks" className="btn btn-ghost btn-sm">View all →</Link>
            </div>
            {recent.length === 0 ? (
              <div className="empty-state" style={{ padding: '32px 20px' }}>
                <div className="empty-icon">📝</div>
                <div className="empty-title">No tasks yet</div>
                <div className="empty-desc">Create your first task to get started</div>
              </div>
            ) : (
              <div className="task-list">
                {recent.map(task => (
                  <div className="task-item" key={task.id}>
                    <div className={`task-check ${task.status}`}>
                      {task.status === 'done' && '✓'}
                    </div>
                    <div className="task-info">
                      <div className={`task-title ${task.status}`}>{task.title}</div>
                      <div className="task-meta">
                        <span>{task.project_name}</span>
                        {task.assignee_name && <span>→ {task.assignee_name}</span>}
                        {task.due_date && <span>Due {formatDate(task.due_date)}</span>}
                      </div>
                    </div>
                    <span className={`badge badge-${task.status}`}>
                      {task.status.replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="section-header">
              <h2 className="section-title">⚠️ Overdue Tasks</h2>
            </div>
            {overdue.length === 0 ? (
              <div className="empty-state" style={{ padding: '32px 20px' }}>
                <div className="empty-icon">🎉</div>
                <div className="empty-title">All caught up!</div>
                <div className="empty-desc">No overdue tasks right now</div>
              </div>
            ) : (
              <div className="task-list">
                {overdue.map(task => (
                  <div className="task-item" key={task.id} style={{ borderColor: 'rgba(248,113,113,0.3)' }}>
                    <div className="task-info">
                      <div className="task-title">{task.title}</div>
                      <div className="task-meta">
                        <span>{task.project_name}</span>
                        {task.assignee_name && <span>→ {task.assignee_name}</span>}
                      </div>
                    </div>
                    <span className="badge badge-overdue">Due {formatDate(task.due_date)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
