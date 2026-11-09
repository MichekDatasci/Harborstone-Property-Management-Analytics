import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase.js';

export function PaymentTracker({ tenantId, isManager = false }) {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const fetchPayments = async () => {
      setLoading(true);
      setError('');

      if (!supabase) {
        if (isMounted) {
          setPayments([]);
          setError('Supabase is not configured.');
          setLoading(false);
        }
        return;
      }

      try {
        let query = supabase
          .from('payments')
          .select('*')
          .order('created_at', { ascending: false });

        if (!isManager && tenantId) {
          query = query.eq('tenant_id', tenantId);
        }

        const { data, error } = await query;

        if (error) throw error;

        if (isMounted) {
          setPayments(data ?? []);
        }
      } catch (err) {
        console.error('Error fetching payments:', err);
        if (isMounted) {
          setError(err.message || 'Could not load payments.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchPayments();

    let channel = null;

    if (supabase) {
      channel = supabase
        .channel(`realtime_payments_${tenantId ?? 'all'}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'payments',
            filter: !isManager && tenantId ? `tenant_id=eq.${tenantId}` : undefined,
          },
          (payload) => {
            setPayments((prev) => [payload.new, ...prev]);
          },
        )
        .subscribe();
    }

    return () => {
      isMounted = false;
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [tenantId, isManager]);

  if (loading) return <div>Loading payments...</div>;

  return (
    <div className="payment-tracker">
      <h3>Payment History</h3>
      {error ? <p role="alert">{error}</p> : null}
      {payments.length === 0 ? (
        <p>No payments found.</p>
      ) : (
        <ul>
          {payments.map((payment) => (
            <li key={payment.id}>
              Amount: {payment.amount} | Status: {payment.status} | Date:{' '}
              {payment.created_at
                ? new Date(payment.created_at).toLocaleDateString()
                : 'N/A'}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
