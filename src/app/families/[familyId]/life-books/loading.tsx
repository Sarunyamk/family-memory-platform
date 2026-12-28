export default function FamilyLifeBooksLoading() {
  return (
    <div
      className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6"
      aria-busy="true"
      aria-label="กำลังโหลดชั้นหนังสือ Life Book"
    >
      <div className="h-8 w-64 rounded-md bg-gold-pale/70" />
      <div className="h-4 w-full max-w-xl rounded-md bg-gold-pale/50" />
      <div className="our-shelf our-shelf--loading" aria-hidden="true">
        <div className="our-shelf-unit">
          <div className="our-shelf-tier">
            <div className="our-shelf-books">
              <span className="our-shelf-skeleton-spine" />
              <span className="our-shelf-skeleton-spine" />
              <span className="our-shelf-skeleton-spine" />
              <span className="our-shelf-skeleton-spine" />
              <span className="our-shelf-skeleton-spine" />
            </div>
            <span className="our-shelf-plank" />
          </div>
          <div className="our-shelf-tier">
            <div className="our-shelf-books">
              <span className="our-shelf-skeleton-spine" />
              <span className="our-shelf-skeleton-spine" />
              <span className="our-shelf-skeleton-spine" />
            </div>
            <span className="our-shelf-plank" />
          </div>
        </div>
      </div>
    </div>
  );
}
