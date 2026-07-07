import Link from "next/link";
import { notFound } from "next/navigation";
import { serverFetch } from "@/lib/api-server";
import type { Movie, Show } from "@/lib/types";

export default async function MoviePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const movie = await serverFetch<Movie>(`/movies/${id}`).catch(() => null);
  if (!movie) notFound();
  const shows = await serverFetch<Show[]>(`/shows/?movie_id=${id}`).catch(
    () => [] as Show[],
  );

  return (
    <div className="space-y-6">
      <div className="flex gap-6">
        {movie.poster_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={movie.poster_url}
            alt={movie.title}
            className="aspect-[2/3] w-48 rounded object-cover"
          />
        )}
        <div>
          <h1 className="text-2xl font-semibold">{movie.title}</h1>
          <div className="mt-1 text-sm text-muted-foreground">
            {movie.genre && <>{movie.genre} • </>}
            {movie.duration_mins} min
            {movie.certification && <> • {movie.certification}</>}
            {movie.rating && <> • ⭐ {movie.rating}</>}
          </div>
          <p className="mt-4">{movie.description}</p>
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Showtimes</h2>
        {shows.length === 0 ? (
          <p className="text-muted-foreground">No shows scheduled.</p>
        ) : (
          <ul className="space-y-2">
            {shows.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/shows/${s.id}`}
                  className="block rounded border p-3 transition hover:bg-muted"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">
                        {new Date(s.start_time).toLocaleString()}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {s.format}
                        {s.language && ` • ${s.language}`}
                      </div>
                    </div>
                    <div className="text-sm">from ₹{s.price}</div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
