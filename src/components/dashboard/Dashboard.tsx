import React, { useState, useEffect } from 'react';
import { pdf } from '@react-pdf/renderer';
import { saveAs } from 'file-saver';
import UserDataPdf from '../pdf/UserDataPdf';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Alert, AlertDescription } from '../ui/alert';
import { Progress } from '../ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Switch } from '../ui/switch';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Separator } from '../ui/separator';
import { Credits } from './Credits';
import { JobInterviews } from './JobInterviews';
import { Step1Identity } from '../signup-steps/Step1Identity';
import { Step2Employment } from '../signup-steps/Step2Employment';
import { Step3Demographics } from '../signup-steps/Step3Demographics';
import { Step4Professional } from '../signup-steps/Step4Professional';
import { Step5Narratives } from '../signup-steps/Step5Narratives';
import { Step6WorkPreferences } from '../signup-steps/Step6WorkPreferences';
import { Step7Demographics } from '../signup-steps/Step7Demographics';
import { PracticeInterviews } from './PracticeInterviews';
import { InterviewHistory } from './InterviewHistory';
import { ResumeGenerator } from './ResumeGenerator';
import { ShareProfile } from './ShareProfile';
import { useAuth } from '../../contexts/AuthContext';
import {
  User,
  Briefcase,
  Settings,
  Bell,
  Calendar,
  FileText,
  Search,
  Plus,
  TrendingUp,
  MapPin,
  Clock,
  Star,
  DollarSign,
  Users,
  Target,
  Award,
  MessageSquare,
  ExternalLink,
  Filter,
  ChevronRight,
  BookOpen,
  Globe,
  ChevronLeft,
  Menu,
  X,
  Home,
  LogOut,
  Shield,
  GraduationCap,
  Link2,
  Mic,
  BriefcaseIcon,
  UserCircle,
  ClipboardCheck,
  CheckCircle,
  CreditCard,
  Video,
  History,
  Play,
  Lock,
  Eye,
  EyeOff,
  Database,
  SearchCheck,
  UserCheck,
  Download,
  Trash2,
  Share
} from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import { toast } from 'sonner';
import { Toaster } from '../ui/sonner';

interface DashboardProps {
  userData: any;
  updateUserData: (data: any) => void;
  onSignOut?: () => void;
}

export function Dashboard({ userData, updateUserData, onSignOut }: DashboardProps) {
  const { user, getProfile, changePassword, checkPassword, signOut } = useAuth();
  const [internalData, setInternalData] = useState<any>(userData || {});
  const [activeView, setActiveView] = useState('overview');
  const [showCredits, setShowCredits] = useState(false);
  const [showJobInterviews, setShowJobInterviews] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [profileMenuExpanded, setProfileMenuExpanded] = useState(false);
  const [practiceInterviewsMenuExpanded, setPracticeInterviewsMenuExpanded] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showAddPassword, setShowAddPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [addPasswordEmail, setAddPasswordEmail] = useState('');
  const [addPasswordPassword, setAddPasswordPassword] = useState('');
  const [addPasswordConfirmPassword, setAddPasswordConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showAddPasswordPassword, setShowAddPasswordPassword] = useState(false);
  const [showAddPasswordConfirmPassword, setShowAddPasswordConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [addPasswordError, setAddPasswordError] = useState('');
  const [addPasswordSuccess, setAddPasswordSuccess] = useState(false);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteAccountError, setDeleteAccountError] = useState('');
  const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL as string;

  const handleSignOutClick = async () => {
    try {
      await signOut();
    } catch (_) {
      // ignore
    } finally {
      window.location.href = '/';
    }
  };

  const [showNotificationPreferences, setShowNotificationPreferences] = useState(false);
  const [notificationPreferences, setNotificationPreferences] = useState({
    emailNotifications: {
      jobMatches: true,
      interviewReminders: true,
      profileUpdates: false,
      marketingEmails: false,
      weeklyDigest: true,
    },
    pushNotifications: {
      jobMatches: true,
      interviewReminders: true,
      messages: true,
      profileViews: false,
    },
    smsNotifications: {
      interviewReminders: true,
      urgentAlerts: true,
    }
  });
  const [notificationSuccess, setNotificationSuccess] = useState(false);

  const [showPrivacySettings, setShowPrivacySettings] = useState(false);
  const [privacySettings, setPrivacySettings] = useState({
    profileVisibility: 'public',
    searchEngineIndexing: true,
    showActivityStatus: true,
    allowDataAnalytics: true,
    thirdPartyDataSharing: true,
    showProfileInSearch: true,
    allowRecommendations: true,
    dataRetention: '1years',
    shareProfile: false,
  });
  const [privacySuccess, setPrivacySuccess] = useState(false);
  const [privacyLoading, setPrivacyLoading] = useState(false);
  const [privacyError, setPrivacyError] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);
  const [showShareProfile, setShowShareProfile] = useState(false);
  const [shareProfileLoading, setShareProfileLoading] = useState(false);
  const [shareProfileError, setShareProfileError] = useState('');

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const sessionId = urlParams.get("session_id");
  
    if (sessionId) {
      verifyPayment(sessionId);
      urlParams.delete("session_id");
      const newUrl = `${window.location.pathname}?${urlParams.toString()}`;
      window.history.replaceState({}, document.title, newUrl);
    }
  }, []);
  
  const verifyPayment = async (sessionId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/payment/verify-session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: 'include',
        body: JSON.stringify({ sessionId }),
      });
  
      const data = await response.json();
  
      if (data?.status === 'success') {
        await fetch(`${API_BASE_URL}/api/payment/payment-complete`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: 'include',
          body: JSON.stringify({
            sessionId,
            plan: data.plan,
            amount: Number(data.amount),
            credits: Number(data.credits),
            status: 'succeeded',
          }),
        });
  
        toast.success("Payment successful! Credits added 🎉");
        try {
          await refreshCreditsFromPlans();
        } catch (_) {
          // ignore refresh errors
        }
      } else {
        toast.error("Payment not successful.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error verifying payment");
    }
  };  

  const fetchPrivacySettings = async () => {
    try {
      setPrivacyLoading(true);
      setPrivacyError('');
      const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL as string;
      if (!API_BASE_URL) throw new Error('Missing VITE_API_BASE_URL');
      
      const response = await fetch(`${API_BASE_URL}/api/profile/privacy-settings`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${user?.id}`,
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to fetch privacy settings');
      }

      const responseData = await response.json();

      if (responseData.success && responseData.data) {
        const data = responseData.data;

        const mappedSettings = {
          profileVisibility: data.shareProfile ? 'public' : (data.profile_visibility || 'private'),
          searchEngineIndexing: data.allow_search_engines ?? true,
          showActivityStatus: data.show_activity_status ?? true,
          allowDataAnalytics: data.allow_anonymous_usage_data ?? true,
          thirdPartyDataSharing: data.allow_partner_data_sharing ?? true,
          showProfileInSearch: data.allow_platform_discovery ?? true,
          allowRecommendations: data.allow_employer_recommendations ?? true,
          dataRetention: data.data_retention_period || '1years',
          shareProfile: data.shareProfile ?? false,
        };
        
        setPrivacySettings(mappedSettings);
      } else {
        console.error('Invalid response format:', responseData);
        throw new Error('Invalid response format from privacy settings API');
      }
    } catch (error) {
      console.error('Error fetching privacy settings:', error);
      setPrivacyError('Failed to load privacy settings');
    } finally {
      setPrivacyLoading(false);
    }
  };

  const updatePrivacySettings = async (settings: any) => {
    try {
      setPrivacyLoading(true);
      setPrivacyError('');
      
      const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL as string;
      if (!API_BASE_URL) throw new Error('Missing VITE_API_BASE_URL');
      
      const apiData = {
        profile_visibility: settings.profileVisibility,
        allow_search_engines: settings.searchEngineIndexing,
        allow_platform_discovery: settings.showProfileInSearch,
        allow_employer_recommendations: settings.allowRecommendations,
        show_activity_status: settings.showActivityStatus,
        allow_anonymous_usage_data: settings.allowDataAnalytics,
        allow_partner_data_sharing: settings.thirdPartyDataSharing,
        data_retention_period: settings.dataRetention,
        export_data_format: 'json',
        account_deletion_type: 'permanent',
        shareProfile: settings.shareProfile
      };

      const response = await fetch(`${API_BASE_URL}/api/profile/privacy-settings`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${user?.id}`,
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(apiData),
      });

      if (!response.ok) {
        throw new Error('Failed to update privacy settings');
      }

      const responseData = await response.json();
      
      if (responseData.success) {
        return { success: true };
      } else {
        throw new Error(responseData.message || 'Failed to update privacy settings');
      }
    } catch (error) {
      console.error('Error updating privacy settings:', error);
      setPrivacyError('Failed to update privacy settings');
      return { success: false, error: error.message };
    } finally {
      setPrivacyLoading(false);
    }
  };

  const mapApiDataToFormData = (apiData: any) => {
    const identity = apiData?.identity_verification || {};
    const employment = apiData?.employment_verification || {};
    const education = apiData?.education_experience || {};
    const professional = apiData?.professional_connections || {};
    const narratives = apiData?.personal_narratives || {};
    const workPrefs = apiData?.work_preferences || {};
    const demographics = apiData?.demographics || {};
    const interview = apiData?.interview_status || {};

    return {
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
      emailVerified: !!identity.email_verified,
      phoneVerified: !!identity.phone_verified,
      idMeVerified: !!identity.id_me_verified,
      idMeVerificationDate: identity.id_me_verification_date || null,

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
      i9Verified: !!employment.i9_verified,
      i9Status: employment.i9_status || null,
      i9VerificationDate: employment.i9_verification_date || null,
      consentBackgroundCheck: !!employment.consent_background_check,
      consentDate: employment.consent_date || null,

      education: (education.education || []).map((edu: any) => {
        const backendStatus: string | undefined = edu?.status;
        let status: 'In Progress' | 'Completed' = 'In Progress';
        if (backendStatus) {
          status = backendStatus.toLowerCase() === 'completed' ? 'Completed' : 'In Progress';
        } else if (edu?.end_date) {
          status = new Date(edu.end_date) > new Date() ? 'In Progress' : 'Completed';
        }
        return {
          id: edu?.id || Date.now().toString() + Math.random(),
          organization: edu?.institution || edu?.organization || '',
          location: edu?.location || '',
          courseType: edu?.degree || edu?.courseType || '',
          topics: edu?.field_of_study || edu?.topics || '',
          yearCompleted: edu?.year || (edu?.end_date ? String(edu.end_date).split('-')[0] : ''),
          narrative: edu?.description || edu?.narrative || '',
          status,
        };
      }),
      workExperience: (education.work_experience || []).map((work: any) => ({
        id: work?.id || Date.now().toString() + Math.random(),
        company: work?.company || '',
        title: work?.position || work?.title || '',
        location: work?.location || '',
        startDate: work?.start_date || work?.startDate || '',
        endDate: work?.end_date || work?.endDate || '',
        summary: work?.description || work?.summary || '',
        isCurrent: !!(work?.is_current ?? work?.isCurrent ?? false),
      })),

      resumeUrl: education.resume_url || null,

      professionalConnections: professional.professional_connections || [],
      customUrls: professional.custom_urls || [],
      uploadedDocuments: professional.uploaded_documents || [],

      accomplishments: narratives.accomplishments || null,
      personalInterests: narratives.personal_interests || null,
      professionalPhilosophy: narratives.professional_philosophy || null,
      narratives: {
        accomplishments: narratives.accomplishments || '',
        personalInterests: narratives.personal_interests || '',
        professionalPhilosophy: narratives.professional_philosophy || '',
      },
      additionalStories: (narratives.additional_stories || []).map((story: any, index: number) => ({
        id: story?.id || `story-${index}-${Date.now()}`,
        title: story?.title || '',
        content: story?.content || '',
        category: story?.category || 'General',
      })),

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

      genderAtBirth: demographics.gender_at_birth || null,
      currentGender: demographics.current_gender || null,
      veteranStatus: demographics.veteran_status || null,
      disabilityStatus: demographics.disability_status || null,
      raceEthnicity: demographics.race_ethnicity || null,
      ageRange: demographics.age_range || null,

      practiceSessionsUsed: interview.practice_sessions_used || 0,
      behavioralInterviewScheduled: !!interview.behavioral_interview_scheduled,
      behavioralInterviewBookingId: interview.behavioral_interview_booking_id || null,
      behavioralInterviewDate: interview.behavioral_interview_date || null,
      technicalInterviewScheduled: !!interview.technical_interview_scheduled,
      technicalInterviewBookingId: interview.technical_interview_booking_id || null,
      technicalInterviewDate: interview.technical_interview_date || null,
      additionalInterviewInfo: interview.additional_interview_info || null,
    };
  };

  useEffect(() => {
    setInternalData(prev => ({ ...prev, ...(userData || {}) }));
    // Set email for add password form from userData first, then from user
    if (userData?.email) {
      setAddPasswordEmail(userData.email);
    } else if (user?.email) {
      setAddPasswordEmail(user.email);
    }
  }, [userData, user]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        setProfileLoading(true);
        const response = await getProfile();
        if (response?.success) {
          const mapped = mapApiDataToFormData(response.data);
          setInternalData(mapped);
          updateUserData?.(mapped);
          // Set email for add password form from mapped data
          if (mapped?.email) {
            setAddPasswordEmail(mapped.email);
          } else if (user?.email) {
            setAddPasswordEmail(user.email);
          }
        }
      } catch (_) {
        // ignore
      } finally {
        setProfileLoading(false);
      }
    })();
  }, [user, getProfile, updateUserData]);

  // Fetch credits from payment plans and reflect in tile
  const refreshCreditsFromPlans = async () => {
    try {
      if (!API_BASE_URL) return;
      const res = await fetch(`${API_BASE_URL}/api/payment/plans`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      });
      if (!res.ok) return;
      const data = await res.json();
      const plans = Array.isArray(data?.plans) ? data.plans : [];
      const credits = plans
        .filter((p: any) => (p?.status || '').toLowerCase() === 'succeeded')
        .reduce((sum: number, p: any) => sum + (typeof p?.credits === 'number' ? p.credits : 0), 0);
      setInternalData((prev: any) => ({ ...prev, credits }));
      updateUserData?.({ ...userData, credits });
    } catch (_) {
      // ignore
    }
  };

  useEffect(() => {
    if (user) {
      refreshCreditsFromPlans();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Fetch privacy settings when component loads
  useEffect(() => {
    if (user) {
      fetchPrivacySettings();
    }
  }, [user]);

  // Set email for add password form when user changes
  useEffect(() => {
    if (user?.email && !addPasswordEmail) {
      setAddPasswordEmail(user.email);
    }
  }, [user?.email, addPasswordEmail]);

  if (showCredits) {
    return (
      <Credits
        data={userData}
        updateData={updateUserData}
        onBack={() => setShowCredits(false)}
      />
    );
  }

  if (showJobInterviews) {
    return (
      <JobInterviews
        data={userData}
        updateData={updateUserData}
        onBack={() => setShowJobInterviews(false)}
      />
    );
  }

  if (profileLoading) {
    return (
      <div className="max-w-md mx-auto text-center mt-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#FF7900] mx-auto mb-4"></div>
        <p className="text-gray-600">Loading profile data...</p>
      </div>
    );
  }

  const handleChangePassword = async () => {
    setPasswordError('');
    setPasswordSuccess(false);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('Please fill in all fields');
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }

    try {
      const result = await changePassword(currentPassword, newPassword);
      if (!result.success) {
        setPasswordError(result.message || 'Failed to change password');
        return;
      }
      setPasswordSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      // After successful password change, log the user out and redirect
      try {
        await signOut();
      } catch (_) {
        // ignore logout errors; proceed to redirect
      }
      window.location.href = '/';
    } catch (_) {
      setPasswordError('Failed to change password');
    }
  };

  const handleAddPassword = async () => {
    setAddPasswordError('');
    setAddPasswordSuccess(false);

    if (!addPasswordEmail || !addPasswordPassword || !addPasswordConfirmPassword) {
      setAddPasswordError('Please fill in all fields');
      return;
    }

    if (addPasswordPassword.length < 8) {
      setAddPasswordError('Password must be at least 8 characters long');
      return;
    }

    if (addPasswordPassword !== addPasswordConfirmPassword) {
      setAddPasswordError('Passwords do not match');
      return;
    }

    try {
      const result = await checkPassword(addPasswordEmail, addPasswordPassword);
      if (!result.success) {
        setAddPasswordError(result.message || 'Failed to set password');
        return;
      }
      setAddPasswordSuccess(true);
      setAddPasswordEmail('');
      setAddPasswordPassword('');
      setAddPasswordConfirmPassword('');
      // After successful password creation, log the user out and redirect
      try {
        await signOut();
      } catch (_) {
        // ignore logout errors; proceed to redirect
      }
      window.location.href = '/';
    } catch (_) {
      setAddPasswordError('Failed to set password');
    }
  };

  const handleSaveNotificationPreferences = () => {
    setNotificationSuccess(false);

    setTimeout(() => {
      setNotificationSuccess(true);

      updateUserData({
        ...userData,
        notificationPreferences: notificationPreferences
      });

      setTimeout(() => {
        setShowNotificationPreferences(false);
        setNotificationSuccess(false);
      }, 2000);
    }, 500);
  };

  const handleSavePrivacySettings = async () => {
    setPrivacySuccess(false);
    setPrivacyError('');

    try {
      const result = await updatePrivacySettings(privacySettings);
      
      if (result.success) {
        setPrivacySuccess(true);
        
        // Update local user data
        updateUserData({
          ...userData,
          privacySettings: privacySettings
        });

        setTimeout(() => {
          setShowPrivacySettings(false);
          setPrivacySuccess(false);
        }, 2000);
      } else {
        setPrivacyError(result.error || 'Failed to save privacy settings');
      }
    } catch (error) {
      setPrivacyError('Failed to save privacy settings');
    }
  };

  const handleToggleShareProfile = async (isPublic: boolean) => {
    setShareProfileLoading(true);
    setShareProfileError('');

    try {
      const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL as string;
      if (!API_BASE_URL) throw new Error('Missing VITE_API_BASE_URL');

      const response = await fetch(`${API_BASE_URL}/api/profile/privacy-settings`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${user?.id}`,
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          shareProfile: isPublic,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update share profile setting');
      }

      const responseData = await response.json();
      
      if (responseData.success) {
        // Update local privacy settings
        setPrivacySettings(prev => ({
          ...prev,
          shareProfile: isPublic,
          profileVisibility: isPublic ? 'public' : 'private',
        }));
        
        // Update local user data
        updateUserData({
          ...userData,
          privacySettings: {
            ...privacySettings,
            shareProfile: isPublic,
            profileVisibility: isPublic ? 'public' : 'private',
          }
        });
      } else {
        throw new Error(responseData.message || 'Failed to update share profile setting');
      }
    } catch (error) {
      console.error('Error updating share profile setting:', error);
      setShareProfileError('Failed to update share profile setting');
    } finally {
      setShareProfileLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteAccountError('');
    setIsDeletingAccount(true);
    try {
      const res = await fetch('http://localhost:3000/api/auth/me', {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) {
        let message = 'Failed to delete account';
        try {
          const data = await res.json();
          message = data?.message || data?.error || message;
        } catch (_) {
          // ignore parse error
        }
        setDeleteAccountError(message);
        setIsDeletingAccount(false);
        return;
      }
      try {
        await signOut();
      } catch (_) {
        // ignore
      }
      window.location.href = '/';
    } catch (_) {
      setDeleteAccountError('Failed to delete account');
      setIsDeletingAccount(false);
    }
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: Home, isParent: false },
    { id: 'profile', label: 'Profile', icon: User, isParent: true },
    { id: 'practice-interviews', label: 'Practice Interviews', icon: Video, isParent: true, disabled: false },
    { id: 'job-interviews', label: 'Job Interviews', icon: Briefcase, isParent: false, badge: 'Invite Only', disabled: true },
    { id: 'settings', label: 'Settings', icon: Settings, isParent: false },
  ];

  const profileSubItems = [
    { id: 'step1', label: 'Identity Verification', icon: Shield },
    { id: 'step3', label: 'Education & Experience', icon: GraduationCap },
    { id: 'step6', label: 'Personal Narratives', icon: Mic },
    { id: 'step4', label: 'Work Preferences', icon: Target },
    { id: 'step5', label: 'Demographics', icon: UserCircle },
    { id: 'step2', label: 'Employment Verification', icon: BriefcaseIcon },
    { id: 'step7', label: 'Data Connectors', icon: Link2 },
  ];

  const practiceInterviewsSubItems = [
    { id: 'start-interview', label: 'Start Interview', icon: Play },
    { id: 'interview-history', label: 'Interview History', icon: History },
  ];

  const stepTitles = [
    'Identity Verification',
    'Employment Verification',
    'Education & Experience',
    'Personal Narratives',
    'Work Preferences',
    'Demographics',
    'Professional Connections',
  ];

  const handleNavigation = (viewId: string) => {
    // Check if the item is disabled
    const navItem = navItems.find(item => item.id === viewId);
    if (navItem?.disabled) {
      return; // Don't navigate to disabled items
    }

    if (viewId === 'profile') {
      setProfileMenuExpanded(!profileMenuExpanded);
    } else if (viewId === 'practice-interviews') {
      setPracticeInterviewsMenuExpanded(!practiceInterviewsMenuExpanded);
    } else if (viewId === 'job-interviews') {
      setShowJobInterviews(true);
      setMobileSidebarOpen(false);
    } else {
      setActiveView(viewId);
      setMobileSidebarOpen(false);

      if (viewId.startsWith('step')) {
        setProfileMenuExpanded(true);
      }

      if (viewId === 'start-interview' || viewId === 'interview-history') {
        setPracticeInterviewsMenuExpanded(true);
      }
    }
  };

  const getStepCompletion = (stepId: string) => {
    switch (stepId) {
      case 'step1':
        return internalData.legalFirstName && internalData.legalLastName && internalData.email && internalData.cellNumber;
      case 'step2':
        return internalData.workAuthStatus;
      case 'step3':
        return (internalData.education?.length || 0) > 0 || (internalData.workExperience?.length || 0) > 0;
      case 'step4':
        return internalData.accomplishments || internalData.personalInterests || internalData.professionalPhilosophy;
      case 'step5':
        return (internalData.rolesInterested && internalData.rolesInterested.length > 0) || internalData.industryPreferences || internalData.workTypes;
      case 'step6':
        return internalData.currentGender || internalData.veteranStatus || internalData.disabilityStatus;
      case 'step7':
        return (internalData.customUrls && internalData.customUrls.length > 0) || (internalData.professionalConnections && internalData.professionalConnections.length > 0);
      case 'step8':
        return internalData.behavioralInterviewScheduled || internalData.technicalInterviewScheduled;
      default:
        return false;
    }
  };

  const getCompletedStepsCount = () => {
    return profileSubItems
      ?.filter(item => getStepCompletion(item?.id))
      ?.length;
  };

  const handleDownloadMyData = async () => {
    try {
      const doc = <UserDataPdf data={internalData} />;
      const blob = await pdf(doc).toBlob();
      const first = internalData?.legalFirstName || internalData?.preferredName || 'user';
      const last = internalData?.legalLastName || '';
      const ts = new Date().toISOString().slice(0, 10);
      const filename = `${first}${last ? '-' + last : ''}-myndQ-data-${ts}.pdf`;
      saveAs(blob, filename);
    } catch (_) {
      // silent fail
    }
  };

  const renderContent = () => {
    if (activeView.startsWith('step')) {
      const stepNumber = parseInt(activeView.replace('step', ''));
      const stepProps = {
        data: internalData,
        updateData: (d: any) => { setInternalData(d); updateUserData?.(d); },
        onNext: () => {
          const currentIndex = navItems.findIndex(item => item.id === activeView);
          if (currentIndex < navItems.length - 1) {
            setActiveView(navItems[currentIndex + 1].id);
          }
        },
        onBack: () => {
          const currentIndex = navItems.findIndex(item => item.id === activeView);
          if (currentIndex > 0) {
            setActiveView(navItems[currentIndex - 1].id);
          }
        },
        onComplete: () => {
          setActiveView('overview');
        },
        onSter: (id: number) => setActiveView(`step${id}`),
        returnToProfile: false,
      };

      const stepTitle = stepTitles[stepNumber - 1];

      return (
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl mb-1">{stepTitle}</h2>
            <p className="text-muted-foreground">Update your profile information</p>
          </div>
          <Card className="p-6">
            {stepNumber === 1 && <Step1Identity {...stepProps} />}
            {stepNumber === 2 && <Step2Employment {...stepProps} />}
            {stepNumber === 3 && <Step3Demographics {...stepProps} />}
            {stepNumber === 4 && <Step5Narratives {...stepProps} />}
            {stepNumber === 5 && <Step6WorkPreferences {...stepProps} />}
            {stepNumber === 6 && <Step7Demographics {...stepProps} />}
            {stepNumber === 7 && <Step4Professional {...stepProps} />}
          </Card>
        </div>
      );
    }

    switch (activeView) {
      case 'overview':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl mb-1">Welcome back, {internalData.legalFirstName || internalData.preferredName || 'there'}!</h2>
              <p className="text-muted-foreground">Here's what's happening with your profile today</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm">Profile Steps Completed</CardTitle>
                  <CheckCircle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl">{getCompletedStepsCount()} / 7</div>
                  <Progress value={(getCompletedStepsCount() / 7) * 100} className="mt-2" />
                  <p className="text-xs text-muted-foreground mt-2">
                    Complete all steps to maximize your profile
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm">Interview Summaries</CardTitle>
                  <Video className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl">{internalData.interviewSummaries?.length || 0} Completed</div>
                  <div className="mt-2 flex items-center gap-2">
                    <Badge variant="secondary" className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800">
                      {internalData.interviewSummaries?.filter((i: any) => i.type === 'behavioral').length || 0} Behavioral
                    </Badge>
                    <Badge variant="secondary" className="bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800">
                      {internalData.interviewSummaries?.filter((i: any) => i.type === 'technical').length || 0} Technical
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Practice interviews to improve your skills
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* <ResumeGenerator userData={userData} /> */}


          </div>
        );

      case 'settings':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl">Account Settings</h2>
              <p className="text-muted-foreground">Manage your account preferences and security</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Billing & Credits</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Button
                    variant="outline"
                    className="w-full justify-start bg-gradient-to-r from-[#FF7900]/10 to-[#07A3D1]/10 hover:from-[#FF7900]/20 hover:to-[#07A3D1]/20 border-[#FF7900]/30"
                    onClick={() => setShowCredits(true)}
                  >
                    <CreditCard className="h-4 w-4 mr-2 text-[#FF7900]" />
                    <div className="flex-1 text-left">
                      <div>Manage Credits</div>
                      <div className="text-xs text-muted-foreground">
                        {internalData.credits || 0} credits available
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 ml-auto" />
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Quick Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => setShowNotificationPreferences(true)}
                    disabled
                  >
                    <Bell className="h-4 w-4 mr-2" />
                    Notification Preferences
                    <ChevronRight className="h-4 w-4 ml-auto" />
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => setShowPrivacySettings(true)}
                  >
                    <Shield className="h-4 w-4 mr-2" />
                    Privacy Settings
                    <ChevronRight className="h-4 w-4 ml-auto" />
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Account Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => {
                      if (user?.password) {
                        setShowChangePassword(true);
                      } else {
                        // Ensure email is set before opening add password dialog
                        if (!addPasswordEmail && (user?.email || internalData?.email)) {
                          setAddPasswordEmail(user?.email || internalData?.email || '');
                        }
                        setShowAddPassword(true);
                      }
                    }}
                  >
                    <Lock className="h-4 w-4 mr-2" />
                    {user?.password ? 'Update Password' : 'Add Password'}
                    <ChevronRight className="h-4 w-4 ml-auto" />
                  </Button>
                  <Button variant="outline" className="w-full justify-start" disabled>
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Contact Support
                    <ChevronRight className="h-4 w-4 ml-auto" />
                  </Button>
                  {onSignOut && (
                    <Button
                      variant="destructive"
                      className="w-full justify-start"
                      onClick={onSignOut ?? handleSignOutClick}
                    >
                      <LogOut className="h-4 w-4 mr-2" />
                      Sign Out
                    </Button>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        );

      case 'start-interview':
        return <PracticeInterviews data={internalData} updateData={(d: any) => { setInternalData(d); updateUserData?.(d); }} />;

      case 'interview-history':
        return <InterviewHistory />;

      default:
        return null;
    }
  };
  // return <button onClick={handleCheckout}>Pay Now 💳</button>;


  return (
    <div className="flex h-screen overflow-hidden">
      {/* Mobile Menu Button */}
      <Button
        variant="outline"
        size="sm"
        className="fixed top-4 left-4 z-50 lg:hidden"
        onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
      >
        {mobileSidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
      </Button>

      {/* Sidebar */}
      <div
        className={`
          fixed lg:sticky top-0 left-0 h-screen bg-sidebar border-r border-sidebar-border z-40
          transition-all duration-300 ease-in-out
          ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          ${sidebarCollapsed ? 'lg:w-16' : 'lg:w-64'}
          w-64
        `}
      >
        <div className="h-full flex flex-col">
          {/* Sidebar Header */}
          <div className="p-4 border-b border-sidebar-border flex items-center justify-between">
            {!sidebarCollapsed && (
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-br from-[#FF7900] to-[#07A3D1] rounded-lg flex items-center justify-center">
                  <div className="w-4 h-4 bg-white rounded-sm opacity-90"></div>
                </div>
                <span className="text-sm">
                  <span className="bg-gradient-to-r from-[#FF7900] to-[#07A3D1] bg-clip-text text-transparent">
                    myndQ
                  </span>
                </span>
              </div>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="hidden lg:flex"
            >
              {sidebarCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </Button>
          </div>

          {/* User Profile Section */}
          {!sidebarCollapsed && (
            <div className="p-4 border-b border-sidebar-border">
              <div className="flex items-center space-x-3">
                <Avatar>
                  <AvatarImage src={user?.avatar_url} />
                  <AvatarFallback className="bg-gradient-to-br from-[#FF7900] to-[#07A3D1] text-white">
                    <User className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate">{internalData?.legalFirstName} {internalData?.legalLastName}</p>
                  <p className="text-xs text-muted-foreground truncate">{internalData?.email}</p>
                </div>
              </div>
              <div className="mt-3">
                <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                  <span>Steps Completed</span>
                  <span>{getCompletedStepsCount()}/7</span>
                </div>
                <Progress value={(getCompletedStepsCount() / 7) * 100} className="h-1.5" />
              </div>
            </div>
          )}

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto p-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              const isProfileMenu = item.id === 'profile';
              const isPracticeInterviewsMenu = item.id === 'practice-interviews';
              const anyStepActive = profileSubItems.some(subItem => activeView === subItem.id);
              const anyPracticeInterviewActive = practiceInterviewsSubItems.some(subItem => activeView === subItem.id);
              const allStepsCompleted = getCompletedStepsCount() === profileSubItems.length;

              return (
                <div key={item.id}>
                  <button
                    onClick={() => !item.disabled && handleNavigation(item.id)}
                    disabled={item.disabled}
                    className={`
                      w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg mb-1
                      transition-all duration-200 relative
                      ${item.disabled 
                        ? 'text-muted-foreground cursor-not-allowed opacity-50'
                        : (isActive || (isProfileMenu && anyStepActive) || (isPracticeInterviewsMenu && anyPracticeInterviewActive))
                          ? 'bg-gradient-to-r from-[#FF7900] to-[#07A3D1] text-white shadow-md'
                          : 'text-sidebar-foreground hover:bg-sidebar-accent/10'
                      }
                    `}
                  >
                    <Icon className="w-5 h-5 flex-shrink-0" />
                    {!sidebarCollapsed && (
                      <>
                        <span className="text-sm flex-1 text-left">{item.label}</span>
                        {item.badge && (
                          <Badge className="text-xs bg-white/20 hover:bg-white/30 flex-shrink-0">
                            {item.badge}
                          </Badge>
                        )}
                        {isProfileMenu && (
                          <div className="flex items-center space-x-1 flex-shrink-0">
                            {allStepsCompleted && (
                              <CheckCircle className="w-4 h-4 text-white" />
                            )}
                            <ChevronRight className={`w-4 h-4 transition-transform ${profileMenuExpanded ? 'rotate-90' : ''}`} />
                          </div>
                        )}
                        {isPracticeInterviewsMenu && (
                          <div className="flex items-center space-x-1 flex-shrink-0">
                            <ChevronRight className={`w-4 h-4 transition-transform ${practiceInterviewsMenuExpanded ? 'rotate-90' : ''}`} />
                          </div>
                        )}
                      </>
                    )}
                    {sidebarCollapsed && isProfileMenu && allStepsCompleted && (
                      <div className="absolute top-1 right-1 w-2 h-2 bg-green-600 rounded-full" />
                    )}
                  </button>

                  {/* Profile Sub-items */}
                  {isProfileMenu && profileMenuExpanded && !sidebarCollapsed && !item.disabled && (
                    <div className="ml-4 mt-1 space-y-1">
                      {profileSubItems.map((subItem) => {
                        const SubIcon = subItem.icon;
                        const isSubActive = activeView === subItem.id;
                        const isCompleted = getStepCompletion(subItem.id);

                        return (
                          <button
                            key={subItem.id}
                            onClick={() => handleNavigation(subItem.id)}
                            className={`
                              w-full flex items-center space-x-3 px-3 py-2 rounded-lg
                              transition-all duration-200 relative text-sm
                              ${isSubActive
                                ? 'bg-sidebar-accent/20 text-sidebar-accent border-l-2 border-sidebar-accent'
                                : 'text-sidebar-foreground hover:bg-sidebar-accent/5'
                              }
                            `}
                          >
                            <SubIcon className="w-4 h-4 flex-shrink-0" />
                            <span className="flex-1 text-left text-xs">{subItem.label}</span>
                            {isCompleted && !isSubActive && (
                              <CheckCircle className="w-3.5 h-3.5 text-green-600 flex-shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Practice Interviews Sub-items */}
                  {isPracticeInterviewsMenu && practiceInterviewsMenuExpanded && !sidebarCollapsed && !item.disabled && (
                    <div className="ml-4 mt-1 space-y-1">
                      {practiceInterviewsSubItems.map((subItem) => {
                        const SubIcon = subItem.icon;
                        const isSubActive = activeView === subItem.id;

                        return (
                          <button
                            key={subItem.id}
                            onClick={() => handleNavigation(subItem.id)}
                            className={`
                              w-full flex items-center space-x-3 px-3 py-2 rounded-lg
                              transition-all duration-200 relative text-sm
                              ${isSubActive
                                ? 'bg-sidebar-accent/20 text-sidebar-accent border-l-2 border-sidebar-accent'
                                : 'text-sidebar-foreground hover:bg-sidebar-accent/5'
                              }
                            `}
                          >
                            <SubIcon className="w-4 h-4 flex-shrink-0" />
                            <span className="flex-1 text-left text-xs">{subItem.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Notifications Badge in Sidebar */}
          {!sidebarCollapsed && (
            <div className="p-4 border-t border-sidebar-border">
              <Button variant="outline" size="sm" className="w-full justify-start">
                <Bell className="h-4 w-4 mr-2" />
                Notifications
                <Badge variant="destructive" className="ml-auto">3</Badge>
              </Button>
            </div>
          )}

          {/* Sign Out */}
          <div className="p-2 border-t border-sidebar-border">
            {/* {onSignOut && ( */}
              <button
                onClick={onSignOut ?? handleSignOutClick}
                className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-destructive hover:bg-destructive/10 transition-colors"
              >
                <LogOut className="w-5 h-5 flex-shrink-0" />
                {!sidebarCollapsed && (
                  <span className="text-sm">Sign Out</span>
                )}
              </button>
            {/* )} */}
          </div>
        </div>
      </div>

      {/* Mobile Overlay */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        <div className="container mx-auto p-6 lg:p-8">
          {renderContent()}
        </div>
      </div>

      {/* Change Password Dialog */}
      <Dialog open={showChangePassword} onOpenChange={setShowChangePassword}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#FF7900]/10 to-[#07A3D1]/10 flex items-center justify-center">
                <Lock className="w-5 h-5 text-[#07A3D1]" />
              </div>
              Update Password
            </DialogTitle>
            <DialogDescription>
              Enter your current password and choose a new one. Password must be at least 8 characters long.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Current Password */}
            <div className="space-y-2">
              <Label htmlFor="current-password">Current Password</Label>
              <div className="relative">
                <Input
                  id="current-password"
                  type={showCurrentPassword ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showCurrentPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div className="space-y-2">
              <Label htmlFor="new-password">New Password</Label>
              <div className="relative">
                <Input
                  id="new-password"
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showNewPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm New Password</Label>
              <div className="relative">
                <Input
                  id="confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {passwordError && (
              <Alert variant="destructive">
                <AlertDescription>{passwordError}</AlertDescription>
              </Alert>
            )}

            {/* Success Message */}
            {passwordSuccess && (
              <Alert className="border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-800">
                <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                <AlertDescription className="text-green-700 dark:text-green-400">
                  Password changed successfully!
                </AlertDescription>
              </Alert>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowChangePassword(false);
                setCurrentPassword('');
                setNewPassword('');
                setConfirmPassword('');
                setPasswordError('');
                setPasswordSuccess(false);
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleChangePassword}
              className="bg-gradient-to-r from-[#FF7900] to-[#07A3D1] hover:opacity-90"
              disabled={passwordSuccess}
            >
              Update Password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Password Dialog */}
      <Dialog open={showAddPassword} onOpenChange={setShowAddPassword}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#FF7900]/10 to-[#07A3D1]/10 flex items-center justify-center">
                <Lock className="w-5 h-5 text-[#07A3D1]" />
              </div>
              Add Password
            </DialogTitle>
            <DialogDescription>
              Set up a password for your account. Password must be at least 8 characters long.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="add-password-email">Email</Label>
              <Input
                id="add-password-email"
                type="email"
                value={addPasswordEmail}
                onChange={(e) => setAddPasswordEmail(e.target.value)}
                placeholder="Enter your email"
              />
            </div>

            {/* Password */}
            <div className="space-y-2">
              <Label htmlFor="add-password-password">Password</Label>
              <div className="relative">
                <Input
                  id="add-password-password"
                  type={showAddPasswordPassword ? "text" : "password"}
                  value={addPasswordPassword}
                  onChange={(e) => setAddPasswordPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowAddPasswordPassword(!showAddPasswordPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showAddPasswordPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="space-y-2">
              <Label htmlFor="add-password-confirm">Confirm Password</Label>
              <div className="relative">
                <Input
                  id="add-password-confirm"
                  type={showAddPasswordConfirmPassword ? "text" : "password"}
                  value={addPasswordConfirmPassword}
                  onChange={(e) => setAddPasswordConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowAddPasswordConfirmPassword(!showAddPasswordConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showAddPasswordConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {addPasswordError && (
              <Alert variant="destructive">
                <AlertDescription>{addPasswordError}</AlertDescription>
              </Alert>
            )}

            {/* Success Message */}
            {addPasswordSuccess && (
              <Alert className="border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-800">
                <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                <AlertDescription className="text-green-700 dark:text-green-400">
                  Password added successfully!
                </AlertDescription>
              </Alert>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowAddPassword(false);
                setAddPasswordEmail('');
                setAddPasswordPassword('');
                setAddPasswordConfirmPassword('');
                setAddPasswordError('');
                setAddPasswordSuccess(false);
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddPassword}
              className="bg-gradient-to-r from-[#FF7900] to-[#07A3D1] hover:opacity-90"
              disabled={addPasswordSuccess}
            >
              Add Password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Notification Preferences Dialog */}
      <Dialog open={showNotificationPreferences} onOpenChange={setShowNotificationPreferences}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#FF7900]/10 to-[#07A3D1]/10 flex items-center justify-center">
                <Bell className="w-5 h-5 text-[#07A3D1]" />
              </div>
              Notification Preferences
            </DialogTitle>
            <DialogDescription>
              Choose how you want to be notified about updates, opportunities, and activities.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Email Notifications */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500/10 to-blue-600/10 flex items-center justify-center">
                  <MessageSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h4 className="font-medium">Email Notifications</h4>
                  <p className="text-xs text-muted-foreground">Receive updates via email</p>
                </div>
              </div>
              <div className="space-y-3 pl-10">
                <div className="flex items-center justify-between py-2 border-b border-border/50">
                  <div className="flex-1">
                    <Label htmlFor="email-job-matches" className="cursor-pointer">
                      Job Matches
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      New opportunities that match your profile
                    </p>
                  </div>
                  <Switch
                    id="email-job-matches"
                    checked={notificationPreferences.emailNotifications.jobMatches}
                    onCheckedChange={(checked) =>
                      setNotificationPreferences({
                        ...notificationPreferences,
                        emailNotifications: {
                          ...notificationPreferences.emailNotifications,
                          jobMatches: checked,
                        },
                      })
                    }
                  />
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border/50">
                  <div className="flex-1">
                    <Label htmlFor="email-interview-reminders" className="cursor-pointer">
                      Interview Reminders
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Reminders for upcoming practice interviews
                    </p>
                  </div>
                  <Switch
                    id="email-interview-reminders"
                    checked={notificationPreferences.emailNotifications.interviewReminders}
                    onCheckedChange={(checked) =>
                      setNotificationPreferences({
                        ...notificationPreferences,
                        emailNotifications: {
                          ...notificationPreferences.emailNotifications,
                          interviewReminders: checked,
                        },
                      })
                    }
                  />
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border/50">
                  <div className="flex-1">
                    <Label htmlFor="email-profile-updates" className="cursor-pointer">
                      Profile Updates
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Changes to your profile and verification status
                    </p>
                  </div>
                  <Switch
                    id="email-profile-updates"
                    checked={notificationPreferences.emailNotifications.profileUpdates}
                    onCheckedChange={(checked) =>
                      setNotificationPreferences({
                        ...notificationPreferences,
                        emailNotifications: {
                          ...notificationPreferences.emailNotifications,
                          profileUpdates: checked,
                        },
                      })
                    }
                  />
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border/50">
                  <div className="flex-1">
                    <Label htmlFor="email-weekly-digest" className="cursor-pointer">
                      Weekly Digest
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Weekly summary of your activity and opportunities
                    </p>
                  </div>
                  <Switch
                    id="email-weekly-digest"
                    checked={notificationPreferences.emailNotifications.weeklyDigest}
                    onCheckedChange={(checked) =>
                      setNotificationPreferences({
                        ...notificationPreferences,
                        emailNotifications: {
                          ...notificationPreferences.emailNotifications,
                          weeklyDigest: checked,
                        },
                      })
                    }
                  />
                </div>
                <div className="flex items-center justify-between py-2">
                  <div className="flex-1">
                    <Label htmlFor="email-marketing" className="cursor-pointer">
                      Marketing Emails
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Tips, news, and promotional content
                    </p>
                  </div>
                  <Switch
                    id="email-marketing"
                    checked={notificationPreferences.emailNotifications.marketingEmails}
                    onCheckedChange={(checked) =>
                      setNotificationPreferences({
                        ...notificationPreferences,
                        emailNotifications: {
                          ...notificationPreferences.emailNotifications,
                          marketingEmails: checked,
                        },
                      })
                    }
                  />
                </div>
              </div>
            </div>

            {/* Push Notifications */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#FF7900]/10 to-[#FF7900]/20 flex items-center justify-center">
                  <Bell className="w-4 h-4 text-[#FF7900]" />
                </div>
                <div>
                  <h4 className="font-medium">Push Notifications</h4>
                  <p className="text-xs text-muted-foreground">Browser and mobile notifications</p>
                </div>
              </div>
              <div className="space-y-3 pl-10">
                <div className="flex items-center justify-between py-2 border-b border-border/50">
                  <div className="flex-1">
                    <Label htmlFor="push-job-matches" className="cursor-pointer">
                      Job Matches
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Instant alerts for new matching opportunities
                    </p>
                  </div>
                  <Switch
                    id="push-job-matches"
                    checked={notificationPreferences.pushNotifications.jobMatches}
                    onCheckedChange={(checked) =>
                      setNotificationPreferences({
                        ...notificationPreferences,
                        pushNotifications: {
                          ...notificationPreferences.pushNotifications,
                          jobMatches: checked,
                        },
                      })
                    }
                  />
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border/50">
                  <div className="flex-1">
                    <Label htmlFor="push-interview-reminders" className="cursor-pointer">
                      Interview Reminders
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Alerts before scheduled interviews
                    </p>
                  </div>
                  <Switch
                    id="push-interview-reminders"
                    checked={notificationPreferences.pushNotifications.interviewReminders}
                    onCheckedChange={(checked) =>
                      setNotificationPreferences({
                        ...notificationPreferences,
                        pushNotifications: {
                          ...notificationPreferences.pushNotifications,
                          interviewReminders: checked,
                        },
                      })
                    }
                  />
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border/50">
                  <div className="flex-1">
                    <Label htmlFor="push-messages" className="cursor-pointer">
                      Messages
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      New messages from recruiters and employers
                    </p>
                  </div>
                  <Switch
                    id="push-messages"
                    checked={notificationPreferences.pushNotifications.messages}
                    onCheckedChange={(checked) =>
                      setNotificationPreferences({
                        ...notificationPreferences,
                        pushNotifications: {
                          ...notificationPreferences.pushNotifications,
                          messages: checked,
                        },
                      })
                    }
                  />
                </div>
                <div className="flex items-center justify-between py-2">
                  <div className="flex-1">
                    <Label htmlFor="push-profile-views" className="cursor-pointer">
                      Profile Views
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      When someone views your profile
                    </p>
                  </div>
                  <Switch
                    id="push-profile-views"
                    checked={notificationPreferences.pushNotifications.profileViews}
                    onCheckedChange={(checked) =>
                      setNotificationPreferences({
                        ...notificationPreferences,
                        pushNotifications: {
                          ...notificationPreferences.pushNotifications,
                          profileViews: checked,
                        },
                      })
                    }
                  />
                </div>
              </div>
            </div>

            {/* SMS Notifications */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#07A3D1]/10 to-[#07A3D1]/20 flex items-center justify-center">
                  <MessageSquare className="w-4 h-4 text-[#07A3D1]" />
                </div>
                <div>
                  <h4 className="font-medium">SMS Notifications</h4>
                  <p className="text-xs text-muted-foreground">Text message alerts</p>
                </div>
              </div>
              <div className="space-y-3 pl-10">
                <div className="flex items-center justify-between py-2 border-b border-border/50">
                  <div className="flex-1">
                    <Label htmlFor="sms-interview-reminders" className="cursor-pointer">
                      Interview Reminders
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      SMS alerts before scheduled interviews
                    </p>
                  </div>
                  <Switch
                    id="sms-interview-reminders"
                    checked={notificationPreferences.smsNotifications.interviewReminders}
                    onCheckedChange={(checked) =>
                      setNotificationPreferences({
                        ...notificationPreferences,
                        smsNotifications: {
                          ...notificationPreferences.smsNotifications,
                          interviewReminders: checked,
                        },
                      })
                    }
                  />
                </div>
                <div className="flex items-center justify-between py-2">
                  <div className="flex-1">
                    <Label htmlFor="sms-urgent-alerts" className="cursor-pointer">
                      Urgent Alerts
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Critical account and security notifications
                    </p>
                  </div>
                  <Switch
                    id="sms-urgent-alerts"
                    checked={notificationPreferences.smsNotifications.urgentAlerts}
                    onCheckedChange={(checked) =>
                      setNotificationPreferences({
                        ...notificationPreferences,
                        smsNotifications: {
                          ...notificationPreferences.smsNotifications,
                          urgentAlerts: checked,
                        },
                      })
                    }
                  />
                </div>
              </div>
            </div>

            {/* Success Message */}
            {notificationSuccess && (
              <Alert className="border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-800">
                <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                <AlertDescription className="text-green-700 dark:text-green-400">
                  Notification preferences saved successfully!
                </AlertDescription>
              </Alert>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowNotificationPreferences(false);
                setNotificationSuccess(false);
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveNotificationPreferences}
              className="bg-gradient-to-r from-[#FF7900] to-[#07A3D1] hover:opacity-90"
              disabled={notificationSuccess}
            >
              Save Preferences
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Privacy Settings Dialog */}
      <Dialog open={showPrivacySettings} onOpenChange={setShowPrivacySettings}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#FF7900]/10 to-[#07A3D1]/10 flex items-center justify-center">
                <Shield className="w-5 h-5 text-[#07A3D1]" />
              </div>
              Privacy Settings
            </DialogTitle>
            <DialogDescription>
              Control how your information is shared and who can see your profile.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Loading State */}
            {privacyLoading && !privacyError ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#FF7900]"></div>
                <span className="ml-2 text-muted-foreground">Loading privacy settings...</span>
              </div>
            ) : (
              <>
                {/* Profile Visibility */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500/10 to-blue-600/10 flex items-center justify-center">
                  <UserCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h4 className="font-medium">Profile Visibility</h4>
                  <p className="text-xs text-muted-foreground">Control who can see your profile</p>
                </div>
              </div>
              <RadioGroup
                value={privacySettings.profileVisibility}
                onValueChange={(value) =>
                  setPrivacySettings({
                    ...privacySettings,
                    profileVisibility: value,
                  })
                }
                className="pl-10 space-y-3"
              >
                <div className="flex items-center space-x-3 py-2 border-b border-border/50">
                  <RadioGroupItem value="public" id="visibility-public" />
                  <Label htmlFor="visibility-public" className="flex-1 cursor-pointer">
                    <div>Public</div>
                    <p className="text-xs text-muted-foreground">
                      Anyone can view your profile and activity
                    </p>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 py-2 border-b border-border/50">
                  <RadioGroupItem value="connections" id="visibility-connections" />
                  <Label htmlFor="visibility-connections" className="flex-1 cursor-pointer">
                    <div>Connections Only</div>
                    <p className="text-xs text-muted-foreground">
                      Only your connections can view your full profile
                    </p>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 py-2">
                  <RadioGroupItem value="private" id="visibility-private" />
                  <Label htmlFor="visibility-private" className="flex-1 cursor-pointer">
                    <div>Private</div>
                    <p className="text-xs text-muted-foreground">
                      Your profile is hidden from searches and other users
                    </p>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <Separator />

            {/* Search & Discovery */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500/10 to-purple-600/10 flex items-center justify-center">
                  <SearchCheck className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <h4 className="font-medium">Search & Discovery</h4>
                  <p className="text-xs text-muted-foreground">How others can find you</p>
                </div>
              </div>
              <div className="space-y-3 pl-10">
                <div className="flex items-center justify-between py-2 border-b border-border/50">
                  <div className="flex-1">
                    <Label htmlFor="search-engine-indexing" className="cursor-pointer">
                      Search Engine Indexing
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Allow search engines like Google to index your profile
                    </p>
                  </div>
                  <Switch
                    id="search-engine-indexing"
                    checked={privacySettings.searchEngineIndexing}
                    onCheckedChange={(checked) =>
                      setPrivacySettings({
                        ...privacySettings,
                        searchEngineIndexing: checked,
                      })
                    }
                  />
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border/50">
                  <div className="flex-1">
                    <Label htmlFor="show-in-search" className="cursor-pointer">
                      Show Profile in Search
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Make your profile discoverable in platform searches
                    </p>
                  </div>
                  <Switch
                    id="show-in-search"
                    checked={privacySettings.showProfileInSearch}
                    onCheckedChange={(checked) =>
                      setPrivacySettings({
                        ...privacySettings,
                        showProfileInSearch: checked,
                      })
                    }
                  />
                </div>
                <div className="flex items-center justify-between py-2">
                  <div className="flex-1">
                    <Label htmlFor="allow-recommendations" className="cursor-pointer">
                      Allow Recommendations
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Let us recommend your profile to potential employers
                    </p>
                  </div>
                  <Switch
                    id="allow-recommendations"
                    checked={privacySettings.allowRecommendations}
                    onCheckedChange={(checked) =>
                      setPrivacySettings({
                        ...privacySettings,
                        allowRecommendations: checked,
                      })
                    }
                  />
                </div>
              </div>
            </div>

            <Separator />

            {/* Activity & Data */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#FF7900]/10 to-[#FF7900]/20 flex items-center justify-center">
                  <Database className="w-4 h-4 text-[#FF7900]" />
                </div>
                <div>
                  <h4 className="font-medium">Activity & Data Collection</h4>
                  <p className="text-xs text-muted-foreground">Control data usage and sharing</p>
                </div>
              </div>
              <div className="space-y-3 pl-10">
                <div className="flex items-center justify-between py-2 border-b border-border/50">
                  <div className="flex-1">
                    <Label htmlFor="activity-status" className="cursor-pointer">
                      Show Activity Status
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Let others see when you're active on the platform
                    </p>
                  </div>
                  <Switch
                    id="activity-status"
                    checked={privacySettings.showActivityStatus}
                    onCheckedChange={(checked) =>
                      setPrivacySettings({
                        ...privacySettings,
                        showActivityStatus: checked,
                      })
                    }
                  />
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border/50">
                  <div className="flex-1">
                    <Label htmlFor="data-analytics" className="cursor-pointer">
                      Allow Data Analytics
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Help us improve by sharing anonymous usage data
                    </p>
                  </div>
                  <Switch
                    id="data-analytics"
                    checked={privacySettings.allowDataAnalytics}
                    onCheckedChange={(checked) =>
                      setPrivacySettings({
                        ...privacySettings,
                        allowDataAnalytics: checked,
                      })
                    }
                  />
                </div>
                <div className="flex items-center justify-between py-2">
                  <div className="flex-1">
                    <Label htmlFor="third-party-sharing" className="cursor-pointer">
                      Third-Party Data Sharing
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Allow sharing data with partner services
                    </p>
                  </div>
                  <Switch
                    id="third-party-sharing"
                    checked={privacySettings.thirdPartyDataSharing}
                    onCheckedChange={(checked) =>
                      setPrivacySettings({
                        ...privacySettings,
                        thirdPartyDataSharing: checked,
                      })
                    }
                  />
                </div>
              </div>
            </div>

            <Separator />

            {/* Data Retention */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#07A3D1]/10 to-[#07A3D1]/20 flex items-center justify-center">
                  <Clock className="w-4 h-4 text-[#07A3D1]" />
                </div>
                <div>
                  <h4 className="font-medium">Data Retention</h4>
                  <p className="text-xs text-muted-foreground">How long we keep your activity data</p>
                </div>
              </div>
              <RadioGroup
                value={privacySettings.dataRetention}
                onValueChange={(value) =>
                  setPrivacySettings({
                    ...privacySettings,
                    dataRetention: value,
                  })
                }
                className="pl-10 space-y-3"
              >
                <div className="flex items-center space-x-3 py-2 border-b border-border/50">
                  <RadioGroupItem value="3months" id="retention-3months" />
                  <Label htmlFor="retention-3months" className="flex-1 cursor-pointer">
                    <div>3 Months</div>
                    <p className="text-xs text-muted-foreground">
                      Delete activity data after 3 months
                    </p>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 py-2 border-b border-border/50">
                  <RadioGroupItem value="1years" id="retention-1years" />
                  <Label htmlFor="retention-1years" className="flex-1 cursor-pointer">
                    <div>1 Year</div>
                    <p className="text-xs text-muted-foreground">
                      Keep activity data for one year
                    </p>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 py-2 border-b border-border/50">
                  <RadioGroupItem value="2years" id="retention-2years" />
                  <Label htmlFor="retention-2years" className="flex-1 cursor-pointer">
                    <div>2 Years</div>
                    <p className="text-xs text-muted-foreground">
                      Keep activity data for two years
                    </p>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 py-2">
                  <RadioGroupItem value="forever" id="retention-forever" />
                  <Label htmlFor="retention-forever" className="flex-1 cursor-pointer">
                    <div>Keep Forever</div>
                    <p className="text-xs text-muted-foreground">
                      Never automatically delete activity data
                    </p>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <Separator />

            {/* Account Data Actions */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500/10 to-amber-600/10 flex items-center justify-center">
                  <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <h4 className="font-medium">Account Data</h4>
                  <p className="text-xs text-muted-foreground">Manage your data and account</p>
                </div>
              </div>
              <div className="space-y-3 pl-10">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setShowShareProfile(true)}
                >
                  <Share className="h-4 w-4 mr-2" />
                  Share Profile
                  <span className="ml-auto text-xs text-muted-foreground">Share with others</span>
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={handleDownloadMyData}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download My Data
                  <span className="ml-auto text-xs text-muted-foreground">Export all data</span>
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start text-destructive hover:text-destructive"
                  onClick={() => setShowDeleteAccount(true)}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Account
                  <span className="ml-auto text-xs text-muted-foreground">Permanent</span>
                </Button>
              </div>
            </div>

            {/* Error Message */}
            {/* {privacyError && (
              <Alert variant="destructive">
                <AlertDescription>{privacyError}</AlertDescription>
              </Alert>
            )} */}

                {/* Success Message */}
                {privacySuccess && (
                  <Alert className="border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-800">
                    <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                    <AlertDescription className="text-green-700 dark:text-green-400">
                      Privacy settings saved successfully!
                    </AlertDescription>
                  </Alert>
                )}
              </>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowPrivacySettings(false);
                setPrivacySuccess(false);
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSavePrivacySettings}
              className="bg-gradient-to-r from-[#FF7900] to-[#07A3D1] hover:opacity-90"
              disabled={privacySuccess || privacyLoading}
            >
              {privacyLoading ? 'Saving...' : 'Save Settings'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Account Confirm Dialog */}
      <Dialog open={showDeleteAccount} onOpenChange={setShowDeleteAccount}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <div className="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </div>
              Delete Account
            </DialogTitle>
            <DialogDescription>
              This action is permanent. All your data will be deleted and you will be signed out.
            </DialogDescription>
          </DialogHeader>

          {deleteAccountError && (
            <Alert variant="destructive">
              <AlertDescription>{deleteAccountError}</AlertDescription>
            </Alert>
          )}

          <div className="text-sm text-muted-foreground">
            Please confirm you want to delete your account. This cannot be undone.
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowDeleteAccount(false);
                setDeleteAccountError('');
              }}
              disabled={isDeletingAccount}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteAccount}
              disabled={isDeletingAccount}
            >
              {isDeletingAccount ? 'Deleting…' : 'Delete Account'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Share Profile Dialog */}
      <ShareProfile
        open={showShareProfile}
        onOpenChange={setShowShareProfile}
        profileId={user?.id || 'unknown'}
        isPublic={privacySettings.shareProfile}
        onTogglePublic={handleToggleShareProfile}
        userData={internalData}
      />
      <Toaster position="top-right" />
    </div>
  );
}
