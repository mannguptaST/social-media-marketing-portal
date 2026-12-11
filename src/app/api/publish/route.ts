import { NextResponse } from "next/server";

// Phase 2: after an approved post, call the right platform API:
//   Instagram/Facebook -> Meta Graph API (media + media_publish)
//   YouTube            -> YouTube Data API v3 (videos.insert)
//   LinkedIn           -> LinkedIn Posts API
// Only posts with status "Approved" may be published.
export async function POST() {
  return NextResponse.json(
    { error: "Not connected yet. Add the platform credentials in .env.local and finish app review." },
    { status: 501 },
  );
}
