import React, { useState } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Checkbox } from '../ui/checkbox';
import { Alert, AlertDescription } from '../ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Shield, FileText, AlertCircle, CheckCircle2, Upload, Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
import { handleApiError, handleApiErrorWithToast, withErrorHandling } from '../../utils/errorHandler';

interface Step2aProps {
  data: any;
  updateData: (data: any) => void;
  onNext: () => void;
  onBack: () => void;
}

export function Step2Employment({ data, updateData, onNext, onBack }: Step2aProps) {
  const [showDocumentRequirements, setShowDocumentRequirements] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { user } = useAuth();

  // Mask helper: dynamically reveal only the last N digits
  // N = 0 for lengths <= 5, then increases to a max of 4 as length grows
  const maskDynamic = (digits: string): string => {
    const len = digits.length;
    const visibleCount = len <= 5 ? 0 : Math.min(4, len - 5);
    if (len === 0) return '';
    if (visibleCount === 0) return '*'.repeat(len);
    const maskedCount = Math.max(0, len - visibleCount);
    return '*'.repeat(maskedCount) + digits.slice(-visibleCount);
  };

  const handleSSNChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const prev = (data.ssnFull as string) || '';
    const eventAny = e.nativeEvent as any; // InputEvent
    const inputType: string = eventAny?.inputType || '';
    const inserted: string | null = eventAny?.data ?? null;
    const pastedDigits = raw.replace(/\D/g, '');

    let digitsOnly = prev;
    if (inputType === 'deleteContentBackward') {
      digitsOnly = prev.slice(0, Math.max(0, prev.length - 1));
    } else if (inputType === 'insertFromPaste') {
      digitsOnly = pastedDigits.slice(0, 9);
    } else if (inputType === 'insertText') {
      if (inserted && /\d/.test(inserted)) {
        digitsOnly = (prev + inserted).slice(0, 9);
      } else {
        // Ignore non-digit inserts (like dashes, spaces, asterisks from mask)
        digitsOnly = prev;
      }
    } else {
      // Fallback: extract digits from the raw input value
      const currentDigits = raw.replace(/\D/g, '');
      if (currentDigits.length !== prev.length) {
        // Length changed, use the new digits
        digitsOnly = currentDigits.slice(0, 9);
      } else {
        // Length same, keep previous
        digitsOnly = prev;
      }
    }

    const len = digitsOnly.length;

    // Apply dynamic masking
    const baseMasked = len > 0 ? maskDynamic(digitsOnly) : '';

    // Build formatted value exactly matching desired behavior
    let maskedValue = '';
    if (len <= 3) {
      maskedValue = baseMasked; // "*", "**", or "***"
    } else if (len === 4) {
      maskedValue = `${baseMasked.slice(0, 3)}-`; // "***-"
    } else if (len === 5) {
      maskedValue = `${baseMasked.slice(0, 3)}-${baseMasked.slice(3, 5)}`; // "***-**"
    } else {
      // len >= 6 -> ***-**-XXXX (with variable last N visible)
      const part1 = baseMasked.slice(0, 3);
      const part2 = baseMasked.slice(3, 5);
      const part3 = baseMasked.slice(5, Math.min(9, len));
      maskedValue = `${part1}-${part2}-${part3}`;
    }

    updateData({ ...data, ssnMasked: maskedValue, ssnFull: digitsOnly });
  };

  const getDocumentRequirements = (status: string) => {
    switch (status) {
      case 'us_citizen':
        return {
          title: "U.S. Citizen Document Requirements",
          options: [
            {
              type: "List A (Single Document)",
              documents: ["U.S. Passport"]
            },
            {
              type: "List B + List C (Two Documents)",
              documents: [
                "Driver's License + Social Security Card",
                "Driver's License + Birth Certificate",
                "Driver's License + Certificate of Naturalization"
              ]
            }
          ],
          note: "All minors under 18 employed in California must provide a work permit, high school diploma, or Stanford ID in addition to Form I-9 documents."
        };

      case 'permanent_resident':
        return {
          title: "Lawful U.S. Permanent Resident Document Requirements",
          options: [
            {
              type: "List A (Single Document)",
              documents: ["U.S. Permanent Resident Card"]
            },
            {
              type: "List B + List C (Two Documents)",
              documents: ["Driver's License + Social Security Card"]
            }
          ]
        };

      case 'noncitizen_national':
        return {
          title: "Noncitizen National of the U.S. Document Requirements",
          options: [
            {
              type: "List A (Single Document)",
              documents: ["Passport from FSM or RMI, with Form I-94"]
            }
          ]
        };

      case 'alien_authorized':
        return {
          title: "Alien Authorized to Work Document Requirements",
          options: [
            {
              type: "List A Options (Single Document)",
              documents: [
                "Foreign Passport + Form I-94 and I-20 with F-1 Status",
                "Foreign Passport + Form I-94 and DS-2019 with J-1 Status",
                "Foreign Passport + Form I-94 with TN/E/O/H-1B Status",
                "Employment Authorization Card (EAD Card)",
                "Foreign Passport + Form I-94, DS-2019 and Employment Approval Form with J-1 Student Status"
              ]
            }
          ],
          note: "Social Security cards must be unrestricted. Cards with 'NOT VALID FOR EMPLOYMENT', 'VALID FOR WORK ONLY WITH INS AUTHORIZATION', or 'VALID FOR WORK ONLY WITH DHS AUTHORIZATION' are not acceptable."
        };

      default:
        return null;
    }
  };

  const documentReqs = data.workAuthStatus ? getDocumentRequirements(data.workAuthStatus) : null;

  const canProceed = data.workAuthStatus &&
    data.selectedDocumentOption &&
    data.consentBackgroundCheck;

  const submitEmploymentVerification = async () => {
    if (!user) {
      setSubmitError('User not authenticated');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL;
      if (!API_BASE_URL) {
        throw new Error('API base URL not configured');
      }

      const payload = {
        ssn_masked: data.ssnMasked,
        ssn_full: data.ssnFull,
        date_of_birth: data.dateOfBirth,
        work_auth_status: data.workAuthStatus,
        auth_expiry_date: data.authExpiryDate || null,
        selected_document_option: data.selectedDocumentOption,
        selected_document_description: data.selectedDocumentDescription,
        document_type: data.documentType || null,
        document_number: data.documentNumber || null,
        security_clearance: data.securityClearance || 'none',
        i9_verified: false,
        i9_status: 'pending',
        i9_verification_date: null,
        consent_background_check: data.consentBackgroundCheck,
        consent_date: new Date().toISOString()
      };

      const response = await fetch(`${API_BASE_URL}/api/profile/step/employment-verification`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorMessage = await handleApiError(response, `HTTP error! status: ${response.status}`);
        throw new Error(errorMessage);
      }

      const result = await response.json();

      // Update local data with any response data
      if (result.data) {
        updateData({ ...data, ...result.data });
      }

      toast.success('Employment verification submitted successfully!');
      // Proceed to next step
      onNext();
    } catch (error) {
      console.error('Error submitting employment verification:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to submit employment verification';
      setSubmitError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNext = () => {
    if (canProceed) {
      submitEmploymentVerification();
    }
  };

  return (
    <div className="space-y-6">
      <Alert>
        <Shield className="h-4 w-4" />
        <AlertDescription>
          All employment verification is processed through secure, encrypted channels.
          Your sensitive information is protected and only used for verification purposes.
        </AlertDescription>
      </Alert>

      {/* SSN and DOB Collection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Personal Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="ssnMasked">Social Security Number</Label>
              <Input
                id="ssnMasked"
                value={data.ssnMasked || ''}
                onChange={handleSSNChange}
                placeholder="***-**-1111"
                maxLength={11}
                className="font-mono"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Your SSN is encrypted and used only for employment verification (optional)
              </p>
            </div>
            <div>
              <Label htmlFor="dateOfBirth">Date of Birth</Label>
              <Input
                id="dateOfBirth"
                type="date"
                value={data.dateOfBirth || ''}
                onChange={(e) => updateData({ ...data, dateOfBirth: e.target.value })}
                max={new Date(new Date().setFullYear(new Date().getFullYear() - 18))
                  .toISOString()
                  .split('T')[0]}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Used for identity verification and age validation (optional)
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Work Authorization Status */}
      <Card>
        <CardHeader>
          <CardTitle>Work Authorization Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <Label htmlFor="workAuthStatus">Work Authorization Status*</Label>
              <Select
                value={data.workAuthStatus || ''}
                onValueChange={(value) => {
                  updateData({
                    ...data,
                    workAuthStatus: value,
                    selectedDocumentOption: '' // Reset document selection
                  });
                  setShowDocumentRequirements(true);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select your work authorization status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="us_citizen">United States Citizen</SelectItem>
                  <SelectItem value="permanent_resident">Lawful U.S. Permanent Resident</SelectItem>
                  <SelectItem value="noncitizen_national">Noncitizen National of the U.S.</SelectItem>
                  <SelectItem value="alien_authorized">Alien Authorized to Work in the U.S.</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {(data.workAuthStatus === 'alien_authorized') && (
              <div>
                <Label htmlFor="authExpiryDate">Authorization Expiry Date</Label>
                <Input
                  id="authExpiryDate"
                  type="date"
                  value={data.authExpiryDate || ''}
                  onChange={(e) => updateData({ ...data, authExpiryDate: e.target.value })}
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Document Requirements */}
      {documentReqs && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              {documentReqs.title}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Please select which documents you will provide for Form I-9 verification:
              </p>

              <div className="space-y-3">
                {documentReqs.options.map((option, optionIndex) => (
                  <div key={optionIndex} className="border rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Badge variant="outline">{option.type}</Badge>
                    </div>
                    <div className="space-y-2">
                      {option.documents.map((doc, docIndex) => (
                        <label key={docIndex} className="flex items-center gap-3 cursor-pointer">
                          <input
                            type="radio"
                            name="documentOption"
                            value={`${optionIndex}-${docIndex}`}
                            checked={data.selectedDocumentOption === `${optionIndex}-${docIndex}`}
                            onChange={(e) => updateData({
                              ...data,
                              selectedDocumentOption: e.target.value,
                              selectedDocumentDescription: doc
                            })}
                            className="text-primary"
                          />
                          <span className="text-sm">{doc}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {documentReqs.note && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="text-sm">
                    <strong>Important:</strong> {documentReqs.note}
                  </AlertDescription>
                </Alert>
              )}

              {data.selectedDocumentOption && (
                <div className="mt-4 p-3 bg-muted rounded-lg">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <span className="text-sm">Selected: {data.selectedDocumentDescription}</span>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Security Clearance */}
      <Card>
        <CardHeader>
          <CardTitle>Security Clearance Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div>
            <Label htmlFor="securityClearance">Security Clearance Level</Label>
            <Select
              value={data.securityClearance || ''}
              onValueChange={(value) => updateData({ ...data, securityClearance: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select clearance level (if applicable)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No Clearance</SelectItem>
                <SelectItem value="confidential">Confidential</SelectItem>
                <SelectItem value="secret">Secret</SelectItem>
                <SelectItem value="top_secret">Top Secret</SelectItem>
                <SelectItem value="ts_sci">TS/SCI</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Consent Checkbox */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-start space-x-3">
            <Checkbox
              id="consentBackgroundCheck"
              checked={data.consentBackgroundCheck || false}
              onCheckedChange={(checked) =>
                updateData({ ...data, consentBackgroundCheck: checked })
              }
            />
            <Label htmlFor="consentBackgroundCheck" className="text-sm leading-relaxed">
              I consent to background and employment verification checks. I understand that this
              information will be used to verify my identity and employment eligibility in accordance
              with Form I-9 requirements and federal regulations.*
            </Label>
          </div>
        </CardContent>
      </Card>

      {/* Error Display */}
      {submitError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {submitError}
          </AlertDescription>
        </Alert>
      )}

      <div className="flex space-x-4">
        <Button onClick={onBack} variant="outline" className="flex-1" disabled={isSubmitting}>
          Back
        </Button>
        <Button
          onClick={handleNext}
          className="flex-1"
          disabled={!canProceed || isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            'Save & Continue'
          )}
        </Button>
      </div>
    </div>
  );
}