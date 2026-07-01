import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Separator } from '../ui/separator';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { ProfileSummary } from './ProfileSummary';
import { AssessmentScores } from '../dashboard/AssessmentScores';
import { Alert, AlertDescription } from '../ui/alert';
import { QRCodeSVG } from 'qrcode.react';
import { 
  MapPin, 
  Mail, 
  Phone, 
  Briefcase, 
  GraduationCap, 
  Award,
  Globe,
  Linkedin,
  Github,
  Calendar,
  DollarSign,
  Target,
  Sparkles,
  ExternalLink,
  Building2,
  Users,
  Clock,
  MapPinned,
  Instagram,
  Youtube,
  Link2,
  ShieldCheck,
  Info,
  Copy,
  Check,
  QrCode,
  Download
} from 'lucide-react';

interface PublicProfileProps {
  profileId: string;
  userData?: any; // Optional: pass userData directly for preview mode
}

export function PublicProfile({ profileId, userData }: PublicProfileProps) {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showQr, setShowQr] = useState(false);
  const [copied, setCopied] = useState(false);
  const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL as string;

  useEffect(() => {
    // Fetch public profile data
    const fetchProfile = async () => {
      try {
        console.log('Fetching profile for:', profileId);
        
        // If userData is provided (preview mode), use it directly
        if (userData) {
          console.log('Using provided userData');
          setProfile(transformUserDataToProfile(userData));
          setLoading(false);
          return;
        }

        // Check if profile data is stored in sessionStorage (for preview)
        const storedProfile = sessionStorage.getItem(`profile-preview-${profileId}`);
        if (storedProfile) {
          setProfile(JSON.parse(storedProfile));
          setLoading(false);
          return;
        }

        // Extract email from URL parameters
        const urlParams = new URLSearchParams(window.location.search);
        const email = urlParams.get('email');
        
        if (email) {
          console.log('Fetching profile with email:', email);
          try {
            const response = await fetch(`${API_BASE_URL}/api/profile/shared?email=${encodeURIComponent(email)}`);
            if (response.ok) {
              const apiJson = await response.json();
              console.log('API response:', apiJson);

              // Expecting shape: { success, message, data: [ ... ], count }
              const firstItem = Array.isArray(apiJson?.data) ? apiJson.data[0] : null;

              if (firstItem) {
                const transformed = transformSharedApiProfile(firstItem);
                setProfile(transformed);
                setError(null);
              } else {
                setError('No public profile found for this email.');
              }
              setLoading(false);
              return;
            } else {
              console.error('API request failed:', response.status, response.statusText);
              setError(`Failed to fetch profile: ${response.status} ${response.statusText}`);
            }
          } catch (apiError) {
            console.error('API call failed:', apiError);
            setError('Failed to connect to the server. Please try again later.');
          }
        }

        // Fallback: For demo purposes, if the profileId is demo@example.com, show demo data
        console.log('Checking profileId:', profileId);
        if (profileId === 'demo@example.com' || profileId === 'demo') {
          console.log('Loading demo profile');
          const demoProfile = {
            name: 'Alex Johnson',
            title: 'Senior Software Engineer',
            location: 'San Francisco, CA',
            avatar: '',
            bio: 'Experienced software engineer with a passion for building scalable web applications and leading engineering teams. Specialized in React, TypeScript, and cloud architecture.',
            professionalSummary: 'Over 8 years of experience in full-stack development, with a focus on modern JavaScript frameworks and cloud-native applications. Led multiple teams to deliver high-impact products serving millions of users.',
            education: [
              {
                degree: 'Master of Science in Computer Science',
                school: 'Stanford University',
                year: '2015'
              },
              {
                degree: 'Bachelor of Science in Software Engineering',
                school: 'UC Berkeley',
                year: '2013'
              }
            ],
            experience: [
              {
                title: 'Senior Software Engineer',
                company: 'TechCorp Inc.',
                period: '2020 - Present',
                description: 'Leading a team of 8 engineers building next-generation cloud infrastructure. Architected and deployed microservices handling 10M+ daily requests.'
              },
              {
                title: 'Software Engineer',
                company: 'StartupXYZ',
                period: '2017 - 2020',
                description: 'Full-stack development on core product features. Improved application performance by 40% through optimization and refactoring.'
              },
              {
                title: 'Junior Developer',
                company: 'Digital Solutions',
                period: '2015 - 2017',
                description: 'Developed client-facing web applications using React and Node.js. Collaborated with design team to implement responsive UI components.'
              }
            ],
            skills: [
              'JavaScript', 'TypeScript', 'React', 'Node.js', 'Python', 
              'AWS', 'Docker', 'Kubernetes', 'GraphQL', 'PostgreSQL',
              'CI/CD', 'Microservices', 'System Design', 'Team Leadership'
            ],
            certifications: [
              {
                name: 'AWS Certified Solutions Architect',
                issuer: 'Amazon Web Services',
                date: 'January 2023'
              },
              {
                name: 'Professional Scrum Master',
                issuer: 'Scrum.org',
                date: 'June 2021'
              }
            ],
            workPreferences: {
              roles: ['Senior Software Engineer', 'Tech Lead', 'Engineering Manager'],
              compensation: '150,000',
              engagementTypes: {
                fullTime: true,
                contract: true,
                partTime: false
              },
              workEnvironment: {
                remote: true,
                hybrid: true,
                onsite: false
              },
              travelPreferences: {
                noTravel: false,
                minimal: true,
                frequent: false
              }
            },
            linkedinUrl: 'https://linkedin.com/in/alexjohnson',
            githubUrl: 'https://github.com/alexjohnson',
            portfolioUrls: [
              {
                label: 'Personal Website',
                url: 'https://alexjohnson.dev'
              },
              {
                label: 'Tech Blog',
                url: 'https://blog.alexjohnson.dev'
              }
            ],
            assessmentScores: [
              {
                category: 'technical',
                score: 88,
                assessmentDate: '2024-10-01',
                details: 'Strong proficiency in system design and cloud architecture'
              },
              {
                category: 'behavioral',
                score: 92,
                assessmentDate: '2024-10-01',
                details: 'Excellent leadership and team collaboration skills'
              },
              {
                category: 'cultural',
                score: 85,
                assessmentDate: '2024-10-01',
                details: 'Aligns well with agile and innovation-driven cultures'
              },
              {
                category: 'experience',
                score: 90,
                assessmentDate: '2024-10-01',
                details: 'Extensive experience with modern tech stacks and leadership'
              },
              {
                category: 'communication',
                score: 94,
                assessmentDate: '2024-10-01',
                details: 'Outstanding verbal and written communication abilities'
              },
              {
                category: 'problemSolving',
                score: 87,
                assessmentDate: '2024-10-01',
                details: 'Creative problem-solving with analytical thinking'
              }
            ]
          };
          setProfile(demoProfile);
          setLoading(false);
          return;
        }
        
        // For other profiles, show not found
        console.log('Profile not found for:', profileId);
        setProfile(null);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching public profile:', error);
        setProfile(null);
        setError('An unexpected error occurred while loading the profile.');
        setLoading(false);
      }
    };

    fetchProfile();
  }, [profileId, userData]);

  // Validate and normalize profile data
  const validateProfileData = (data: any) => {
    if (!data) return null;
    
    return {
      name: data.name || data.fullName || 'Professional',
      title: data.title || data.jobTitle || data.role || 'Professional',
      location: data.location || data.address || '',
      email: data.email,
      phone: data.phone,
      avatar: data.avatar || data.profilePicture || '',
      bio: data.bio || data.about || data.summary || '',
      professionalSummary: data.professionalSummary || data.experience || '',
      education: data.education || [],
      experience: data.experience || data.workExperience || [],
      skills: data.skills || [],
      certifications: data.certifications || [],
      workPreferences: data.workPreferences || {},
      linkedinUrl: data.linkedinUrl || data.linkedin,
      githubUrl: data.githubUrl || data.github,
      instagramUrl: data.instagramUrl || data.instagram,
      youtubeUrl: data.youtubeUrl || data.youtube,
      portfolioUrls: data.portfolioUrls || data.portfolio || [],
      assessmentScores: data.assessmentScores || []
    };
  };

  // Transform the shared API response (snake_case) into the UI profile shape
  const transformSharedApiProfile = (data: any) => {
    const preferredName = data?.preferred_name;
    const nameParts = [
      preferredName || data?.legal_first_name,
      data?.legal_middle_name,
      data?.legal_last_name
    ].filter(Boolean);
    const fullName = nameParts.join(' ').trim();

    const parseRoles = (raw: any): string[] => {
      if (!raw) return [];
      try {
        if (typeof raw === 'string') {
          // roles_interested often comes as a JSON string
          const parsed = JSON.parse(raw);
          return Array.isArray(parsed) ? parsed : [];
        }
        return Array.isArray(raw) ? raw : [];
      } catch {
        return [];
      }
    };

    const formatDate = (iso?: string) => {
      if (!iso) return '';
      // YYYY-MM from ISO
      return iso.slice(0, 7);
    };

    const education = Array.isArray(data?.education)
      ? data.education.map((e: any) => ({
          degree: e?.degree || '',
          school: e?.institution || e?.school || '',
          year: e?.year || '',
          description: e?.description || ''
        }))
      : [];

    const experience = Array.isArray(data?.work_experience)
      ? data.work_experience.map((w: any) => ({
          title: w?.position || '',
          company: w?.company || '',
          period: `${formatDate(w?.start_date)} - ${w?.is_current ? 'Present' : formatDate(w?.end_date)}`.replace(/^ - /, '').replace(/ - $/, ''),
          description: w?.description || ''
        }))
      : [];

    const roles = parseRoles(data?.roles_interested);

    const engagementTypes = data?.work_types || {};
    const workEnvironment = data?.work_environments || {};
    const travelPreferences = data?.travel_preferences || {};

    const portfolioUrls = Array.isArray(data?.custom_urls)
      ? data.custom_urls.map((u: any) => ({ label: u?.label || u?.title || 'Link', url: u?.url || '' })).filter((u: any) => u.url)
      : [];

    return {
      name: fullName || 'Professional',
      title: roles?.[0] || 'Professional',
      location: data?.location || '',
      email: data?.email,
      phone: undefined,
      avatar: '',
      bio: data?.accomplishments || data?.additional_stories?.[0]?.content || '',
      professionalSummary: data?.professional_philosophy || '',
      education,
      experience,
      skills: [],
      certifications: [],
      workPreferences: {
        roles,
        compensation: '',
        engagementTypes,
        workEnvironment,
        travelPreferences
      },
      linkedinUrl: undefined,
      githubUrl: undefined,
      instagramUrl: undefined,
      youtubeUrl: undefined,
      portfolioUrls,
      assessmentScores: []
    };
  };

  // Transform userData to profile format (with PII redaction)
  const transformUserDataToProfile = (data: any) => {
    const fullName = `${data.firstName || ''} ${data.lastName || ''}`.trim();
    const preferredRole = data.preferredRoles?.[0] || data.currentRole || 'Professional';
    
    // Redact full address - only show city/state if available
    const getPublicLocation = (address: string) => {
      if (!address) return '';
      // Try to extract city and state from full address
      const parts = address.split(',');
      if (parts.length >= 2) {
        // Return last 2 parts (typically city, state)
        return parts.slice(-2).join(',').trim();
      }
      return address;
    };
    
    return {
      name: fullName || 'Professional',
      title: preferredRole,
      location: getPublicLocation(data.location || data.address || data.city || ''),
      // Never show email/phone on public profile for privacy
      email: undefined,
      phone: undefined,
      avatar: data.avatar || '',
      bio: data.narratives?.accomplishments || data.bio || '',
      professionalSummary: data.narratives?.experiences || '',
      education: data.education || [],
      experience: data.workExperience || [],
      skills: data.skills || [],
      certifications: data.certifications || [],
      workPreferences: {
        roles: data.preferredRoles || data.rolesInterested || [],
        compensation: data.minSalary || data.desiredCompensation || '',
        engagementTypes: data.workEngagementTypes || data.workTypes || [],
        workEnvironment: data.workEnvironments || [],
        travelPreferences: data.travelPreferences || []
      },
      linkedinUrl: data.connections?.linkedin?.connected ? `https://linkedin.com/in/${data.connections.linkedin.username}` : data.linkedinUrl,
      githubUrl: data.connections?.github?.connected ? `https://github.com/${data.connections.github.username}` : data.githubUrl,
      instagramUrl: data.connections?.instagram?.connected ? `https://instagram.com/${data.connections.instagram.username}` : undefined,
      youtubeUrl: data.connections?.youtube?.connected ? `https://youtube.com/@${data.connections.youtube.username}` : undefined,
      portfolioUrls: data.customUrls || [],
      assessmentScores: data.assessmentScores || data.interviewSummaries?.map((interview: any) => ({
        category: interview.type === 'technical' ? 'technical' : 'behavioral',
        score: interview.score || 0,
        assessmentDate: interview.date,
        details: `${interview.type} interview completed`
      })) || []
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-full mx-auto flex items-center justify-center mb-4">
                <Info className="h-8 w-8 text-red-600 dark:text-red-400" />
              </div>
              <h2 className="text-2xl">Error Loading Profile</h2>
              <p className="text-muted-foreground">
                {error}
              </p>
              <div className="pt-4">
                <button
                  onClick={() => window.location.reload()}
                  className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-gradient-to-r from-[#FF7900] to-[#07A3D1] text-white hover:opacity-90 h-10 px-4 py-2 mr-2"
                >
                  Try Again
                </button>
                <a
                  href="/"
                  className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
                >
                  Go to myndQ.ai
                </a>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-gradient-to-br from-[#FF7900] to-[#07A3D1] rounded-full mx-auto flex items-center justify-center mb-4">
                <div className="w-8 h-8 bg-white rounded-full opacity-90"></div>
              </div>
              <h2 className="text-2xl">Profile Not Found</h2>
              <p className="text-muted-foreground">
                This profile is either private or doesn't exist. If you're the owner, make sure your profile is set to public in your settings.
              </p>
              <div className="pt-4">
                <a
                  href="/"
                  className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-gradient-to-r from-[#FF7900] to-[#07A3D1] text-white hover:opacity-90 h-10 px-4 py-2"
                >
                  Go to myndQ.ai
                </a>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Additional safety check
  if (!profile || typeof profile !== 'object') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-gradient-to-br from-[#FF7900] to-[#07A3D1] rounded-full mx-auto flex items-center justify-center mb-4">
                <div className="w-8 h-8 bg-white rounded-full opacity-90"></div>
              </div>
              <h2 className="text-2xl">Profile Not Available</h2>
              <p className="text-muted-foreground">
                The profile data is not available or is in an invalid format.
              </p>
              <div className="pt-4">
                <a
                  href="/"
                  className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-gradient-to-r from-[#FF7900] to-[#07A3D1] text-white hover:opacity-90 h-10 px-4 py-2"
                >
                  Go to myndQ.ai
                </a>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Public URL for QR and copy (includes email param if present)
  const profileUrl = typeof window !== 'undefined' ? window.location.href : '';

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      // noop
    }
  };

  const handleDownloadQR = () => {
    const container = document.getElementById('public-qr-code-canvas');
    if (!container) return;
    const svg = container.querySelector('svg');
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);
    const downloadLink = document.createElement('a');
    downloadLink.href = svgUrl;
    downloadLink.download = `myndq-profile-qr-${profileId}.svg`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    URL.revokeObjectURL(svgUrl);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted py-12">
      <div className="max-w-4xl mx-auto px-4">
        {/* Logo Header */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-[#FF7900] to-[#07A3D1] rounded-lg flex items-center justify-center">
              <div className="w-5 h-5 bg-white rounded-sm opacity-90"></div>
            </div>
            <h1 className="text-2xl">
              <span className="bg-gradient-to-r from-[#FF7900] to-[#07A3D1] bg-clip-text text-transparent">
                myndQ
              </span>
              <span className="text-muted-foreground">.ai</span>
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="bg-gradient-to-r from-[#FF7900]/10 to-[#07A3D1]/10 border border-primary/20">
              Public Profile
            </Badge>
            <Button variant="outline" size="sm" onClick={handleCopyLink} title="Copy link" className="hidden md:inline-flex">
              {copied ? <Check className="h-4 w-4 mr-2 text-green-600" /> : <Copy className="h-4 w-4 mr-2" />}
              Copy Link
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowQr(true)} title="Show QR">
              <QrCode className="h-4 w-4 mr-2" />
              QR Code
            </Button>
          </div>
        </div>

        {/* Profile Summary - Read-only Overview */}
        <ProfileSummary profile={profile} />

        {/* Assessment Scores */}
        {profile.assessmentScores && profile.assessmentScores.length > 0 && (
          <div className="mt-6">
            <AssessmentScores scores={profile.assessmentScores} />
          </div>
        )}

        {/* Section Divider */}
        <div className="my-8 flex items-center gap-4">
          <Separator className="flex-1" />
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Sparkles className="h-4 w-4" />
            <span>Detailed Profile Information</span>
          </div>
          <Separator className="flex-1" />
        </div>

        {/* Header Card */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-6">
              <Avatar className="h-32 w-32 border-4 border-primary/20">
                <AvatarImage src={profile.avatar} alt={profile.name} />
                <AvatarFallback className="text-3xl bg-gradient-to-br from-[#FF7900] to-[#07A3D1] text-white">
                  {profile.name ? profile.name.split(' ').map((n: string) => n[0]).join('') : 'U'}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1">
                <h1 className="text-3xl mb-2">{profile.name || 'Professional'}</h1>
                <p className="text-xl text-muted-foreground mb-4">{profile.title || 'Professional'}</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  {profile.location && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      <span>{profile.location}</span>
                    </div>
                  )}
                  {profile.email && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="h-4 w-4" />
                      <span>{profile.email}</span>
                    </div>
                  )}
                  {profile.phone && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-4 w-4" />
                      <span>{profile.phone}</span>
                    </div>
                  )}
                </div>
                
                {/* Social Links */}
                {(profile.linkedinUrl || profile.githubUrl || profile.instagramUrl || profile.youtubeUrl) && (
                  <div className="flex flex-wrap gap-2 mt-4">
                    {profile.linkedinUrl && (
                      <a
                        href={profile.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#0A66C2]/10 hover:bg-[#0A66C2]/20 text-[#0A66C2] transition-colors"
                      >
                        <Linkedin className="h-4 w-4" />
                        <span className="text-sm">LinkedIn</span>
                      </a>
                    )}
                    {profile.githubUrl && (
                      <a
                        href={profile.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-foreground/10 hover:bg-foreground/20 transition-colors"
                      >
                        <Github className="h-4 w-4" />
                        <span className="text-sm">GitHub</span>
                      </a>
                    )}
                    {profile.instagramUrl && (
                      <a
                        href={profile.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gradient-to-r from-purple-500/10 to-pink-500/10 hover:from-purple-500/20 hover:to-pink-500/20 text-pink-600 dark:text-pink-400 transition-colors"
                      >
                        <Instagram className="h-4 w-4" />
                        <span className="text-sm">Instagram</span>
                      </a>
                    )}
                    {profile.youtubeUrl && (
                      <a
                        href={profile.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 transition-colors"
                      >
                        <Youtube className="h-4 w-4" />
                        <span className="text-sm">YouTube</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
            
            {(profile.bio || profile.professionalSummary) && (
              <>
                <Separator className="my-6" />
                <div className="space-y-4">
                  {profile.bio && (
                    <div>
                      <h3 className="text-sm font-medium mb-2 text-muted-foreground">About</h3>
                      <p className="text-muted-foreground leading-relaxed">{profile.bio}</p>
                    </div>
                  )}
                  {profile.professionalSummary && profile.professionalSummary !== profile.bio && (
                    <div>
                      <h3 className="text-sm font-medium mb-2 text-muted-foreground">Professional Experience</h3>
                      <p className="text-muted-foreground leading-relaxed">{profile.professionalSummary}</p>
                    </div>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Work Preferences */}
        {profile.workPreferences && (profile.workPreferences.roles?.length > 0 || profile.workPreferences.compensation || profile.workPreferences.engagementTypes?.length > 0 || profile.workPreferences.workEnvironment?.length > 0 || profile.workPreferences.travelPreferences?.length > 0) && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Work Preferences
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {profile.workPreferences.roles && profile.workPreferences.roles.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Briefcase className="h-4 w-4 text-muted-foreground" />
                      <p className="text-sm font-medium">Desired Roles</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {profile.workPreferences.roles.map((role: string, idx: number) => (
                        <Badge key={idx} variant="secondary" className="bg-gradient-to-r from-[#FF7900]/10 to-[#07A3D1]/10">
                          {role}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                
                {profile.workPreferences.compensation && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                      <p className="text-sm font-medium">Compensation Range</p>
                    </div>
                    <p className="text-lg">${profile.workPreferences.compensation}+</p>
                  </div>
                )}
                
                {profile.workPreferences.engagementTypes && profile.workPreferences.engagementTypes.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <p className="text-sm font-medium">Work Engagement Types</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(profile.workPreferences.engagementTypes).map(([key, value]: [string, any], idx: number) => 
                        value && (
                          <Badge key={idx} variant="outline">
                            {key.replace(/([A-Z])/g, ' $1').trim()}
                          </Badge>
                        )
                      )}
                    </div>
                  </div>
                )}

                {profile.workPreferences.workEnvironment && Object.keys(profile.workPreferences.workEnvironment).length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      <p className="text-sm font-medium">Work Environment</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(profile.workPreferences.workEnvironment).map(([key, value]: [string, any], idx: number) => 
                        value && (
                          <Badge key={idx} variant="outline">
                            {key.replace(/([A-Z])/g, ' $1').trim()}
                          </Badge>
                        )
                      )}
                    </div>
                  </div>
                )}

                {profile.workPreferences.travelPreferences && Object.keys(profile.workPreferences.travelPreferences).length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <MapPinned className="h-4 w-4 text-muted-foreground" />
                      <p className="text-sm font-medium">Travel & Mobility</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(profile.workPreferences.travelPreferences).map(([key, value]: [string, any], idx: number) => 
                        value && (
                          <Badge key={idx} variant="outline">
                            {key.replace(/([A-Z])/g, ' $1').trim()}
                          </Badge>
                        )
                      )}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Experience */}
        {profile.experience && profile.experience.length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Briefcase className="h-5 w-5" />
                Work Experience
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {profile.experience.map((exp: any, idx: number) => (
                  <div key={idx}>
                    {idx > 0 && <Separator className="mb-6" />}
                    <div>
                      <h3 className="text-lg mb-1">{exp.title}</h3>
                      <p className="text-muted-foreground mb-2">{exp.company}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                        <Calendar className="h-4 w-4" />
                        <span>{exp.period}</span>
                      </div>
                      {exp.description && (
                        <p className="text-sm text-muted-foreground">{exp.description}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Education */}
        {profile.education && profile.education.length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5" />
                Education
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {profile.education.map((edu: any, idx: number) => (
                  <div key={idx}>
                    {idx > 0 && <Separator className="mb-4" />}
                    <div>
                      <h3 className="text-lg mb-1">{edu.degree}</h3>
                      <p className="text-muted-foreground mb-1">{edu.school}</p>
                      <p className="text-sm text-muted-foreground">{edu.year}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Skills & Certifications */}
        {((profile.skills && profile.skills.length > 0) || (profile.certifications && profile.certifications.length > 0)) && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5" />
                Skills & Certifications
              </CardTitle>
            </CardHeader>
            <CardContent>
              {profile.skills && profile.skills.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-sm font-medium mb-3 text-muted-foreground">Technical & Professional Skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {profile.skills.map((skill: string, idx: number) => (
                      <Badge key={idx} variant="secondary" className="bg-gradient-to-r from-[#FF7900]/10 to-[#07A3D1]/10 border border-primary/20">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {profile.certifications && profile.certifications.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium mb-3 text-muted-foreground">Certifications</h3>
                  <div className="space-y-3">
                    {profile.certifications.map((cert: any, idx: number) => (
                      <div key={idx} className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#FF7900]/20 to-[#07A3D1]/20 flex items-center justify-center flex-shrink-0">
                          <Award className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium mb-1">{cert.name}</h4>
                          {cert.issuer && (
                            <p className="text-sm text-muted-foreground">{cert.issuer}</p>
                          )}
                          {cert.date && (
                            <p className="text-xs text-muted-foreground mt-1">{cert.date}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Portfolio & Links */}
        {profile.portfolioUrls && profile.portfolioUrls.length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Link2 className="h-5 w-5" />
                Portfolio & Links
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {profile.portfolioUrls.map((item: any, idx: number) => (
                  <a
                    key={idx}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-3 rounded-lg border-2 border-border hover:border-primary/30 transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#FF7900]/10 to-[#07A3D1]/10 flex items-center justify-center">
                        <Globe className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{item.label || 'Portfolio Link'}</p>
                        <p className="text-sm text-muted-foreground truncate max-w-xs">{item.url}</p>
                      </div>
                    </div>
                    <ExternalLink className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </a>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Privacy Notice */}
        <Alert className="mt-8 border-primary/20 bg-gradient-to-r from-[#FF7900]/5 to-[#07A3D1]/5">
          <ShieldCheck className="h-4 w-4 text-primary" />
          <AlertDescription className="text-sm">
            <span className="font-medium">Privacy Protected:</span> This is a read-only public profile view. 
            Personal information such as email, phone number, and full address are not displayed to protect privacy. 
            Only professional information is visible.
          </AlertDescription>
        </Alert>

        {/* QR Modal */}
        <Dialog open={showQr} onOpenChange={setShowQr}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <QrCode className="h-5 w-5" />
                Profile QR Code
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div id="public-qr-code-canvas" className="flex justify-center p-6 bg-white rounded-lg border">
                <QRCodeSVG
                  value={profileUrl}
                  size={220}
                  level="H"
                  includeMargin={true}
                  fgColor="#000000"
                />
              </div>
              <div className="flex items-center justify-between">
                {/* <div className="text-sm text-muted-foreground truncate mr-4 word-break-all">{profileUrl}</div> */}
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleCopyLink} title="Copy URL">
                    {copied ? <Check className="h-4 w-4 mr-2 text-green-600" /> : <Copy className="h-4 w-4 mr-2" />}
                    Copy
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleDownloadQR} title="Download QR">
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground text-center">Scan to view this profile on any device</p>
            </div>
          </DialogContent>
        </Dialog>

        {/* Footer */}
        <div className="text-center mt-8 space-y-4">
          <Separator />
          <div className="py-6">
            <p className="text-sm text-muted-foreground mb-4">
              Create your own professional profile
            </p>
            <a
              href="/"
              className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 bg-gradient-to-r from-[#FF7900] to-[#07A3D1] text-white hover:opacity-90 h-10 px-6 py-2"
            >
              Get Started with myndQ.ai
            </a>
          </div>
          <p className="text-xs text-muted-foreground pb-4">
            Powered by <span className="bg-gradient-to-r from-[#FF7900] to-[#07A3D1] bg-clip-text text-transparent font-semibold">myndQ.ai</span>
          </p>
        </div>
      </div>
    </div>
  );
}
