import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { TableScroller } from './TableScroller';
import { getCached, setCached, hasCached, useDashboardRefresh } from '../utils/dashboardCache';

export const UserDirectory = () => {
  const { authFetch } = useAuth();
  const [users, setUsers] = useState(() => getCached('users:list', []));
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(() => !hasCached('users:list'));

  const fetchUsers = useCallback(async (isBackground = false) => {
    if (!isBackground && !hasCached('users:list')) setLoading(true);
    try {
      const res = await authFetch('/api/admin/users');
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
        setCached('users:list', data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    if (!hasCached('users:list')) {
      fetchUsers(false);
    } else {
      setLoading(false);
    }
  }, [fetchUsers]);

  useDashboardRefresh(() => fetchUsers(true));

  const filteredUsers = users.filter((u) =>
    u.name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase()) ||
    u.id?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="card-section">
      <div className="section-header">
        <div className="section-title">Central User Identity Directory</div>
        <input
          type="text"
          className="form-control"
          style={{ width: '260px' }}
          placeholder="🔍 Search users..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div style={{ color: 'var(--text-muted)' }}>Loading users...</div>
      ) : (
        <TableScroller minWidth={700}>
          <table className="data-table">
            <thead>
              <tr>
                <th>User ID</th>
                <th>Name</th>
                <th>Email Address</th>
                <th>Verification</th>
                <th>Account Status</th>
                <th>Active Plans</th>
                <th>Registered At</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    No users match your query.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--text-muted)' }}>
                      {u.id}
                    </td>
                    <td style={{ fontWeight: 600 }}>{u.name}</td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`badge badge-${u.is_verified ? 'verified' : 'unverified'}`}>
                        {u.is_verified ? 'Verified' : 'Unverified'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${u.is_active ? 'active' : 'revoked'}`}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>{u.subscriptions_count} plan(s)</td>
                    <td>{new Date(u.created_at).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </TableScroller>
      )}
    </div>
  );
};
