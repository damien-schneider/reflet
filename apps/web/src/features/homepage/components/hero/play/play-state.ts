import type {
  CrowdScene,
  Moment,
} from "@/features/homepage/components/hero/crowd/crowd-choreography";
import { PLAY_MOMENTS } from "@/features/homepage/components/hero/play/play-moments";

/**
 * `auto` loops until the visitor touches anything. `story` plays the visitor's
 * own question to its end once. `manual` waits for them, `paused` stands still.
 */
type Pace = "auto" | "manual" | "paused" | "story";

export interface PlayState {
  /** What the visitor is typing, or null while they are not. */
  draft: string | null;
  /** People who joined because the visitor pressed the button. */
  extraVotes: number;
  isVoted: boolean;
  moment: Moment;
  /** The visitor's own words, once asked. */
  ownQuestion: string | null;
  pace: Pace;
  rating: number | null;
  /** People the visitor picked in the crowd. */
  recruits: readonly number[];
}

export type PlayAction =
  | { type: "advance" }
  | { type: "ask" }
  | { person: number; type: "pick" }
  | { rating: number; type: "rate" }
  | { type: "recruit" }
  | { moment: Moment; type: "select" }
  | { type: "togglePause" }
  | { isVoted: boolean; type: "vote" }
  | { draft: string | null; type: "write" };

/** Maya and the 23 people of the drawing. */
const FIRST_VOTES = 24;
/** People who answer a survey without having asked. */
const LATE_ANSWERS = 7;
const FIRST_AVERAGE = 4.6;
/** The whole room listens to a question about this long. */
const WHOLE_ROOM_LETTERS = 26;
const LAST_MOMENT = PLAY_MOMENTS.length - 1;

export const FIRST_STATE: PlayState = {
  draft: null,
  extraVotes: 0,
  isVoted: false,
  moment: "ask",
  ownQuestion: null,
  pace: "auto",
  rating: null,
  recruits: [],
};

export function votesOf({ extraVotes, isVoted, recruits }: PlayState) {
  return FIRST_VOTES + extraVotes + recruits.length + (isVoted ? 1 : 0);
}

export function surveyOf(state: PlayState) {
  const answers = votesOf(state) + LATE_ANSWERS;
  return state.rating === null
    ? { answers, average: FIRST_AVERAGE }
    : {
        answers: answers + 1,
        average: (FIRST_AVERAGE * answers + state.rating) / (answers + 1),
      };
}

export function sceneOf(state: PlayState): CrowdScene {
  const participants =
    state.moment === "survey" ? surveyOf(state).answers : votesOf(state);
  return {
    attention:
      state.draft === null
        ? 1
        : Math.min(1, state.draft.trim().length / WHOLE_ROOM_LETTERS),
    moment: state.moment,
    participants: participants - 1,
    recruits: state.recruits,
  };
}

export function isAdvancing({ draft, pace }: PlayState) {
  return draft === null && (pace === "auto" || pace === "story");
}

function advance(state: PlayState): PlayState {
  const index = PLAY_MOMENTS.findIndex(({ moment }) => moment === state.moment);
  const next = PLAY_MOMENTS[index === LAST_MOMENT ? 0 : index + 1];
  const isStoryOver = state.pace === "story" && index === LAST_MOMENT - 1;
  return {
    ...state,
    moment: next.moment,
    pace: isStoryOver ? "manual" : state.pace,
  };
}

function ask(state: PlayState): PlayState {
  const ownQuestion = state.draft?.trim();
  if (!ownQuestion) {
    return { ...state, draft: null };
  }
  return {
    ...FIRST_STATE,
    ownQuestion,
    pace: state.pace === "paused" ? "paused" : "story",
  };
}

function standDown(pace: Pace): Pace {
  return pace === "paused" ? "paused" : "manual";
}

export function play(state: PlayState, action: PlayAction): PlayState {
  const pace = standDown(state.pace);
  switch (action.type) {
    case "advance":
      return advance(state);
    case "ask":
      return ask(state);
    case "pick":
      return {
        ...state,
        draft: null,
        moment: state.moment === "ask" ? "vote" : state.moment,
        pace,
        recruits: [...state.recruits, action.person],
      };
    case "rate":
      return { ...state, pace, rating: action.rating };
    case "recruit":
      return { ...state, extraVotes: state.extraVotes + 1, pace };
    case "select":
      return { ...state, draft: null, moment: action.moment, pace };
    case "togglePause":
      return { ...state, pace: state.pace === "paused" ? "auto" : "paused" };
    case "vote":
      return { ...state, isVoted: action.isVoted, pace };
    case "write":
      return { ...state, draft: action.draft, moment: "ask", pace };
    default:
      return state;
  }
}
