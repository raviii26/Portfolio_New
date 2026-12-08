import nodemailer from "nodemailer";
import { NextResponse } from "next/server";
import mysql from "mysql2/promise";
import { ensureDotnetApiRunning } from "@/lib/dotnetBackend";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function escapeHtml(value = "") {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function POST(request) {
  try {
    const body = await request.json();
    const name = body?.name?.toString().trim() || "";
    const email = body?.email?.toString().trim() || "";
    const subject = body?.subject?.toString().trim() || "";
    const message = body?.message?.toString().trim() || "";

    if (!name || name.length < 2 || name.length > 120) {
      return NextResponse.json(
        {
          success: false,
          message: "Please provide a valid name (2-120 characters).",
        },
        { status: 400 },
      );
    }

    if (!email || !EMAIL_REGEX.test(email) || email.length > 160) {
      return NextResponse.json(
        {
          success: false,
          message: "Please provide a valid email address.",
        },
        { status: 400 },
      );
    }

    if (!message || message.length < 10 || message.length > 4000) {
      return NextResponse.json(
        {
          success: false,
          message: "Message must be between 10 and 4000 characters.",
        },
        { status: 400 },
      );
    }

    const safeSubject = subject ? subject.slice(0, 200) : "Portfolio Inquiry";

    // 1. Primary: Submit to ASP.NET Core Contact API
    let submissionResult = null;
    const isVercel =
      process.env.VERCEL === "1" || Boolean(process.env.NEXT_PUBLIC_VERCEL_ENV);
    const dotnetApiUrl =
      process.env.DOTNET_API_URL ||
      (isVercel ? "http://ravi-dev-api.runasp.net" : "http://localhost:5155");

    if (dotnetApiUrl) {
      try {
        const cleanDotnetUrl = dotnetApiUrl.replace(/\/$/, "");
        await ensureDotnetApiRunning(cleanDotnetUrl);

        const apiRes = await fetch(`${cleanDotnetUrl}/api/contacts`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            email,
            subject: safeSubject,
            message,
          }),
          signal: AbortSignal.timeout(10000),
        });

        const apiData = await apiRes.json().catch(() => null);
        if (apiRes.ok && apiData?.success) {
          submissionResult = {
            id: apiData.data?.id ?? null,
            submittedAt: apiData.data?.submittedAt ?? new Date().toISOString(),
          };
        } else if (apiRes.status === 400 && apiData?.message) {
          return NextResponse.json(
            { success: false, message: apiData.message },
            { status: 400 },
          );
        } else {
          return NextResponse.json(
            {
              success: false,
              message:
                apiData?.message ||
                "We encountered an issue processing your message. Please try again later.",
            },
            { status: 502 },
          );
        }
      } catch (dotnetError) {
        console.error("Contact API submission failed:", dotnetError);
        if (process.env.ALLOW_MYSQL_FALLBACK !== "true") {
          return NextResponse.json(
            {
              success: false,
              message:
                "Contact service is temporarily unavailable. Please try again shortly or email sharmaravii70415@gmail.com.",
            },
            { status: 503 },
          );
        }
      }
    }

    // 2. Optional MySQL fallback (only when ALLOW_MYSQL_FALLBACK=true or no DOTNET_API_URL)
    let mysqlSaved = false;
    const dbHost = process.env.DB_HOST || "localhost";
    const allowMysqlFallback =
      !dotnetApiUrl || process.env.ALLOW_MYSQL_FALLBACK === "true";
    const skipMysql =
      Boolean(submissionResult) ||
      !allowMysqlFallback ||
      (isVercel && (dbHost === "localhost" || dbHost === "127.0.0.1"));

    if (!skipMysql) {
      try {
        const connection = await mysql.createConnection({
          host: dbHost,
          user: process.env.DB_USER || "root",
          password: process.env.DB_PASSWORD || "ravi",
          database: process.env.DB_NAME || "portfolio_db",
          connectTimeout: 3000,
        });

        const sql =
          "INSERT INTO contacts (name, email, subject, message) VALUES (?, ?, ?, ?)";
        await connection.execute(sql, [name, email, safeSubject, message]);
        await connection.end();
        mysqlSaved = true;
      } catch (dbError) {
        console.error("Fallback database insertion failed:", dbError);
      }
    }

    // 3. Optional email notification via Nodemailer
    let emailSent = false;
    if (
      process.env.EMAIL_USER &&
      process.env.EMAIL_PASS &&
      process.env.EMAIL_USER !== "your-email@gmail.com"
    ) {
      try {
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
          },
        });

        const mailOptions = {
          from: process.env.EMAIL_USER,
          to: process.env.EMAIL_USER,
          replyTo: email,
          subject: `New Contact: ${safeSubject}`,
          text: `Name: ${name}\nEmail: ${email}\nSubject: ${safeSubject}\n\nMessage:\n${message}`,
          html: `
            <h3>New Contact Request</h3>
            <p><strong>Name:</strong> ${escapeHtml(name)}</p>
            <p><strong>Email:</strong> ${escapeHtml(email)}</p>
            <p><strong>Subject:</strong> ${escapeHtml(safeSubject)}</p>
            <p><strong>Message:</strong></p>
            <p>${escapeHtml(message).replace(/\n/g, "<br>")}</p>
          `,
        };

        await transporter.sendMail(mailOptions);
        emailSent = true;
      } catch (emailError) {
        console.error("Email sending failed:", emailError);
      }
    }

    if (submissionResult) {
      return NextResponse.json(
        {
          success: true,
          message:
            "Thank you for reaching out! Your message has been received, and I will get back to you shortly.",
          data: submissionResult,
        },
        { status: 201 },
      );
    }

    if (mysqlSaved || emailSent) {
      return NextResponse.json(
        {
          success: true,
          message:
            "Thank you for reaching out! Your message has been received, and I will get back to you shortly.",
        },
        { status: 201 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        message:
          "Unable to send your message right now. Please try again later or email sharmaravii70415@gmail.com.",
      },
      { status: 503 },
    );
  } catch (error) {
    console.error("Error in contact API:", error);
    return NextResponse.json(
      {
        success: false,
        message:
          "An unexpected error occurred while processing your request. Please try again.",
      },
      { status: 500 },
    );
  }
}
