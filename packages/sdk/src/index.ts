/**
 * Reflet SDK
 *
 * Official SDK for integrating Reflet feedback collection into your application.
 *
 * @packageDocumentation
 *
 * @example Server-side user signing
 * ```ts
 * // On your server, after authenticating the request
 * import { signUser } from 'reflet-sdk/server';
 *
 * const { token } = await signUser(
 *   { id: user.id, email: user.email, name: user.name },
 *   secretKey
 * );
 *
 * // On the client: votes, comments and subscriptions need the signed token
 * import { Reflet } from 'reflet-sdk';
 *
 * const reflet = new Reflet({ publicKey: 'fb_pub_xxx', userToken: token });
 * const { items } = await reflet.list({ status: 'open' });
 * await reflet.vote('feedback_id');
 * await reflet.create({ title: 'Great idea', description: 'Details...' });
 * ```
 *
 * @example React usage
 * ```tsx
 * import { RefletProvider, useFeedbackList, useVote } from 'reflet-sdk/react';
 *
 * function App() {
 *   return (
 *     <RefletProvider publicKey="fb_pub_xxx" userToken={token}>
 *       <FeedbackList />
 *     </RefletProvider>
 *   );
 * }
 *
 * function FeedbackList() {
 *   const { data } = useFeedbackList({ sortBy: 'votes' });
 *   const { mutate: vote } = useVote();
 *
 *   return data?.items.map(item => (
 *     <div key={item.id}>
 *       <h3>{item.title}</h3>
 *       <button onClick={() => vote({ feedbackId: item.id })}>
 *         {item.voteCount} votes
 *       </button>
 *     </div>
 *   ));
 * }
 * ```
 */

// Surveys
export type {
  AnswerValue,
  DisplayFrequency,
  FlowTarget,
  LogicOperator,
  LogicRule,
  PublicSurvey,
  QuestionConfig,
  QuestionType,
  RatingStyle,
  SurveyDisplay,
  SurveyEnding,
  SurveyPosition,
  SurveyQuestion,
  TriggerConfig,
  TriggerType,
} from "@reflet/survey-core";
// Main client
// biome-ignore lint/performance/noBarrelFile: SDK packages need clean export API
export { Reflet } from "./client";
export type {
  CompleteSurveyResponseResult,
  StartSurveyResponseParams,
  StartSurveyResponseResult,
  SubmitSurveyAnswerParams,
  SubmitSurveyAnswerResult,
} from "./surveys/survey-api";
// Types
export type {
  AddCommentParams,
  AddCommentResponse,
  ChangelogEntry,
  Comment,
  CommentReply,
  CreateFeedbackParams,
  CreateFeedbackResponse,
  FeedbackAuthor,
  FeedbackDetail,
  FeedbackItem,
  FeedbackListParams,
  FeedbackListResponse,
  FeedbackStatus,
  FeedbackTag,
  OrganizationConfig,
  OrganizationSettings,
  OrganizationStatus,
  OrganizationTag,
  RefletConfig,
  RefletUser,
  Roadmap,
  RoadmapItem,
  RoadmapLane,
  SubscribeResponse,
  UnsubscribeResponse,
  VoteResponse,
} from "./types";

// Errors
export {
  RefletAuthError,
  RefletError,
  RefletNotFoundError,
  RefletValidationError,
} from "./types";
