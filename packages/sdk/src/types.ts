/**
 * Reflet SDK Types
 */

// ============================================
// Configuration
// ============================================

export interface RefletConfig {
  /** API base URL (optional, defaults to Reflet production API) */
  baseUrl?: string;
  /** Your organization's public API key (fb_pub_xxx) */
  publicKey: string;
  /** User identification for SSO */
  user?: RefletUser;
  /** Pre-signed user token (alternative to user object) */
  userToken?: string;
}

export interface RefletUser {
  /** URL to user's avatar image */
  avatar?: string;
  /** User's email address */
  email?: string;
  /** Unique identifier for the user in your system */
  id: string;
  /** Additional metadata */
  metadata?: Record<string, unknown>;
  /** User's display name */
  name?: string;
}

// ============================================
// API Responses
// ============================================

export interface OrganizationConfig {
  feedbackSettings?: OrganizationSettings;
  /** True when the organization's plan removes the “Powered by Reflet” badge. */
  hideBranding?: boolean;
  id: string;
  isPublic: boolean;
  logo?: string;
  name: string;
  primaryColor?: string;
  slug: string;
  statuses: OrganizationStatus[];
  /** Public tags only. */
  tags: OrganizationTag[];
}

export interface OrganizationSettings {
  defaultStatus?: FeedbackStatus;
  defaultView?: "feed" | "roadmap";
  requireApproval?: boolean;
}

export interface OrganizationTag {
  color: string;
  description?: string;
  id: string;
  name: string;
  slug: string;
}

export interface OrganizationStatus {
  color: string;
  icon?: string;
  id: string;
  name: string;
  order: number;
}

export type FeedbackStatus =
  "open" | "under_review" | "planned" | "in_progress" | "completed" | "closed";

// ============================================
// Feedback
// ============================================

export interface FeedbackItem {
  author: FeedbackAuthor | null;
  commentCount: number;
  completedAt?: number;
  createdAt: number;
  description: string;
  hasVoted: boolean;
  id: string;
  isPinned: boolean;
  organizationStatus: {
    id: string;
    name: string;
    color: string;
  } | null;
  status: FeedbackStatus;
  tags: FeedbackTag[];
  title: string;
  updatedAt: number;
  voteCount: number;
}

export interface FeedbackDetail extends FeedbackItem {
  isSubscribed: boolean;
}

export interface FeedbackTag {
  color: string;
  id: string;
  name: string;
}

export interface FeedbackAuthor {
  avatar?: string;
  email?: string;
  isExternal: boolean;
  name?: string;
}

export interface FeedbackListResponse {
  hasMore: boolean;
  items: FeedbackItem[];
  total: number;
}

export interface FeedbackListParams {
  /** Number of items to return (max 100) */
  limit?: number;
  /** Offset for pagination */
  offset?: number;
  /** Search in title and description */
  search?: string;
  /** Sort order */
  sortBy?: "votes" | "newest" | "oldest" | "comments";
  /** Filter by status name */
  status?: FeedbackStatus;
  /** Filter by custom status ID */
  statusId?: string;
}

export interface ElementRect {
  height: number;
  width: number;
  x: number;
  y: number;
}

export interface ElementSelection {
  /** What the reporter wrote about this element while picking it. */
  comment?: string;
  /** React component names owning the element, innermost first. */
  componentStack: string[];
  /** Truncated, redacted outerHTML of the selected element. */
  html: string;
  /** Short human-readable description, e.g. `button "Sign in"`. */
  label: string;
  rect: ElementRect;
  /** Page area holding the element, e.g. `dialog "Members" › Danger zone`. */
  region?: string;
  selector: string;
  /** `src/components/login-form.tsx:46:19` when the React build exposes it. */
  sourceLocation?: string;
  /** Collapsed visible text of the element — survives markup truncation. */
  text?: string;
}

export interface ConsoleEvent {
  level: "error" | "warn";
  message: string;
  timestamp: number;
}

export interface PageContext {
  browser?: string;
  device?: string;
  language?: string;
  os?: string;
  pageTitle?: string;
  referrer?: string;
  screen?: { height: number; width: number };
  timezone?: string;
  url?: string;
  userAgent?: string;
  viewport?: { devicePixelRatio: number; height: number; width: number };
}

/** Everything the widget knows about where and how the feedback was written. */
export interface FeedbackContext extends PageContext {
  consoleEvents?: ConsoleEvent[];
  metadata?: Record<string, string>;
  sdkVersion?: string;
  selections?: ElementSelection[];
}

export interface CreateFeedbackParams {
  /** Where the team can answer somebody without an account. Only the team sees it. */
  contactEmail?: string;
  context?: FeedbackContext;
  description: string;
  title: string;
}

export interface ScreenshotAnnotation {
  color?: string;
  endX?: number;
  endY?: number;
  height?: number;
  points?: Array<{ x: number; y: number }>;
  text?: string;
  type:
    | "arrow"
    | "blur"
    | "highlight"
    | "pen"
    | "rectangle"
    | "spotlight"
    | "text";
  width?: number;
  x: number;
  y: number;
}

export interface SaveScreenshotParams {
  annotatedStorageId?: string;
  annotations?: ScreenshotAnnotation[];
  /** `element` for the close-up of a picked element, `widget` for the page. */
  captureSource?: "element" | "widget";
  feedbackId: string;
  filename?: string;
  height?: number;
  mimeType?: string;
  pageUrl?: string;
  size?: number;
  storageId: string;
  width?: number;
}

export interface CreateFeedbackResponse {
  feedbackId: string;
  isApproved: boolean;
}

export interface VoteResponse {
  voteCount: number;
  voted: boolean;
}

// ============================================
// Comments
// ============================================

export interface Comment {
  author: FeedbackAuthor | null;
  body: string;
  createdAt: number;
  /** Set when its author deleted it. It stays for the replies to it. */
  deletedAt?: number;
  id: string;
  isOfficial: boolean;
  replies: CommentReply[];
  updatedAt: number;
}

export interface CommentReply {
  author: FeedbackAuthor | null;
  body: string;
  createdAt: number;
  /** Set when its author deleted it. It stays for the replies to it. */
  deletedAt?: number;
  id: string;
  isOfficial: boolean;
  updatedAt: number;
}

export interface AddCommentParams {
  body: string;
  feedbackId: string;
  parentId?: string;
}

export interface AddCommentResponse {
  /** The id of the new comment. */
  id: string;
}

// ============================================
// Subscriptions
// ============================================

export interface SubscribeResponse {
  alreadySubscribed?: boolean;
  subscribed: boolean;
}

export interface UnsubscribeResponse {
  unsubscribed: boolean;
  wasNotSubscribed?: boolean;
}

// ============================================
// Roadmap
// ============================================

export interface Roadmap {
  lanes: RoadmapLane[];
}

export interface RoadmapLane {
  color: string;
  id: string;
  items: RoadmapItem[];
  name: string;
}

export interface RoadmapItem {
  id: string;
  status: FeedbackStatus;
  title: string;
  voteCount: number;
}

// ============================================
// Changelog
// ============================================

export interface ChangelogEntry {
  description?: string;
  id: string;
  items: { id: string; status: FeedbackStatus; title: string }[];
  publishedAt?: number;
  title: string;
  version?: string;
}

// ============================================
// Errors
// ============================================

export class RefletError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "RefletError";
    this.status = status;
    this.code = code;
  }
}

export class RefletAuthError extends RefletError {
  constructor(message: string) {
    super(message, 401, "AUTH_ERROR");
    this.name = "RefletAuthError";
  }
}

export class RefletValidationError extends RefletError {
  constructor(message: string) {
    super(message, 400, "VALIDATION_ERROR");
    this.name = "RefletValidationError";
  }
}

export class RefletNotFoundError extends RefletError {
  constructor(message: string) {
    super(message, 404, "NOT_FOUND");
    this.name = "RefletNotFoundError";
  }
}
