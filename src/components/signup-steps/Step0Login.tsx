import React, { useState, useEffect, type JSX } from "react";
import { Mail, Phone } from "lucide-react";
import { FaGoogle, FaApple } from "react-icons/fa";
import { useAuth } from "../../contexts/AuthContext";
import * as yup from "yup";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from 'sonner';
import { handleApiError, handleApiErrorWithToast, withErrorHandling } from '../../utils/errorHandler';
// import { supabase } from "../supabaseClient";
// import type { User } from "@supabase/supabase-js";

// Type definitions
type SignupMethod = "email" | "phone" | null;
type AuthMode = "signup" | "signin";

interface FormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

interface FieldErrors {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
}

// Yup validation schemas
const createValidationSchema = (authMode: AuthMode, signupMethod: SignupMethod) => {
  const baseSchema = {
    email: yup
      .string()
      .when([], {
        is: () => signupMethod === "email",
        then: (schema) => schema
          .required("Email address is required")
          .email("Please enter a valid email address"),
        otherwise: (schema) => schema.optional()
      }),
    phone: yup
      .string()
      .when([], {
        is: () => signupMethod === "phone",
        then: (schema) => schema
          .required("Phone number is required")
          .test("phone-format", "Enter in international format, e.g. +44 7700900123", (value) => {
            if (!value) return false;
            const digitsOnly = value.replace(/\D/g, "");
            return value.startsWith("+") && digitsOnly.length >= 8 && digitsOnly.length <= 15;
          }),
        otherwise: (schema) => schema.optional()
      }),
  };

  if (authMode === "signup") {
    if (signupMethod === "email") {
      return yup.object({
        ...baseSchema,
        firstName: yup
          .string()
          .required("First name is required")
          .min(2, "First name must be at least 2 characters")
          .matches(/^[A-Za-z][A-Za-z\s\-']+$/, "First name must contain only letters, spaces, hyphens, and apostrophes"),
        lastName: yup
          .string()
          .required("Last name is required")
          .min(2, "Last name must be at least 2 characters")
          .matches(/^[A-Za-z][A-Za-z\s\-']+$/, "Last name must contain only letters, spaces, hyphens, and apostrophes"),
        password: yup
          .string()
          .required("Password is required")
          .min(8, "Password must be at least 8 characters")
          .matches(
            /^(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*])/,
            "Password must contain at least one uppercase letter, one number, and one special character"
          ),
        confirmPassword: yup
          .string()
          .required("Please confirm your password")
          .oneOf([yup.ref("password")], "Passwords must match"),
      });
    } else if (signupMethod === "phone") {
      return yup.object({
        ...baseSchema,
        firstName: yup
          .string()
          .required("First name is required")
          .min(2, "First name must be at least 2 characters")
          .matches(/^[A-Za-z][A-Za-z\s\-']+$/, "First name must contain only letters, spaces, hyphens, and apostrophes"),
        lastName: yup
          .string()
          .required("Last name is required")
          .min(2, "Last name must be at least 2 characters")
          .matches(/^[A-Za-z][A-Za-z\s\-']+$/, "Last name must contain only letters, spaces, hyphens, and apostrophes"),
      });
    }
  } else if (authMode === "signin") {
    if (signupMethod === "email") {
      return yup.object({
        ...baseSchema,
        password: yup
          .string()
          .required("Password is required"),
      });
    }
  }

  return yup.object(baseSchema);
};


function Step0Login(props: any): JSX.Element {
  const { user, loading: authLoading, signInWithGoogle, signInWithEmail, signOut } = useAuth();
  const navigate = useNavigate();
  const apiBase = (import.meta as any).env?.VITE_API_BASE_URL || "https://myndq-profile-backend.vercel.app";

  const [signupMethod, setSignupMethodState] = useState<SignupMethod>(null);
  const [authMode, setAuthMode] = useState<AuthMode>("signup");
  const [formData, setFormData] = useState<FormData>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showForgotPassword, setShowForgotPassword] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState<boolean>(false);
  const [otpSent, setOtpSent] = useState<boolean>(false);
  const [otpCode, setOtpCode] = useState<string>("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState<number>(0);
  const [emailOtpSent, setEmailOtpSent] = useState<boolean>(false);
  const [emailOtpCode, setEmailOtpCode] = useState<string>("");
  const [emailOtpError, setEmailOtpError] = useState<string | null>(null);
  const [emailResendCooldown, setEmailResendCooldown] = useState<number>(0);
  const [forgotPasswordSent, setForgotPasswordSent] = useState<boolean>(false);
  const [resetPasswordMode, setResetPasswordMode] = useState<boolean>(false);
  const [resetTokens, setResetTokens] = useState<{ access_token: string, refresh_token: string } | null>(null);
  const [newPassword, setNewPassword] = useState<string>("");
  const [confirmNewPassword, setConfirmNewPassword] = useState<string>("");
  const [currentPassword, setCurrentPassword] = useState<string>("");
  const [changePasswordMode, setChangePasswordMode] = useState<boolean>(false);
  const location = useLocation();

  const resetFormData = (): void => {
    setFormData({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
    });
    setFieldErrors({});
    setHasAttemptedSubmit(false);
    setError(null);
    setSuccess(null);
    setOtpSent(false);
    setOtpCode("");
    setOtpError(null);
    setResendCooldown(0);
    setEmailOtpSent(false);
    setEmailOtpCode("");
    setEmailOtpError(null);
    setEmailResendCooldown(0);
    setForgotPasswordSent(false);
    setResetPasswordMode(false);
    setResetTokens(null);
    setNewPassword("");
    setConfirmNewPassword("");
    setCurrentPassword("");
    setChangePasswordMode(false);
  };

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const intervalId = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(intervalId);
  }, [resendCooldown]);

  useEffect(() => {
    if (emailResendCooldown <= 0) return;
    const intervalId = setInterval(() => {
      setEmailResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(intervalId);
  }, [emailResendCooldown]);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    let accessToken = urlParams.get('access_token');
    let refreshToken = urlParams.get('refresh_token');

    if (!accessToken || !refreshToken) {
      const hash = window.location.hash;
      if (hash) {
        const hashParams = new URLSearchParams(hash.substring(1));
        accessToken = accessToken || hashParams.get('access_token');
        refreshToken = refreshToken || hashParams.get('refresh_token');
      }
    }

    if (accessToken) {
      setResetTokens({
        access_token: accessToken,
        refresh_token: refreshToken || ''
      });
      setResetPasswordMode(true);
      setAuthMode("signin");
      setSignupMethodState("email");
    } else {
      console.log('No access token found');
    }
  }, []);

  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const methodParam = urlParams.get('method');
    const modeParam = urlParams.get('mode');
    const methodFromState = location.state?.method ?? null;
    const modeFromState = location.state?.mode ?? null;

    const nextMethod = (methodFromState || methodParam) as SignupMethod | null;
    const nextMode = (modeFromState || modeParam) as AuthMode | null;

    if (nextMethod === 'email' || nextMethod === 'phone') setSignupMethodState(nextMethod);
    if (nextMode === 'signup' || nextMode === 'signin') setAuthMode(nextMode);
    if (location.state) {
      navigate(location.pathname + location.search, {
        replace: true,
        state: null,
      });
    }
  }, [location.search, location.state]);

  const formatInternationalPhone = (input: string): string => {
    if (!input) return "+";
    let cleaned = input.replace(/[^+\d]/g, "");
    if (!cleaned.startsWith("+")) cleaned = "+" + cleaned.replace(/\+/g, "");
    else cleaned = "+" + cleaned.slice(1).replace(/\+/g, "");
    const digits = cleaned.slice(1).replace(/\D/g, "").slice(0, 15);
    return "+" + digits;
  };

  const validateField = async (field: keyof FormData, value: string): Promise<void> => {
    if (!signupMethod || !authMode) return;

    try {
      const schema = createValidationSchema(authMode, signupMethod);
      const dataToValidate = { ...formData, [field]: value };

      await schema.validateAt(field, dataToValidate);

      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    } catch (err: any) {
      if (err.path === field) {
        setFieldErrors((prev) => ({ ...prev, [field]: err.message }));
      }
    }
  };

  const handleInputChange = async (field: keyof FormData, value: string): Promise<void> => {
    const newValue = field === 'phone' ? formatInternationalPhone(value) : value;
    const newFormData = { ...formData, [field]: newValue };
    setFormData(newFormData);

    if (error) setError(null);

    await validateField(field, newValue);
  };


  const validateForm = async (): Promise<boolean> => {
    if (!signupMethod || !authMode) return false;

    try {
      const schema = createValidationSchema(authMode, signupMethod);
      await schema.validate(formData, { abortEarly: false });

      setFieldErrors({});
      return true;
    } catch (err: any) {
      if (err.inner) {
        const errors: FieldErrors = {};
        err.inner.forEach((error: any) => {
          if (error.path) {
            errors[error.path as keyof FieldErrors] = error.message;
          }
        });
        setFieldErrors(errors);
      }
      return false;
    }
  };

  const handleOtpVerification = async (): Promise<void> => {
    const digitsOnly = otpCode.replace(/\D/g, "");
    if (digitsOnly.length !== 6) {
      setOtpError("Enter 6-digit OTP");
      return;
    }

    setLoading(true);
    setOtpError(null);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/api/auth/phone/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_name: formData.firstName,
          last_name: formData.lastName,
          phone: formData.phone,
          code: digitsOnly,
        }),
        credentials: "include",
      });

      if (!res.ok) {
        const errorMessage = await handleApiError(res, "OTP verification failed");
        throw new Error(errorMessage);
      }

      setSuccess("Verification successful. Redirecting...");
      toast.success("Phone verification successful!");
      props.onNext();
      // if (typeof (window as any) !== 'undefined') {
      //   window.location.href = "/dashboard";
      // } else if (typeof props.onNext === 'function') {
      //   props.onNext();
      // }
    } catch (e: any) {
      setOtpError(e?.message || "Failed to verify OTP");
      toast.error(e?.message || "Failed to verify OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleEmailOtpVerification = async (): Promise<void> => {
    const digitsOnly = emailOtpCode.replace(/\D/g, "");
    if (digitsOnly.length !== 6) {
      setEmailOtpError("Enter 6-digit OTP");
      return;
    }
    if (!formData.firstName.trim() || !formData.lastName.trim()) {
      setEmailOtpError("Enter your first and last name");
      return;
    }
    if (!formData.password || formData.password.length < 6) {
      setEmailOtpError("Password must be at least 6 characters");
      return;
    }

    setLoading(true);
    setEmailOtpError(null);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/api/auth/email/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.email,
          otp: digitsOnly,
          first_name: formData.firstName,
          last_name: formData.lastName,
          password: formData.password,
        }),
        credentials: "include",
      });

      if (!res.ok) {
        const errorMessage = await handleApiError(res, "Email verification failed");
        throw new Error(errorMessage);
      }

      setSuccess("Email verified. Account created.");
      toast.success("Email verified successfully! Account created.");
      if (typeof props.onNext === 'function') props.onNext();
    } catch (e: any) {
      setEmailOtpError(e?.message || "Failed to verify email OTP");
      toast.error(e?.message || "Failed to verify email OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleResendEmailOtp = async (): Promise<void> => {
    try {
      setLoading(true);
      setEmailOtpError(null);
      setSuccess(null);

      const res = await fetch(`${apiBase}/api/auth/email/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.email }),
        credentials: "include",
      });

      if (!res.ok) {
        const errorMessage = await handleApiError(res, "Failed to resend email OTP");
        throw new Error(errorMessage);
      }

      setSuccess("OTP resent to your email. Please check your inbox.");
      toast.success("OTP resent to your email. Please check your inbox.");
      setEmailOtpCode("");
      setEmailResendCooldown(60);
    } catch (e: any) {
      setEmailOtpError(e?.message || "Failed to resend email OTP");
      toast.error(e?.message || "Failed to resend email OTP");
    } finally {
      setLoading(false);
    }
  };

  // OAuth handlers
  const handleGoogleAuth = async (): Promise<void> => {
    setError(null);
    setSuccess(null);
    await signInWithGoogle();
  };

  const handleAppleAuth = async (): Promise<void> => {
    props.onNext();

  };

  const handleForgotPassword = async (): Promise<void> => {
    if (!formData.email) {
      setError("Please enter your email address first");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`${apiBase}/api/auth/email/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.email }),
        credentials: "include",
      });

      if (!res.ok) {
        const errorMessage = await handleApiError(res, "Failed to send password reset email");
        throw new Error(errorMessage);
      }

      setSuccess("Password reset link sent to your email!");
      setForgotPasswordSent(true);
      setShowForgotPassword(false);
      toast.success("Password reset link sent to your email!");
    } catch (err: any) {
      setError(err?.message || "Failed to send reset email. Please try again.");
      toast.error(err?.message || "Failed to send reset email. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (): Promise<void> => {
    if (!resetTokens || !resetTokens.access_token) {
      setError("Reset tokens not found. Please request a new password reset.");
      return;
    }

    if (!newPassword || newPassword.length < 8) {
      setError("Password must be at least 8 characters long");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const requestBody: any = {
        access_token: resetTokens.access_token,
        password: newPassword,
      };

      // Only include refresh_token if it exists
      if (resetTokens.refresh_token) {
        requestBody.refresh_token = resetTokens.refresh_token;
      }

      const res = await fetch(`${apiBase}/api/auth/email/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
        credentials: "include",
      });

      if (!res.ok) {
        const errorMessage = await handleApiError(res, "Failed to reset password");
        throw new Error(errorMessage);
      }

      setSuccess("Password reset successfully! You can now sign in with your new password.");
      setResetPasswordMode(false);
      setResetTokens(null);
      setNewPassword("");
      setConfirmNewPassword("");
      toast.success("Password reset successfully!");
    } catch (err: any) {
      setError(err?.message || "Failed to reset password. Please try again.");
      toast.error(err?.message || "Failed to reset password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (): Promise<void> => {
    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setError("All fields are required");
      return;
    }

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters long");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setError("New passwords do not match");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`${apiBase}/api/auth/email/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: currentPassword,
          newPassword: newPassword,
        }),
        credentials: "include",
      });

      if (!res.ok) {
        const errorMessage = await handleApiError(res, "Failed to change password");
        throw new Error(errorMessage);
      }

      setSuccess("Password changed successfully!");
      setChangePasswordMode(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      toast.success("Password changed successfully!");
    } catch (err: any) {
      setError(err?.message || "Failed to change password. Please try again.");
      toast.error(err?.message || "Failed to change password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();

    setHasAttemptedSubmit(true);

    const hasValidationErrors = !(await validateForm());

    if (hasValidationErrors) {
      return;
    }

    // Email sign-in: use the new email login API
    if (signupMethod === "email" && authMode === "signin") {
      try {
        setLoading(true);
        setError(null);
        setSuccess(null);

        await signInWithEmail(formData.email, formData.password);
        setSuccess("Login successful. Redirecting...");
        toast.success("Login successful!");
        props.onNext();
      } catch (err: any) {
        setError(err?.message || "Login failed");
        toast.error(err?.message || "Login failed");
      } finally {
        setLoading(false);
      }
      return;
    }

    if (signupMethod === "phone") {
      try {
        setLoading(true);
        setError(null);
        setSuccess(null);

        const res = await fetch(`${apiBase}/api/auth/phone/sent-otp`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            first_name: formData.firstName,
            last_name: formData.lastName,
            phone: formData.phone,
          }),
          credentials: "include",
        });

        if (!res.ok) {
          const errorMessage = await handleApiError(res, "Failed to start phone verification");
          throw new Error(errorMessage);
        }

        setOtpSent(true);
        setSuccess("SMS verification sent. Enter the OTP sent to your phone.");
        toast.success("SMS verification sent. Please check your phone.");
        setResendCooldown(60);
      } catch (err: any) {
        setError(err?.message || "Failed to send SMS verification");
        toast.error(err?.message || "Failed to send SMS verification");
      } finally {
        setLoading(false);
      }
      return;
    }

    // Email signup: send OTP to email
    if (signupMethod === "email" && authMode === "signup") {
      try {
        setLoading(true);
        setError(null);
        setSuccess(null);

        const res = await fetch(`${apiBase}/api/auth/email/send-otp`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: formData.email }),
          credentials: "include",
        });

        if (!res.ok) {
          const errorMessage = await handleApiError(res, "Failed to send email OTP");
          throw new Error(errorMessage);
        }

        setSuccess("OTP sent to your email. Please check your inbox.");
        toast.success("OTP sent to your email. Please check your inbox.");
        setEmailOtpSent(true);
        setEmailResendCooldown(60);
      } catch (err: any) {
        setError(err?.message || "Failed to send email OTP");
        toast.error(err?.message || "Failed to send email OTP");
      } finally {
        setLoading(false);
      }
      return;
    }
  };

  const handleSignOut = async (): Promise<void> => {
    await signOut();
    navigate("/");
  };

  if (authLoading) {
    return (
      <div className="max-w-md mx-auto text-center mt-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#FF7900] mx-auto mb-4"></div>
        <p className="text-gray-600">Loading...</p>
      </div>
    );
  }

  // ==== Logged In State ====
  if (user) {
    return (
      <div className="max-w-md mx-auto text-center mt-20">
        <h2 className="text-xl font-semibold mb-2">Welcome, {user.full_name || user.email}</h2>

        {/* Change Password Section */}
        {!changePasswordMode ? (
          <button
            className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg mr-2"
            onClick={() => setChangePasswordMode(true)}
          >
            Change Password
          </button>
        ) : (
          <div className="mt-4 p-4 border rounded-lg text-left">
            <h3 className="text-lg font-semibold mb-3">Change Password</h3>

            <div className="mb-3">
              <input
                type="password"
                placeholder="Current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>

            <div className="mb-3">
              <input
                type="password"
                placeholder="New password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>

            <div className="mb-3">
              <input
                type="password"
                placeholder="Confirm new password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>

            <div className="flex space-x-2">
              <button
                onClick={handleChangePassword}
                disabled={loading}
                className="px-4 py-2 bg-green-500 text-white rounded-lg disabled:opacity-50"
              >
                {loading ? "Changing..." : "Change Password"}
              </button>
              <button
                onClick={() => {
                  setChangePasswordMode(false);
                  setCurrentPassword("");
                  setNewPassword("");
                  setConfirmNewPassword("");
                  setError(null);
                }}
                className="px-4 py-2 bg-gray-500 text-white rounded-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <button
          className="mt-4 px-4 py-2 bg-red-500 text-white rounded-lg"
          onClick={handleSignOut}
        >
          Sign Out
        </button>
      </div>
    );
  }

  // ==== Reset Password Mode ====
  if (resetPasswordMode) {
    return (
      <>
        {success && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
            {success}
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Reset Password Form - shown when user comes from reset link */}
        <div className="max-w-md mx-auto">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-[#FF7900] to-[#07A3D1] rounded-full mx-auto mb-4 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-key w-8 h-8 text-white">
                <circle cx="7.5" cy="15.5" r="5.5"></circle>
                <path d="m21 2-9.6 9.6"></path>
                <path d="m15.5 7.5 3 3L12 17l-3-3"></path>
              </svg>
            </div>
            <h3 className="text-xl font-semibold mb-2">Reset Your Password</h3>
            <p className="text-gray-600 text-sm">
              Enter your new password below
            </p>
          </div>

          <form onSubmit={(e) => { e.preventDefault(); handleResetPassword(); }} className="mb-6">
            <div className="mb-3">
              <input
                type="password"
                placeholder="New password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                required
              />
            </div>

            <div className="mb-3">
              <input
                type="password"
                placeholder="Confirm new password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-lg text-white font-medium disabled:opacity-50 flex items-center justify-center bg-gradient-to-r from-orange-400 to-cyan-500"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Resetting...
                </>
              ) : (
                "Reset Password"
              )}
            </button>
          </form>

          <div className="text-center">
            <button
              onClick={() => {
                setResetPasswordMode(false);
                setResetTokens(null);
                setNewPassword("");
                setConfirmNewPassword("");
                setError(null);
              }}
              className="text-sm text-gray-600 hover:text-gray-800 underline"
            >
              ← Back to Sign In
            </button>
          </div>
        </div>
      </>
    );
  }

  // ==== Signup/Signin Forms ====
  return (
    <>
      {/* {hasAttemptedSubmit && Object.values(fieldErrors).filter(i => i !== undefined).length > 0 && (
        <div className="mb-4 p-3 bg-red-50 rounded-lg text-red-600 text-sm space-y-1">
          {Object.entries(fieldErrors)
            .filter(([_, error]) => error !== undefined)
            .map(([field, error], index) => {
              if (index === 0)
                return <div key={field}>{error}</div>
            })}
        </div>
      )} */}

      {success && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
          {success}
        </div>
      )}

      <div>
        {!signupMethod && (
          <>
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-gradient-to-br from-[#FF7900] to-[#07A3D1] rounded-full mx-auto mb-4 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-shield w-8 h-8 text-white">
                  <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path>
                </svg>
              </div>

              <h3 className="text-xl font-semibold mb-2">Welcome to myndQ Profile</h3>
              <p className="text-gray-600 text-sm">
                Choose your preferred method to create your account and start building
                your professional profile
              </p>
            </div>

            <div className="mb-6 space-y-3">
              <button
                onClick={handleGoogleAuth}
                disabled={loading}
                className="w-full flex items-center justify-center px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2"></div>
                ) : (
                  <FaGoogle className="mr-2" />
                )}
                Continue with Google
              </button>
              <button
                onClick={handleAppleAuth}
                disabled={loading}
                className="w-full flex items-center bg-black text-white justify-center px-4 py-3 rounded-lg transition-colors disabled:opacity-50"
                style={{ backgroundColor: 'black' }}
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                ) : (
                  <FaApple className="mr-2" />
                )}
                Continue with Apple
              </button>
            </div>

            <div className="text-center mb-6">
              <span className="text-gray-500 text-sm">or choose an alternative method</span>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-6">
              <button
                onClick={() => {
                  setSignupMethodState("email");
                  resetFormData();
                }}
                className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:border-orange-400 hover:bg-orange-50 transition-colors"
              >
                <span style={{ color: "oranage" }}><Mail className="w-6 h-6 mb-2 text-orange-500" /></span>
                <span className="text-sm font-medium">Email</span>
              </button>
              <button
                onClick={() => {
                  setSignupMethodState("phone");
                  resetFormData();
                }}
                className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:border-cyan-400 hover:bg-cyan-50 transition-colors"
              >
                <Phone className="w-6 h-6 mb-2 text-cyan-500" />
                <span className="text-sm font-medium">Phone</span>
              </button>
            </div>
          </>
        )}

        {/* Email/Phone Form */}
        {signupMethod && (
          <form onSubmit={handleSubmit} className="mb-6">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-gradient-to-br from-[#FF7900] to-[#07A3D1] rounded-full mx-auto mb-4 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-shield w-8 h-8 text-white">
                  <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path>
                </svg>
              </div>

              <h3 className="text-xl font-semibold mb-2">Welcome to myndQ Profile</h3>
              <p className="text-gray-600 text-sm">
                Choose your preferred method to create your account and start building
                your professional profile
              </p>
            </div>

            <div className="flex justify-between items-center mb-4">
              <h4 className="font-semibold">
                {signupMethod === "email" ? "Email" : "Phone"}{" "}
                {authMode === "signup" ? "Sign Up" : "Sign In"}
              </h4>
              <button
                type="button"
                className="text-sm text-gray-500 hover:text-gray-700"
                onClick={() => {
                  setSignupMethodState(null);
                  setAuthMode("signup");
                  resetFormData();
                }}
              >
                ← Back
              </button>
            </div>

            {/* Tabs */}
            <div className="flex mb-4 border rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("signup");
                  resetFormData(); // Clear form when switching to signup
                }}
                className={`w-1/2 px-4 py-2 font-medium ${authMode === "signup" ? "bg-gray-100" : "text-gray-500"
                  }`}
              >
                Sign Up
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("signin");
                  resetFormData(); // Clear form when switching to signin
                }}
                className={`w-1/2 px-4 py-2 font-medium ${authMode === "signin" ? "bg-gray-100" : "text-gray-500"
                  }`}
              >
                Sign In
              </button>
            </div>

            {/* Inputs */}
            {authMode === "signup" && signupMethod === "phone" && (
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <input
                    type="text"
                    placeholder="Enter first name"
                    value={formData.firstName}
                    onChange={async (e) => await handleInputChange("firstName", e.target.value)}
                    className={`w-full px-3 py-2 border rounded-lg ${fieldErrors.firstName ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {fieldErrors.firstName && (
                    <p className="text-red-500 text-xs mt-1">{fieldErrors.firstName}</p>
                  )}
                </div>
                <div>
                  <input
                    type="text"
                    placeholder="Enter last name"
                    value={formData.lastName}
                    onChange={async (e) => await handleInputChange("lastName", e.target.value)}
                    className={`w-full px-3 py-2 border rounded-lg ${fieldErrors.lastName ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {fieldErrors.lastName && (
                    <p className="text-red-500 text-xs mt-1">{fieldErrors.lastName}</p>
                  )}
                </div>
              </div>
            )}

            {signupMethod === "email" && (
              <>
                <div className="mb-3">
                  <input
                    type="email"
                    placeholder="Enter your email"
                    value={formData.email}
                    onChange={async (e) => await handleInputChange("email", e.target.value)}
                    className={`w-full px-3 py-2 border rounded-lg ${fieldErrors.email ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {fieldErrors.email && (
                    <p className="text-red-500 text-xs mt-1">{fieldErrors.email}</p>
                  )}
                </div>
                {/* For email signup with OTP, show OTP + name + password after OTP is sent */}
                {authMode === "signup" && (
                  <>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div>
                        <input
                          type="text"
                          placeholder="Enter first name"
                          value={formData.firstName}
                          onChange={async (e) => await handleInputChange("firstName", e.target.value)}
                          className={`w-full px-3 py-2 border rounded-lg ${fieldErrors.firstName ? 'border-red-500' : 'border-gray-300'}`}
                        />
                        {fieldErrors.firstName && (
                          <p className="text-red-500 text-xs mt-1">{fieldErrors.firstName}</p>
                        )}
                      </div>
                      <div>
                        <input
                          type="text"
                          placeholder="Enter last name"
                          value={formData.lastName}
                          onChange={async (e) => await handleInputChange("lastName", e.target.value)}
                          className={`w-full px-3 py-2 border rounded-lg ${fieldErrors.lastName ? 'border-red-500' : 'border-gray-300'}`}
                        />
                        {fieldErrors.lastName && (
                          <p className="text-red-500 text-xs mt-1">{fieldErrors.lastName}</p>
                        )}
                      </div>
                    </div>
                    <div className="mb-3">
                      <input
                        type="password"
                        placeholder="Create a password"
                        value={formData.password}
                        onChange={async (e) => await handleInputChange("password", e.target.value)}
                        className={`w-full px-3 py-2 border rounded-lg ${fieldErrors.password ? 'border-red-500' : 'border-gray-300'}`}
                      />
                      {fieldErrors.password && (
                        <p className="text-red-500 text-xs mt-1">{fieldErrors.password}</p>
                      )}
                    </div>
                    <div className="mb-3">
                      <input
                        type="password"
                        placeholder="Confirm your password"
                        value={formData.confirmPassword}
                        onChange={async (e) => await handleInputChange("confirmPassword", e.target.value)}
                        className={`w-full px-3 py-2 border rounded-lg ${fieldErrors.confirmPassword ? 'border-red-500' : 'border-gray-300'}`}
                      />
                      {fieldErrors.confirmPassword && (
                        <p className="text-red-500 text-xs mt-1">{fieldErrors.confirmPassword}</p>
                      )}
                    </div>

                  </>
                )}
                {emailOtpSent && (
                  <>
                    <div className="mb-3">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Enter OTP Code</label>
                      <div className="flex space-x-2">
                        <input
                          type="text"
                          placeholder="Enter 6-digit OTP"
                          value={emailOtpCode}
                          onChange={(e) => {
                            const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 6);
                            setEmailOtpCode(digitsOnly);
                            if (emailOtpError) setEmailOtpError(null);
                          }}
                          className={`flex-1 px-3 py-2 border rounded-lg ${emailOtpError ? 'border-red-500' : 'border-gray-300'}`}
                          maxLength={6}
                        />
                      </div>
                      {emailOtpError && (
                        <p className="text-red-500 text-xs mt-1">{emailOtpError}</p>
                      )}
                    </div>
                    <div className="mb-3 flex justify-between items-center">
                      <div className="text-xs text-gray-600">
                        Didn't receive the code? Check your email.
                      </div>
                      <button
                        type="button"
                        onClick={handleResendEmailOtp}
                        disabled={loading || emailResendCooldown > 0}
                        className={`text-xs underline ${loading || emailResendCooldown > 0 ? 'text-gray-400 cursor-not-allowed' : 'text-blue-600 hover:text-blue-800'}`}
                      >
                        {emailResendCooldown > 0 ? `Resend in ${emailResendCooldown}s` : 'Resend OTP'}
                      </button>
                    </div>
                    <div className="mb-3 flex justify-end">
                      <button
                        type="button"
                        onClick={handleEmailOtpVerification}
                        disabled={loading}
                        className="px-4 py-2 bg-gradient-to-r from-orange-400 to-cyan-500 text-white rounded-lg disabled:opacity-50"
                      >
                        {loading ? "Verifying..." : "Verify & Create Account"}
                      </button>
                    </div>
                  </>
                )}
                {error && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                    {error}
                  </div>
                )}
                {authMode === "signin" && (
                  <div className="mb-3">
                    <input
                      type="password"
                      placeholder="Enter your password"
                      value={formData.password}
                      onChange={async (e) => await handleInputChange("password", e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg ${fieldErrors.password ? 'border-red-500' : 'border-gray-300'
                        }`}
                    />
                    {fieldErrors.password && (
                      <p className="text-red-500 text-xs mt-1">{fieldErrors.password}</p>
                    )}
                  </div>
                )}
              </>
            )}

            {signupMethod === "phone" && (
              <div className="mb-3">
                <input
                  type="tel"
                  placeholder="+44 7700 900123"
                  value={formData.phone}
                  onChange={async (e) => await handleInputChange("phone", e.target.value)}
                  onFocus={() => {
                    if (!formData.phone || !formData.phone.startsWith("+")) {
                      handleInputChange("phone", formData.phone || "+");
                    }
                  }}
                  className={`w-full px-3 py-2 border rounded-lg ${fieldErrors.phone ? 'border-red-500' : 'border-gray-300'
                    }`}
                />
                {fieldErrors.phone && (
                  <p className="text-red-500 text-xs mt-1">{fieldErrors.phone}</p>
                )}
              </div>
            )}
            {/* OTP Input - Only show after OTP is sent */}
            {signupMethod === "phone" && otpSent && (
              <div className="mb-3">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Enter OTP Code
                </label>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    placeholder="Enter 6-digit OTP"
                    value={otpCode}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 6);
                      setOtpCode(digitsOnly);
                      if (otpError) setOtpError(null);
                    }}
                    className={`flex-1 px-3 py-2 border rounded-lg ${otpError ? 'border-red-500' : 'border-gray-300'
                      }`}
                    maxLength={6}
                  />
                  <button
                    type="button"
                    onClick={handleOtpVerification}
                    disabled={loading || otpCode.replace(/\D/g, "").length !== 6}
                    className="px-4 py-2 bg-gradient-to-r from-orange-400 to-cyan-500 text-white rounded-lg disabled:opacity-50"
                  >
                    {loading ? "Verifying..." : "Verify"}
                  </button>
                </div>
                {otpError && (
                  <p className="text-red-500 text-xs mt-1">{otpError}</p>
                )}
                <div className="flex justify-between items-center mt-2">
                  <p className="text-gray-600 text-xs">
                    Didn't receive the code? Check your phone.
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        setLoading(true);
                        setOtpError(null);
                        setSuccess(null);
                        const res = await fetch(`${apiBase}/api/auth/phone/sent-otp`, {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            first_name: formData.firstName,
                            last_name: formData.lastName,
                            phone: formData.phone,
                          }),
                          credentials: "include",
                        });
                        if (!res.ok) {
                          const errorMessage = await handleApiError(res, "Failed to resend OTP");
                          throw new Error(errorMessage);
                        }
                        setSuccess("OTP resent. Please check your phone.");
                        setOtpCode("");
                        setResendCooldown(60);
                      } catch (e: any) {
                        setOtpError(e?.message || "Failed to resend OTP");
                      } finally {
                        setLoading(false);
                      }
                    }}
                    disabled={loading || resendCooldown > 0}
                    className={`text-xs underline ${loading || resendCooldown > 0 ? 'text-gray-400 cursor-not-allowed' : 'text-blue-600 hover:text-blue-800'}`}
                  >
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                  </button>
                </div>
              </div>
            )}

            {/* Hide submit button when OTP is being verified */}
            {!(signupMethod === "phone" && otpSent) && !(signupMethod === "email" && emailOtpSent && authMode === "signup") && (
              <button
                type="submit"
                className={`w-full py-3 rounded-lg text-white font-medium disabled:opacity-50 flex items-center justify-center ${hasAttemptedSubmit && Object.keys(fieldErrors).length > 0
                  ? 'bg-gradient-to-r from-orange-400 to-cyan-500'
                  : 'bg-gradient-to-r from-orange-400 to-cyan-500'
                  }`}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Processing...
                  </>
                ) : (
                  authMode === "signup"
                    ? signupMethod === "email"
                      ? "Create Account"
                      : "Send SMS Verification"
                    : signupMethod === "email"
                      ? "Sign In with Email"
                      : "Sign In with Phone"
                )}
              </button>
            )}

            {/* Forgot Password Link */}
            {authMode === "signin" && signupMethod === "email" && (
              <div className="text-center mt-4">
                <button
                  type="button"
                  onClick={() => setShowForgotPassword(true)}
                  className="text-sm text-gray-600 hover:text-gray-800 underline"
                >
                  Forgot your password?
                </button>
              </div>
            )}
          </form>
        )}

        {/* Forgot Password Modal */}
        {showForgotPassword && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Reset Password</h3>
                <button
                  onClick={() => setShowForgotPassword(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>

              <p className="text-gray-600 mb-4">
                Enter your email address and we'll send you a link to reset your password.
              </p>

              <div className="mb-4">
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={formData.email}
                  onChange={async (e) => await handleInputChange("email", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  required
                />
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => setShowForgotPassword(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleForgotPassword}
                  disabled={loading || !formData.email}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-orange-400 to-cyan-500 text-white rounded-lg disabled:opacity-50"
                >
                  {loading ? "Sending..." : "Send Reset Link"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export { Step0Login };