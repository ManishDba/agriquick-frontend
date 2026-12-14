// Backend ke review.options jaisa
export const RATINGS = [5, 4, 3, 2, 1];
export const SORTS = ["newest", "oldest", "highest", "lowest"];
export const MANAGE_SORTS = [...SORTS, "unreplied"];
export const HIDE_REASONS = ["ABUSIVE", "SPAM", "IRRELEVANT", "PERSONAL_INFO", "OTHER"];
export const LIMITS = { title: 120, comment: 2000, reply: 1000, note: 300, images: 3 };
