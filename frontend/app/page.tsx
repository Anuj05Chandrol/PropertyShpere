"use client";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { actions, portals, type Action } from "../features/forms";
import {
  endpoint,
  price,
  RequestFailure,
  send,
  type Row,
  type Session,
} from "../features/api";
import { ActionForm, Login, Modal, label } from "../features/dialogs";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});
function Portal() {
  const [session, setSession] = useState<Session | null>(null);
  const [login, setLogin] = useState(false);
  const [section, setSection] = useState("explore");
  const [selected, setSelected] = useState<string | null>(null);
  const [operation, setOperation] = useState<{
    action: Action;
    prefill?: Row;
  } | null>(null);
  const [filters, setFilters] = useState("");
  const [page, setPage] = useState(1);
  const [listSearch, setListSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [nearby, setNearby] = useState(false);
  const refresh = useRef<Promise<Session> | null>(null);
  const queries = useQueryClient();
  useEffect(() => {
    const cached = sessionStorage.getItem("propertysphere");
    if (cached) {
      try {
        setSession(JSON.parse(cached));
      } catch {
        sessionStorage.removeItem("propertysphere");
      }
    }
  }, []);
  function remember(value: Session | null) {
    setSession(value);
    if (value) sessionStorage.setItem("propertysphere", JSON.stringify(value));
    else sessionStorage.removeItem("propertysphere");
  }
  function go(next: string) {
    setPage(1);
    setListSearch("");
    setSelected(null);
    setSection(next);
    setNotice("");
  }
  async function authorized<T>(path: string, body?: unknown) {
    if (!session) throw new Error("Sign in to continue");
    try {
      return await send<T>(path, session.accessToken, body);
    } catch (error) {
      if (!(error instanceof RequestFailure) || error.status !== 401)
        throw error;
      if (!refresh.current)
        refresh.current = send<Session>("/auth/refresh", undefined, {
          refreshToken: session.refreshToken,
        })
          .then((r) => {
            remember(r.data);
            return r.data;
          })
          .catch((e) => {
            remember(null);
            go("explore");
            setLogin(true);
            throw e;
          })
          .finally(() => {
            refresh.current = null;
          });
      const fresh = await refresh.current;
      return send<T>(path, fresh.accessToken, body);
    }
  }
  const role = session?.user.role ?? "";
  const tabs = portals[role] ?? [];
  const scoped = section !== "explore" && section !== "overview";
  const browse = useQuery({
    queryKey: ["browse", page, filters],
    queryFn: () =>
      send<Row[]>("/public/listings?page=" + page + "&limit=6&" + filters),
    enabled: section === "explore",
  });
  const detail = useQuery({
    queryKey: ["listing", selected],
    queryFn: () => send<Row>("/public/listings/" + selected),
    enabled: !!selected,
  });
  const cities = useQuery({
    queryKey: ["cities"],
    queryFn: () => send<{ city: string }[]>("/public/locations"),
  });
  const records = useQuery({
    queryKey: ["private", session?.user.id, section, page, listSearch],
    queryFn: () =>
      authorized<Row[]>(
        "/" +
          section +
          "?page=" +
          page +
          "&q=" +
          encodeURIComponent(listSearch),
      ),
    enabled: !!session && scoped,
  });
  const summary = useQuery({
    queryKey: ["private", session?.user.id, "summary", role],
    queryFn: () =>
      Promise.all(
        tabs.map(async (tab) => ({
          tab,
          total:
            (await authorized<Row[]>("/" + tab + "?limit=1")).meta?.total ?? 0,
        })),
      ),
    enabled: !!session && section === "overview",
  });
  const analytics = useQuery({
    queryKey: ["private", session?.user.id, "analytics"],
    queryFn: () => authorized<Row>("/analytics"),
    enabled:
      section === "overview" &&
      ["owner", "broker", "facility", "admin"].includes(role),
  });
  const sources = [
    ...new Set(
      operation?.action.fields.flatMap((field) =>
        field.source ? [field.source] : [],
      ) ?? [],
    ),
  ];
  const lookups = useQuery({
    queryKey: ["private", session?.user.id, "lookups", ...sources],
    queryFn: async () =>
      Object.fromEntries(
        await Promise.all(
          sources.map(async (source) => [
            source,
            (await authorized<Row[]>("/" + source + "?limit=100")).data,
          ]),
        ),
      ),
    enabled: !!session && sources.length > 0,
  });
  async function operate(path: string, body: unknown) {
    const result = await authorized(path, body);
    void queries.invalidateQueries();
    return result;
  }
  async function logout() {
    try {
      await authorized("/auth/logout", {});
    } catch (e) {
      setNotice((e as Error).message);
      return;
    }
    remember(null);
    queries.removeQueries({ queryKey: ["private"] });
    go("explore");
  }
  async function download(row: Row) {
    try {
      const res = await fetch(endpoint + "/documents/" + row.id + "/download", {
        headers: { Authorization: "Bearer " + session?.accessToken },
      });
      if (!res.ok) throw new Error("Document could not be downloaded.");
      const url = URL.createObjectURL(await res.blob());
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = String(row.name);
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setNotice((e as Error).message);
    }
  }
  const pagination = (count: number, limit: number) => (
    <nav className="pagination" aria-label="Pages">
      <button disabled={page === 1} onClick={() => setPage(page - 1)}>
        Previous
      </button>
      <span>
        Page {page} of {Math.max(1, Math.ceil(count / limit))}
      </span>
      <button
        disabled={page * limit >= count}
        onClick={() => setPage(page + 1)}
      >
        Next
      </button>
    </nav>
  );
  const availableActions = actions.filter(
    (a) => a.section === section && a.roles.includes(role),
  );
  const listing = detail.data?.data;
  return (
    <>
      <header className="top">
        <button className="wordmark" onClick={() => go("explore")}>
          <span className="mark" aria-hidden="true">
            ▰
          </span>
          PropertySphere
        </button>
        <nav aria-label="Main navigation">
          <button
            className={section === "explore" ? "active" : ""}
            onClick={() => go("explore")}
          >
            Explore rentals
          </button>
          {session && (
            <button
              className={section !== "explore" ? "active" : ""}
              onClick={() => go("overview")}
            >
              Workspace
            </button>
          )}
        </nav>
        <div className="account">
          {session ? (
            <>
              <span className="avatar">
                {session.user.name
                  .split(" ")
                  .slice(0, 2)
                  .map((x) => x[0])
                  .join("")
                  .toUpperCase()}
              </span>
              <button onClick={logout}>Sign out</button>
            </>
          ) : (
            <button className="outline" onClick={() => setLogin(true)}>
              Sign in <span aria-hidden="true">↗</span>
            </button>
          )}
        </div>
      </header>
      {section === "explore" ? (
        <main>
          <section className="hero">
            <div className="hero-inner">
              <h1>Room for what’s next.</h1>
              <p className="hero-copy">
                Explore rental homes and take the next step, from your first
                inquiry to moving day.
              </p>
            </div>
          </section>
          <section className="catalog">
            <form
              className="search"
              onSubmit={(e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                setPage(1);
                setFilters(
                  new URLSearchParams(
                    [...d.entries()].flatMap(([k, v]) =>
                      v ? [[k, String(v)]] : [],
                    ),
                  ).toString(),
                );
              }}
            >
              <div className="search-main">
                <label>
                  Search
                  <input name="q" placeholder="Property or neighbourhood" />
                </label>
                <label>
                  City
                  <select name="city">
                    <option value="">All cities</option>
                    {cities.data?.data.map((x) => (
                      <option key={x.city}>{x.city}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Bedrooms
                  <select name="bedrooms">
                    <option value="">Any</option>
                    {[0, 1, 2, 3, 4].map((n) => (
                      <option key={n} value={n}>
                        {n === 0 ? "Studio" : n}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Sort
                  <select name="sort">
                    <option value="title">Name</option>
                    <option value="price">Rent low to high</option>
                    <option value="price-desc">Rent high to low</option>
                  </select>
                </label>
                <button className="primary">Search homes</button>
              </div>
              <button
                className="plain"
                type="button"
                onClick={() => setNearby(!nearby)}
              >
                {nearby ? "Fewer filters" : "Price and nearby filters"}
              </button>
              {nearby && (
                <div className="extra-filters">
                  <label>
                    Maximum rent (paise)
                    <input name="maxRent" type="number" min="1" />
                  </label>
                  <label>
                    Latitude
                    <input
                      name="lat"
                      type="number"
                      min="-90"
                      max="90"
                      step="any"
                    />
                  </label>
                  <label>
                    Longitude
                    <input
                      name="lon"
                      type="number"
                      min="-180"
                      max="180"
                      step="any"
                    />
                  </label>
                  <label>
                    Radius (km)
                    <input
                      name="radius"
                      type="number"
                      min="1"
                      max="500"
                      step="any"
                    />
                  </label>
                </div>
              )}
            </form>
            <div className="heading">
              <div>
                <h2>Available homes</h2>
                <p className="muted">
                  {browse.data?.meta
                    ? browse.data.meta.total + " matching rentals"
                    : "Browse the latest listings"}
                </p>
                {browse.data?.meta?.area != null && (
                  <p>Average nearby rent {price(browse.data.meta.area)}</p>
                )}
              </div>
            </div>
            {browse.isPending ? (
              <p role="status">Loading homes…</p>
            ) : browse.isError ? (
              <p role="alert" className="error">
                {browse.error.message}{" "}
                <button onClick={() => browse.refetch()}>Retry</button>
              </p>
            ) : !browse.data?.data.length ? (
              <p className="empty">
                No homes match these filters. Try a different city or search
                term.
              </p>
            ) : (
              <div className="cards">
                {browse.data.data.map((row, index) => (
                  <article className="card" key={String(row.id)}>
                    <div
                      className={
                        row.image_url ? "cover" : "cover cover-" + (index % 4)
                      }
                    >
                      {row.image_url && (
                        <div
                          className="photo"
                          style={{
                            backgroundImage:
                              "url(" +
                              JSON.stringify(String(row.image_url)) +
                              ")",
                          }}
                        />
                      )}
                      <span>{row.city}</span>
                    </div>
                    <div className="card-body">
                      <p className="card-meta">
                        {Number(row.bedrooms) === 0
                          ? "Studio"
                          : row.bedrooms + " bedrooms"}
                        {row.distance_km != null
                          ? " · " + row.distance_km + " km"
                          : ""}
                      </p>
                      <h3>{row.title}</h3>
                      <p className="muted">{row.address}</p>
                      <div className="card-foot">
                        <span>
                          <strong>{price(Number(row.rent_cents))}</strong>
                          <small> / month</small>
                        </span>
                        <button
                          className="plain"
                          onClick={() => setSelected(String(row.id))}
                        >
                          View home ↗
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
            {browse.data?.meta && pagination(browse.data.meta.total, 6)}
          </section>
        </main>
      ) : (
        <div className="workspace">
          <aside>
            <button
              className={section === "overview" ? "selected" : ""}
              onClick={() => go("overview")}
            >
              Overview
            </button>
            {tabs.map((tab) => (
              <button
                key={tab}
                className={section === tab ? "selected" : ""}
                onClick={() => go(tab)}
              >
                {label(tab)}
              </button>
            ))}
          </aside>
          <main className="workspace-main">
            <div className="heading">
              <div>
                <p className="eyebrow">{label(role)} workspace</p>
                <h1>{section === "overview" ? "Overview" : label(section)}</h1>
                {section === "overview" && (
                  <p className="muted">Signed in as {session?.user.name}</p>
                )}
              </div>
            </div>
            {notice && (
              <p role="alert" className="error">
                {notice}
              </p>
            )}
            {section === "overview" ? (
              <>
                {summary.isPending && <p role="status">Loading workspace…</p>}
                {summary.isError && (
                  <p role="alert" className="error">
                    {summary.error.message}
                  </p>
                )}
                <div className="metrics">
                  {summary.data?.map((item) => (
                    <button key={item.tab} onClick={() => go(item.tab)}>
                      <span>{label(item.tab)}</span>
                      <strong>{item.total}</strong>
                    </button>
                  ))}
                </div>
                {analytics.isError && (
                  <p role="alert" className="error">
                    {analytics.error.message}
                  </p>
                )}
                {analytics.data && (
                  <section className="analytics">
                    <h2>Portfolio performance</h2>
                    <div className="metrics">
                      {Object.entries(analytics.data.data).map(
                        ([key, value]) => (
                          <div key={key}>
                            <span>
                              {label(key.replace(/_(cents|percent)$/, ""))}
                            </span>
                            <strong
                              title={
                                key.endsWith("_cents") && value !== null
                                  ? price(Number(value))
                                  : undefined
                              }
                            >
                              {value === null
                                ? "—"
                                : key.endsWith("_cents")
                                  ? Number(value) >= 100_000_000
                                    ? new Intl.NumberFormat("en-IN", {
                                        style: "currency",
                                        currency: "INR",
                                        notation: "compact",
                                        maximumFractionDigits: 2,
                                      }).format(Number(value) / 100)
                                    : price(Number(value))
                                  : key.endsWith("_percent")
                                    ? value + "%"
                                    : value}
                            </strong>
                            {key === "occupancy_percent" && value !== null && (
                              <meter
                                min="0"
                                max="100"
                                value={Number(value)}
                                aria-label="Occupancy percentage"
                              />
                            )}
                          </div>
                        ),
                      )}
                    </div>
                  </section>
                )}
              </>
            ) : (
              <>
                <div className="toolbar">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setPage(1);
                      setListSearch(
                        String(new FormData(e.currentTarget).get("q") ?? ""),
                      );
                    }}
                  >
                    <input
                      name="q"
                      aria-label="Filter records"
                      placeholder="Filter records"
                    />
                    <button className="outline">Filter</button>
                  </form>
                  {availableActions.map((a) => (
                    <button
                      className="outline"
                      key={a.id}
                      onClick={() => setOperation({ action: a })}
                    >
                      {a.title}
                    </button>
                  ))}
                </div>
                {records.isPending ? (
                  <p role="status">Loading records…</p>
                ) : records.isError ? (
                  <p role="alert" className="error">
                    {records.error.message}{" "}
                    <button onClick={() => records.refetch()}>Retry</button>
                  </p>
                ) : !records.data?.data.length ? (
                  <p className="empty">
                    No {label(section).toLowerCase()} found.
                  </p>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          {Object.keys(records.data.data[0]).map((key) => (
                            <th key={key}>{label(key)}</th>
                          ))}
                          {section === "documents" && <th>File</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {records.data.data.map((row) => (
                          <tr key={String(row.id)}>
                            {Object.entries(row).map(([key, value]) => (
                              <td
                                key={key}
                                className={key === "status" ? "status" : ""}
                              >
                                {value == null
                                  ? "—"
                                  : key.endsWith("_cents")
                                    ? price(Number(value))
                                    : String(value)}
                              </td>
                            ))}
                            {section === "documents" && (
                              <td>
                                <button
                                  className="plain"
                                  onClick={() => download(row)}
                                >
                                  Download
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {records.data?.meta && pagination(records.data.meta.total, 12)}
              </>
            )}
          </main>
        </div>
      )}
      {selected && (
        <Modal
          title={String(listing?.title ?? "Home details")}
          onClose={() => setSelected(null)}
        >
          {detail.isPending ? (
            <p role="status">Loading home…</p>
          ) : detail.isError ? (
            <p className="error" role="alert">
              {detail.error.message}
            </p>
          ) : (
            listing && (
              <>
                <p className="muted">{listing.address}</p>
                <p>{listing.description}</p>
                <p>
                  <strong>{price(Number(listing.rent_cents))}</strong> per month
                </p>
                <p className="muted">
                  Map coordinates {Number(listing.latitude).toFixed(4)},{" "}
                  {Number(listing.longitude).toFixed(4)}
                </p>
                {(!session || ["prospect", "tenant"].includes(role)) && (
                  <button
                    className="primary"
                    onClick={() => {
                      setSelected(null);
                      if (!session) setLogin(true);
                      else
                        setOperation({
                          action: actions.find((a) => a.id === "inquiry")!,
                          prefill: { listing_id: listing.id },
                        });
                    }}
                  >
                    Send an inquiry
                  </button>
                )}
              </>
            )
          )}
        </Modal>
      )}
      {login && (
        <Login
          onClose={() => setLogin(false)}
          onLogin={(s) => {
            remember(s);
            setLogin(false);
            go("overview");
          }}
        />
      )}
      {operation && (
        <ActionForm
          key={operation.action.id}
          action={operation.action}
          execute={operate}
          onClose={() => setOperation(null)}
          options={lookups.data ?? {}}
          prefill={operation.prefill}
        />
      )}
      {section === "explore" && (
        <footer>
          <span>PropertySphere</span>
          <span>Property listings and rental management</span>
        </footer>
      )}
    </>
  );
}
export default function Home() {
  return (
    <QueryClientProvider client={queryClient}>
      <Portal />
    </QueryClientProvider>
  );
}
