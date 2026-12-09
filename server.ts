import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "15mb" }));

  // API ROUTES
  const DEFAULT_SHEETS_WEBHOOK_URL =
    "https://script.google.com/macros/s/AKfycbypLazSPIXLNrhwU4OXRTkO8THpmWBK-Yj-z9aMk_8Rt2h8qTeTKzqscnwpIkF6H0Ix/exec";
  const DEFAULT_SHEETS_SPREADSHEET_ID = "1cNhBol8IjCcbrSWnwPs-NflWYDsKqJNOHddyaiVKNtE";

  const isValidAppsScriptUrl = (rawUrl: string): boolean => {
    try {
      const parsed = new URL(rawUrl);
      return (
        parsed.protocol === "https:" &&
        (parsed.hostname === "script.google.com" || parsed.hostname === "script.googleusercontent.com")
      );
    } catch {
      return false;
    }
  };

  app.get("/api/sheets-backup/status", (_req, res) => {
    const envUrl = (process.env.GOOGLE_SHEETS_WEBHOOK_URL || DEFAULT_SHEETS_WEBHOOK_URL).trim();
    res.json({
      success: true,
      hasEnvWebhook: Boolean(envUrl && isValidAppsScriptUrl(envUrl)),
      hasSecret: Boolean((process.env.GOOGLE_SHEETS_BACKUP_SECRET || "").trim())
    });
  });

  app.get("/api/sheets-backup", async (req, res) => {
    try {
      const rawUrl = String(
        req.query.webhookUrl || process.env.GOOGLE_SHEETS_WEBHOOK_URL || DEFAULT_SHEETS_WEBHOOK_URL
      ).trim();
      if (!rawUrl || !isValidAppsScriptUrl(rawUrl)) {
        return res.status(400).json({
          success: false,
          error: "Valid Google Apps Script Web App URL is not configured."
        });
      }

      const action = String(req.query.action || "ping");
      const targetUrl = new URL(rawUrl);
      targetUrl.searchParams.set("action", action);

      const sheetId = String(
        req.query.spreadsheetId || process.env.GOOGLE_SHEETS_SPREADSHEET_ID || DEFAULT_SHEETS_SPREADSHEET_ID
      ).trim();
      if (sheetId) {
        targetUrl.searchParams.set("spreadsheetId", sheetId);
      }

      const envSecret = (process.env.GOOGLE_SHEETS_BACKUP_SECRET || "").trim();
      const reqSecret = String(req.query.secret || "").trim();
      if (envSecret || reqSecret) {
        targetUrl.searchParams.set("secret", envSecret || reqSecret);
      }

      const response = await fetch(targetUrl.toString(), {
        method: "GET",
        redirect: "follow"
      });
      const text = await response.text();
      try {
        const parsed = JSON.parse(text);
        return res.status(response.ok ? 200 : 502).json(parsed);
      } catch {
        const needsAccess = text.includes("You need access") || text.includes("accounts.google.com");
        return res.status(502).json({
          success: false,
          error: needsAccess
            ? "Google Apps Script permission denied ('You need access'). In Apps Script -> Deploy -> Manage deployments -> Edit -> set 'Who has access' to 'Anyone' and redeploy."
            : "Unexpected non-JSON response from Google Apps Script. Ensure Web App access is set to Anyone."
        });
      }
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message || "Failed to reach Google Sheets backup service"
      });
    }
  });

  app.post("/api/sheets-backup", async (req, res) => {
    try {
      const { webhookUrl, secret, ...payload } = req.body || {};
      const rawUrl = String(
        webhookUrl || process.env.GOOGLE_SHEETS_WEBHOOK_URL || DEFAULT_SHEETS_WEBHOOK_URL
      ).trim();
      if (!rawUrl || !isValidAppsScriptUrl(rawUrl)) {
        return res.status(400).json({
          success: false,
          error: "Valid Google Apps Script Web App URL is not configured."
        });
      }

      const envSecret = (process.env.GOOGLE_SHEETS_BACKUP_SECRET || "").trim();
      const outgoingPayload: Record<string, any> = {
        spreadsheetId:
          String(payload?.spreadsheetId || process.env.GOOGLE_SHEETS_SPREADSHEET_ID || DEFAULT_SHEETS_SPREADSHEET_ID).trim(),
        ...payload
      };
      if (envSecret || secret) {
        outgoingPayload.secret = envSecret || secret;
      }

      const response = await fetch(rawUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(outgoingPayload),
        redirect: "follow"
      });

      const text = await response.text();
      try {
        const parsed = JSON.parse(text);
        return res.status(response.ok ? 200 : 502).json(parsed);
      } catch {
        const needsAccess = text.includes("You need access") || text.includes("accounts.google.com");
        return res.status(502).json({
          success: false,
          error: needsAccess
            ? "Google Apps Script permission denied ('You need access'). In Apps Script -> Deploy -> Manage deployments -> Edit -> set 'Who has access' to 'Anyone' and redeploy."
            : "Unexpected non-JSON response from Google Apps Script. Make sure you deployed as Web App with access set to Anyone."
        });
      }
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        error: error?.message || "Failed to write to Google Sheets backup"
      });
    }
  });

  app.post("/api/send-otp", async (req, res) => {
    try {
      const { email, subject, text, otpCode, userName } = req.body;

      const rawPublicKey = process.env.EMAILJS_PUBLIC_KEY || process.env.EMAILJS_USER_ID || 'tMFbQVbtEPobT6u2J';
      const publicKey = rawPublicKey.trim();
      const rawServiceId = process.env.EMAILJS_SERVICE_ID || 'service_13wxlgp';
      const serviceId = rawServiceId.trim();
      const rawTemplateId = process.env.EMAILJS_TEMPLATE_ID || 'template_iv577k5';
      const templateId = rawTemplateId.trim();
      const rawPrivateKey = process.env.EMAILJS_PRIVATE_KEY || 'Q-JcXJCKIW476DcA907VS';
      const privateKey = rawPrivateKey.trim();

      // If public key is completely empty
      if (!publicKey) {
        console.warn("EMAILJS_PUBLIC_KEY is not set. OTP fallback active for:", email);
        return res.json({ 
          success: true, 
          emailSent: false,
          devFallback: true,
          otpCode: otpCode,
          message: "EMAILJS_PUBLIC_KEY is missing. OTP generated for instant verification." 
        });
      }

      const emailjsPayload: Record<string, any> = {
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        template_params: {
          to_email: email,
          email: email,
          recipient: email,
          to_name: userName || 'Customer',
          user_name: userName || 'Customer',
          subject: subject || 'Your Password Reset OTP - Unika Gaming',
          message: text,
          otp: otpCode || '',
          otp_code: otpCode || '',
          code: otpCode || '',
          reply_to: 'unikagamingshop@gmail.com'
        }
      };

      if (privateKey) {
        emailjsPayload.accessToken = privateKey;
      }

      try {
        const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(emailjsPayload)
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.warn("EmailJS API response warning:", errorText);
          // Return success with dev fallback so user is not locked out of password reset
          return res.json({
            success: true,
            emailSent: false,
            devFallback: true,
            otpCode: otpCode,
            warning: `EmailJS responded: ${errorText}. Please verify your Public Key in EmailJS Dashboard.`
          });
        }

        return res.json({ success: true, emailSent: true });
      } catch (fetchErr: any) {
        console.warn("EmailJS network error:", fetchErr);
        return res.json({
          success: true,
          emailSent: false,
          devFallback: true,
          otpCode: otpCode,
          warning: fetchErr?.message || "Could not reach EmailJS servers"
        });
      }
    } catch (error: any) {
      console.error("Email sending error:", error);
      res.status(500).json({ success: false, error: error.message || 'Internal server error while sending email' });
    }
  });

  // VITE MIDDLEWARE (Must be after API routes)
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
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
