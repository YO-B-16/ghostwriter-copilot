import { channelSchema, type Channel } from "@/lib/policy/purposes";

export type ChannelPolicy = {
  label: string;
  maxChars: number;
  hookMaxChars: number;
  maxHashtags: number;
  maxLinks: number;
  threadsSupported: boolean;
  lineBreakGuidance: string;
  formattingRules: string[];
};

export const CHANNEL_POLICIES: Record<Channel, ChannelPolicy> = {
  linkedin: {
    label: "LinkedIn",
    maxChars: 3_000,
    hookMaxChars: 140,
    maxHashtags: 3,
    maxLinks: 1,
    threadsSupported: false,
    lineBreakGuidance:
      "Short paragraphs separated by blank lines. One idea per paragraph. The first two lines must stand alone before the 'see more' cut.",
    formattingRules: [
      "No markdown headings.",
      "No bold inside the post body.",
      "Line breaks instead of bullet characters where possible.",
      "External links reduce reach; prefer no link in the body unless the post is a conversion post.",
    ],
  },
  x: {
    label: "X",
    maxChars: 280,
    hookMaxChars: 120,
    maxHashtags: 2,
    maxLinks: 1,
    threadsSupported: true,
    lineBreakGuidance:
      "One idea per line. If the draft exceeds the limit, convert it to a thread instead of compressing it into an unreadable block.",
    formattingRules: [
      "No markdown.",
      "No hashtag stuffing.",
      "No more than one link.",
      "The first line must work as a standalone post.",
    ],
  },
};

export type ChannelIssue = {
  code:
    | "too_long"
    | "hook_too_long"
    | "too_many_hashtags"
    | "too_many_links"
    | "empty";
  message: string;
};

export function validateChannelFit(
  text: string,
  channel: Channel,
): ChannelIssue[] {
  const policy = CHANNEL_POLICIES[channel];
  const issues: ChannelIssue[] = [];
  const trimmed = text.trim();

  if (trimmed.length === 0) {
    return [{ code: "empty", message: "Post is empty." }];
  }

  if (trimmed.length > policy.maxChars) {
    issues.push({
      code: "too_long",
      message: `${trimmed.length} characters exceeds the ${policy.maxChars} limit for ${policy.label}.`,
    });
  }

  const firstLine = trimmed.split("\n")[0] ?? "";
  if (firstLine.length > policy.hookMaxChars) {
    issues.push({
      code: "hook_too_long",
      message: `First line is ${firstLine.length} characters; keep the hook under ${policy.hookMaxChars}.`,
    });
  }

  const hashtags = trimmed.match(/#[\p{L}\p{N}_]+/gu) ?? [];
  if (hashtags.length > policy.maxHashtags) {
    issues.push({
      code: "too_many_hashtags",
      message: `${hashtags.length} hashtags exceeds the limit of ${policy.maxHashtags}.`,
    });
  }

  const links = trimmed.match(/https?:\/\/\S+/g) ?? [];
  if (links.length > policy.maxLinks) {
    issues.push({
      code: "too_many_links",
      message: `${links.length} links exceeds the limit of ${policy.maxLinks}.`,
    });
  }

  return issues;
}

export function isChannel(value: string): value is Channel {
  return (channelSchema as readonly string[]).includes(value);
}
