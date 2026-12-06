// Input length limits to prevent DoS and spam
export const MAX_TITLE_LENGTH = 100;
export const MAX_DESCRIPTION_LENGTH = 10_000;
export const MAX_COMMENT_LENGTH = 5000;
export const MAX_CHANGELOG_VERSION_LENGTH = 50;
export const MAX_SUPPORT_MESSAGE_LENGTH = 10_000;
export const MAX_SUPPORT_SUBJECT_LENGTH = 200;
export const MAX_EMAIL_LENGTH = 254;
export const MAX_URL_LENGTH = 2048;
export const MAX_USER_AGENT_LENGTH = 512;
export const MAX_VISITOR_ID_LENGTH = 128;
export const MAX_GIT_BRANCH_LENGTH = 255;

export const SUPPORT_PREVIEW_LENGTH = 140;

/** Largest value CSS accepts for z-index (a signed 32-bit integer). */
export const MAX_WIDGET_Z_INDEX = 2_147_483_647;
