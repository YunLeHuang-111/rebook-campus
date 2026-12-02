import { BookTile } from '../../ui';
import { bookPath } from './paths';
import type { CourseShelf } from './shelf';

/** 一門課一列：課名＋本數，書籍橫向陳列。 */
export function CourseShelfSection({ shelf, navigate, subtitle }: { shelf: CourseShelf; navigate: (p: string) => void; subtitle?: string }) {
  const id = `shelf-${shelf.key.replace(/[^\w-]/g, '')}-${shelf.items.length}`;
  return (
    <section className="buyer-shelf" aria-labelledby={id}>
      <div className="buyer-shelf__heading">
        <h3 id={id}>{shelf.courseName}</h3>
        <span className="buyer-hint">{subtitle ? `${subtitle} · ` : ''}{shelf.items.length} book{shelf.items.length === 1 ? '' : 's'}</span>
      </div>
      <ul className="rb-shelf rb-shelf--row">
        {shelf.items.map(({ listing, use }) => (
          <BookTile key={listing.id} listing={listing} use={use} href={bookPath(listing.id)} navigate={navigate} />
        ))}
      </ul>
    </section>
  );
}
