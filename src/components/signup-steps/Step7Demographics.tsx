import React, { useState } from 'react';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Alert, AlertDescription } from '../ui/alert';
import { Shield } from 'lucide-react';
import { toast } from 'sonner';
import { handleApiError, handleApiErrorWithToast, withErrorHandling } from '../../utils/errorHandler';

interface Step7Props {
  data: any;
  updateData: (data: any) => void;
  onNext: () => void;
  onBack: () => void;
  onComplete?: () => void;
  returnToProfile: boolean
}

export function Step7Demographics({ data, updateData, onNext, onBack, onComplete, returnToProfile }: Step7Props) {
  const [loading, setLoading] = useState(false);
  const apiBase = (import.meta as any).env?.VITE_API_BASE_URL || "https://myndq-profile-backend.vercel.app";

  const handleContinue = async () => {
    setLoading(true);
    const payload = {
      gender_at_birth: data.genderAtBirth || '',
      current_gender: data.currentGender || '',
      veteran_status: data.veteranStatus || '',
      disability_status: data.disabilityStatus || '',
      race_ethnicity: data.raceEthnicity || '',
      age_range: data.ageRange || '',
    };
    try {
      const res = await fetch(`${apiBase}/api/profile/step/demographics`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errorMessage = await handleApiError(res, 'Failed to save demographics');
        toast.error(errorMessage);
        return;
      }
      setLoading(false);
      toast.success('Demographics saved successfully');
      onNext();
    } catch (e: any) {
      setLoading(false);
      toast.error(e?.message || 'Failed to save demographics');
      return;
    }
  };
  
  return (
    <div className="space-y-8">
      <div className="text-center mb-6">
        <h3 className="mb-2">Demographic Information</h3>
        <p className="text-muted-foreground">
          This information helps ensure equal opportunity and may be used for diversity reporting. 
          All fields are optional and responses are kept confidential.
        </p>
      </div>

      <Alert>
        <Shield className="h-4 w-4" />
        <AlertDescription>
          <strong>Privacy Notice:</strong> This demographic information is used solely for equal opportunity 
          monitoring and diversity analytics. It will not be used in hiring decisions and is kept separate 
          from your application materials.
        </AlertDescription>
      </Alert>

      {/* Gender at Birth */}
      <div>
        <Label htmlFor="genderAtBirth">Gender at Birth (Optional)</Label>
        <Select 
          value={data.genderAtBirth || ''} 
          onValueChange={(value:string) => updateData({ ...data, genderAtBirth: value })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select gender at birth" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="male">Male</SelectItem>
            <SelectItem value="female">Female</SelectItem>
            <SelectItem value="non-binary">Non-binary</SelectItem>
            <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Current Gender Identity */}
      <div>
        <Label htmlFor="currentGender">Current Gender Identity (Optional)</Label>
        <Select 
          value={data.currentGender || ''} 
          onValueChange={(value:string) => updateData({ ...data, currentGender: value })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select current gender identity" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="man">Man</SelectItem>
            <SelectItem value="woman">Woman</SelectItem>
            <SelectItem value="non-binary">Non-binary</SelectItem>
            <SelectItem value="genderfluid">Gender fluid</SelectItem>
            <SelectItem value="agender">Agender</SelectItem>
            <SelectItem value="other">Other</SelectItem>
            <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Veteran Status */}
      <div>
        <Label htmlFor="veteranStatus">Veteran Status (Optional)</Label>
        <Select 
          value={data.veteranStatus || ''} 
          onValueChange={(value:string) => updateData({ ...data, veteranStatus: value })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select veteran status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="not-veteran">I am not a veteran</SelectItem>
            <SelectItem value="veteran">I am a veteran</SelectItem>
            <SelectItem value="disabled-veteran">I am a disabled veteran</SelectItem>
            <SelectItem value="recently-separated">Recently separated veteran (within 3 years)</SelectItem>
            <SelectItem value="active-duty-spouse">Active duty military spouse</SelectItem>
            <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Disability Status */}
      <div>
        <Label htmlFor="disabilityStatus">Disability Status (Optional)</Label>
        <Select 
          value={data.disabilityStatus || ''} 
          onValueChange={(value:string) => updateData({ ...data, disabilityStatus: value })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select disability status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="no-disability">I do not have a disability</SelectItem>
            <SelectItem value="has-disability">I have a disability</SelectItem>
            <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Race/Ethnicity */}
      <div>
        <Label htmlFor="raceEthnicity">Race/Ethnicity (Optional)</Label>
        <Select 
          value={data.raceEthnicity || ''} 
          onValueChange={(value:string) => updateData({ ...data, raceEthnicity: value })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select race/ethnicity" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="american-indian">American Indian or Alaska Native</SelectItem>
            <SelectItem value="asian">Asian</SelectItem>
            <SelectItem value="black">Black or African American</SelectItem>
            <SelectItem value="hispanic">Hispanic or Latino</SelectItem>
            <SelectItem value="native-hawaiian">Native Hawaiian or Other Pacific Islander</SelectItem>
            <SelectItem value="white">White</SelectItem>
            <SelectItem value="two-or-more">Two or More Races</SelectItem>
            <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Age Range */}
      <div>
        <Label htmlFor="ageRange">Age Range (Optional)</Label>
        <Select 
          value={data.ageRange || ''} 
          onValueChange={(value:string) => updateData({ ...data, ageRange: value })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select age range" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="under-18">Under 18</SelectItem>
            <SelectItem value="18-24">18-24</SelectItem>
            <SelectItem value="25-34">25-34</SelectItem>
            <SelectItem value="35-44">35-44</SelectItem>
            <SelectItem value="45-54">45-54</SelectItem>
            <SelectItem value="55-64">55-64</SelectItem>
            <SelectItem value="65-plus">65+</SelectItem>
            <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="p-4 bg-muted/30 rounded-lg">
        <p className="text-sm text-muted-foreground">
          <strong>Note:</strong> Completing this demographic information is entirely voluntary. 
          This data helps organizations understand their applicant pool and ensure equal 
          opportunity practices. Your responses will not affect your application status.
        </p>
      </div>

      <div className="flex space-x-4">
        <Button onClick={onBack} variant="outline" className="flex-1" disabled={returnToProfile || loading}>
          Back
        </Button>
        <Button onClick={handleContinue} className="flex-1" disabled={loading}>
          {loading ? 'Saving...' : 'Save & Continue'}
        </Button>
      </div>
    </div>
  );
}