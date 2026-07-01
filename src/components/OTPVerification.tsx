import React, { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Check, X, Loader2 } from 'lucide-react';

interface OTPVerificationProps {
  type: 'email' | 'phone';
  value: string;
  onVerify: (code: string) => Promise<boolean>;
  verified?: boolean;
  apiBase?: string;
  onSendOtp?: () => Promise<void>;
}

export function OTPVerification({ type, value, onVerify, verified = false, apiBase, onSendOtp }: OTPVerificationProps) {
  const [otpCode, setOtpCode] = useState('');
  const [status, setStatus] = useState<any>('idle');
  const [timeLeft, setTimeLeft] = useState(0);

  const sendOTP = async () => {
    setStatus('sending');
    try {
      if (onSendOtp) {
        await onSendOtp();
      } else if (apiBase) {
        // Fallback to direct API call
        const endpoint = type === 'email' ? '/api/auth/email/send-otp' : '/api/auth/phone/sent-otp';
        const body = type === 'email' ? { email: value } : { phone: value };
        
        const res = await fetch(`${apiBase}${endpoint}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          credentials: 'include',
        });

        if (!res.ok) {
          const errorData = await res.json().catch(() => ({}));
          throw new Error(errorData?.error || `Failed to send ${type} OTP`);
        }
      } else {
        // Simulate API call for backward compatibility
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      
      setStatus('sent');
      setTimeLeft(60);
      
      // Start countdown
      const interval = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (error) {
      setStatus('failed');
      console.error('Failed to send OTP:', error);
    }
  };

  const verifyOTP = async () => {
    if (otpCode.length !== 6) return;
    
    setStatus('verifying');
    try {
      const success = await onVerify(otpCode);
      setStatus(success ? 'verified' : 'failed');
      if (success) {
        setOtpCode('');
      }
    } catch (error) {
      setStatus('failed');
    }
  };

  const getStatusBadge = () => {
    if (verified || status === 'verified') {
      return <Badge variant="secondary" className="bg-green-100 text-green-800"><Check className="w-3 h-3 mr-1" />Verified</Badge>;
    }
    if (status === 'failed') {
      return <Badge variant="destructive"><X className="w-3 h-3 mr-1" />Failed</Badge>;
    }
    if (status === 'sent') {
      return <Badge variant="outline">Code Sent</Badge>;
    }
    return null;
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm">{type === 'email' ? 'Email' : 'Phone'} Verification</span>
        {getStatusBadge()}
      </div>
      
      <div className="text-sm text-muted-foreground">
        {value}
      </div>

      {!verified && status !== 'verified' && (
        <div className="space-y-3">
          {status === 'idle' && (
            <Button
              onClick={sendOTP}
              variant="outline"
              size="sm"
              disabled={status === 'sending'}
            >
              {status === 'sending' && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Send Verification Code
            </Button>
          )}

          {(status === 'sent' || status === 'failed') && (
            <div className="space-y-2">
              <div className="flex space-x-2">
                <Input
                  placeholder="Enter 6-digit code"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  maxLength={6}
                  className="flex-1"
                />
                <Button
                  onClick={verifyOTP}
                  disabled={otpCode.length !== 6 || status === 'verifying'}
                  size="sm"
                >
                  {status === 'verifying' && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Verify
                </Button>
              </div>
              
              {timeLeft > 0 ? (
                <p className="text-xs text-muted-foreground">
                  Resend code in {timeLeft}s
                </p>
              ) : (
                <Button
                  onClick={sendOTP}
                  variant="ghost"
                  size="sm"
                  disabled={status === 'sending'}
                >
                  Resend Code
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}