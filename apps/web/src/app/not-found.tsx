import Link from "next/link";
export default function NotFound() {
  return (
    <main className="route-not-found">
      <span className="eyebrow">404 / UNKNOWN ROUTE</span>
      <h1>Page not found</h1>
      <p>This route is not part of the MyQuant demo.</p>
      <Link className="button lime" href="/app">
        Return to Dashboard
      </Link>
    </main>
  );
}
