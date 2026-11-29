import { NextResponse } from "next/server";
import { getClientIp } from "@/features/contact/client-ip";
import {
  type ContactResponse,
  type ContactResult,
  handleContact,
} from "@/features/contact/handle-contact";
import { getEmailSender, getRateLimiter } from "@/features/contact/services";

export async function POST(
  request: Request,
): Promise<NextResponse<ContactResponse>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "invalid", fieldErrors: {} },
      { status: 400 },
    );
  }
  const result: ContactResult = await handleContact(body, {
    ip: getClientIp(request),
    rateLimit: getRateLimiter(),
    sendEmail: getEmailSender(),
  });
  return NextResponse.json(result.body, { status: result.status });
}
