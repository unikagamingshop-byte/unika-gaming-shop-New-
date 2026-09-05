import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API ROUTES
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
