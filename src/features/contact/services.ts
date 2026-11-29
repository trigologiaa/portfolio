import { createEmailSender, type EmailSender } from "./email-sender";
import { createUpstashRateLimiter, type RateLimiter } from "./rate-limiter";

let sender: EmailSender | undefined;
let limiter: RateLimiter | undefined;

export function getEmailSender(): EmailSender {
  if (!sender) {
    sender = createEmailSender();
  }
  return sender;
}

export function getRateLimiter(): RateLimiter {
  if (!limiter) {
    limiter = createUpstashRateLimiter();
  }
  return limiter;
}
