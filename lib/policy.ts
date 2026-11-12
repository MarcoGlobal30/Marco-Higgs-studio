// A small first check on prompts before any money is spent. The model
// providers run their own safety filters as well (kept switched on in
// catalog.server.ts). Extend this list to match your acceptable-use policy.

const minors = /\b(child|children|kid|kids|minor|minors|underage|toddler|infant|preteen|teen|teenager|schoolgirl|schoolboy|loli|shota|(?:1[0-7]|[1-9])\s*-?\s*years?\s*-?\s*old)\b/i;
const sexual = /\b(nude|naked|nsfw|sex|sexual|sexy|erotic|porn|pornographic|explicit|lingerie|topless|undress|undressed|fetish)\b/i;

export function promptProblem(prompt: string): string | null {
  if (minors.test(prompt) && sexual.test(prompt)) {
    return "This prompt isn't allowed. See the acceptable use policy.";
  }
  return null;
}
