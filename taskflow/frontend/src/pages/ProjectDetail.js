import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import TaskModal from '../components/TaskModal';

const STATUS_COLS = [
  { key: 'todo', label: 'To Do', color: 'var(--text2)' },
  { key: 'in_progress', label: 'In Progress', color: 'var(--yellow)' },
  { key: 'done', label: 'Done', color: 'var(--green)' },
];

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [tab, setTab] = useState('board');
  const [loading, setLoading] = useState(true);
  const [taskModal, setTaskModal] = useState(null); // null | 'new' | task object
  const [addMemberForm, setAddMemberForm] = useState({ user_id: '', role: 'member' });
  const [memberError, setMemberError] = useState('');

  const loadProject = () => axios.get(`/api/projects/${id}`).then(r => setProject(r.data));
  const loadTasks = () => axios.get(`/api/tasks/project/${id}`).then(r => setTasks(r.data));

  useEffect(() => {
    Promise.all([loadProject(), loadTasks(), axios.get('/api/auth/users').then(r => setAllUsers(r.data))])
      .catch(() => navigate('/projects'))
      .finally(() => setLoading(false));
  }, [id]);

  const isAdmin = user.role === 'admin';
  const membership = project?.members?.find(m => m.id === user.id);
  const isProjectAdmin = isAdmin || membership?.project_role === 'admin';

  const handleTaskSave = (savedTask) => {
    setTasks(ts => {
      const idx = ts.findIndex(t => t.id === savedTask.id);
      if (idx >= 0) { const next = [...ts]; next[idx] = savedTask; return next; }
      return [savedTask, ...ts];
    });
    setTaskModal(null);
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Delete this task?')) return;
    await axios.delete(`/api/tasks/${taskId}`);
    setTasks(ts => ts.filter(t => t.id !== taskId));
  };

  const handleStatusChange = async (task, status) => {
    const updated = (await axios.put(`/api/tasks/${task.id}`, { ...task, status })).data;
    setTasks(ts => ts.map(t => t.id === updated.id ? updated : t));
  };

  const handleAddMember = async () => {
    if (!addMemberForm.user_id) return setMemberError('Select a user');
    setMemberError('');
    try {
      await axios.post(`/api/projects/${id}/members`, addMemberForm);
      await loadProject();
      setAddMemberForm({ user_id: '', role: 'member' });
    } catch (e) {
      setMemberError(e.response?.data?.error || 'Failed to add member');
    }
  };

  const handleRemoveMember = async (userId) => {
    if (!window.confirm('Remove this member?')) return;
    await axios.delete(`/api/projects/${id}/members/${userId}`);
    await loadProject();
  };

  const handleDeleteProject = async () => {
    if (!window.confirm(`Delete project "${project.name}"? This will delete all tasks.`)) return;
    await axios.delete(`/api/projects/${id}`);
    navigate('/projects');
  };

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;
  if (!project) return null;

  const tasksByStatus = (status) => tasks.filter(t => t.status === status);

  return (
    <>
      <div className="page-header">
        <div>
          <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 4 }}>
            <span style={{ cursor: 'pointer', textDecoration: 'underline' }} onClick={() => navigate('/projects')}>Projects</span>
            {' / '}
          </div>
          <h1 className="page-title">{project.name}</h1>
          {project.description && <p className="page-subtitle">{project.description}</p>}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-primary" onClick={() => setTaskModal('new')}>+ New Task</button>
          {isProjectAdmin && <button className="btn btn-danger btn-sm" onClick={handleDeleteProject}>Delete Project</button>}
        </div>
      </div>
      <div className="page-body">
        <div className="tabs">
          {['board', 'list', 'members'].map(t => (
            <button key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
              {t !== 'members' && <span className="section-count">{tasks.length}</span>}
              {t === 'members' && <span className="section-count">{project.members?.length || 0}</span>}
            </button>
          ))}
        </div>

        {tab === 'board' && (
          <div className="kanban">
            {STATUS_COLS.map(col => (
              <div className="kanban-col" key={col.key}>
                <div className="kanban-col-header" style={{ color: col.color }}>
                  {col.label}
                  <span className="kanban-count">{tasksByStatus(col.key).length}</span>
                </div>
                {tasksByStatus(col.key).map(task => (
                  <div className="kanban-task" key={task.id} onClick={() => setTaskModal(task)}>
                    <div className="kanban-task-title">{task.title}</div>
                    <div className="kanban-task-meta">
                      <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                      {task.assignee_name && <span style={{ fontSize: 12, color: 'var(--text3)' }}>→ {task.assignee_name}</span>}
                    </div>
                    {task.due_date && (
                      <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 6 }}>
                        Due {new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </div>
                    )}
                  </div>
                ))}
                {tasksByStatus(col.key).length === 0 && (
                  <div style={{ fontSize: 13, color: 'var(--text3)', textAlign: 'center', padding: '20px 0' }}>No tasks</div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'list' && (
          <div className="task-list">
            {tasks.length === 0 && (
              <div className="empty-state"><div className="empty-icon">✓</div><div className="empty-title">No tasks yet</div></div>
            )}
            {tasks.map(task => (
              <div className="task-item" key={task.id}>
                <div className={`task-check ${task.status}`} onClick={() => handleStatusChange(task, task.status === 'done' ? 'todo' : 'done')}>
                  {task.status === 'done' && '✓'}
                </div>
                <div className="task-info">
                  <div className={`task-title ${task.status}`}>{task.title}</div>
                  <div className="task-meta">
                    <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                    {task.assignee_name && <span>→ {task.assignee_name}</span>}
                    {task.due_date && <span>Due {new Date(task.due_date).toLocaleDateString()}</span>}
                  </div>
                </div>
                <span className={`badge badge-${task.status}`}>{task.status.replace('_', ' ')}</span>
                <div className="task-actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => setTaskModal(task)}>✏️</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => handleDeleteTask(task.id)}>🗑️</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'members' && (
          <div>
            {isProjectAdmin && (
              <div className="card" style={{ marginBottom: 20 }}>
                <div className="section-title" style={{ marginBottom: 14 }}>Add Member</div>
                {memberError && <div className="alert alert-error">{memberError}</div>}
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">User</label>
                    <select className="form-select" value={addMemberForm.user_id} onChange={e => setAddMemberForm(f => ({ ...f, user_id: e.target.value }))}>
                      <option value="">Select user...</option>
                      {allUsers.filter(u => !project.members?.find(m => m.id === u.id)).map(u => (
                        <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Project Role</label>
                    <select className="form-select" value={addMemberForm.role} onChange={e => setAddMemberForm(f => ({ ...f, role: e.target.value }))}>
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>
                <button className="btn btn-primary btn-sm" onClick={handleAddMember}>Add Member</button>
              </div>
            )}
            <div className="members-list">
              {(project.members || []).map(m => (
                <div className="member-item" key={m.id}>
                  <div className="member-avatar">{m.name.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase()}</div>
                  <div className="member-info">
                    <div className="member-name">{m.name} {m.id === user.id && <span style={{ color: 'var(--text3)', fontWeight: 400 }}>(you)</span>}</div>
                    <div className="member-email">{m.email}</div>
                  </div>
                  <span className={`badge badge-${m.project_role}`}>{m.project_role}</span>
                  {isProjectAdmin && m.id !== user.id && (
                    <button className="btn btn-danger btn-sm" onClick={() => handleRemoveMember(m.id)}>Remove</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {taskModal && (
        <TaskModal
          task={taskModal !== 'new' ? taskModal : null}
          projectId={parseInt(id)}
          onClose={() => setTaskModal(null)}
          onSave={handleTaskSave}
        />
      )}
    </>
  );
}
