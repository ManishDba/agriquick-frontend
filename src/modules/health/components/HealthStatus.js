"use client";

import { useEffect, useState } from "react";
import { getHealth } from "../services/health.service";

export default function HealthStatus() {
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    getHealth()
      .then((data) => setState({ loading: false, ok: true, data }))
      .catch((error) => setState({ loading: false, ok: false, error: error.message }));
  }, []);

  if (state.loading) {
    return <p className="text-zinc-500">Backend check ho raha hai...</p>;
  }

  return (
    <div className="rounded-lg border p-4">
      <p className={state.ok ? "text-green-600" : "text-red-600"}>
        Backend: {state.ok ? "connected" : "not reachable"}
      </p>
      <p className="text-sm text-zinc-500">
        Database: {state.ok ? state.data.db : state.error}
      </p>
    </div>
  );
}
