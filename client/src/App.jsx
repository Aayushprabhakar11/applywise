import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api.js';

const STATUSES = ['Applied', 'Interview', 'Offer', 'Rejected'];
const initialForm = { company: '', role: '', status: 'Applied', deadline: '', notes: '' };
const savedSession = (() => {
  try {
    return JSON.parse(localStorage.getItem('applywise-session') || 'null');
  } catch {
    return null;
  }
})();

function App() {
  const [session, setSession] = useState(savedSession);
  const [authMode, setAuthMode] = useState('login');
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({ total: 0, counts: Object.fromEntries(STATUSES.map((status) => [status, 0])) });
  const [filter, setFilter] = useState('All');
  const [sortBy, setSortBy] = useState('updated-desc');
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const sortedItems = useMemo(() => {
    const sorted = [...items];
    sorted.sort((a, b) => {
      if (sortBy === 'company-asc') return a.company.localeCompare(b.company);

      if (sortBy === 'deadline-asc' || sortBy === 'deadline-desc') {
        if (!a.deadline) return b.deadline ? 1 : 0;
        if (!b.deadline) return -1;
        const difference = new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
        return sortBy === 'deadline-asc' ? difference : -difference;
      }

      const difference = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      return sortBy === 'updated-asc' ? difference : -difference;
    });
    return sorted;
  }, [items, sortBy]);

  const loadData = useCallback(async () => {
    if (!session?.token) return;
    setLoading(true);
    setError('');
    try {
      const [list, summary] = await Promise.all([
        api(`/applications${filter === 'All' ? '' : `?status=${encodeURIComponent(filter)}`}`, { token: session.token }),
        api(`/applications/stats?timezoneOffset=${new Date().getTimezoneOffset()}`, { token: session.token }),
      ]);
      setItems(list.applications);
      setStats(summary);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [filter, session?.token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function showMessage(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 2600);
  }

  async function handleAuth(event) {
    event.preventDefault();
    setError('');
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      const result = await api(`/auth/${authMode === 'register' ? 'register' : 'login'}`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
      localStorage.setItem('applywise-session', JSON.stringify(result));
      setSession(result);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function signOut() {
    localStorage.removeItem('applywise-session');
    setSession(null);
    setItems([]);
    setStats({ total: 0, counts: Object.fromEntries(STATUSES.map((status) => [status, 0])) });
    setFilter('All');
  }

  function openCreate() {
    setForm(initialForm);
    setEditingId(null);
    setFormOpen(true);
    setError('');
  }

  function openEdit(item) {
    setForm({
      company: item.company,
      role: item.role,
      status: item.status,
      deadline: item.deadline ? item.deadline.slice(0, 10) : '',
      notes: item.notes || '',
    });
    setEditingId(item._id);
    setFormOpen(true);
    setError('');
  }

  async function saveApplication(event) {
    event.preventDefault();
    setError('');
    const payload = { ...form, deadline: form.deadline || null };
    try {
      await api(editingId ? `/applications/${editingId}` : '/applications', {
        method: editingId ? 'PATCH' : 'POST',
        token: session.token,
        body: JSON.stringify(payload),
      });
      setFormOpen(false);
      await loadData();
      showMessage(editingId ? 'Application updated' : 'Application added');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function deleteApplication(id) {
    if (!window.confirm('Delete this application? This cannot be undone.')) return;
    setError('');
    try {
      await api(`/applications/${id}`, { method: 'DELETE', token: session.token });
      await loadData();
      showMessage('Application deleted');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (!session?.token) {
    return (
      <main className="auth-page">
        <div className="auth-brand"><span className="brand-mark">a.</span><span>applywise</span></div>
        <section className="auth-card">
          <div className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</div>
          <h1>{authMode === 'login' ? 'Welcome back.' : 'Make room for what’s next.'}</h1>
          <p className="muted">{authMode === 'login' ? 'Sign in to pick up where your search left off.' : 'Create an account to keep your applications in one place.'}</p>
          {error && <div className="alert" role="alert">{error}</div>}
          <form className="stack-form" onSubmit={handleAuth}>
            {authMode === 'register' && <label>Your name<input name="name" autoComplete="name" required minLength="2" maxLength="60" /></label>}
            <label>Email address<input name="email" type="email" autoComplete="email" required /></label>
            <label>Password<input name="password" type="password" autoComplete={authMode === 'login' ? 'current-password' : 'new-password'} minLength="8" required /></label>
            <button className="button button-primary full-button" type="submit">{authMode === 'login' ? 'Sign in' : 'Create account'}<span aria-hidden="true">→</span></button>
          </form>
          <p className="auth-toggle">{authMode === 'login' ? 'New to Applywise?' : 'Already have an account?'} <button type="button" onClick={() => { setError(''); setAuthMode(authMode === 'login' ? 'register' : 'login'); }}>{authMode === 'login' ? 'Create account' : 'Sign in'}</button></p>
        </section>
        <p className="auth-foot">A little more focus. A lot less follow-up anxiety.</p>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Applywise home"><span className="brand-mark">a.</span><span>applywise</span></a>
        <div className="side-label">WORKSPACE</div>
        <button className="nav-item active" type="button"><span className="nav-icon">▦</span>Applications</button>
        <div className="sidebar-tip"><div className="tip-icon">✳</div><strong>One step at a time.</strong><p>Every application is progress. Keep going.</p><span>YOU’VE GOT THIS</span></div>
        <div className="profile">
          <div className="avatar">{session.user.name.slice(0, 1).toUpperCase()}</div>
          <div className="profile-copy"><strong>{session.user.name}</strong><span>Job seeker</span></div>
          <button className="icon-button signout" title="Sign out" aria-label="Sign out" onClick={signOut}>↗</button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar"><span>Workspace <span className="crumb">/</span> Applications</span><span className="today">{new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())}</span></header>
        <section className="page-heading">
          <div><div className="eyebrow">YOUR CAREER, IN MOTION</div><h1>Applications</h1><p>Keep track of every opportunity and what comes next.</p></div>
          <button className="button button-primary add-button" onClick={openCreate}><span aria-hidden="true">＋</span> Add application</button>
        </section>

        {error && <div className="alert page-alert" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss error">×</button></div>}
        {notice && <div className="toast" role="status">{notice}</div>}

        <section className="stat-grid" aria-label="Application summary">
          <article className="stat-card stat-total"><div className="stat-top"><span>Total applications</span><span className="stat-icon">↗</span></div><strong>{stats.total}</strong><span className="stat-caption">You’re building momentum</span></article>
          <article className="stat-card"><div className="stat-top"><span>In interview</span><span className="stat-icon lilac">◎</span></div><strong>{stats.counts.Interview}</strong><span className="stat-caption">Conversations in progress</span></article>
          <article className="stat-card"><div className="stat-top"><span>Offers received</span><span className="stat-icon gold">✦</span></div><strong>{stats.counts.Offer}</strong><span className="stat-caption">Good things are happening</span></article>
          <article className="stat-card"><div className="stat-top"><span>Deadlines soon</span><span className="stat-icon rose">◷</span></div><strong>{stats.dueSoon}</strong><span className="stat-caption">Due in the next 7 days</span></article>
        </section>

        <section className="list-section">
          <div className="list-header"><div><h2>Your pipeline</h2><p>A clear view of where every opportunity stands.</p></div><span className="count-pill">{items.length} {items.length === 1 ? 'application' : 'applications'}</span></div>
          <div className="toolbar">
            <div className="filter-tabs" role="group" aria-label="Filter applications by status">
              {['All', ...STATUSES].map((status) => <button key={status} className={filter === status ? 'filter-tab selected' : 'filter-tab'} onClick={() => setFilter(status)}>{status}</button>)}
            </div>
            <label className="sort-control">
              <span className="sr-only">Sort applications</span>
              <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                <option value="updated-desc">Recently updated ↓</option>
                <option value="updated-asc">Oldest updated ↑</option>
                <option value="deadline-asc">Deadline (soonest) ↑</option>
                <option value="deadline-desc">Deadline (latest) ↓</option>
                <option value="company-asc">Company (A–Z) ↑</option>
              </select>
            </label>
          </div>
          {loading ? <div className="empty-state"><span className="loader" /> Loading your applications…</div> : items.length === 0 ? (
            <div className="empty-state"><div className="empty-illustration">✳</div><h3>{filter === 'All' ? 'Your next opportunity starts here' : `No ${filter.toLowerCase()} applications yet`}</h3><p>{filter === 'All' ? 'Add your first application and keep your job search moving.' : 'Try another filter or update an application’s status.'}</p>{filter === 'All' && <button className="button button-outline" onClick={openCreate}>Add your first application</button>}</div>
          ) : (
            <div className="application-list">
              {sortedItems.map((item) => <article className="application-card" key={item._id}>
                <div className="company-avatar">{item.company.slice(0, 1).toUpperCase()}</div>
                <div className="application-main"><div className="application-title"><h3>{item.company}</h3><span className={`status-badge status-${item.status.toLowerCase()}`}><i />{item.status}</span></div><p>{item.role}</p>{item.notes && <span className="application-notes">{item.notes}</span>}</div>
                <div className="application-deadline"><span>DEADLINE</span><strong>{item.deadline ? new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(item.deadline)) : 'Not set'}</strong></div>
                <div className="card-actions"><button className="icon-button" title="Edit application" aria-label={`Edit ${item.company}`} onClick={() => openEdit(item)}>✎</button><button className="icon-button delete-action" title="Delete application" aria-label={`Delete ${item.company}`} onClick={() => deleteApplication(item._id)}>⌫</button></div>
              </article>)}
            </div>
          )}
        </section>
        <footer className="page-footer"><span>Small steps add up. Keep showing up.</span><span>APPLYWISE <i>✳</i></span></footer>
      </main>

      {formOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false); }}>
        <section className="modal" role="dialog" aria-modal="true" aria-labelledby="form-title">
          <div className="modal-heading"><div><div className="eyebrow">{editingId ? 'KEEP YOUR PIPELINE CURRENT' : 'A NEW OPPORTUNITY'}</div><h2 id="form-title">{editingId ? 'Edit application' : 'Add an application'}</h2></div><button className="icon-button" aria-label="Close dialog" onClick={() => setFormOpen(false)}>×</button></div>
          <form className="stack-form" onSubmit={saveApplication}>
            <div className="form-row"><label>Company<input autoFocus required maxLength="100" value={form.company} onChange={(event) => setForm({ ...form, company: event.target.value })} placeholder="e.g. Northstar Labs" /></label><label>Role<input required maxLength="100" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })} placeholder="e.g. Product Designer" /></label></div>
            <div className="form-row"><label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label><label>Deadline<input type="date" value={form.deadline} onChange={(event) => setForm({ ...form, deadline: event.target.value })} /></label></div>
            <label>Notes <span className="optional">(optional)</span><textarea rows="4" maxLength="2000" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="A reminder, contact name, or next step…" /></label>
            <div className="modal-actions"><button className="button button-quiet" type="button" onClick={() => setFormOpen(false)}>Cancel</button><button className="button button-primary" type="submit">{editingId ? 'Save changes' : 'Add application'}<span aria-hidden="true">→</span></button></div>
          </form>
        </section>
      </div>}
    </div>
  );
}

export default App;
