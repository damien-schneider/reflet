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
