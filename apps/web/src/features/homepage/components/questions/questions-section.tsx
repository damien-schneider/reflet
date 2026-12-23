import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { MarketingContainer } from "@/components/marketing/marketing-container";

const TITLE_ID = "questions-title";

interface QuestionsSectionProps {
  questions: readonly { answer: string; question: string }[];
  title: string;
}

/** Always open: six short answers are quicker to scan than six clicks. */
export function QuestionsSection({ questions, title }: QuestionsSectionProps) {
  return (
    <section aria-labelledby={TITLE_ID} className="scroll-mt-16" id="questions">
      <MarketingContainer>
        <div className="border-line grid gap-x-16 gap-y-12 border-t py-24 lg:py-30 xl:grid-cols-[minmax(max-content,1fr)_minmax(0,53rem)]">
          <Heading
            className="[--text-heading-1:clamp(2.25rem,1.6rem+2.6vw,3.5rem)] xl:max-w-[6em]"
            id={TITLE_ID}
            level={2}
            size="heading-1"
          >
            {title}
          </Heading>
          <dl className="grid gap-x-9 gap-y-10 md:grid-cols-2">
            {questions.map(({ answer, question }) => (
              <div className="flex flex-col gap-2" key={question}>
                <Text as="dt" size="heading-4" weight="medium">
                  {question}
                </Text>
                <Text as="dd" className="text-pretty" tone="muted">
                  {answer}
                </Text>
              </div>
            ))}
          </dl>
        </div>
      </MarketingContainer>
    </section>
  );
}
