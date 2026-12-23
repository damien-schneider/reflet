export interface SurveyLinks {
  /** Every answer to one question. */
  answers: (questionId: string) => string;
  edit: string;
  list: string;
  /** One person's way through the survey. */
  response: (responseId: string) => string;
  responses: string;
  results: string;
}

/** Where a step starts on the page of the results. */
export const stepAnchor = (index: number): string => `step-${index + 1}`;

/** Where an answer starts in one person’s response. */
export const answerAnchor = (questionId: string): string =>
  `answer-${questionId}`;

export const surveyLinks = (orgSlug: string, surveyId: string): SurveyLinks => {
  const list = `/dashboard/${orgSlug}/surveys`;
  const results = `${list}/${surveyId}`;
  const responses = `${results}/responses`;
  return {
    answers: (questionId) => `${responses}?question=${questionId}`,
    edit: `${results}/edit`,
    list,
    response: (responseId) => `${responses}?response=${responseId}`,
    responses,
    results,
  };
};
