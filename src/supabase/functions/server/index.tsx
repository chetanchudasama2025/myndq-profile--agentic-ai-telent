import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";

const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-1237c7bc/health", (c) => {
  return c.json({ status: "ok" });
});

// Example endpoint for future profile data handling
app.post("/make-server-1237c7bc/save-profile", async (c) => {
  try {
    const profileData = await c.req.json();
    
    // Store profile data in key-value store
    const profileId = crypto.randomUUID();
    await kv.set(`profile:${profileId}`, profileData);
    
    return c.json({ 
      profileId,
      message: "Profile data saved successfully" 
    });
  } catch (error) {
    console.log(`Save profile error: ${error}`);
    return c.json({ error: "Internal server error while saving profile" }, 500);
  }
});

// Get profile data
app.get("/make-server-1237c7bc/profile/:id", async (c) => {
  try {
    const profileId = c.req.param('id');
    const profileData = await kv.get(`profile:${profileId}`);
    
    if (!profileData) {
      return c.json({ error: "Profile not found" }, 404);
    }
    
    return c.json({ profile: profileData });
  } catch (error) {
    console.log(`Get profile error: ${error}`);
    return c.json({ error: "Internal server error while retrieving profile" }, 500);
  }
});

// Email login endpoint
app.post("/email/login", async (c) => {
  try {
    const { email, password } = await c.req.json();
    
    // Validate input
    if (!email || !password) {
      return c.json({ error: "Email and password are required" }, 400);
    }
    
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return c.json({ error: "Invalid email format" }, 400);
    }
    
    // Check if user exists in our store
    const userKey = `user:${email}`;
    const userData = await kv.get(userKey);
    
    if (!userData) {
      return c.json({ error: "User not found" }, 404);
    }
    
    // Verify password (in a real app, you'd hash and compare)
    if (userData.password !== password) {
      return c.json({ error: "Invalid credentials" }, 401);
    }
    
    // Generate a simple session token (in production, use JWT or similar)
    const sessionToken = crypto.randomUUID();
    const sessionKey = `session:${sessionToken}`;
    
    // Store session data
    await kv.set(sessionKey, {
      userId: userData.id,
      email: userData.email,
      fullName: userData.fullName,
      avatarUrl: userData.avatarUrl,
      createdAt: new Date().toISOString()
    });
    
    // Set session cookie
    c.header('Set-Cookie', `session=${sessionToken}; HttpOnly; Path=/; Max-Age=86400; SameSite=Strict`);
    
    return c.json({
      success: true,
      user: {
        id: userData.id,
        email: userData.email,
        fullName: userData.fullName,
        avatarUrl: userData.avatarUrl
      },
      message: "Login successful"
    });
    
  } catch (error) {
    console.log(`Email login error: ${error}`);
    return c.json({ error: "Internal server error during login" }, 500);
  }
});

// Get current user endpoint
app.get("/api/auth/me", async (c) => {
  try {
    const sessionToken = c.req.header('Cookie')?.split('session=')[1]?.split(';')[0];
    
    if (!sessionToken) {
      return c.json({ user: null });
    }
    
    const sessionKey = `session:${sessionToken}`;
    const sessionData = await kv.get(sessionKey);
    
    if (!sessionData) {
      return c.json({ user: null });
    }
    
    return c.json({ user: sessionData });
    
  } catch (error) {
    console.log(`Get user error: ${error}`);
    return c.json({ user: null });
  }
});

// Sign out endpoint
app.post("/api/auth/signout", async (c) => {
  try {
    const sessionToken = c.req.header('Cookie')?.split('session=')[1]?.split(';')[0];
    
    if (sessionToken) {
      const sessionKey = `session:${sessionToken}`;
      await kv.delete(sessionKey);
    }
    
    c.header('Set-Cookie', 'session=; HttpOnly; Path=/; Max-Age=0; SameSite=Strict');
    
    return c.json({ success: true, message: "Signed out successfully" });
    
  } catch (error) {
    console.log(`Sign out error: ${error}`);
    return c.json({ error: "Internal server error during sign out" }, 500);
  }
});

// Email OTP send endpoint
app.post("/api/auth/email/send-otp", async (c) => {
  try {
    const { email } = await c.req.json();
    
    if (!email) {
      return c.json({ error: "Email is required" }, 400);
    }
    
    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpKey = `otp:${email}`;
    
    // Store OTP with expiration (5 minutes)
    await kv.set(otpKey, {
      code: otp,
      email: email,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString()
    });
    
    // In a real app, you'd send this via email service
    console.log(`OTP for ${email}: ${otp}`);
    
    return c.json({
      success: true,
      message: "OTP sent to your email"
    });
    
  } catch (error) {
    console.log(`Send OTP error: ${error}`);
    return c.json({ error: "Internal server error while sending OTP" }, 500);
  }
});

// Email OTP verify endpoint
app.post("/api/auth/email/verify", async (c) => {
  try {
    const { email, otp, first_name, last_name, password } = await c.req.json();
    
    if (!email || !otp) {
      return c.json({ error: "Email and OTP are required" }, 400);
    }
    
    const otpKey = `otp:${email}`;
    const otpData = await kv.get(otpKey);
    
    if (!otpData) {
      return c.json({ error: "OTP not found or expired" }, 400);
    }
    
    // Check if OTP is expired
    if (new Date() > new Date(otpData.expiresAt)) {
      await kv.delete(otpKey);
      return c.json({ error: "OTP has expired" }, 400);
    }
    
    // Verify OTP
    if (otpData.code !== otp) {
      return c.json({ error: "Invalid OTP" }, 400);
    }
    
    // Create user account
    const userId = crypto.randomUUID();
    const userKey = `user:${email}`;
    
    const userData = {
      id: userId,
      email: email,
      fullName: `${first_name} ${last_name}`,
      password: password, // In production, hash this
      createdAt: new Date().toISOString()
    };
    
    await kv.set(userKey, userData);
    
    // Clean up OTP
    await kv.delete(otpKey);
    
    // Generate session
    const sessionToken = crypto.randomUUID();
    const sessionKey = `session:${sessionToken}`;
    
    await kv.set(sessionKey, {
      userId: userId,
      email: email,
      fullName: userData.fullName,
      avatarUrl: userData.avatarUrl,
      createdAt: new Date().toISOString()
    });
    
    c.header('Set-Cookie', `session=${sessionToken}; HttpOnly; Path=/; Max-Age=86400; SameSite=Strict`);
    
    return c.json({
      success: true,
      user: {
        id: userId,
        email: email,
        fullName: userData.fullName,
        avatarUrl: userData.avatarUrl
      },
      message: "Account created and verified successfully"
    });
    
  } catch (error) {
    console.log(`Verify OTP error: ${error}`);
    return c.json({ error: "Internal server error while verifying OTP" }, 500);
  }
});

Deno.serve(app.fetch);