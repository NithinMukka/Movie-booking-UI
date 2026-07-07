import Link from "next/link";
import { serverFetch } from "@/lib/api-server";
import type { Movie } from "@/lib/types";

async function getCities(): Promise<string[]> {
  try {
    return await serverFetch<string[]>("/cities");
  } catch {
    return [];
  }
}

async function getMovies(city?: string): Promise<Movie[]> {
  const qs = city ? `?city=${encodeURIComponent(city)}` : "";
  try {
    return await serverFetch<Movie[]>(`/movies/${qs}`);
  } catch {
    return [];
  }
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ city?: string }>;
}) {
  const { city } = await searchParams;
  const [cities, movies] = await Promise.all([getCities(), getMovies(city)]);

  return (
    <div className="space-y-6">
      <form className="flex items-center gap-2">
        <label className="text-sm text-muted-foreground">City</label>
        <select
          name="city"
          defaultValue={city ?? ""}
          className="rounded border px-2 py-1 text-sm"
        >
          <option value="">All cities</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded border px-3 py-1 text-sm hover:bg-muted"
        >
          Filter
        </button>
      </form>

      {movies.length === 0 ? (
        <p className="text-muted-foreground">
          No movies found{city ? ` in ${city}` : ""}.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {movies.map((m) => (
            <Link
              key={m.id}
              href={`/movies/${m.id}`}
              className="overflow-hidden rounded border transition hover:shadow"
            >
              {m.poster_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={m.poster_url}
                  alt={m.title}
                  className="aspect-[2/3] w-full object-cover"
                />
              ) : (
                <div className="grid aspect-[2/3] w-full place-items-center bg-muted text-sm text-muted-foreground">
                  No poster
                </div>
              )}
              <div className="p-2">
                <div className="truncate font-medium">{m.title}</div>
                <div className="text-xs text-muted-foreground">
                  {m.genre}
                  {m.genre && m.certification ? " • " : ""}
                  {m.certification}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
