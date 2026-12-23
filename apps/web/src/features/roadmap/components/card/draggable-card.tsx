"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { useDraggable } from "@dnd-kit/core";
import { useAtom } from "jotai";
import { m, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { MoveMenu } from "@/features/roadmap/components/card/move-menu";
import { RoadmapCard } from "@/features/roadmap/components/card/roadmap-card";
import type { BoardRequest, BoardStage } from "@/features/roadmap/lib/board";
import { followedRequestIdAtom } from "@/store/roadmap";

const SLIDE = { duration: 0.2, ease: [0.2, 0, 0, 1] } as const;

/** A card that changes lane is a new element. Focus goes with it. */
function useFollowedFocus(requestId: string) {
  const linkRef = useRef<HTMLAnchorElement>(null);
  const [followedId, setFollowedId] = useAtom(followedRequestIdAtom);
  useEffect(() => {
    if (followedId === requestId) {
      linkRef.current?.focus();
      setFollowedId(null);
    }
  }, [followedId, requestId, setFollowedId]);
  return linkRef;
}

interface DraggableCardProps {
  /** Changes when the lane rearranges its cards. Only then do they slide. */
  arrangement: string;
  canMove: boolean;
  href: string;
  onMove: (request: BoardRequest, stage: BoardStage) => void;
  /** Just before the request opens. */
  onOpen: () => void;
  request: BoardRequest;
  stages: readonly BoardStage[];
}

/** The whole card can be dragged, and the whole card opens the request. */
export function DraggableCard({
  arrangement,
  canMove,
  href,
  onMove,
  onOpen,
  request,
  stages,
}: DraggableCardProps) {
  const { attributes, isDragging, listeners, setActivatorNodeRef, setNodeRef } =
    useDraggable({ disabled: !canMove, id: request._id });
  const isStill = useReducedMotion();
  const linkRef = useFollowedFocus(request._id);

  return (
    <m.li
      className={cn(
        "list-none transition-opacity duration-(--duration-fast)",
        canMove && "touch-manipulation",
        isDragging && "opacity-40"
      )}
      data-card={request._id}
      layout={isStill ? false : "position"}
      layoutDependency={arrangement}
      transition={isStill ? { duration: 0 } : SLIDE}
    >
      <div {...(canMove ? listeners : {})} ref={setNodeRef}>
        <RoadmapCard
          action={
            canMove ? (
              <MoveMenu
                dragAttributes={attributes}
                handleRef={setActivatorNodeRef}
                onMove={(stage) => onMove(request, stage)}
                request={request}
                stages={stages}
              />
            ) : undefined
          }
          className="shadow-raised has-[a:focus-visible]:outline-ring pointer-fine:hover:shadow-lifted transition-shadow duration-(--duration-fast) has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2"
          request={request}
        >
          <Link
            className="outline-none after:absolute after:inset-0 after:rounded-xl"
            draggable={false}
            href={href}
            onClick={onOpen}
            ref={linkRef}
          >
            {request.title}
          </Link>
        </RoadmapCard>
      </div>
    </m.li>
  );
}
