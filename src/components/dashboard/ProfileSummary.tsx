import React from 'react';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Separator } from '../ui/separator';
import { Alert, AlertDescription } from '../ui/alert';
import { AssessmentScores } from './AssessmentScores';
import { 
  MapPin, 
  Briefcase, 
  GraduationCap, 
  Award,
  DollarSign,
  Target,
  Building2,
  Users,
  Calendar,
  Star,
  TrendingUp,
  CheckCircle,
  Linkedin,
  Github,
  Globe,
  Link2,
  Download,
  Printer,
  Info,
  AlertCircle
} from 'lucide-react';

interface ProfileSummaryProps {
  profile: any;
  variant?: 'default' | 'compact';
}

export function ProfileSummary({ profile, variant = 'default' }: ProfileSummaryProps) {
  const isCompact = variant === 'compact';

  // Safety check - don't render if profile is null or undefined
  if (!profile) {
    return null;
  }

  // Helper to format engagement types
  const formatEngagementTypes = (types: any) => {
    if (!types) return [];
    if (typeof types === 'object' && !Array.isArray(types)) {
      return Object.entries(types)
        .filter(([_, value]) => value)
        .map(([key]) => key.replace(/([A-Z])/g, ' $1').trim());
    }
    return types;
  };

  // Helper to format work environment
  const formatWorkEnvironment = (env: any) => {
    if (!env) return [];
    if (typeof env === 'object' && !Array.isArray(env)) {
      return Object.entries(env)
        .filter(([_, value]) => value)
        .map(([key]) => key.replace(/([A-Z])/g, ' $1').trim());
    }
    return env;
  };

  // Calculate profile completion percentage
  const calculateCompletion = () => {
    let completed = 0;
    let total = 0;

    const checks = [
      { condition: profile.name, weight: 1 },
      { condition: profile.title, weight: 1 },
      { condition: profile.location, weight: 1 },
      { condition: profile.bio, weight: 2 },
      { condition: profile.experience?.length > 0, weight: 3 },
      { condition: profile.education?.length > 0, weight: 2 },
      { condition: profile.skills?.length > 0, weight: 2 },
      { condition: profile.certifications?.length > 0, weight: 1 },
      { condition: profile.workPreferences?.roles?.length > 0, weight: 1 },
      { condition: profile.linkedinUrl || profile.githubUrl, weight: 1 }
    ];

    checks.forEach(check => {
      total += check.weight;
      if (check.condition) completed += check.weight;
    });

    return Math.round((completed / total) * 100);
  };

  const completionPercentage = calculateCompletion();

  return (
    <Card className="border-2 border-primary/20 shadow-lg print:shadow-none print:border">
      <CardContent className="p-6 print:p-8">
        {/* Profile Summary Header */}
        <div className="flex flex-col md:flex-row md:items-start justify-between mb-6 gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <h2 className="text-2xl">Profile Summary</h2>
              <Badge className="bg-gradient-to-r from-[#FF7900] to-[#07A3D1] text-white border-0">
                {completionPercentage}% Complete
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Read-only overview of professional profile
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              className="flex items-center gap-2"
            >
              <Printer className="h-4 w-4" />
              Print
            </Button>
          </div>
        </div>

        <Separator className="mb-6" />

        {/* Profile Completion Alert */}
        {completionPercentage < 60 && (
          <Alert className="mb-6 border-amber-500/50 bg-amber-500/5">
            <Info className="h-4 w-4 text-amber-600" />
            <AlertDescription className="text-sm text-amber-900 dark:text-amber-200">
              This profile is still in progress. Some sections may be incomplete.
            </AlertDescription>
          </Alert>
        )}

        {/* Quick Stats Grid */}
        {(profile.experience?.length > 0 || profile.education?.length > 0 || profile.skills?.length > 0 || profile.certifications?.length > 0) && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {/* Years of Experience */}
          {profile.experience?.length > 0 && (
            <div className="p-4 rounded-lg bg-gradient-to-br from-[#FF7900]/5 to-[#FF7900]/10 border border-[#FF7900]/20">
              <div className="flex items-center gap-2 mb-2">
                <Briefcase className="h-4 w-4 text-[#FF7900]" />
                <p className="text-xs font-medium text-muted-foreground">Experience</p>
              </div>
              <p className="text-2xl text-[#FF7900]">{profile.experience.length}</p>
              <p className="text-xs text-muted-foreground">Positions</p>
            </div>
          )}

          {/* Education */}
          {profile.education?.length > 0 && (
            <div className="p-4 rounded-lg bg-gradient-to-br from-[#07A3D1]/5 to-[#07A3D1]/10 border border-[#07A3D1]/20">
              <div className="flex items-center gap-2 mb-2">
                <GraduationCap className="h-4 w-4 text-[#07A3D1]" />
                <p className="text-xs font-medium text-muted-foreground">Education</p>
              </div>
              <p className="text-2xl text-[#07A3D1]">{profile.education.length}</p>
              <p className="text-xs text-muted-foreground">Degrees</p>
            </div>
          )}

          {/* Skills */}
          {profile.skills?.length > 0 && (
            <div className="p-4 rounded-lg bg-gradient-to-br from-purple-500/5 to-purple-500/10 border border-purple-500/20">
              <div className="flex items-center gap-2 mb-2">
                <Star className="h-4 w-4 text-purple-600" />
                <p className="text-xs font-medium text-muted-foreground">Skills</p>
              </div>
              <p className="text-2xl text-purple-600">{profile.skills.length}</p>
              <p className="text-xs text-muted-foreground">Listed</p>
            </div>
          )}

          {/* Certifications */}
          {profile.certifications?.length > 0 && (
            <div className="p-4 rounded-lg bg-gradient-to-br from-emerald-500/5 to-emerald-500/10 border border-emerald-500/20">
              <div className="flex items-center gap-2 mb-2">
                <Award className="h-4 w-4 text-emerald-600" />
                <p className="text-xs font-medium text-muted-foreground">Certified</p>
              </div>
              <p className="text-2xl text-emerald-600">{profile.certifications.length}</p>
              <p className="text-xs text-muted-foreground">Credentials</p>
            </div>
          )}
        </div>
        )}

        {(profile.experience?.length > 0 || profile.education?.length > 0 || profile.skills?.length > 0 || profile.certifications?.length > 0) && (
          <Separator className="mb-6" />
        )}

        {/* Key Information Sections */}
        <div className="space-y-6">
          {/* Basic Info */}
          <div>
            <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-primary" />
              Basic Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <div className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2" />
                <div>
                  <p className="text-muted-foreground text-xs">Full Name</p>
                  <p className="font-medium">{profile.name || 'Not provided'}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2" />
                <div>
                  <p className="text-muted-foreground text-xs">Current Role</p>
                  <p className="font-medium">{profile.title || 'Not provided'}</p>
                </div>
              </div>
              {profile.location && (
                <div className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2" />
                  <div>
                    <p className="text-muted-foreground text-xs">Location</p>
                    <p className="font-medium">{profile.location}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Work Preferences Summary */}
          {profile.workPreferences && (
            <div>
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Target className="h-4 w-4 text-primary" />
                Career Preferences
              </h3>
              <div className="space-y-3">
                {/* Desired Roles */}
                {profile.workPreferences.roles?.length > 0 && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-2">Target Roles</p>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.workPreferences.roles.slice(0, 5).map((role: string, idx: number) => (
                        <Badge 
                          key={idx} 
                          variant="secondary" 
                          className="bg-gradient-to-r from-[#FF7900]/10 to-[#07A3D1]/10 text-xs"
                        >
                          {role}
                        </Badge>
                      ))}
                      {profile.workPreferences.roles.length > 5 && (
                        <Badge variant="outline" className="text-xs">
                          +{profile.workPreferences.roles.length - 5} more
                        </Badge>
                      )}
                    </div>
                  </div>
                )}

                {/* Compensation */}
                {profile.workPreferences.compensation && (
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Expected Compensation</p>
                      <p className="text-sm font-medium">${profile.workPreferences.compensation}+ annually</p>
                    </div>
                  </div>
                )}

                {/* Work Type */}
                {profile.workPreferences.engagementTypes && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-2">Work Engagement</p>
                    <div className="flex flex-wrap gap-1.5">
                      {formatEngagementTypes(profile.workPreferences.engagementTypes).map((type: string, idx: number) => (
                        <Badge key={idx} variant="outline" className="text-xs capitalize">
                          {type}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Work Environment */}
                {profile.workPreferences.workEnvironment && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-2">Preferred Environment</p>
                    <div className="flex flex-wrap gap-1.5">
                      {formatWorkEnvironment(profile.workPreferences.workEnvironment).map((env: string, idx: number) => (
                        <Badge key={idx} variant="outline" className="text-xs capitalize">
                          {env}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Latest Experience */}
          {profile.experience?.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-primary" />
                Recent Experience
              </h3>
              <div className="p-4 rounded-lg bg-muted/30 border border-border">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#FF7900]/20 to-[#07A3D1]/20 flex items-center justify-center flex-shrink-0">
                    <Building2 className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium mb-1">{profile.experience[0].title}</h4>
                    <p className="text-sm text-muted-foreground mb-2">{profile.experience[0].company}</p>
                    {profile.experience[0].period && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        <span>{profile.experience[0].period}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Latest Education */}
          {profile.education?.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-primary" />
                Education
              </h3>
              <div className="p-4 rounded-lg bg-muted/30 border border-border">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#FF7900]/20 to-[#07A3D1]/20 flex items-center justify-center flex-shrink-0">
                    <GraduationCap className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium mb-1">{profile.education[0].degree}</h4>
                    <p className="text-sm text-muted-foreground mb-1">{profile.education[0].school}</p>
                    {profile.education[0].year && (
                      <p className="text-xs text-muted-foreground">{profile.education[0].year}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Top Skills */}
          {profile.skills?.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Star className="h-4 w-4 text-primary" />
                Top Skills
              </h3>
              <div className="flex flex-wrap gap-2">
                {profile.skills.slice(0, 10).map((skill: string, idx: number) => (
                  <Badge 
                    key={idx} 
                    variant="secondary"
                    className="bg-gradient-to-r from-[#FF7900]/10 to-[#07A3D1]/10 border border-primary/20"
                  >
                    {skill}
                  </Badge>
                ))}
                {profile.skills.length > 10 && (
                  <Badge variant="outline">
                    +{profile.skills.length - 10} more
                  </Badge>
                )}
              </div>
            </div>
          )}

          {/* Certifications Summary */}
          {profile.certifications?.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Award className="h-4 w-4 text-primary" />
                Certifications
              </h3>
              <div className="space-y-2">
                {profile.certifications.slice(0, 3).map((cert: any, idx: number) => (
                  <div key={idx} className="flex items-center gap-2 text-sm">
                    <CheckCircle className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{cert.name}</p>
                      {cert.issuer && (
                        <p className="text-xs text-muted-foreground">{cert.issuer}</p>
                      )}
                    </div>
                  </div>
                ))}
                {profile.certifications.length > 3 && (
                  <p className="text-xs text-muted-foreground pl-6">
                    +{profile.certifications.length - 3} more certifications
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Links & Connections */}
          {(profile.linkedinUrl || profile.githubUrl || profile.portfolioUrls?.length > 0) && (
            <div>
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Link2 className="h-4 w-4 text-primary" />
                Professional Links
              </h3>
              <div className="flex flex-wrap gap-2">
                {profile.linkedinUrl && (
                  <Badge variant="outline" className="bg-[#0A66C2]/5 border-[#0A66C2]/30">
                    <Linkedin className="h-3 w-3 mr-1 text-[#0A66C2]" />
                    LinkedIn
                  </Badge>
                )}
                {profile.githubUrl && (
                  <Badge variant="outline" className="bg-foreground/5">
                    <Github className="h-3 w-3 mr-1" />
                    GitHub
                  </Badge>
                )}
                {profile.portfolioUrls?.length > 0 && (
                  <Badge variant="outline">
                    <Globe className="h-3 w-3 mr-1" />
                    {profile.portfolioUrls.length} Portfolio {profile.portfolioUrls.length === 1 ? 'Link' : 'Links'}
                  </Badge>
                )}
              </div>
            </div>
          )}

          {/* Assessment Scores - Compact View */}
          {profile.assessmentScores && profile.assessmentScores.length > 0 && (
            <div>
              <AssessmentScores scores={profile.assessmentScores} variant="compact" />
            </div>
          )}
        </div>

        {/* Completion Status */}
        <div className="mt-6 pt-6 border-t border-border">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-muted-foreground">Profile Strength</p>
            <p className="text-xs font-medium">{completionPercentage}%</p>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-[#FF7900] to-[#07A3D1] transition-all duration-500"
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            {completionPercentage === 100 
              ? '🎉 Your profile is complete!' 
              : completionPercentage >= 80 
                ? 'Almost there! Your profile looks great.'
                : completionPercentage >= 60
                  ? 'Good progress! Add more details to stand out.'
                  : 'Keep building your profile to attract opportunities.'}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
