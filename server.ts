import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { fileURLToPath } from 'url';
import { GoogleGenAI } from "@google/genai";
import fs from "fs";
import dotenv from "dotenv";
import { initializeApp as initFirebaseApp } from "firebase/app";
import { 
  getFirestore as initFirestore, 
  collection as fsCollection, 
  getDocs as fsGetDocs, 
  doc as fsDoc, 
  setDoc as fsSetDoc, 
  deleteDoc as fsDeleteDoc,
  serverTimestamp as fsServerTimestamp
} from "firebase/firestore";

dotenv.config();

// Helper to resolve paths in a way that works in both ESM (tsx) and CJS (bundled esbuild)
const getPaths = () => {
  let filename = "";
  let dirname = "";
  try {
    if (typeof import.meta !== "undefined" && import.meta.url) {
      filename = fileURLToPath(import.meta.url);
      dirname = path.dirname(filename);
    }
  } catch (e) {}

  if (!filename) {
    filename = typeof __filename !== "undefined" ? __filename : "";
    dirname = typeof __dirname !== "undefined" ? __dirname : process.cwd();
  }

  return { filename, dirname };
};

const { filename: __filename, dirname: __dirname } = getPaths();

// Lazy Initialize Gemini Client to avoid module-load time crashes if GEMINI_API_KEY is missing
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Helper to fetch Google Drive/External images and convert them to Base64
async function fetchImageAsBase64(url: string): Promise<{ data: string; mimeType: string }> {
  let finalUrl = url;
  let fileId = "";

  const driveFileRegex = /\/file\/d\/([a-zA-Z0-9_-]+)/;
  const driveIdRegex = /[?&]id=([a-zA-Z0-9_-]+)/;

  const fileMatch = url.match(driveFileRegex);
  const idMatch = url.match(driveIdRegex);

  if (fileMatch) {
    fileId = fileMatch[1];
  } else if (idMatch) {
    fileId = idMatch[1];
  }

  // If a Google Drive link is parsed, get its high-resolution thumbnail
  if (fileId) {
    finalUrl = `https://drive.google.com/thumbnail?id=${fileId}&sz=w1600`;
  }

  const response = await fetch(finalUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch image: ${response.statusText}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const mimeType = response.headers.get("content-type") || "image/jpeg";
  const base64 = buffer.toString("base64");

  return { data: base64, mimeType };
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.disable("x-powered-by");

  // Security headers middleware
  app.use((req, res, next) => {
    const isDev = process.env.NODE_ENV !== "production";
    const isAiStudio = Boolean(process.env.K_SERVICE);

    res.setHeader("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), usb=(), browsing-topics=()");

    if (!isDev && !isAiStudio) {
      res.setHeader("X-Frame-Options", "SAMEORIGIN");
    }

    const frameAncestors =
      isDev || isAiStudio
        ? "frame-ancestors 'self' https://aistudio.google.com https://*.google.com"
        : "frame-ancestors 'self'";

    const scriptSrc = isDev
      ? "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://apis.google.com https://www.gstatic.com https://accounts.google.com"
      : "script-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://apis.google.com https://www.gstatic.com https://accounts.google.com";

    const csp = [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "form-action 'self' https://formsubmit.co https://plando.co.il https://secure.cardcom.solutions",
      frameAncestors,
      scriptSrc,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "img-src 'self' data: blob: https:",
      "media-src 'self' blob: data: https:",
      "frame-src 'self' https:",
      "connect-src 'self' https: wss:",
      "worker-src 'self' blob:",
      ...(isDev ? [] : ["upgrade-insecure-requests"]),
    ].join("; ");

    res.setHeader("Content-Security-Policy", csp);
    next();
  });

  // Set payload size limits to allow base64 images and large articles batches
  app.use(express.json({ limit: "100mb" }));
  app.use(express.urlencoded({ limit: "100mb", extended: true }));

  // API Routes
  app.post("/api/leads", async (req, res) => {
    try {
      const { name, email, phone, message, source, details, tag } = req.body;
      console.log(`New lead received: ${name} (${email}) from ${source} [Tag: ${tag || "None"}]`);

      // 1. Send Email Notification to authorized admin inbox(es) via Resend
      const adminEmail = "r0504141516@gmail.com";
      const adminRecipients = [adminEmail];
      const resendApiKey = process.env.RESEND_API_KEY;
      let emailSent = false;

      const escapeHtml = (value: unknown) =>
        String(value ?? "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&#39;");

      const isPropertyCheck = source === "בדיקת נכס";
      const safeName = escapeHtml(name || "לא צוין");
      const safePhone = escapeHtml(phone || "לא צוין");
      const safePhoneHref = encodeURIComponent(String(phone || "").replace(/[^\d+]/g, ""));
      const safeEmail = escapeHtml(email || "לא צוין");
      const safeEmailHref = encodeURIComponent(String(email || "").trim());
      const safeSource = escapeHtml(source || "אתר");
      const safeTag = escapeHtml(tag || "");
      const safeMessage = escapeHtml(message || "").replace(/\n/g, "<br />");
      const sentAt = escapeHtml(
        new Date().toLocaleString("he-IL", { timeZone: "Asia/Jerusalem" })
      );
      const emailSubject = isPropertyCheck
        ? `הזמנת בדיקת נכס חדשה - ${String(name || "לקוח")}`
        : `פנייה חדשה מהאתר - ${String(name || "לקוח")} (${String(source || "אתר")})`;

      if (resendApiKey && resendApiKey.trim() !== "" && resendApiKey !== "MY_RESEND_API_KEY") {
        try {
          const rows: Array<{ label: string; html: string }> = [
            { label: "שם מלא", html: `<span style="font-size:16px;font-weight:700;color:#111111;">${safeName}</span>` },
            {
              label: "מספר טלפון",
              html: `<a href="tel:${safePhoneHref}" style="font-size:16px;font-weight:700;color:#111111;text-decoration:none;direction:ltr;display:inline-block;">${safePhone}</a>`,
            },
            {
              label: "כתובת מייל",
              html: `<a href="mailto:${safeEmailHref}" style="font-size:15px;font-weight:600;color:#111111;text-decoration:underline;direction:ltr;display:inline-block;">${safeEmail}</a>`,
            },
            {
              label: "שירות / מקור",
              html: `<span style="font-size:15px;font-weight:700;color:#111111;">${isPropertyCheck ? "בדיקת נכס לפני רכישה (2,100 ₪)" : safeSource}</span>`,
            },
          ];

          if (safeMessage) {
            rows.push({
              label: isPropertyCheck ? "פרטי הנכס / הערות" : "הודעה",
              html: `<div style="font-size:15px;font-weight:500;line-height:1.7;color:#1f2937;">${safeMessage}</div>`,
            });
          }

          rows.push({
            label: "תאריך שליחה",
            html: `<span style="font-size:14px;font-weight:600;color:#374151;direction:ltr;display:inline-block;">${sentAt}</span>`,
          });

          const numberedRowsHtml = rows
            .map((row, idx) => {
              const isLast = idx === rows.length - 1;
              return `
                <tr>
                  <td style="padding:${idx === 0 ? "4px" : "16px"} 0 ${isLast ? "4px" : "16px"} 0;${isLast ? "" : "border-bottom:1px solid #f0e6a3;"}">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" dir="rtl">
                      <tr>
                        <td width="44" valign="top" style="padding-left:12px;">
                          <div style="width:32px;height:32px;border-radius:50%;background-color:#111111;color:#fee000;font-size:14px;font-weight:900;text-align:center;line-height:32px;">${idx + 1}</div>
                        </td>
                        <td valign="top" style="text-align:right;">
                          <div style="font-size:17px;font-weight:900;color:#0d0d0d;line-height:1.4;margin-bottom:4px;">${row.label}</div>
                          <div>${row.html}</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>`;
            })
            .join("");

          const emailBody = `
<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background-color:#f6f6f2;font-family:'Heebo',Arial,Helvetica,sans-serif;direction:rtl;text-align:right;color:#0d0d0d;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f6f6f2;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #e9e7dc;box-shadow:0 10px 28px rgba(0,0,0,0.06);">
          <!-- Centered Black Brand Header -->
          <tr>
            <td align="center" style="background-color:#050505;padding:36px 28px 28px 28px;text-align:center;border-bottom:6px solid #fee000;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:0 auto 14px auto;">
                <tr>
                  <td align="center">
                    <div style="width:24px;height:10px;background-color:#fee000;border-radius:2px;margin:0 auto 6px auto;transform:skewY(-18deg);"></div>
                    <div style="width:24px;height:10px;background-color:#fee000;border-radius:2px;margin:0 auto 6px auto;transform:skewY(-18deg);"></div>
                    <div style="width:24px;height:10px;background-color:#fee000;border-radius:2px;margin:0 auto;transform:skewY(-18deg);"></div>
                  </td>
                </tr>
              </table>
              <div style="font-size:26px;font-weight:900;color:#ffffff;line-height:1.25;letter-spacing:0.3px;">
                מרכז רייניץ לנדל&quot;ן
              </div>
              <div style="font-size:14px;font-weight:400;color:#d4d4d8;margin-top:6px;">
                בהירות והכוונה בעולם הנדל&quot;ן
              </div>
            </td>
          </tr>

          <!-- Headline -->
          <tr>
            <td style="padding:28px 30px 14px 30px;text-align:right;">
              <h1 style="margin:0;font-size:22px;font-weight:900;color:#0d0d0d;line-height:1.3;">
                ${isPropertyCheck ? "הזמנת בדיקת נכס חדשה" : "פנייה חדשה התקבלה באתר"}
              </h1>
              ${tag ? `
              <div style="margin-top:10px;">
                <span style="display:inline-block;background-color:#fee000;color:#0d0d0d;font-size:12px;font-weight:800;padding:5px 14px;border-radius:999px;">
                  ${safeTag}
                </span>
              </div>
              ` : ""}
            </td>
          </tr>

          <!-- Soft-Yellow Numbered Details Card -->
          <tr>
            <td style="padding:6px 30px 24px 30px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#fffde6;border:1px solid #f7eda3;border-right:5px solid #fee000;border-radius:16px;">
                <tr>
                  <td style="padding:20px 22px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      ${numberedRowsHtml}
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Action Buttons -->
          <tr>
            <td style="padding:0 30px 30px 30px;text-align:right;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  ${phone ? `
                  <td style="padding-left:10px;">
                    <a href="tel:${safePhoneHref}" style="display:inline-block;background-color:#fee000;color:#0d0d0d;font-size:14px;font-weight:800;text-decoration:none;padding:12px 24px;border-radius:999px;">
                      חיוג ללקוח
                    </a>
                  </td>
                  ` : ""}
                  ${email ? `
                  <td>
                    <a href="mailto:${safeEmailHref}" style="display:inline-block;background-color:#0d0d0d;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;padding:12px 24px;border-radius:999px;">
                      שליחת מייל
                    </a>
                  </td>
                  ` : ""}
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#050505;padding:16px 28px;border-top:4px solid #fee000;text-align:center;">
              <p style="margin:0;font-size:12px;color:#d4d4d8;">
                נשלח אוטומטית מאתר מרכז רייניץ לנדל&quot;ן · rainitznadlan.co.il
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
          `;

          const emailResponse = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${resendApiKey}`
            },
            body: JSON.stringify({
              from: "מרכז רייניץ <onboarding@resend.dev>",
              to: adminRecipients,
              subject: emailSubject,
              html: emailBody
            })
          });

          if (emailResponse.ok) {
            emailSent = true;
            console.log(`Notification email sent successfully to ${adminRecipients.join(", ")}`);
          } else {
            const errText = await emailResponse.text();
            console.warn("Resend email dispatch notice:", errText);
          }
        } catch (e) {
          console.warn("Notice: could not dispatch Resend email notification:", e);
        }
      }

      // If email wasn't sent via Resend, send via FormSubmit fallback to guarantee delivery to admin recipients
      if (!emailSent) {
        for (const recipient of adminRecipients) {
          try {
            await fetch(`https://formsubmit.co/ajax/${recipient}`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
              },
              body: JSON.stringify({
                _subject: emailSubject,
                "שם מלא": name || "לא צוין",
                "טלפון": phone || "לא צוין",
                "אימייל": email || "לא צוין",
                "פרטים / הערות": message || "לא צוין",
                "שירות / מקור": isPropertyCheck ? "בדיקת נכס לפני רכישה (2,100 ₪)" : (source || "אתר"),
                "תאריך שליחה": new Date().toLocaleString("he-IL", { timeZone: "Asia/Jerusalem" }),
                _template: "box"
              })
            });
            console.log(`Fallback notification dispatched to ${recipient}`);
          } catch (fbErr) {
            console.warn(`Notice: fallback email dispatch (${recipient}):`, fbErr);
          }
        }
      }

      // 2. Forward lead details directly to Plando (via webhook/Zapier/Make URL)
      const plandoWebhookUrl = process.env.PLANDO_WEBHOOK_URL;
      let plandoSynced = false;

      if (plandoWebhookUrl && plandoWebhookUrl.trim() !== "") {
        try {
          const plandoPayload = {
            name,
            firstName: name ? name.split(" ")[0] : "",
            lastName: name ? name.split(" ").slice(1).join(" ") : "",
            email,
            phone,
            message: message || "",
            source: source || "Website Form",
            tag: tag || "",
            details: details || {},
            createdAt: new Date().toISOString()
          };

          const plandoResponse = await fetch(plandoWebhookUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(plandoPayload)
          });

          if (plandoResponse.ok) {
            plandoSynced = true;
            console.log("Successfully synchronized lead to Plando webhook.");
          } else {
            const errText = await plandoResponse.text();
            console.warn("Plando webhook notice:", plandoResponse.status, errText);
          }
        } catch (e) {
          console.warn("Failed to forward lead to Plando webhook:", e);
        }
      } else {
        // Direct integration with Plando Lead Capture Form API using access key
        const plandoAccessKey = process.env.PLANDO_ACCESS_KEY || "597df96284d52e5dd3be33b6ff7afc68";
        
        try {
          const params = new URLSearchParams();
          params.append("access_key", plandoAccessKey);
          params.append("no_redirect", "1");
          params.append("contact[customer_cat_id]", "0");
          
          const firstName = name ? name.split(" ")[0] : "";
          const lastName = name ? name.split(" ").slice(1).join(" ") : name || "לקוח";
          
          params.append("contact[first_name]", firstName);
          params.append("contact[last_name]", lastName);
          params.append("contact[primary_email]", email || "");
          params.append("contact[mobile1]", phone || "");
          
          if (tag) {
            params.append("contact[tags]", tag);
            params.append("contact[tag]", tag);
          }
          
          // Construct a detailed remark with source, tag, message, and transaction details
          let remarkText = "";
          if (tag) {
            remarkText += `תגית / פעולה: ${tag}\n`;
          }
          remarkText += `מקור: ${source || "לא צוין"}`;
          if (message) {
            remarkText += `\nהודעה: ${message}`;
          }
          if (details && Object.keys(details).length > 0) {
            remarkText += `\nפרטים נוספים: ${JSON.stringify(details, null, 2)}`;
          }
          params.append("contact[remark]", remarkText);
          
          const directPlandoUrl = "https://plando.co.il/contacts/lead_form1";
          
          const directResponse = await fetch(directPlandoUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded"
            },
            body: params.toString()
          });

          if (directResponse.ok) {
            const resText = await directResponse.text();
            try {
              const resultJson = JSON.parse(resText);
              if (resultJson && (resultJson.err === "0" || resultJson.err === 0)) {
                plandoSynced = true;
                console.log(`Successfully synchronized lead directly to Plando CRM. Contact ID: ${resultJson.contact_id}`);
              } else {
                console.log("Plando direct capture note:", resultJson);
              }
            } catch (jsonErr) {
              if (resText.includes("errdesc") || resText.includes("contact_id") || resText.includes('"err":0') || resText.includes('"err":"0"')) {
                plandoSynced = true;
                console.log("Direct Plando CRM succeeded.");
              }
            }
          }
        } catch (directErr) {
          // Ignore non-blocking direct sync failure
        }
      }

      res.json({
        success: true,
        emailSent,
        plandoSynced,
        message: "Lead successfully recorded"
      });
    } catch (err: any) {
      console.error("General error processing lead in server:", err);
      res.status(500).json({ success: false, error: err?.message || "Internal server error" });
    }
  });

  // API Route to receive notifications when someone books/schedules an appointment on Plando
  app.post("/api/plando-webhook", async (req, res) => {
    try {
      console.log("Received Plando Webhook payload:", JSON.stringify(req.body, null, 2));
      const { name, email, phone, date, time, service, event } = req.body;

      // Send Email Notification to r0504141516@gmail.com via Resend
      const adminEmail = "r0504141516@gmail.com";
      const resendApiKey = process.env.RESEND_API_KEY;
      let emailSent = false;

      if (resendApiKey && resendApiKey.trim() !== "" && resendApiKey !== "MY_RESEND_API_KEY") {
        try {
          const emailBody = `
            <div style="direction: rtl; text-align: right; font-family: sans-serif; padding: 20px; background-color: #f0fdf4; border-radius: 12px; max-width: 600px; margin: 0 auto; border: 1px solid #bbf7d0;">
              <h2 style="color: #14532d; border-bottom: 3px solid #4ade80; padding-bottom: 12px; margin-top: 0; font-size: 22px;">פגישה חדשה נקבעה בפלאנדו (Plando)! 🎉</h2>
              
              <div style="background-color: #ffffff; padding: 20px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); margin-bottom: 20px;">
                <p style="margin: 8px 0; font-size: 16px; color: #333;"><strong style="color: #14532d;">שם הלקוח:</strong> ${name || "לא צוין"}</p>
                <p style="margin: 8px 0; font-size: 16px; color: #333;"><strong style="color: #14532d;">טלפון:</strong> <a href="tel:${phone}" style="color: #16a34a; text-decoration: none; font-weight: bold;">${phone || "לא צוין"}</a></p>
                <p style="margin: 8px 0; font-size: 16px; color: #333;"><strong style="color: #14532d;">אימייל:</strong> ${email || "לא צוין"}</p>
                <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 15px 0;" />
                <p style="margin: 8px 0; font-size: 16px; color: #333;"><strong style="color: #14532d;">תאריך פגישה:</strong> <span style="background-color: #f0fdf4; padding: 4px 10px; border-radius: 6px; font-weight: bold; color: #16a34a;">${date || "לא צוין"}</span></p>
                <p style="margin: 8px 0; font-size: 16px; color: #333;"><strong style="color: #14532d;">שעה:</strong> <span style="background-color: #f0fdf4; padding: 4px 10px; border-radius: 6px; font-weight: bold; color: #16a34a;">${time || "לא צוין"}</span></p>
                <p style="margin: 8px 0; font-size: 16px; color: #333;"><strong style="color: #14532d;">סוג השירות/שירות:</strong> ${service || "פגישת ייעוץ"}</p>
              </div>

              <p style="font-size: 12px; color: #718096; text-align: center; margin: 0;">הודעה זו נשלחה אוטומטית ממערכת מרכז רייניץ בעקבות קביעת תור ביומן של פלאנדו.</p>
            </div>
          `;

          const emailResponse = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${resendApiKey}`
            },
            body: JSON.stringify({
              from: "מרכז רייניץ <onboarding@resend.dev>",
              to: adminEmail,
              subject: `פגישה חדשה נקבעה: ${name || "לקוח"} - ${date || ""} ${time || ""}`,
              html: emailBody
            })
          });

          if (emailResponse.ok) {
            emailSent = true;
            console.log(`Appointment email notification sent successfully to ${adminEmail}`);
          } else {
            const errText = await emailResponse.text();
            console.error("Resend API error for webhook:", errText);
          }
        } catch (e) {
          console.error("Failed to send webhook notification email:", e);
        }
      }

      res.json({ success: true, message: "Webhook successfully received and processed", emailSent });
    } catch (err: any) {
      console.error("Error processing Plando webhook:", err);
      res.status(500).json({ success: false, error: err?.message || "Internal server error" });
    }
  });

  // Read Firebase Web API key from config/env for ID token verification
  let cachedFirebaseApiKey = process.env.VITE_FIREBASE_API_KEY || "";
  function getFirebaseApiKey(): string {
    if (!cachedFirebaseApiKey) {
      const configPaths = [
        path.join(process.cwd(), "firebase-applet-config.json"),
        path.join(__dirname, "firebase-applet-config.json"),
      ];
      for (const cp of configPaths) {
        try {
          if (fs.existsSync(cp)) {
            const cfg = JSON.parse(fs.readFileSync(cp, "utf-8"));
            if (cfg?.apiKey) {
              cachedFirebaseApiKey = cfg.apiKey;
              break;
            }
          }
        } catch (e) {}
      }
    }
    return cachedFirebaseApiKey;
  }

  // Verify Firebase Auth ID token via Google Identity Toolkit and require authorized admin email
  async function requireVerifiedAdmin(req: express.Request, res: express.Response): Promise<boolean> {
    const authHeader = req.headers.authorization || "";
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match || !match[1]) {
      res.status(401).json({ error: "נדרשת התחברות עם חשבון Google מורשה" });
      return false;
    }

    const idToken = match[1].trim();
    const apiKey = getFirebaseApiKey();
    if (!apiKey) {
      res.status(500).json({ error: "Firebase auth configuration missing" });
      return false;
    }

    try {
      const verifyRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken }),
        }
      );

      if (!verifyRes.ok) {
        res.status(401).json({ error: "אסימון הזדהות אינו תקין או פג תוקף" });
        return false;
      }

      const verifyData: any = await verifyRes.json();
      const user = verifyData?.users?.[0];
      const allowedAdmins = ["michal@extraplus.co.il", "r0504141516@gmail.com", "mich844@gmail.com"];
      if (
        !user ||
        !user.emailVerified ||
        !allowedAdmins.includes(String(user.email || "").toLowerCase())
      ) {
        res.status(403).json({ error: "אין הרשאת מנהל לביצוע פעולה זו" });
        return false;
      }

      return true;
    } catch (err) {
      console.error("Token verification error:", err);
      res.status(401).json({ error: "שגיאה באימות הזהות" });
      return false;
    }
  }

  // Server-side Firestore initialization for guaranteed cross-device synchronization
  let serverFirestoreDb: any = null;
  function getServerFirestore() {
    if (!serverFirestoreDb) {
      try {
        let cfg: any = null;
        const configPaths = [
          path.join(process.cwd(), "firebase-applet-config.json"),
          path.join(__dirname, "firebase-applet-config.json"),
        ];
        for (const cp of configPaths) {
          if (fs.existsSync(cp)) {
            cfg = JSON.parse(fs.readFileSync(cp, "utf-8"));
            break;
          }
        }
        if (cfg) {
          const app = initFirebaseApp(cfg, "server-sync-app");
          serverFirestoreDb = initFirestore(app, cfg.firestoreDatabaseId || "ai-studio-8b156cfd-5ed3-419a-8832-fe4436ecd5da");
          console.log("Server Firestore client initialized successfully.");
        }
      } catch (err) {
        console.warn("Server Firestore initialization notice:", err);
      }
    }
    return serverFirestoreDb;
  }

  // In-memory cache and multi-path file persistence for articles
  const getPossibleBackupPaths = () => [
    path.join(process.cwd(), "src", "data", "articles.json"),
    path.join(process.cwd(), "dist", "data", "articles.json"),
    path.join("/tmp", "articles.json"),
  ];

  let inMemoryArticles: any[] = [];
  let lastFirestoreFetchTime = 0;
  const deletedArticleIds = new Set<string>();
  const unsyncedServerSaves = new Map<string, any>();

  // Seed inMemoryArticles on server startup from available disk paths
  for (const p of getPossibleBackupPaths()) {
    try {
      if (fs.existsSync(p)) {
        const raw = fs.readFileSync(p, "utf-8");
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          inMemoryArticles = parsed;
          console.log(`Loaded ${inMemoryArticles.length} articles into server memory from ${p}`);
          break;
        }
      }
    } catch (e) {}
  }

  const getServerArticleTime = (item: any): number => {
    if (!item) return 0;
    if (typeof item.createdAt?.toMillis === "function") return item.createdAt.toMillis();
    if (typeof item.createdAt?.seconds === "number") return item.createdAt.seconds * 1000;
    if (typeof item.createdAt === "number") return item.createdAt;
    if (item.createdAt) {
      const t = new Date(item.createdAt).getTime();
      if (!isNaN(t) && t > 0) return t;
    }
    if (item.date) {
      const parts = String(item.date).trim().split(/[./-]/);
      if (parts.length === 3) {
        const d = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10) - 1;
        const y = parseInt(parts[2].length === 2 ? "20" + parts[2] : parts[2], 10);
        const dt = new Date(y, m, d).getTime();
        if (!isNaN(dt)) return dt;
      }
    }
    return 0;
  };

  const normalizeServerTitle = (s: any) =>
    String(s || "")
      .toLowerCase()
      .replace(/["'״׳.,!?:;\-\s]+/g, " ")
      .trim();

  const sortServerArticles = (articles: any[]) => {
    const sorted = [...articles].sort((a, b) => getServerArticleTime(b) - getServerArticleTime(a));
    const seenIds = new Set<string>();
    const seenLinks = new Set<string>();
    const seenTitles = new Set<string>();
    const deduped: any[] = [];

    for (const item of sorted) {
      if (!item) continue;
      const id = String(item.id || "").trim();
      const link = String(item.link || "").trim().toLowerCase().replace(/\/+$/, "");
      const isRealLink = Boolean(link && link !== "#");
      const normTitle = normalizeServerTitle(item.title);

      if (id && seenIds.has(id)) continue;
      if (isRealLink && seenLinks.has(link)) continue;
      if (normTitle && seenTitles.has(normTitle)) continue;

      if (id) seenIds.add(id);
      if (isRealLink) seenLinks.add(link);
      if (normTitle) seenTitles.add(normTitle);
      deduped.push(item);
    }

    return deduped;
  };

  const persistArticlesToDisk = (articles: any[]) => {
    const sorted = sortServerArticles(articles);
    inMemoryArticles = sorted;
    const jsonStr = JSON.stringify(sorted, null, 2);
    for (const p of getPossibleBackupPaths()) {
      try {
        const dir = path.dirname(p);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        fs.writeFileSync(p, jsonStr, "utf-8");
      } catch (e) {
        // Continue to other backup locations
      }
    }
  };

  // Sync server memory & disk directly with Cloud Firestore
  async function syncFromFirestore(force = false) {
    const now = Date.now();
    if (!force && now - lastFirestoreFetchTime < 15000 && inMemoryArticles.length > 0) {
      return inMemoryArticles;
    }
    try {
      const sDb = getServerFirestore();
      if (!sDb) return inMemoryArticles;
      const snap = await fsGetDocs(fsCollection(sDb, "articles"));
      if (!snap.empty) {
        const fsArticles = snap.docs.map((d: any) => {
          const data = d.data();
          let createdAtStr = data.createdAt;
          if (data.createdAt?.toDate) {
            createdAtStr = data.createdAt.toDate().toISOString();
          } else if (data.createdAt?.seconds) {
            createdAtStr = new Date(data.createdAt.seconds * 1000).toISOString();
          } else if (!createdAtStr) {
            createdAtStr = new Date().toISOString();
          }
          return {
            id: d.id,
            ...data,
            createdAt: createdAtStr,
          };
        });

        // Build from authoritative Firestore list, honoring local deletions and unsynced server saves
        const mergedMap = new Map<string, any>();
        fsArticles.forEach((a) => {
          if (a && a.id && !deletedArticleIds.has(a.id)) {
            mergedMap.set(a.id, a);
          }
        });
        unsyncedServerSaves.forEach((a, id) => {
          if (a && id && !deletedArticleIds.has(id)) {
            const existing = mergedMap.get(id);
            mergedMap.set(id, existing ? { ...existing, ...a } : a);
          }
        });

        const merged = Array.from(mergedMap.values());
        persistArticlesToDisk(merged);
        lastFirestoreFetchTime = now;
        console.log(`Server synchronized ${merged.length} articles from Firestore (total in memory: ${merged.length})`);
        return merged;
      }
    } catch (err: any) {
      console.warn("Notice during server Firestore sync:", err?.message || err);
    }
    return inMemoryArticles;
  }

  // Initial eager sync from Firestore on startup
  syncFromFirestore(true).catch((e) => console.warn("Startup Firestore sync notice:", e));

  // API route to get cached articles: guaranteed instantaneous response on EVERY computer and filter
  app.get("/api/articles", async (req, res) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    try {
      // Background revalidate if older than 15 seconds
      const now = Date.now();
      if (now - lastFirestoreFetchTime > 15000) {
        syncFromFirestore(false).catch(() => {});
      }

      if (inMemoryArticles && inMemoryArticles.length > 0) {
        return res.json(sortServerArticles(inMemoryArticles));
      }

      for (const p of getPossibleBackupPaths()) {
        if (fs.existsSync(p)) {
          const data = fs.readFileSync(p, "utf-8");
          const parsed = JSON.parse(data);
          if (Array.isArray(parsed) && parsed.length > 0) {
            inMemoryArticles = sortServerArticles(parsed);
            return res.json(inMemoryArticles);
          }
        }
      }

      // Eager fetch if memory was empty
      const fresh = await syncFromFirestore(true);
      res.json(sortServerArticles(fresh || []));
    } catch (error) {
      console.error("Error serving articles API:", error);
      res.json(sortServerArticles(inMemoryArticles || []));
    }
  });

  // Dedicated single-article save endpoint: requires verified Google Admin token
  app.post("/api/articles/save", async (req, res) => {
    if (!(await requireVerifiedAdmin(req, res))) return;
    try {
      const article = req.body;
      if (!article || !article.id) {
        return res.status(400).json({ error: "Missing article or article.id" });
      }

      // 1. Update Server Memory & Disk
      deletedArticleIds.delete(article.id);
      const articlesMap = new Map<string, any>();
      (inMemoryArticles || []).forEach((a) => {
        if (a && a.id) articlesMap.set(a.id, a);
      });
      const updatedRecord = { ...articlesMap.get(article.id), ...article };
      articlesMap.set(article.id, updatedRecord);
      const merged = Array.from(articlesMap.values());
      persistArticlesToDisk(merged);

      // 2. Guaranteed Server-Side Push to Cloud Firestore (bypasses any client browser network restrictions)
      let firestoreSynced = false;
      try {
        const sDb = getServerFirestore();
        if (sDb) {
          const { _source, ...cleanData } = updatedRecord;
          await fsSetDoc(fsDoc(sDb, "articles", article.id), {
            ...cleanData,
            createdAt: cleanData.createdAt || fsServerTimestamp(),
          }, { merge: true });
          firestoreSynced = true;
          unsyncedServerSaves.delete(article.id);
          console.log(`Server-side successfully saved article "${article.title?.slice(0, 30)}" to Cloud Firestore!`);
        }
      } catch (fsErr: any) {
        unsyncedServerSaves.set(article.id, updatedRecord);
        console.warn("Server Firestore push notice:", fsErr?.message || fsErr);
      }

      lastFirestoreFetchTime = Date.now();
      res.json({ success: true, firestoreSynced, article: updatedRecord, total: merged.length });
    } catch (err: any) {
      console.error("Error in /api/articles/save:", err);
      res.status(500).json({ error: err?.message || "Failed to save article" });
    }
  });

  // Dedicated article delete endpoint: requires verified Google Admin token
  app.post("/api/articles/delete", async (req, res) => {
    if (!(await requireVerifiedAdmin(req, res))) return;
    try {
      const { id } = req.body;
      if (!id) {
        return res.status(400).json({ error: "Missing article id" });
      }

      // 1. Remove from memory and disk
      deletedArticleIds.add(id);
      unsyncedServerSaves.delete(id);
      const filtered = (inMemoryArticles || []).filter((a) => a.id !== id);
      persistArticlesToDisk(filtered);

      // 2. Delete from Firestore
      let firestoreDeleted = false;
      try {
        const sDb = getServerFirestore();
        if (sDb) {
          await fsDeleteDoc(fsDoc(sDb, "articles", id));
          firestoreDeleted = true;
          console.log(`Server-side successfully deleted article ${id} from Cloud Firestore`);
        }
      } catch (fsErr: any) {
        console.warn("Server Firestore delete notice:", fsErr?.message || fsErr);
      }

      lastFirestoreFetchTime = Date.now();
      res.json({ success: true, firestoreDeleted, total: filtered.length });
    } catch (err: any) {
      console.error("Error in /api/articles/delete:", err);
      res.status(500).json({ error: err?.message || "Failed to delete article" });
    }
  });

  // API route to sync/save articles to server-side backup: requires verified Google Admin token
  app.post("/api/articles/sync", async (req, res) => {
    if (!(await requireVerifiedAdmin(req, res))) return;
    try {
      const payload = req.body;
      let incomingArticles: any[] = [];

      if (Array.isArray(payload)) {
        incomingArticles = payload;
      } else if (payload && typeof payload === "object" && (payload.article || payload.id)) {
        incomingArticles = [payload.article || payload];
      } else if (payload && Array.isArray(payload.articles)) {
        incomingArticles = payload.articles;
      } else {
        return res.status(400).json({ error: "Payload must be an array of articles or a single article object" });
      }

      // Upsert into memory & disk
      const articlesMap = new Map<string, any>();
      (inMemoryArticles || []).forEach((a) => {
        if (a && a.id) articlesMap.set(a.id, a);
      });
      incomingArticles.forEach((a) => {
        if (a && a.id) {
          articlesMap.set(a.id, { ...articlesMap.get(a.id), ...a });
        }
      });

      const merged = Array.from(articlesMap.values());
      persistArticlesToDisk(merged);

      // Also background push missing items to Firestore
      try {
        const sDb = getServerFirestore();
        if (sDb) {
          for (const item of incomingArticles) {
            if (item && item.id) {
              const { _source, ...cleanItem } = item;
              fsSetDoc(fsDoc(sDb, "articles", item.id), cleanItem, { merge: true }).catch(() => {});
            }
          }
        }
      } catch (e) {}

      console.log(`Server-side articles synchronized successfully (total: ${merged.length})`);
      res.json({ success: true, count: incomingArticles.length, total: merged.length });
    } catch (error: any) {
      console.error("Error synchronizing articles to backup JSON:", error);
      res.status(500).json({ error: error?.message || "Failed to update backup" });
    }
  });

  // AI OCR extraction endpoint for articles: requires verified Google Admin token
  app.post("/api/articles/ocr", async (req, res) => {
    if (!(await requireVerifiedAdmin(req, res))) return;
    try {
      const { imageUrl, base64, mimeType } = req.body;
      let imgData = "";
      let imgMimeType = "image/jpeg";

      if (imageUrl) {
        console.log(`Fetching in-memory image from URL: ${imageUrl}`);
        const result = await fetchImageAsBase64(imageUrl);
        imgData = result.data;
        imgMimeType = result.mimeType;
      } else if (base64) {
        imgData = base64;
        imgMimeType = mimeType || "image/jpeg";
      } else {
        return res.status(400).json({ error: "No image source provided" });
      }

      console.log(`Invoking Gemini for Hebrew article OCR extraction...`);
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: imgMimeType,
                data: imgData,
              },
            },
            {
              text: "אנא בצע חילוץ טקסט (OCR) מלא ומדויק לעברית מתוך תמונת הכתבה הזו. חלץ את הכותרות המרכזיות, כותרות המשנה וכל גוף הכתבה במדויק. ספק תוצאה נקייה בלבד בפורמט Markdown קריא, ללא כל הסברים, הערות, או הוספות אישיות שלך כמודל בינה מלאכותית. הגש אך ורק את הטקסט המקורי בעימוד ופסקאות נכונים."
            }
          ]
        }
      });

      const extractedText = response.text || "";
      res.json({ success: true, text: extractedText });
    } catch (error: any) {
      console.error("Gemini OCR error:", error);
      res.status(500).json({ error: error?.message || "Failed to parse article image" });
    }
  });

  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
