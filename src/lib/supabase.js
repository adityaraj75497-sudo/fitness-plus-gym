function makeQuery(table) {
  const state = { table, action: "select", data: undefined, filters: [], orders: [], singleMode: null };
  const exec = async () => {
    try {
      const res = await fetch("/api/db", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(state),
      });
      return await res.json();
    } catch (e) {
      return { data: null, error: { message: e.message || "Network error" } };
    }
  };
  const b = {
    select() { return b; },
    insert(d) { state.action = "insert"; state.data = d; return b; },
    update(d) { state.action = "update"; state.data = d; return b; },
    upsert(d) { state.action = "upsert"; state.data = d; return b; },
    delete() { state.action = "delete"; return b; },
    eq(col, val) { state.filters.push({ op: "eq", col, val }); return b; },
    neq(col, val) { state.filters.push({ op: "neq", col, val }); return b; },
    order(col, opts = {}) { state.orders.push({ col, ascending: opts.ascending !== false }); return b; },
    single() { state.singleMode = "single"; return exec(); },
    maybeSingle() { state.singleMode = "maybeSingle"; return exec(); },
    then(resolve, reject) { return exec().then(resolve, reject); },
  };
  return b;
}
export const supabase = { from: (table) => makeQuery(table) };
