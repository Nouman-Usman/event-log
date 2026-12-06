export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-paper px-6 text-center">
      <div>
        <h1 className="text-3xl font-bold">This invitation isn't available</h1>
        <p className="mt-2 font-serif text-lg text-muted">The link may be mistyped, or the host hasn't published the event yet.</p>
      </div>
    </main>
  );
}
