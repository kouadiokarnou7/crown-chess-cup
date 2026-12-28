import { connection, NextRequest, NextResponse } from "next/server";
import {
  isValidChessUsernameFormat,
  verifyChessComAccount,
} from "@/lib/chess-com";

export async function GET(request: NextRequest) {
  await connection();

  const rawUsername = request.nextUrl.searchParams.get("username") || "";
  if (!isValidChessUsernameFormat(rawUsername)) {
    return NextResponse.json(
      {
        exists: false,
        verifiedOnline: false,
        error:
          "Pseudo invalide (3 à 25 caractères : lettres, chiffres, tirets ou underscores).",
      },
      { status: 400 }
    );
  }

  const verified = await verifyChessComAccount(rawUsername);
  return NextResponse.json(verified);
}
