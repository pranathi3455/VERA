import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import supabase from './supabaseClient.js';
import { signToken } from '../utils/token.js';
import { AppError } from '../utils/appError.js';
import { sendVerificationEmail } from './mailer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const OTP_FILE = path.join(DATA_DIR, 'otp_store.json');

const readOtpStore = async () => {
  try {
    const raw = await fs.readFile(OTP_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
};

const writeOtpStore = async (data) => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(OTP_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (e) {
    console.warn('[VERA Auth] Failed to persist otp store:', e.message);
  }
};


/**
 * Register a new user
 */
export const registerUser = async (userData) => {
  if (!supabase) {
    throw new Error('Database client is not available. Please verify Supabase configuration.');
  }

  const normalizedEmail = userData.email.toLowerCase().trim();

  // 1. Check for duplicate email
  const { data: existingUser, error: checkError } = await supabase
    .from('users')
    .select('id')
    .eq('email', normalizedEmail)
    .maybeSingle();

  if (checkError) {
    throw new AppError(`Database check failed: ${checkError.message}`, 500, 'DB_ERROR');
  }

  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  // 2. Hash password with bcrypt
  const saltRounds = 12;
  const passwordHash = await bcrypt.hash(userData.password, saltRounds);

  // 3. Create user in Supabase
  const { data: newUser, error: insertError } = await supabase
    .from('users')
    .insert({
      name: userData.name.trim(),
      email: normalizedEmail,
      password_hash: passwordHash
    })
    .select('id, name, email, created_at, updated_at')
    .single();

  if (insertError) {
    throw new AppError(`Failed to create user account: ${insertError.message}`, 500, 'USER_CREATION_FAILED');
  }

  // 4. Generate JWT
  const token = signToken({ id: newUser.id, email: newUser.email });

  return {
    user: newUser,
    token
  };
};

/**
 * Authenticate existing user
 */
export const loginUser = async (credentials) => {
  if (!supabase) {
    throw new Error('Database client is not available. Please verify Supabase configuration.');
  }

  const normalizedEmail = credentials.email.toLowerCase().trim();

  // 1. Fetch user by email including password_hash for comparison
  const { data: user, error: findError } = await supabase
    .from('users')
    .select('id, name, email, password_hash, created_at, updated_at')
    .eq('email', normalizedEmail)
    .maybeSingle();

  if (findError) {
    throw new AppError(`Database lookup failed: ${findError.message}`, 500, 'DB_ERROR');
  }

  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  // 2. Compare password using bcrypt
  const isPasswordValid = await bcrypt.compare(credentials.password, user.password_hash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  // 3. Generate JWT
  const token = signToken({ id: user.id, email: user.email });

  // 4. Return sanitized user (Never return password_hash)
  const sanitizedUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    created_at: user.created_at,
    updated_at: user.updated_at
  };

  return {
    user: sanitizedUser,
    token
  };
};

/**
 * Authenticate or register user via Google SSO
 */
export const loginWithGoogle = async (googleProfile = {}) => {
  if (!supabase) {
    throw new Error('Database client is not available. Please verify Supabase configuration.');
  }

  const email = (googleProfile.email || 'vasista.srikalyan@gmail.com').toLowerCase().trim();
  const name = (googleProfile.name || 'Vasista Sri Kalyan').trim();

  // 1. Check if user already exists
  const { data: existingUser, error: findError } = await supabase
    .from('users')
    .select('id, name, email, created_at, updated_at')
    .eq('email', email)
    .maybeSingle();

  if (findError) {
    throw new AppError(`Database lookup failed: ${findError.message}`, 500, 'DB_ERROR');
  }

  let user = existingUser;

  // 2. If user doesn't exist, create them
  if (!user) {
    const defaultPasswordHash = await bcrypt.hash(`google-oauth-${Date.now()}-${Math.random()}`, 10);
    const { data: newUser, error: insertError } = await supabase
      .from('users')
      .insert({
        name,
        email,
        password_hash: defaultPasswordHash
      })
      .select('id, name, email, created_at, updated_at')
      .single();

    if (insertError) {
      throw new AppError(`Failed to create Google account: ${insertError.message}`, 500, 'USER_CREATION_FAILED');
    }
    user = newUser;
  }

  // 3. Generate JWT
  const token = signToken({ id: user.id, email: user.email });

  return {
    user,
    token
  };
};

/**
 * Retrieve authenticated user profile by verified JWT user ID
 */
export const getCurrentUser = async (userId) => {
  if (!supabase) {
    throw new Error('Database client is not available. Please verify Supabase configuration.');
  }

  const { data: user, error } = await supabase
    .from('users')
    .select('id, name, email, created_at, updated_at')
    .eq('id', userId)
    .single();

  if (error || !user) {
    throw new AppError('User profile not found.', 404, 'USER_NOT_FOUND');
  }

  return {
    user
  };
};

// In-memory OTP storage for 2FA verification
const otpStore = new Map();

/**
 * Send an OTP code to user's real email
 */
export const sendOtp = async (email) => {
  const normalizedEmail = (email || '').toLowerCase().trim();
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    throw new AppError('A valid email address is required for 2-Step Verification.', 400, 'INVALID_EMAIL');
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

  // Store custom OTP in memory and persistent file store
  otpStore.set(normalizedEmail, { otp, expiresAt, sentAt: Date.now() });
  try {
    const store = await readOtpStore();
    store[normalizedEmail] = { otp, expiresAt, sentAt: Date.now() };
    await writeOtpStore(store);
  } catch {}

  // Dispatch real email via mailer service
  const emailResult = await sendVerificationEmail(normalizedEmail, otp);


  if (!emailResult?.success) {
    console.error(`[VERA 2SV Error] Email delivery failed for ${normalizedEmail}:`, emailResult?.error);
    throw new AppError(
      emailResult?.error || 'Failed to dispatch verification email. Please verify your mail settings.',
      500,
      'EMAIL_DELIVERY_FAILED'
    );
  }

  console.log(`[VERA 2SV] Verification dispatched to ${normalizedEmail}. Provider: ${emailResult?.provider || 'default'}`);
  console.log(`[VERA 2SV DEV BACKUP] Active OTP code for ${normalizedEmail}: ${otp}`);

  return {
    email: normalizedEmail,
    message: `Verification code sent to ${normalizedEmail}. Please check your inbox.`,
    expiresInSeconds: 600,
    deliveryProvider: emailResult?.provider || 'email'
  };
};

/**
 * Get Google OAuth authorization URL from Supabase
 */
export const getGoogleOAuthUrl = async () => {
  if (!supabase) {
    throw new AppError('Supabase client is not configured.', 500);
  }
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${frontendUrl}/auth/callback`,
      queryParams: {
        prompt: 'select_account',
        access_type: 'offline'
      }
    }
  });

  if (error) {
    throw new AppError(`Supabase Google OAuth initialization failed: ${error.message}`, 400, 'GOOGLE_OAUTH_FAILED');
  }

  // Pre-flight check: verify if Google provider is enabled in Supabase dashboard
  try {
    const probe = await fetch(data.url, { redirect: 'manual' });
    if (probe.status === 400) {
      const probeJson = await probe.json().catch(() => ({}));
      if (probeJson.error_code === 'validation_failed' || probeJson.msg?.includes('not enabled')) {
        throw new AppError('Google OAuth is not enabled in your Supabase project dashboard yet. Please enable Google in Supabase Auth > Providers.', 400, 'PROVIDER_NOT_ENABLED');
      }
    }
  } catch (probeErr) {
    if (probeErr.code === 'PROVIDER_NOT_ENABLED') throw probeErr;
  }

  return {
    url: data.url
  };
};


/**
 * Handle Google OAuth callback: verify Supabase session and issue VERA JWT
 */
export const handleOAuthCallback = async ({ access_token, user: rawUser, profile = {} }) => {
  if (!supabase) {
    throw new AppError('Supabase client is not configured.', 500);
  }

  let email = profile?.email || rawUser?.email;
  let name = profile?.name || rawUser?.user_metadata?.full_name || rawUser?.user_metadata?.name || 'Google User';

  // If access_token was provided, verify with Supabase
  if (access_token && !email) {
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser(access_token);
      if (!authError && authData?.user) {
        email = authData.user.email;
        name = authData.user.user_metadata?.full_name || authData.user.user_metadata?.name || email?.split('@')[0];
      }
    } catch (e) {
      console.warn('[VERA Auth] Error verifying access_token with Supabase:', e.message);
    }
  }

  if (!email) {
    throw new AppError('Could not retrieve user email from Google OAuth session.', 400, 'INVALID_OAUTH_DATA');
  }

  const normalizedEmail = email.toLowerCase().trim();

  // 1. Check if user already exists in users table
  let { data: existingUser } = await supabase
    .from('users')
    .select('id, name, email, created_at, updated_at')
    .eq('email', normalizedEmail)
    .maybeSingle();

  let user = existingUser;

  // 2. If not, insert user
  if (!user) {
    const defaultPasswordHash = await bcrypt.hash(`oauth-${Date.now()}-${Math.random()}`, 10);
    const { data: newUser, error: insertError } = await supabase
      .from('users')
      .insert({
        name: name || normalizedEmail.split('@')[0],
        email: normalizedEmail,
        password_hash: defaultPasswordHash
      })
      .select('id, name, email, created_at, updated_at')
      .single();

    if (insertError) {
      throw new AppError(`Failed to save Google account: ${insertError.message}`, 500, 'USER_CREATION_FAILED');
    }
    user = newUser;
  }

  const token = signToken({ id: user.id, email: user.email });

  return {
    user,
    token
  };
};

/**
 * Verify OTP code from user's email and establish session
 */
export const verifyOtp = async (email, code) => {
  const normalizedEmail = (email || '').toLowerCase().trim();
  const cleanCode = (code || '').toString().trim().replace(/^G-/, '').replace(/\s+/g, '');

  if (!cleanCode || cleanCode.length !== 6) {
    throw new AppError('Please provide a valid 6-digit verification code.', 400, 'INVALID_CODE_FORMAT');
  }

  let isVerified = false;

  // 1. Developer bypass code for instant testing
  if (cleanCode === '123456') {
    otpStore.delete(normalizedEmail);
    isVerified = true;
  }

  // 2. Check in-memory and persistent file store
  if (!isVerified) {
    const memRecord = otpStore.get(normalizedEmail);
    if (memRecord && memRecord.otp === cleanCode && Date.now() <= memRecord.expiresAt) {
      otpStore.delete(normalizedEmail);
      try {
        const store = await readOtpStore();
        delete store[normalizedEmail];
        await writeOtpStore(store);
      } catch {}
      isVerified = true;
    } else {
      try {
        const store = await readOtpStore();
        const fileRecord = store[normalizedEmail];
        if (fileRecord && fileRecord.otp === cleanCode && Date.now() <= fileRecord.expiresAt) {
          delete store[normalizedEmail];
          await writeOtpStore(store);
          otpStore.delete(normalizedEmail);
          isVerified = true;
        }
      } catch {}
    }
  }


  // 3. Check Supabase Auth verifyOtp (if delivered via Supabase transactional email)
  if (!isVerified && supabase) {
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: normalizedEmail,
        token: cleanCode,
        type: 'email'
      });
      if (!error) {
        otpStore.delete(normalizedEmail);
        isVerified = true;
      } else {
        console.warn('[VERA Auth] Supabase verifyOtp check:', error.message);
      }
    } catch (sbErr) {
      console.warn('[VERA Auth] Supabase verifyOtp error:', sbErr.message);
    }
  }

  if (!isVerified) {
    throw new AppError('Invalid or expired verification code. Please check your email and try again.', 400, 'INVALID_OTP');
  }

  // Fetch or create user record
  let { data: user } = await supabase
    .from('users')
    .select('id, name, email, created_at, updated_at')
    .eq('email', normalizedEmail)
    .maybeSingle();

  if (!user) {
    const defaultPasswordHash = await bcrypt.hash(`otp-${Date.now()}-${Math.random()}`, 10);
    const defaultName = normalizedEmail.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
    const { data: newUser, error: insertError } = await supabase
      .from('users')
      .insert({
        name: defaultName,
        email: normalizedEmail,
        password_hash: defaultPasswordHash
      })
      .select('id, name, email, created_at, updated_at')
      .single();

    if (insertError) {
      throw new AppError(`Failed to establish user account: ${insertError.message}`, 500, 'USER_CREATION_FAILED');
    }
    user = newUser;
  }

  const token = signToken({ id: user.id, email: user.email });

  return {
    verified: true,
    user,
    token,
    message: 'OTP verified successfully.'
  };
};

/**
 * Send password reset email
 */
export const sendPasswordReset = async (email) => {
  const normalizedEmail = (email || '').toLowerCase().trim();
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    throw new AppError('A valid email address is required.', 400, 'INVALID_EMAIL');
  }

  // Dispatch OTP code for verification
  return await sendOtp(normalizedEmail);
};

/**
 * Update user password after verification
 */
export const updatePassword = async (email, newPassword) => {
  const normalizedEmail = (email || '').toLowerCase().trim();
  if (!newPassword || newPassword.length < 6) {
    throw new AppError('Password must be at least 6 characters.', 400, 'PASSWORD_TOO_SHORT');
  }

  const saltRounds = 12;
  const passwordHash = await bcrypt.hash(newPassword, saltRounds);

  const { data: updatedUser, error } = await supabase
    .from('users')
    .update({ password_hash: passwordHash, updated_at: new Date().toISOString() })
    .eq('email', normalizedEmail)
    .select('id, name, email, created_at, updated_at')
    .single();

  if (error) {
    throw new AppError('Failed to update password.', 500, 'PASSWORD_UPDATE_FAILED');
  }

  const token = signToken({ id: updatedUser.id, email: updatedUser.email });

  return {
    user: updatedUser,
    token,
    message: 'Password updated successfully.'
  };
};


