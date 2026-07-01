import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ProgressIndicator } from './ProgressIndicator';
import { Step1Identity } from './signup-steps/Step1Identity';
import { Step2Employment } from './signup-steps/Step2Employment';
import { Step3Demographics } from './signup-steps/Step3Demographics';
import { Step4Professional } from './signup-steps/Step4Professional';
import { Step5Narratives } from './signup-steps/Step5Narratives';
import { Step6WorkPreferences } from './signup-steps/Step6WorkPreferences';
import { Step7Demographics } from './signup-steps/Step7Demographics';
import { ManageProfile } from './ManageProfile';
import { Card } from './ui/card';
import { CheckCircle, User } from 'lucide-react';
import { Step0Login } from './signup-steps/Step0Login';
import { Dashboard } from './dashboard/Dashboard';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';

const stepTitles = [
  'Identity Verification',
  'Education & Experience',
  'Personal Narratives',
  'Work Preferences',
  'Demographics',
  'Employment Verification',
  'Data Connectors'
];

export function SignupFlow({ setShowTitle }: { setShowTitle: (showTitle: boolean) => void }) {
  const { user, loading, signOut, getProfile, } = useAuth();
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({});
  const [isCompleted, setIsCompleted] = useState(false);
  const [isClicked, setIsClicked] = useState(false)
  const [showManageProfile, setShowManageProfile] = useState(false);
  const [returnToProfile, setReturnToProfile] = useState(false);
  const [jumpStep, setJumpState] = useState(0);
  const [clickedOutSide, setClickedOutSide] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileData, setProfileData] = useState<any>(null);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const updateFormData = (data: any) => {
    setFormData(data);
  };

  const getFirstIncompleteStep = (completion: any) => {
    const steps = [
      'identity_verification',
      'education_experience',
      'personal_narratives',
      'work_preferences',
      'demographics',
      'employment_verification',
      'data_connectors'
    ];

    for (let i = 0; i < steps.length; i++) {
      if (!completion.steps_completed[steps[i]]) {
        return i + 1;
      }
    }
    return 7;
  };

  const mapApiDataToFormData = (apiData: any) => {
    const identity = apiData.identity_verification || {};
    const employment = apiData.employment_verification || {};
    const education = apiData.education_experience || {};
    const professional = apiData.professional_connections || {};
    const narratives = apiData.personal_narratives || {};
    const workPrefs = apiData.work_preferences || {};
    const demographics = apiData.demographics || {};
    const interview = apiData.interview_status || {};

    return {
      // Identity verification data
      legalFirstName: identity.legal_first_name || '',
      legalMiddleName: identity.legal_middle_name || '',
      legalLastName: identity.legal_last_name || '',
      preferredName: identity.preferred_name || '',
      previousNames: identity.previous_names || '',
      username: identity.username || '',
      address: identity.address || '',
      cellNumber: identity.cell_number || '',
      email: identity.email || '',
      additionalEmails: Array.isArray(identity.additional_emails)
        ? identity.additional_emails.map((item: any) => ({ email: item?.email || '', verified: !!item?.verified }))
        : [],
      emailVerified: identity.email_verified || false,
      phoneVerified: identity.phone_verified || false,
      idMeVerified: identity.id_me_verified || false,
      idMeVerificationDate: identity.id_me_verification_date || null,

      // Employment verification data
      ssnMasked: employment.ssn_masked || null,
      ssnFull: employment.ssn_full || null,
      dateOfBirth: employment.date_of_birth || null,
      documentType: employment.document_type || null,
      documentNumber: employment.document_number || null,
      workAuthStatus: employment.work_auth_status || null,
      authExpiryDate: employment.auth_expiry_date || null,
      selectedDocumentOption: employment.selected_document_option || null,
      selectedDocumentDescription: employment.selected_document_description || null,
      securityClearance: employment.security_clearance || null,
      i9Verified: employment.i9_verified || false,
      i9Status: employment.i9_status || null,
      i9VerificationDate: employment.i9_verification_date || null,
      consentBackgroundCheck: employment.consent_background_check || false,
      consentDate: employment.consent_date || null,

      // Education and experience data - map to the format expected by Step3Demographics
      education: (education.education || []).map((edu: any) => {
        const backendStatus: string | undefined = edu.status;
        let status: 'In Progress' | 'Completed' = 'In Progress';
        if (backendStatus) {
          status = backendStatus.toLowerCase() === 'completed' ? 'Completed' : 'In Progress';
        } else if (edu.end_date) {
          status = new Date(edu.end_date) > new Date() ? 'In Progress' : 'Completed';
        }
        return {
          id: edu.id || Date.now().toString() + Math.random(),
          organization: edu.institution || edu.organization || '',
          location: edu.location || '',
          courseType: edu.degree || edu.courseType || '',
          topics: edu.field_of_study || edu.topics || '',
          yearCompleted: edu.year || (edu.end_date ? edu.end_date.split('-')[0] : edu.yearCompleted || ''),
          narrative: edu.description || edu.narrative || '',
          status,
        };
      }),
      workExperience: (education.work_experience || []).map((work: any) => ({
        id: work.id || Date.now().toString() + Math.random(),
        company: work.company || '',
        title: work.position || work.title || '',
        location: work.location || '',
        startDate: work.start_date || work.startDate || '',
        endDate: work.end_date || work.endDate || '',
        summary: work.description || work.summary || '',
        isCurrent: !!(work.is_current ?? work.isCurrent ?? false),
      })),
      resumeUrl: education.resume_url || null,

      // Professional connections data
      professional_connections: {
        professional_connections: professional.professional_connections || [],
        custom_urls: professional.custom_urls || [],
        uploaded_documents: professional.uploaded_documents || []
      },

      // Personal narratives data
      accomplishments: narratives.accomplishments || null,
      personalInterests: narratives.personal_interests || null,
      professionalPhilosophy: narratives.professional_philosophy || null,
      narratives: {
        accomplishments: narratives.accomplishments || '',
        personalInterests: narratives.personal_interests || '',
        professionalPhilosophy: narratives.professional_philosophy || '',
      },
      
      additionalStories: (narratives.additional_stories || []).map((story: any, index: number) => ({
        id: story.id || `story-${index}-${Date.now()}`,
        title: story.title || '',
        content: story.content || '',
        category: story.category || 'General'
      })),

      // Work preferences data
      rolesInterested: workPrefs.roles_interested || null,
      minSalary: workPrefs.min_salary || null,
      maxSalary: workPrefs.max_salary || null,
      industryPreferences: workPrefs.industry_preferences || null,
      workTypes: workPrefs.work_types
        ? {
            fullTime: !!workPrefs.work_types.full_time,
            partTime: !!workPrefs.work_types.part_time,
            contract: !!workPrefs.work_types.contract,
            freelance: !!workPrefs.work_types.freelance,
            internship: !!workPrefs.work_types.internship,
            temporary: !!workPrefs.work_types.temporary,
            remote: !!workPrefs.work_types.remote,
            hybrid: !!workPrefs.work_types.hybrid,
            onsite: !!workPrefs.work_types.on_site,
          }
        : {
            fullTime: false,
            partTime: false,
            contract: false,
            freelance: false,
            internship: false,
            temporary: false,
            remote: false,
            hybrid: false,
            onsite: false,
          },
      travelPreferences: workPrefs.travel_preferences
        ? {
            noTravel: !!workPrefs.travel_preferences.no_travel,
            localTravel: !!workPrefs.travel_preferences.local_travel,
            domesticTravel: !!workPrefs.travel_preferences.domestic_travel,
            internationalTravel: !!workPrefs.travel_preferences.international_travel,
            frequentTravel: !!workPrefs.travel_preferences.frequent_travel,
            relocation: !!workPrefs.travel_preferences.relocation,
            temporaryAssignments: !!workPrefs.travel_preferences.temporary_assignments,
            travelPercentage: Number(workPrefs.travel_preferences.travel_percentage || 0),
          }
        : {
            noTravel: false,
            localTravel: false,
            domesticTravel: false,
            internationalTravel: false,
            frequentTravel: false,
            relocation: false,
            temporaryAssignments: false,
            travelPercentage: 0,
          },
      workEnvironments: workPrefs.work_environments
        ? {
            startup: !!workPrefs.work_environments.startup,
            corporate: !!workPrefs.work_environments.corporate,
            midsize: !!workPrefs.work_environments.midsize,
            nonprofit: !!workPrefs.work_environments.nonprofit,
            government: !!workPrefs.work_environments.government,
            consulting: !!workPrefs.work_environments.consulting,
            agency: !!workPrefs.work_environments.agency,
            academic: !!workPrefs.work_environments.academic,
            healthcare: !!workPrefs.work_environments.healthcare,
            financial: !!workPrefs.work_environments.financial,
            tech: !!workPrefs.work_environments.tech,
            manufacturing: !!workPrefs.work_environments.manufacturing,
            flexible: !!workPrefs.work_environments.flexible,
            hybrid: !!workPrefs.work_environments.hybrid,
            remote: !!workPrefs.work_environments.remote,
            on_site: !!workPrefs.work_environments.on_site,
          }
        : {
            startup: false,
            corporate: false,
            midsize: false,
            nonprofit: false,
            government: false,
            consulting: false,
            agency: false,
            academic: false,
            healthcare: false,
            financial: false,
            tech: false,
            manufacturing: false,
            flexible: false,
            hybrid: false,
            remote: false,
            on_site: false,
          },

      // Demographics data
      genderAtBirth: demographics.gender_at_birth || null,
      currentGender: demographics.current_gender || null,
      veteranStatus: demographics.veteran_status || null,
      disabilityStatus: demographics.disability_status || null,
      raceEthnicity: demographics.race_ethnicity || null,
      ageRange: demographics.age_range || null,

      // Interview status data
      practiceSessionsUsed: interview.practice_sessions_used || 0,
      behavioralInterviewScheduled: interview.behavioral_interview_scheduled || false,
      behavioralInterviewBookingId: interview.behavioral_interview_booking_id || null,
      behavioralInterviewDate: interview.behavioral_interview_date || null,
      technicalInterviewScheduled: interview.technical_interview_scheduled || false,
      technicalInterviewBookingId: interview.technical_interview_booking_id || null,
      technicalInterviewDate: interview.technical_interview_date || null,
      additionalInterviewInfo: interview.additional_interview_info || null,
    };
  };

  const fetchProfileData = async () => {
    if (!user) return;

    try {
      setProfileLoading(true);
      const response = await getProfile();

      if (response.success) {
        setProfileData(response.data);

        const mappedData = mapApiDataToFormData(response.data);
        setFormData(mappedData);

        const firstIncompleteStep = getFirstIncompleteStep(response.completion);
        setCurrentStep(firstIncompleteStep);

        if (response.completion.profile_completed) {
          navigate("/dashboard");
          setIsCompleted(true);
        }
      }
    } catch (error) {
      console.error('Failed to fetch profile data:', error);
      setCurrentStep(1);
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {
    if (user && !loading) {
      fetchProfileData();
      return;
    }
    const stepParam = params.get('step');
    if (!stepParam) return;
    const parsed = Number(stepParam);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.min(Math.max(parsed, 0), 8);
    setCurrentStep(clamped);
  }, [params, user, loading]);

  useEffect(() => {
    if (user && !loading && currentStep === 0) {
      setCurrentStep(1);
    }
  }, [user, loading, currentStep]);

  // Show a brief success message before redirecting to dashboard
  // useEffect(() => {
  //       let timer: any = null;
  //       if (isCompleted) {
  //       timer = setTimeout(() => {
  //         navigate('/dashboard');
  //       }, 2000); // 2 second delay to show success message
  //     }
  //       return () => clearTimeout(timer);
  // }, [isCompleted]);

  const openManageProfile = () => {
    setShowManageProfile(true);
    setShowTitle(false);
  };

  const closeManageProfile = () => {
    setShowManageProfile(false);
    setShowTitle(true);
  };

  const jumpFromProfileToStep = (step: number) => {
    setReturnToProfile(true);
    closeManageProfile();
    setJumpState(step);
    if (isCompleted) {
      setIsCompleted(false)
    }
  };

  const nextStep = () => {
    if (currentStep < 8) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const completeSignup = () => {
setIsClicked(true)
    setIsCompleted(true);
    // Navigate directly to dashboard after completion
    // navigate('/dashboard');
  };

  const showProfileManager = () => {
    openManageProfile();
  };

  const backToSignup = () => {
    if (clickedOutSide) {
      setIsCompleted(true);
      setClickedOutSide(false);
    }
    closeManageProfile();
  };
  const renderStep = () => {
    const stepProps = {
      data: formData,
      profileData: profileData,
      updateData: updateFormData,
      onSter: (id: number) => setCurrentStep(id),
      onNext: () => {
        if (returnToProfile) {
          setShowManageProfile(true);
          setShowTitle(false);
          setReturnToProfile(false);
          setIsCompleted(clickedOutSide);
          setClickedOutSide(false);
          setClickedOutSide(false)
          return;
        }
        nextStep();
      },
      onBack: prevStep,
      returnToProfile: returnToProfile
    };
    if (returnToProfile) {
      switch (jumpStep) {
        case 0:
          return <Step0Login {...stepProps} />;
        case 1:
          return <Step1Identity {...stepProps} />;
        case 2:
          return <Step3Demographics {...stepProps} />;
        case 3:
          return <Step5Narratives {...stepProps} />;
        case 4:
          return <Step6WorkPreferences {...stepProps} />;
        case 5:
          return <Step7Demographics {...stepProps} />;
        case 6:
          return <Step2Employment {...stepProps} />;
        case 7:
          return <Step4Professional {...stepProps} onComplete={completeSignup} />;
        case 8:
          return <Dashboard userData={formData} updateUserData={updateFormData} />;
        default:
          return <Step1Identity {...stepProps} />;
      }
    }
    switch (currentStep) {
      case 0:
        if (user) {
          return <Step1Identity {...stepProps} />;
        }
        return <Step0Login {...stepProps} />;
      case 1:
        return <Step1Identity {...stepProps} />;
      case 2:
        return <Step3Demographics {...stepProps} />;
      case 3:
        return <Step5Narratives {...stepProps} />;
      case 4:
        return <Step6WorkPreferences {...stepProps} />;
      case 5:
        return <Step7Demographics {...stepProps} />;
      case 6:
        return <Step2Employment {...stepProps} />;
      case 7:
        return <Step4Professional {...stepProps} onComplete={completeSignup} />;
      case 8:
        return <Dashboard userData={formData} updateUserData={updateFormData} />;
      default:
        return <Step1Identity {...stepProps} />;
    }
  };

  if (loading || profileLoading) {
    return (
      <div className="max-w-md mx-auto text-center mt-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#FF7900] mx-auto mb-4"></div>
        <p className="text-gray-600">
          {loading ? 'Loading...' : 'Loading profile data...'}
        </p>
      </div>
    );
  }

  if (showManageProfile) {
    return (
      <ManageProfile
        data={formData}
        updateData={updateFormData}
        onBack={backToSignup}
        setJumpState={(step: number) => jumpFromProfileToStep(step)}
      />
    );
  }

  if (isCompleted) {
    return (
      <div className="max-w-2xl mx-auto text-center">
        <Card className="p-8">
          <div className="mb-6">
            <div className="relative mx-auto mb-4 w-16 h-16">
              <CheckCircle className="w-16 h-16 text-[#FF7900] mx-auto" />
              <div className="absolute inset-0 w-16 h-16 bg-gradient-to-r from-[#FF7900] to-[#07A3D1] rounded-full opacity-20 animate-pulse"></div>
            </div>
            <h2 className="text-2xl mb-4">Profile Setup Complete!</h2>
            <p className="text-muted-foreground mb-6">
              Thank you for completing your professional profile. Your information has been
              securely saved and you can now start exploring opportunities that match your
              skills and preferences.
            </p>
          </div>

          <div className="space-y-4">
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg text-left">
              <h3 className="font-medium text-blue-900 mb-2">What's Next?</h3>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Your profile will be reviewed for completeness</li>
                <li>• Employers matching your criteria will be able to discover you</li>
                <li>• You'll receive notifications about relevant opportunities</li>
                <li>• You can update your profile anytime from your dashboard</li>
              </ul>
            </div>

            <div className="flex space-x-4">
              <button className="flex-1 bg-gradient-to-r from-[#FF7900] to-[#07A3D1] text-white px-6 py-2 rounded-lg hover:opacity-90 transition-all" onClick={() => navigate('/dashboard')}>
                Go to Dashboard
              </button>
              <button 
                className="flex-1 border border-[#07A3D1] text-[#07A3D1] px-6 py-2 rounded-lg hover:bg-[#07A3D1]/10 transition-colors"
                onClick={() => {
                  toast('Feature Coming Soon!', {
                    description: 'Browse Opportunities feature will be available in a future update.',
                    duration: 4000,
                  });
                }}
              >
                Browse Opportunities
              </button>
            </div>

            <div className="mt-4">
              <button
                onClick={() => { setClickedOutSide(true); showProfileManager() }}
                className="w-full border border-border px-6 py-2 rounded-lg hover:bg-accent transition-colors flex items-center justify-center space-x-2"
              >
                <User className="w-4 h-4" />
                <span>View/Edit Profile</span>
              </button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {(user && currentStep > 0 && currentStep <= 7) || (!user && currentStep > 0 && currentStep <= 7) ? (
        <ProgressIndicator
          currentStep={user ? currentStep : currentStep}
          totalSteps={7}
          stepTitles={returnToProfile ? stepTitles[jumpStep - 1] : stepTitles[currentStep - 1]}
        />
      ) : null}

      <Card className="p-6">
        {renderStep()}
      </Card>
    </div>
  );
}