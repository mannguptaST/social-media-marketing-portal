import { APP_NAME } from "./brand";

// Starting drafts for the two message types. A person edits and sends them; nothing here sends anything.
export function outreachTemplate(kind: string, name: string): string {
  if (kind === "Brand collab: creators") {
    return `Hi ${name},\n\nWe're ${APP_NAME}, an app that rewards people for walking. We love your content and would like to collaborate with you: a paid or barter walking challenge with your audience, featuring ${APP_NAME}.\n\nIf you're open to it, I can share the details and what we can offer. Which is the best way to reach you?\n\nThanks,\nTeam ${APP_NAME}`;
  }
  return `Hi ${name} team,\n\n${APP_NAME} is an app that rewards people for walking, and our users redeem their steps for offers from brands they like. We'd love to feature ${name} as a rewards partner and put your offers in front of an active, health-minded audience.\n\nCould we set up a quick call to walk you through how it works?\n\nThanks,\nTeam ${APP_NAME}`;
}
