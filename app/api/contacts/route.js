import { NextResponse } from "next/server";
import mysql from "mysql2/promise";
import { ensureDotnetApiRunning } from "@/lib/dotnetBackend";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const isVercel =
      process.env.VERCEL === "1" || Boolean(process.env.NEXT_PUBLIC_VERCEL_ENV);
    const dotnetApiUrl =
      process.env.DOTNET_API_URL ||
      (isVercel ? "http://ravi-dev-api.runasp.net" : "http://localhost:5155");

    // 1. Primary: Fetch contacts from ASP.NET Core Contact API
    if (dotnetApiUrl) {
      try {
        const cleanDotnetUrl = dotnetApiUrl.replace(/\/$/, "");
        await ensureDotnetApiRunning(cleanDotnetUrl);

        const apiRes = await fetch(`${cleanDotnetUrl}/api/contacts`, {
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        });
        const apiData = await apiRes.json().catch(() => null);
        if (apiRes.ok && apiData?.success) {
          const contacts = apiData.contacts || [];
          return NextResponse.json({
            success: true,
            message: "Contacts retrieved successfully.",
            count: contacts.length,
            contacts,
          });
        }
      } catch (dotnetError) {
        console.error("Contacts API fetch failed:", dotnetError);
        if (process.env.ALLOW_MYSQL_FALLBACK !== "true") {
          return NextResponse.json(
            {
              success: false,
              message:
                "Contact service is temporarily unavailable. Please try again shortly.",
            },
            { status: 503 },
          );
        }
      }
    }

    // 2. Fallback: MySQL (only if ALLOW_MYSQL_FALLBACK=true or no DOTNET_API_URL)
    const dbHost = process.env.DB_HOST || "localhost";
    if (isVercel && (dbHost === "localhost" || dbHost === "127.0.0.1")) {
      return NextResponse.json({
        success: true,
        message: "Contacts retrieved successfully.",
        count: 0,
        contacts: [],
      });
    }

    const connection = await mysql.createConnection({
      host: dbHost,
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "ravi",
      database: process.env.DB_NAME || "portfolio_db",
      connectTimeout: 3000,
    });

    const [rows] = await connection.execute(
      "SELECT * FROM contacts ORDER BY created_at DESC",
    );
    await connection.end();

    return NextResponse.json({
      success: true,
      message: "Contacts retrieved successfully.",
      count: rows.length,
      contacts: rows,
    });
  } catch (error) {
    console.error("Error fetching contacts:", error);
    return NextResponse.json(
      { success: false, message: "Unable to retrieve contacts at this time." },
      { status: 500 },
    );
  }
}
