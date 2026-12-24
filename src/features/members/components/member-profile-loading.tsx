import { MemberLifeBookSkeleton } from "./member-life-book-skeleton";
import { MemberProfileSkeleton } from "./member-profile-skeleton";

export function MemberProfileLoading() {
  return (
    <div className="flex flex-col gap-6">
      <MemberProfileSkeleton />
      <MemberLifeBookSkeleton />
    </div>
  );
}
