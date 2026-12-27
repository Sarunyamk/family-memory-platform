"use client";

import { useContext, type MouseEvent } from "react";
import { ButtonLink } from "@/components/ui/button-link";
import { MEMBER_LIFE_BOOK_CONTENT } from "../constants/member-life-book-content";
import { MemberProfileBookContext } from "../hooks/member-profile-book-context";

const LIFE_BOOK_ANCHOR_HREF = "#member-life-book-heading";

/**
 * Profile header CTA that hands the member card off to the Life Book cover.
 * Renders a real anchor so the section heading remains a no-JS fallback.
 */
export function MemberLifeBookOpenTrigger({ className }: { className?: string }) {
  const controller = useContext(MemberProfileBookContext);
  return (
    <ButtonLink
      href={LIFE_BOOK_ANCHOR_HREF}
      variant="secondary"
      className={className}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        const source = event.currentTarget.closest("[data-card-to-book-target]");
        const allowed =
          Boolean(controller) &&
          !event.defaultPrevented &&
          event.button === 0 &&
          !event.metaKey &&
          !event.ctrlKey &&
          !event.shiftKey &&
          !event.altKey;
        const handled =
          allowed && controller
            ? controller.requestLifeBookOpen(source instanceof HTMLElement ? source : null)
            : false;
        return handled ? event.preventDefault() : undefined;
      }}
    >
      {MEMBER_LIFE_BOOK_CONTENT.openFromCard}
    </ButtonLink>
  );
}
