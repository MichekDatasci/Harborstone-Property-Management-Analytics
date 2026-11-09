import { useState } from 'react';
import { AlertCircle, CheckCircle2, ClipboardList, MessageSquare, Pencil, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../supabase.js';

const requestTypes = ['Maintenance', 'Complaint', 'Inquiry', 'General request', 'Other'];
const requestStatuses = [
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'rejected', label: 'Rejected' },
];

function blankDraft() {
  return { tenantId: '', requestType: 'Maintenance', subject: '', message: '' };
}

function formatTimestamp(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : date.toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
}

function statusLabel(status) {
  return requestStatuses.find((item) => item.value === status)?.label || status;
}

function statusTone(status) {
  if (status === 'resolved') return 'success';
  if (status === 'pending' || status === 'in_progress') return 'warning';
  if (status === 'rejected') return 'danger';
  return 'neutral';
}

export function RequestManagement({
  requests,
  profile,
  tenants = [],
  tenant = null,
  isManager,
  onReload,
}) {
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [expandedId, setExpandedId] = useState('');
  const [draft, setDraft] = useState(blankDraft);
  const [comments, setComments] = useState({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const assignedTenants = tenants.filter((row) => row.property_id);

  const startEditing = (request) => {
    setError('');
    setCreating(false);
    setEditingId(request.id);
    setDraft({
      tenantId: request.tenant_id,
      requestType: request.request_type || 'Maintenance',
      subject: request.subject || 'Maintenance request',
      message: request.message,
    });
  };

  const cancelForm = () => {
    setCreating(false);
    setEditingId('');
    setDraft(blankDraft());
    setError('');
  };

  const submitRequest = async (event) => {
    event.preventDefault();
    const message = draft.message.trim();
    const subject = draft.subject.trim();
    if (!subject || !message) {
      setError('Add a subject and describe your request.');
      return;
    }

    const targetTenant = isManager
      ? assignedTenants.find((row) => String(row.id) === String(draft.tenantId))
      : tenant;
    if (!targetTenant?.property_id) {
      setError('This request needs an assigned tenant and property.');
      return;
    }

    const isEditing = Boolean(editingId);
    setBusy(isEditing ? editingId : 'new');
    setError('');
    try {
      const requestFields = {
        request_type: draft.requestType,
        subject: subject.slice(0, 120),
        message: message.slice(0, 2000),
      };
      const result = isEditing
        ? await supabase
            .from('maintenance_requests')
            .update(requestFields)
            .eq('id', editingId)
            .select('id')
        : await supabase
            .from('maintenance_requests')
            .insert({
              ...requestFields,
              manager_id: targetTenant.manager_id,
              tenant_id: targetTenant.id,
              property_id: targetTenant.property_id,
            })
            .select('id');
      if (result.error) throw result.error;
      if (!result.data?.length) {
        throw new Error('This request could not be saved. Check your access and try again.');
      }
      cancelForm();
      await onReload();
    } catch (saveError) {
      setError(saveError.message || 'Could not save this request.');
    } finally {
      setBusy('');
    }
  };

  const changeStatus = async (request, status) => {
    setBusy(request.id);
    setError('');
    try {
      const { data, error: updateError } = await supabase
        .from('maintenance_requests')
        .update({ status })
        .eq('id', request.id)
        .select('id');
      if (updateError) throw updateError;
      if (!data?.length) throw new Error('This request status could not be updated.');
      await onReload();
    } catch (updateError) {
      setError(updateError.message || 'Could not update this request.');
    } finally {
      setBusy('');
    }
  };

  const addComment = async (event, request) => {
    event.preventDefault();
    const body = (comments[request.id] || '').trim();
    if (!body) return;
    setBusy(`comment-${request.id}`);
    setError('');
    try {
      const { error: insertError } = await supabase
        .from('maintenance_request_updates')
        .insert({
          request_id: request.id,
          author_id: profile.id,
          event_type: 'comment',
          body: body.slice(0, 2000),
        });
      if (insertError) throw insertError;
      setComments((current) => ({ ...current, [request.id]: '' }));
      await onReload();
    } catch (commentError) {
      setError(commentError.message || 'Could not add your response.');
    } finally {
      setBusy('');
    }
  };

  const deleteRequest = async (request) => {
    if (!window.confirm('Delete this request and its conversation history? It will disappear from both profiles.')) {
      return;
    }
    setBusy(request.id);
    setError('');
    try {
      const { data, error: deleteError } = await supabase
        .from('maintenance_requests')
        .delete()
        .eq('id', request.id)
        .select('id');
      if (deleteError) throw deleteError;
      if (!data?.length) throw new Error('This request could not be deleted.');
      await onReload();
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete this request.');
    } finally {
      setBusy('');
    }
  };

  const requestForm = (isEditing) => (
    <form className="request-add-form" onSubmit={submitRequest}>
      {isManager && !isEditing && (
        <label>
          Tenant
          <select
            required
            value={draft.tenantId}
            onChange={(event) => setDraft({ ...draft, tenantId: event.target.value })}
          >
            <option value="">Select tenant…</option>
            {assignedTenants.map((row) => (
              <option key={row.id} value={row.id}>{row.name} · {row.property}</option>
            ))}
          </select>
        </label>
      )}
      <label>
        Request type
        <select
          value={draft.requestType}
          onChange={(event) => setDraft({ ...draft, requestType: event.target.value })}
        >
          {requestTypes.map((type) => <option key={type}>{type}</option>)}
        </select>
      </label>
      <label>
        Subject
        <input
          required
          maxLength={120}
          value={draft.subject}
          onChange={(event) => setDraft({ ...draft, subject: event.target.value })}
          placeholder="Briefly summarize the request"
        />
      </label>
      <label>
        Details
        <textarea
          required
          maxLength={2000}
          rows={3}
          value={draft.message}
          onChange={(event) => setDraft({ ...draft, message: event.target.value })}
          placeholder="Describe the request or issue"
        />
      </label>
      <div className="request-actions">
        <button type="button" className="filter-button" onClick={cancelForm}>Cancel</button>
        <button type="submit" className="button button-primary" disabled={busy !== ''}>
          <CheckCircle2 size={15} />
          {busy === 'new' ? 'Submitting…' : isEditing ? 'Save changes' : 'Submit request'}
        </button>
      </div>
    </form>
  );

  return (
    <section className="request-management">
      {!creating && (
        <button
          type="button"
          className="button button-primary request-add-button"
          onClick={() => {
            setError('');
            setEditingId('');
            setDraft({
              ...blankDraft(),
              ...(isManager ? {} : { subject: '' }),
            });
            setCreating(true);
          }}
          disabled={isManager && assignedTenants.length === 0}
        >
          <Plus size={15} /> New request
        </button>
      )}
      {creating && requestForm(false)}

      {requests.length ? (
        <div className="request-record-list">
          {requests.map((request) => {
            const updates = [...(request.updates || [])].sort(
              (left, right) => new Date(left.created_at) - new Date(right.created_at),
            );
            const busyThisRequest = busy === request.id;
            return (
              <article className="request-record" key={request.id}>
                <span className="tenant-request-icon"><ClipboardList size={16} /></span>
                <div className="request-record-content">
                  <div className="request-record-heading">
                    <div>
                      <strong>{request.subject || 'Maintenance request'}</strong>
                      <span>
                        {request.request_type || 'Maintenance'} · {request.tenantName} · {request.propertyName}
                      </span>
                    </div>
                    <span className={`badge badge-${statusTone(request.status)}`}>
                      {statusLabel(request.status)}
                    </span>
                  </div>
                  <p>{request.message}</p>
                  <span className="request-submitted">Submitted {formatTimestamp(request.created_at)}</span>

                  {editingId === request.id ? (
                    requestForm(true)
                  ) : (
                    <div className="request-actions request-record-actions">
                      <button
                        type="button"
                        className="filter-button"
                        onClick={() => setExpandedId(expandedId === request.id ? '' : request.id)}
                        aria-expanded={expandedId === request.id}
                      >
                        <MessageSquare size={14} /> {expandedId === request.id ? 'Hide history' : `History & responses (${updates.length})`}
                      </button>
                      {isManager && (
                        <label className="request-status-control">
                          <span className="sr-only">Update request status</span>
                          <select
                            value={request.status}
                            disabled={busyThisRequest}
                            onChange={(event) => void changeStatus(request, event.target.value)}
                          >
                            {requestStatuses.map((status) => (
                              <option key={status.value} value={status.value}>{status.label}</option>
                            ))}
                          </select>
                        </label>
                      )}
                      <button
                        type="button"
                        className="filter-button"
                        disabled={busyThisRequest}
                        onClick={() => startEditing(request)}
                      >
                        <Pencil size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        className="filter-button danger"
                        disabled={busyThisRequest}
                        onClick={() => void deleteRequest(request)}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  )}

                  {expandedId === request.id && editingId !== request.id && (
                    <div className="request-history">
                      <strong>Request history</strong>
                      {updates.map((update) => (
                        <div className="request-history-entry" key={update.id}>
                          <span>
                            {update.author_role === 'system'
                              ? 'System'
                              : update.author_id === profile.id
                                ? 'You'
                                : update.author_role === 'manager' ? 'Manager' : 'Tenant'}
                            {' · '}{formatTimestamp(update.created_at)}
                          </span>
                          <p>{update.body}</p>
                        </div>
                      ))}
                      {updates.length === 0 && <p>No history recorded yet.</p>}
                      <form className="request-comment-form" onSubmit={(event) => void addComment(event, request)}>
                        <textarea
                          rows={2}
                          maxLength={2000}
                          value={comments[request.id] || ''}
                          onChange={(event) => setComments((current) => ({ ...current, [request.id]: event.target.value }))}
                          placeholder={isManager ? 'Write a response or update…' : 'Add a comment or update…'}
                          aria-label="Request response or update"
                        />
                        <button
                          type="submit"
                          className="button button-secondary"
                          disabled={busy === `comment-${request.id}` || !(comments[request.id] || '').trim()}
                        >
                          <MessageSquare size={14} />
                          {busy === `comment-${request.id}` ? 'Sending…' : 'Add update'}
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="tenant-maintenance-empty">
          <CheckCircle2 size={17} />
          <span>No requests have been submitted yet.</span>
        </div>
      )}
      {error && <div className="form-error" role="alert"><AlertCircle size={15} /> {error}</div>}
    </section>
  );
}
