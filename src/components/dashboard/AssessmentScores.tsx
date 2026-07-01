import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import { Target, User, Users, Briefcase, MessageSquare, Lightbulb } from 'lucide-react';
import React from 'react';

interface AssessmentScore {
  category: 'technical' | 'behavioral' | 'cultural' | 'experience' | 'communication' | 'problemSolving';
  score: number; // 0-100
  assessmentDate?: string;
  details?: string;
}

interface AssessmentScoresProps {
  scores?: AssessmentScore[];
  variant?: 'default' | 'compact';
}

export function AssessmentScores({ scores = [], variant = 'default' }: AssessmentScoresProps) {
  const isCompact = variant === 'compact';

  const getCategoryConfig = (category: string) => {
    switch (category) {
      case 'technical':
        return {
          label: 'Technical Skills',
          icon: Target,
          color: 'from-[#FF7900] to-[#07A3D1]',
          bgColor: 'from-[#FF7900]/10 to-[#07A3D1]/10'
        };
      case 'behavioral':
        return {
          label: 'Behavioral',
          icon: User,
          color: 'from-[#07A3D1] to-[#FF7900]',
          bgColor: 'from-[#07A3D1]/10 to-[#FF7900]/10'
        };
      case 'cultural':
        return {
          label: 'Culture Fit',
          icon: Users,
          color: 'from-[#FF7900] to-[#07A3D1]',
          bgColor: 'from-[#FF7900]/10 to-[#07A3D1]/10'
        };
      case 'experience':
        return {
          label: 'Experience',
          icon: Briefcase,
          color: 'from-[#07A3D1] to-[#FF7900]',
          bgColor: 'from-[#07A3D1]/10 to-[#FF7900]/10'
        };
      case 'communication':
        return {
          label: 'Communication',
          icon: MessageSquare,
          color: 'from-[#FF7900] to-[#07A3D1]',
          bgColor: 'from-[#FF7900]/10 to-[#07A3D1]/10'
        };
      case 'problemSolving':
        return {
          label: 'Problem Solving',
          icon: Lightbulb,
          color: 'from-[#07A3D1] to-[#FF7900]',
          bgColor: 'from-[#07A3D1]/10 to-[#FF7900]/10'
        };
      default:
        return {
          label: category,
          icon: Target,
          color: 'from-[#FF7900] to-[#07A3D1]',
          bgColor: 'from-[#FF7900]/10 to-[#07A3D1]/10'
        };
    }
  };

  const getScoreLabel = (score: number) => {
    if (score >= 90) return { label: 'Excellent', color: 'text-green-600' };
    if (score >= 80) return { label: 'Very Good', color: 'text-green-500' };
    if (score >= 70) return { label: 'Good', color: 'text-blue-500' };
    if (score >= 60) return { label: 'Average', color: 'text-yellow-600' };
    return { label: 'Needs Improvement', color: 'text-orange-500' };
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'bg-gradient-to-r from-green-500 to-green-600';
    if (score >= 70) return 'bg-gradient-to-r from-blue-500 to-blue-600';
    if (score >= 60) return 'bg-gradient-to-r from-yellow-500 to-yellow-600';
    return 'bg-gradient-to-r from-orange-500 to-orange-600';
  };

  if (scores.length === 0) {
    return null;
  }

  if (isCompact) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2 mb-2">
          <h3 className="text-sm">Assessment Scores</h3>
          <Badge variant="outline" className="text-xs">
            {scores.length} Categories
          </Badge>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {scores.map((assessment) => {
            const config = getCategoryConfig(assessment.category);
            const Icon = config.icon;
            const scoreLabel = getScoreLabel(assessment.score);
            
            return (
              <div
                key={assessment.category}
                className={`p-2 rounded-lg bg-gradient-to-r ${config.bgColor} border border-primary/10`}
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <div className={`w-6 h-6 rounded-full bg-gradient-to-r ${config.color} flex items-center justify-center flex-shrink-0`}>
                    <Icon className="h-3 w-3 text-white" />
                  </div>
                  <span className="text-xs text-muted-foreground leading-tight">{config.label}</span>
                </div>
                <div className="flex items-baseline gap-0.5 ml-0.5">
                  <span className="text-xl">{assessment.score}</span>
                  <span className="text-xs text-muted-foreground">/100</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-r from-[#FF7900] to-[#07A3D1] flex items-center justify-center">
              <Target className="h-3.5 w-3.5 text-white" />
            </div>
            Assessment Scores
          </CardTitle>
          <Badge variant="outline" className="bg-gradient-to-r from-[#FF7900]/10 to-[#07A3D1]/10 border-primary/20 text-xs">
            {scores.length} Categories
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-4">
          {scores.map((assessment) => {
            const config = getCategoryConfig(assessment.category);
            const Icon = config.icon;
            const scoreLabel = getScoreLabel(assessment.score);
            const scoreColor = getScoreColor(assessment.score);
            
            return (
              <div key={assessment.category} className="space-y-2">
                {/* Category Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-r ${config.color} flex items-center justify-center flex-shrink-0`}>
                      <Icon className="h-4 w-4 text-white" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm">{config.label}</span>
                        {assessment.assessmentDate && (
                          <span className="text-xs text-muted-foreground">
                            • {new Date(assessment.assessmentDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                      {assessment.details && (
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                          {assessment.details}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 ml-2">
                    <div className="flex items-baseline gap-0.5">
                      <span className="text-2xl">{assessment.score}</span>
                      <span className="text-xs text-muted-foreground">/100</span>
                    </div>
                    <span className={`text-xs ${scoreLabel.color}`}>
                      {scoreLabel.label}
                    </span>
                  </div>
                </div>
                
                {/* Progress Bar */}
                <div className="relative">
                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full ${scoreColor} transition-all duration-500`}
                      style={{ width: `${assessment.score}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Overall Score Summary */}
        {scores.length > 0 && (
          <div className="mt-4 pt-4 border-t">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Average Score</span>
              <div className="flex items-baseline gap-0.5">
                <span className="text-xl">
                  {Math.round(scores.reduce((sum, s) => sum + s.score, 0) / scores.length)}
                </span>
                <span className="text-xs text-muted-foreground">/100</span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
