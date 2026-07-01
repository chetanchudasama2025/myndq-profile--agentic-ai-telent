import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { OTPVerification } from '../OTPVerification';
import React, { useCallback, useState, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { StandaloneSearchBox, useJsApiLoader } from '@react-google-maps/api';
import { handleApiError, handleApiErrorWithToast, withErrorHandling } from '../../utils/errorHandler';
import { capitalizeFirst } from '../../utils/string';

interface Step1Props {
  data: any;
  updateData: (data: any) => void;
  onNext: () => void;
  onSter: (id: number) => void;
  returnToProfile: boolean
}

export function Step1Identity({ data, updateData, onNext, onSter, returnToProfile }: Step1Props) {
  const [showloginPage, setShowLoginPage] = useState(false)
  const { signOut, user } = useAuth();
  const navigate = useNavigate();
  const apiBase = (import.meta as any).env?.VITE_API_BASE_URL || "https://myndq-profile-backend.vercel.app";
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [originalEmail, setOriginalEmail] = useState<string>('');
  const [originalPhone, setOriginalPhone] = useState<string>('');
  const searchBoxRef = useRef<any>(null);

  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: (import.meta as any).env?.VITE_GOOGLEMAPS_API_KEY || 'AIzaSyDZvklUe9yhtZqSfTCLPoPzqd0p85zL4Sg',
    libraries: ['places'],
  })

  const submitIdentity = async (): Promise<void> => {
    setSaving(true);
    setSaveError(null);
    try {
      const existingAdditional = Array.isArray(data.additionalEmails)
        ? data.additionalEmails.map((item: any) => ({ email: item?.email || '', verified: !!item?.verified }))
        : [];

      const primaryEmail = originalEmail || data.email || '';
      const isNewVerifiedEmail = data.email && data.email !== primaryEmail && data.emailVerified;

      const maybeAdded = isNewVerifiedEmail
        ? [...existingAdditional, { email: data.email, verified: true }]
        : existingAdditional;

      // will merge emails later after fetching server-side values

      const existingAdditionalPhones = Array.isArray(data.additionalPhones)
        ? data.additionalPhones.map((item: any) => ({ phone: item?.phone || '', verified: !!item?.verified }))
        : [];
      
      // For first-time account creation, add cell phone to additional phones instead of primary
      const isFirstTimeAccount = !originalPhone && data.cellNumber;
      const primaryPhone = originalPhone || '';
      const isNewVerifiedPhone = data.cellNumber && data.cellNumber !== primaryPhone && data.phoneVerified;
      
      // If this is a first-time account with a cell phone, add it to additional phones
      const withFirstTimePhone = isFirstTimeAccount && data.cellNumber
        ? [...existingAdditionalPhones, { phone: data.cellNumber, verified: data.phoneVerified || false }]
        : existingAdditionalPhones;
      
      // Ensure old primary phone is retained in additional list
      const withOldPrimary = originalPhone
        ? [...withFirstTimePhone, { phone: originalPhone, verified: true }]
        : withFirstTimePhone;
      
      const maybeAddedPhones = isNewVerifiedPhone
        ? [...withOldPrimary, { phone: data.cellNumber, verified: true }]
        : withOldPrimary;

      // Fetch current server-side additional phones/emails to merge, preventing overwrite
      let serverAdditionalEmails: { email: string; verified: boolean }[] = [];
      let serverAdditionalPhones: { phone: string; verified: boolean }[] = [];
      try {
        const currentRes = await fetch(`${apiBase}/api/profile`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        });
        if (currentRes.ok) {
          const current = await currentRes.json();
          if (Array.isArray(current?.additional_emails)) {
            serverAdditionalEmails = current.additional_emails.map((e: any) => ({ email: e?.email || '', verified: !!e?.verified }));
          }
          if (Array.isArray(current?.additional_phones)) {
            serverAdditionalPhones = current.additional_phones.map((p: any) => ({ phone: p?.phone || '', verified: !!p?.verified }));
          }
        }
      } catch (_) {
        // non-blocking: proceed without server merge if fetch fails
      }

      // Merge and deduplicate emails
      const emailMergeSource = [...serverAdditionalEmails, ...maybeAdded];
      const emailDedupMap = new Map<string, { email: string; verified: boolean }>();
      for (const item of emailMergeSource) {
        const key = (item.email || '').trim().toLowerCase();
        if (!key) continue;
        const prev = emailDedupMap.get(key);
        emailDedupMap.set(key, { email: item.email, verified: !!(item.verified || prev?.verified) });
      }
      const mergedAdditionalEmails = Array.from(emailDedupMap.values());

      // Merge and deduplicate phones
      const phoneMergeSource = [...serverAdditionalPhones, ...maybeAddedPhones];
      const phoneDedupMap = new Map<string, { phone: string; verified: boolean }>();
      for (const item of phoneMergeSource) {
        const key = (item.phone || '').trim();
        if (!key) continue;
        const prev = phoneDedupMap.get(key);
        phoneDedupMap.set(key, { phone: item.phone, verified: !!(item.verified || prev?.verified) });
      }
      const additionalPhones = Array.from(phoneDedupMap.values());
      
      // For first-time accounts, don't set a primary phone number
      const finalPrimaryPhone = isFirstTimeAccount ? '' : primaryPhone;
      
      const payload = {
        legal_first_name: data.legalFirstName || data.firstName || '',
        legal_middle_name: data.legalMiddleName || '',
        legal_last_name: data.legalLastName || '',
        preferred_name: data.preferredName || null,
        previous_names: data.previousNames || null,
        username: randomUsername,
        address: data.address || '',
        cell_number: finalPrimaryPhone,
        email: primaryEmail,
        email_verified: data.emailVerified || false,
        phone_verified: isFirstTimeAccount ? false : (data.phoneVerified || false),
        id_me_verified: data.idMeVerified || false,
        additional_emails: mergedAdditionalEmails,
        additional_phones: additionalPhones,
      };

      const common = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include' as const,
        body: JSON.stringify(payload),
      };

      let res = await fetch(`${apiBase}/api/profile`, common);
      if (!res.ok) {
        res = await fetch(`${apiBase}/api/profile/step/identity-verification`, {
          ...common,
          method: 'PUT',
        });
      }

      if (!res.ok) {
        const errorMessage = await handleApiError(res, 'Failed to save identity');
        throw new Error(errorMessage);
      }

      if (isNewVerifiedEmail) {
        updateData({
          ...data,
          email: primaryEmail,
          emailVerified: true,
          additionalEmails: mergedAdditionalEmails,
        });
      }

      if (isNewVerifiedPhone) {
        updateData({
          ...data,
          cellNumber: primaryPhone,
          phoneVerified: true,
          additionalPhones,
        });
      }

      // For first-time accounts, update data to reflect that phone is in additional phones
      if (isFirstTimeAccount) {
        updateData({
          ...data,
          cellNumber: '', // Clear primary phone for first-time accounts
          phoneVerified: false,
          additionalPhones,
        });
      }

      onNext();
      toast.success('Identity information saved successfully!');
    } catch (e: any) {
      setSaveError(e?.message || 'Failed to save');
      toast.error(e?.message || 'Failed to save identity information');
    } finally {
      setSaving(false);
    }
  };

  const handleIdMeSignup = () => {
    toast('ID.me verification feature coming soon!', {
      description: 'This feature will be available in a future update.',
      duration: 4000,
    });
  };

  const handleOTPVerify = async (code: string, type: 'email' | 'phone') => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    updateData({
      ...data,
      [`${type}Verified`]: true,
    });
    toast.success(`${type === 'email' ? 'Email' : 'Phone'} verification successful!`);
    return true;
  };

  const handleSendEmailOtp = async (email?: string) => {
    const emailToUse = email || data.email;
    if (!emailToUse) {
      toast.error('Please enter an email address first');
      return;
    }

    try {
      const res = await fetch(`${apiBase}/api/auth/email/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailToUse }),
        credentials: 'include',
      });

      if (!res.ok) {
        const errorMessage = await handleApiError(res, 'Failed to send email OTP');
        throw new Error(errorMessage);
      }
      toast.success('Email OTP sent successfully!');
    } catch (error) {
      console.error('Failed to send email OTP:', error);
      toast.error('Failed to send email OTP');
      throw error;
    }
  };

  const handleSendPhoneOtp = async () => {
    const phoneToUse = data.cellNumber;
    if (!phoneToUse) {
      toast.error('Please enter a phone number first');
      return;
    }

    try {
      const res = await fetch(`${apiBase}/api/auth/phone/sent-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phoneToUse }),
        credentials: 'include',
      });

      if (!res.ok) {
        const errorMessage = await handleApiError(res, 'Failed to send phone OTP');
        throw new Error(errorMessage);
      }
      toast.success('Phone OTP sent successfully!');
    } catch (error) {
      console.error('Failed to send phone OTP:', error);
      toast.error('Failed to send phone OTP');
      throw error;
    }
  };

  const handleSignOut = async (): Promise<void> => {
    await signOut();
    navigate("/");
    onSter(0)
    setShowLoginPage(false)
    toast.success('Signed out successfully!');
  };

  // Check if this is a first-time account (no original phone number)
  const isFirstTimeAccount = !originalPhone;
  
  const canProceed = data.legalFirstName && data.legalLastName &&
    data.address &&
    data.email &&
    (data.emailVerified || (originalEmail && data.email === originalEmail)) &&
    // For first-time accounts, we don't require phone verification since it goes to additional phones
    // For existing accounts, require phone verification or original phone match
    (isFirstTimeAccount || (data.cellNumber && (data.phoneVerified || (originalPhone && data.cellNumber === originalPhone))));

  const generateRandomString = useCallback((length: number = 12): string => {
    const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    let result = "";
    for (let i = 0; i < length; i++) {
      const randomIndex = Math.floor(Math.random() * chars.length);
      result += chars[randomIndex];
    }
    return result;
  }, []);
  const [randomUsername] = useState(() => generateRandomString());

  useEffect(() => {
    const fullName = user?.full_name;
    if (user?.email && !data.email) {
      updateData({
        ...data,
        email: user.email,
        emailVerified: true,
      });
      if (!originalEmail) setOriginalEmail(user.email);
    }
    if (user?.phone && !data.cellNumber) {
      updateData({
        ...data,
        cellNumber: user.phone,
        phoneVerified: true,
      });
      if (!originalPhone) setOriginalPhone(user.phone);
    }
    if (fullName && !data.legalFirstName) {
      updateData({
        ...data,
        legalFirstName: capitalizeFirst(fullName.split(' ')[0] || ''),
        legalLastName: capitalizeFirst(fullName.split(' ')[1] || ''),
      });
    }
  }, [user]);

  useEffect(() => {
    if (!originalEmail && data?.email) {
      setOriginalEmail(data.email);
    }
    if (!originalPhone && data?.cellNumber) {
      setOriginalPhone(data.cellNumber);
    }
  }, [data?.email, data?.cellNumber, originalEmail, originalPhone]);

  // Removed auto-send OTP on phone change per request

  const handleEmailChange = (newEmail: string) => {
    updateData({
      ...data,
      email: newEmail,
      emailVerified: newEmail === user?.email,
    });
  };

  const handlePhoneChange = (newPhone: string) => {
    updateData({
      ...data,
      cellNumber: newPhone,
      phoneVerified: newPhone === user?.phone,
    });
  };

  const handlePlacesChanged = () => {
    if (searchBoxRef.current) {
      const places = searchBoxRef.current.getPlaces();
      if (places && places.length > 0) {
        const place = places[0];
        const formattedAddress = place.formatted_address || '';
        updateData({ ...data, address: formattedAddress });
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-4 bg-gradient-to-r from-[#FF7900]/10 to-[#07A3D1]/10 border border-[#FF7900]/20 rounded-lg">
        <h3 className="text-foreground mb-2">Welcome to Your Professional Profile!</h3>
        <p className="text-muted-foreground text-sm">
          Let's start by verifying your identity and gathering your basic information.
          This helps us create a trusted, comprehensive profile that showcases your professional background.
        </p>
      </div>

      <div className="p-4 border rounded-lg bg-blue-50 border-blue-200">
        <h3 className="mb-3">Identity Verification with ID.me</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Verify your identity securely using ID.me for trusted authentication.
        </p>
        <Button
          onClick={handleIdMeSignup}
          className="bg-blue-600 hover:bg-blue-700"
          disabled={data.idMeVerified}
        >
          {data.idMeVerified ? '✓ Verified with ID.me' : 'Sign up with ID.me'}
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <Label htmlFor="legalFirstName">Legal First Name*</Label>
          <Input
            id="legalFirstName"
            value={data.legalFirstName || data.firstName || ''}
            onChange={(e) => updateData({ ...data, legalFirstName: capitalizeFirst(e.target.value) })}
            placeholder="John"
          />
        </div>
        <div>
          <Label htmlFor="legalMiddleName">Legal Middle Name</Label>
          <Input
            id="legalMiddleName"
            value={data.legalMiddleName || ''}
            onChange={(e) => updateData({ ...data, legalMiddleName: capitalizeFirst(e.target.value) })}
            placeholder="Michael"
          />
        </div>
        <div>
          <Label htmlFor="legalLastName">Legal Last Name*</Label>
          <Input
            id="legalLastName"
            value={data.legalLastName || ''}
            onChange={(e) => updateData({ ...data, legalLastName: capitalizeFirst(e.target.value) })}
            placeholder="Doe"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="username">Username* (Permanent)</Label>
        <Input
          id="username"
          value={randomUsername}
          placeholder="Choose a unique username"
          disabled
        />
        <p className="text-xs text-muted-foreground mt-1">
          This username will be permanently attached to your profile and cannot be changed.
        </p>
      </div>

      <div>
        <Label htmlFor="address">Address*</Label>
        {isLoaded && (
          <StandaloneSearchBox 
            onLoad={(ref) => searchBoxRef.current = ref} 
            onPlacesChanged={handlePlacesChanged}
          >
            <Input
              id="address"
              value={data.address || ''}
              onChange={(e) => updateData({ ...data, address: e.target.value })}
              placeholder="Start typing your address or select from suggestions"
            />
          </StandaloneSearchBox>
        )}
        {!isLoaded && (
          <Input
            id="address"
            value={data.address || ''}
            onChange={(e) => updateData({ ...data, address: e.target.value })}
            placeholder="Full address"
          />
        )}
      </div>

      <div>
        <Label htmlFor="cellNumber">
          {isFirstTimeAccount ? 'Cell Phone Number (Optional - will be added to additional phones)' : 'Cell Phone Number*'}
        </Label>
        <Input
          id="cellNumber"
          value={data.cellNumber || ''}
          onChange={(e) => handlePhoneChange(e.target.value)}
          placeholder="+1 (555) 123-4567"
          type="tel"
          maxLength={13}
        />
        {isFirstTimeAccount && data.cellNumber && (
          <p className="text-xs text-muted-foreground mt-1">
            This phone number will be added to your additional phones list.
          </p>
        )}
        {data.cellNumber && !isFirstTimeAccount && (
          <div className="mt-3">
            <OTPVerification
              type="phone"
              value={data.cellNumber}
              onVerify={(code) => handleOTPVerify(code, 'phone')}
              verified={data.phoneVerified}
              apiBase={apiBase}
              onSendOtp={handleSendPhoneOtp}
            />
          </div>
        )}
      </div>

      <div>
        <Label htmlFor="email">Email Address*</Label>
        <Input
          id="email"
          value={data.email || ''}
          onChange={(e) => handleEmailChange(e.target.value)}
          placeholder="your.email@example.com"
          type="email"
        />
        {data.email && (
          <div className="mt-3">
            <OTPVerification
              type="email"
              value={data.email}
              onVerify={(code) => handleOTPVerify(code, 'email')}
              verified={data.emailVerified}
              apiBase={apiBase}
              onSendOtp={handleSendEmailOtp}
            />
          </div>
        )}
      </div>

      <div className="flex space-x-4">
        <Button
          onClick={() => setShowLoginPage(true)}
          variant="outline"
          className="flex-1"
          disabled={returnToProfile}
        >
          ← Back to Account
        </Button>
        <Button
          onClick={submitIdentity}
          className="flex-1"
          disabled={!canProceed || saving}
        >
          {saving ? 'Saving...' : 'Save & Continue'}
        </Button>
      </div>

      {saveError && (
        <div className="mt-3 text-sm text-red-600">{saveError}</div>
      )}

      {showloginPage && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Sign Out</h3>
              <button
                onClick={() => setShowLoginPage(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <p className="text-gray-600 mb-4">
              Are you sure you want to sign out? You’ll need to log in again to access your account.
            </p>

            <div className="flex space-x-3">
              <button
                onClick={() => setShowLoginPage(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSignOut}
                className="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg disabled:opacity-50"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}