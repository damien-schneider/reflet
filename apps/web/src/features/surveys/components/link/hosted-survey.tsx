"use client";

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@ctrl-ui/react/ui/empty";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import {
  CalendarBlank,
  CheckCircle,
  LinkBreak,
  PauseCircle,
} from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { SurveyTransport } from "@reflet/survey-core/client";
import {
  getRespondentId,
  SurveyRejectedError,
} from "@reflet/survey-core/client";
import type { ReactMutation } from "convex/react";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ConvexError } from "convex/values";
import Image from "next/image";
import { useTheme } from "next-themes";
import type { ReactNode } from "react";
import { useState, useSyncExternalStore } from "react";
import { SurveyCard, useSurveySession } from "reflet-sdk/surveys";

type LinkPage = NonNullable<FunctionReturnType<typeof api.surveys.link.get>>;
type OpenLink = Extract<LinkPage, { availability: "open" }>;
type ClosedLink = Extract<LinkPage, { availability: "closed" }>;

const subscribeToNothing = () => () => undefined;

function HostedSurveyFrame({
  children,
  organization,
}: {
  children: ReactNode;
  organization?: LinkPage["organization"];
}) {
  const logo = organization?.logo;
  return (
    <main className="flex min-h-dvh flex-col items-center px-4 py-10 sm:py-16">
      <header className="mb-8 flex h-8 items-center">
        {organization && logo ? (
          <Image
            alt={organization.name}
            className="h-8 w-auto max-w-40 rounded-sm object-contain"
            height={32}
            src={logo}
            width={160}
          />
        ) : null}
        {organization && !logo ? (
          <span className="text-heading-4 font-medium">
            {organization.name}
          </span>
        ) : null}
      </header>
      <div className="w-full max-w-xl">{children}</div>
    </main>
  );
}

interface MessageCopy {
  description: string;
  icon: ReactNode;
  title: string;
}

function HostedSurveyMessage({ description, icon, title }: MessageCopy) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia>{icon}</EmptyMedia>
        <EmptyTitle aria-level={1} role="heading">
          {title}
        </EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

const formatOpensAt = (opensAt: number): string =>
  new Date(opensAt).toLocaleString(undefined, {
    dateStyle: "long",
    timeStyle: "short",
  });

const closedCopy = ({ closure, opensAt }: ClosedLink): MessageCopy => {
  switch (closure) {
    case "not_started":
      return {
        description: "Come back then to answer it.",
        icon: <CalendarBlank aria-hidden className="size-6" />,
        title:
          opensAt === undefined
            ? "This survey hasn’t opened yet"
            : `This survey opens on ${formatOpensAt(opensAt)}`,
      };
    case "ended":
      return {
        description: "It’s no longer taking answers. Thanks for stopping by.",
        icon: <CheckCircle aria-hidden className="size-6" />,
        title: "This survey has ended",
      };
    case "full":
      return {
        description:
          "It reached the number of answers it was collecting. Thanks for stopping by.",
        icon: <CheckCircle aria-hidden className="size-6" />,
        title: "This survey is full",
      };
    default:
      return {
        description:
          "Ask the person who shared it when it will be open for answers.",
        icon: <PauseCircle aria-hidden className="size-6" />,
        title: "This survey isn’t taking answers",
      };
  }
};

interface LinkMutations {
  completeResponse: ReactMutation<typeof api.surveys.link.complete>;
  saveAnswer: ReactMutation<typeof api.surveys.link.answer>;
  startResponse: ReactMutation<typeof api.surveys.link.start>;
}

/** Server refusals (the survey closed, the answer doesn't fit) reach the respondent as written. */
const withServerReason = async <T,>(call: () => Promise<T>): Promise<T> => {
  try {
    return await call();
  } catch (error) {
    if (error instanceof ConvexError && typeof error.data === "string") {
      throw new SurveyRejectedError(error.data);
    }
    throw error;
  }
};

/** Sends one respondent's answers through the public link endpoints. */
const createLinkTransport = (
  mutations: LinkMutations,
  survey: OpenLink["survey"],
  respondentId: string
): SurveyTransport => {
  let responseId: Id<"surveyResponses"> | null = null;
  const currentResponseId = () => {
    if (!responseId) {
      throw new Error("The survey response hasn’t started yet.");
    }
    return responseId;
  };
  return {
    answer: async ({ questionId, value }) => {
      const question = survey.questions.find(({ _id }) => _id === questionId);
      if (!question) {
        throw new Error("This question isn’t part of the survey.");
      }
      await withServerReason(() =>
        mutations.saveAnswer({
          questionId: question._id,
          responseId: currentResponseId(),
          value,
        })
      );
    },
    complete: () =>
      withServerReason(() =>
        mutations.completeResponse({ responseId: currentResponseId() })
      ),
    dismiss: () => Promise.resolve(),
    start: async () => {
      responseId = await withServerReason(() =>
        mutations.startResponse({ respondentId, surveyId: survey._id })
      );
      return { responseId };
    },
  };
};

function HostedSurveySession({
  link,
  respondentId,
}: {
  link: OpenLink;
  respondentId: string;
}) {
  const startResponse = useMutation(api.surveys.link.start);
  const saveAnswer = useMutation(api.surveys.link.answer);
  const completeResponse = useMutation(api.surveys.link.complete);
  const { resolvedTheme } = useTheme();
  // The session restarts whenever the transport changes identity, so it is
  // created once for this respondent's run through the frozen survey.
  const [transport] = useState(() =>
    createLinkTransport(
      { completeResponse, saveAnswer, startResponse },
      link.survey,
      respondentId
    )
  );
  const session = useSurveySession(link.survey, { transport });

  return (
    <SurveyCard
      primaryColor={link.organization.primaryColor}
      session={session}
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      variant="page"
    />
  );
}

function HostedSurveyLoading() {
  return (
    <HostedSurveyFrame>
      <div aria-busy="true" className="flex flex-col gap-4">
        <p className="sr-only" role="status">
          Loading the survey…
        </p>
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-40 w-full" />
      </div>
    </HostedSurveyFrame>
  );
}

export function HostedSurvey({ surveyId }: { surveyId: string }) {
  const respondentId = useSyncExternalStore(
    subscribeToNothing,
    getRespondentId,
    () => null
  );
  const [startedLink, setStartedLink] = useState<OpenLink | null>(null);
  const link = useQuery(
    api.surveys.link.get,
    respondentId && startedLink === null ? { respondentId, surveyId } : "skip"
  );

  const answerableLink =
    link?.availability === "open" &&
    !(link.alreadyCompleted && link.survey.display.frequency !== "recurring")
      ? link
      : null;
  if (answerableLink && startedLink === null) {
    setStartedLink(answerableLink);
  }

  if (startedLink && respondentId) {
    return (
      <HostedSurveyFrame organization={startedLink.organization}>
        <HostedSurveySession link={startedLink} respondentId={respondentId} />
      </HostedSurveyFrame>
    );
  }

  if (link === undefined || answerableLink) {
    return <HostedSurveyLoading />;
  }

  if (link === null) {
    return (
      <HostedSurveyFrame>
        <HostedSurveyMessage
          description="The link may be mistyped or turned off. Ask the person who shared it for a new link."
          icon={<LinkBreak aria-hidden className="size-6" />}
          title="This survey isn’t available"
        />
      </HostedSurveyFrame>
    );
  }

  return (
    <HostedSurveyFrame organization={link.organization}>
      {link.availability === "closed" ? (
        <HostedSurveyMessage {...closedCopy(link)} />
      ) : (
        <HostedSurveyMessage
          description="Thanks, your answers are already saved. There’s nothing more to do."
          icon={<CheckCircle aria-hidden className="size-6" />}
          title="You already answered this survey"
        />
      )}
    </HostedSurveyFrame>
  );
}
