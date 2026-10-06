import React, { useState, useEffect } from "react";
import { supabase } from "../supabase";

export function PaymentTracker({ tenantId, isManager = false }) {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Fetch initial payments
    const fetchPayments = async () => {
      setLoading(true);
      
      let query = supabase
        .from("payments")
        .select("*")
        .order("created_at", { ascending: false });

      // If the user is a tenant, filter by their tenantId.
      // If the user is a manager, fetch all payments (or filter by manager/property).
      if (!isManager && tenantId) {
        query = query.eq("tenant_id", tenantId);
      }

      const { data, error } = await query;

      if (error) {
        console.error("Error fetching payments:", error.message);
      } else {
        setPayments(data || []);
      }
      setLoading(false);
    };

    fetchPayments();

    // 2. Set up Real-time Listener
    const channel = supabase
      .channel("realtime_payments")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "payments",
          // Filter real-time events for tenants only
          filter: !isManager && tenantId ? `tenant_id=eq.${tenantId}` : undefined,
        },
        (payload) => {
          // Prepend the new payment row to state instantly
          setPayments((prev) => [payload.new, ...prev]);
        }
      )
      .subscribe();

    // Cleanup listener on unmount
    return () => {
      supabase.removeChannel(channel);
    };
  }, [tenantId, isManager]);

  if (loading) return <div>Loading payments...</div>;

  return (
    <div className="payment-tracker">
      <h3>Payment History</h3>
      {payments.length === 0 ? (
        <p>No payments found.</p>
      ) : (
        <ul>
          {payments.map((p) => (
            <li key={p.id}>
              Amount: {p.amount} | Status: {p.status} | Date: {new Date(p.created_at).toLocaleDateString()}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
const handlePaymentSubmit = async (e) => {
  e.preventDefault();

  const { data, error } = await supabase.from("payments").insert([
    {
      tenant_id: tenantId,
      amount: amount,
      status: "Completed", // or 'Pending' depending on payment gateway integration
      created_at: new Date().toISOString(),
    },
  ]);

  if (error) {
    console.error("Payment failed:", error.message);
  } else {
    alert("Payment submitted successfully!");
  }
};