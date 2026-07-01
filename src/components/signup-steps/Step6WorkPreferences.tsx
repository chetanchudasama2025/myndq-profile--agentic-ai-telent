import React, { useState } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Checkbox } from '../ui/checkbox';
import { toast } from 'sonner';
import { Plus, X } from 'lucide-react';
import { handleApiError } from '../../utils/errorHandler';
import { capitalizeFirst } from '../../utils/string';

interface Step6Props {
  data: any;
  updateData: (data: any) => void;
  onNext: () => void;
  onBack: () => void;
  returnToProfile: boolean
}

export function Step6WorkPreferences({ data, updateData, onNext, onBack,returnToProfile }: Step6Props) {
  const [loading, setLoading] = useState(false);
  const [roleInput, setRoleInput] = useState('');
  const [salaryErrors, setSalaryErrors] = useState({ minSalary: '', maxSalary: '' });
  const apiBase = (import.meta as any).env?.VITE_API_BASE_URL || "https://myndq-profile-backend.vercel.app";

  const getRolesArray = (rolesValue: unknown): string[] => {
    if (Array.isArray(rolesValue)) return rolesValue.filter(Boolean).map(r => String(r).trim()).filter(Boolean);
    if (typeof rolesValue === 'string') {
      const normalized = rolesValue
        .replace(/[\[\]]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      return normalized
        .split(/[\,\n]/)
        .map(r => r.trim())
        .map(r => r.replace(/^["']|["']$/g, ''))
        .filter(Boolean);
    }
    return [];
  };

  const addRole = (rawRole?: string) => {
    const role = (rawRole ?? roleInput).trim();
    if (!role) return;
    const current = getRolesArray(data.rolesInterested);
    if (current.includes(role)) {
      setRoleInput('');
      return;
    }
    updateData({ ...data, rolesInterested: [...current, capitalizeFirst(role)] });
    setRoleInput('');
  };

  const removeRole = (index: number) => {
    const current = getRolesArray(data.rolesInterested);
    const next = current.filter((_, i) => i !== index);
    updateData({ ...data, rolesInterested: next });
  };

  const handleRoleKeyDown: React.KeyboardEventHandler<HTMLInputElement> = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addRole();
    } else if (e.key === 'Backspace' && !roleInput) {
      const current = getRolesArray(data.rolesInterested);
      if (current.length > 0) {
        updateData({ ...data, rolesInterested: current.slice(0, -1) });
      }
    }
  };
  const updateWorkTypes = (type: string, checked: boolean) => {
    const workTypes = { ...data.workTypes };
    workTypes[type] = checked;
    updateData({ ...data, workTypes });
  };

  const updateTravelPreferences = (type: string, checked: boolean) => {
    const travelPreferences = { ...data.travelPreferences };
    travelPreferences[type] = checked;
    updateData({ ...data, travelPreferences });
  };

  const updateWorkEnvironments = (type: string, checked: boolean) => {
    const workEnvironments = { ...data.workEnvironments };
    workEnvironments[type] = checked;
    updateData({ ...data, workEnvironments });
  };

  const validateSalary = (value: string | number | null | undefined, field: 'minSalary' | 'maxSalary') => {
    const stringValue = String(value || '');
    const trimmedValue = stringValue.trim();
    if (!trimmedValue) {
      setSalaryErrors(prev => ({ ...prev, [field]: 'This field is required' }));
      return false; // Empty fields are not allowed
    }
    
    const numValue = Number(trimmedValue);
    if (isNaN(numValue) || numValue < 1) {
      setSalaryErrors(prev => ({ ...prev, [field]: 'Salary must be at least $1' }));
      return false;
    } else {
      setSalaryErrors(prev => ({ ...prev, [field]: '' }));
      return true;
    }
  };

  const handleSalaryChange = (value: string, field: 'minSalary' | 'maxSalary') => {
    updateData({ ...data, [field]: value });
    validateSalary(value, field);
  };

  const mapStep6DataToApi = (formData: any) => ({
    roles_interested: (() => {
      const arr = getRolesArray(formData.rolesInterested);
      return arr.length ? arr : null;
    })(),
    min_salary: formData.minSalary ? Number(formData.minSalary) : null,
    max_salary: formData.maxSalary ? Number(formData.maxSalary) : null,
    industry_preferences: formData.industryPreferences || null,
    work_types: {
      full_time: formData.workTypes?.fullTime || false,
      part_time: formData.workTypes?.partTime || false,
      contract: formData.workTypes?.contract || false,
      freelance: formData.workTypes?.freelance || false,
      internship: formData.workTypes?.internship || false,
      temporary: formData.workTypes?.temporary || false,
      remote: formData.workTypes?.remote || false,
      hybrid: formData.workTypes?.hybrid || false,
      on_site: formData.workTypes?.onsite || false,
    },
    travel_preferences: {
      no_travel: formData.travelPreferences?.noTravel || false,
      local_travel: formData.travelPreferences?.localTravel || false,
      domestic_travel: formData.travelPreferences?.domesticTravel || false,
      international_travel: formData.travelPreferences?.internationalTravel || false,
      frequent_travel: formData.travelPreferences?.frequentTravel || false,
      relocation: formData.travelPreferences?.relocation || false,
      temporary_assignments: formData.travelPreferences?.temporaryAssignments || false,
      travel_percentage: formData.travelPreferences?.travelPercentage || 0,
    },
    work_environments: {
      startup: formData.workEnvironments?.startup || false,
      corporate: formData.workEnvironments?.corporate || false,
      midsize: formData.workEnvironments?.midsize || false,
      nonprofit: formData.workEnvironments?.nonprofit || false,
      government: formData.workEnvironments?.government || false,
      consulting: formData.workEnvironments?.consulting || false,
      agency: formData.workEnvironments?.agency || false,
      academic: formData.workEnvironments?.academic || false,
      healthcare: formData.workEnvironments?.healthcare || false,
      financial: formData.workEnvironments?.financial || false,
      tech: formData.workEnvironments?.tech || false,
      manufacturing: formData.workEnvironments?.manufacturing || false,
      flexible: formData.workEnvironments?.flexible || false,
    },
  });

  const handleSubmit = async () => {
    // Validate salaries before submitting - both fields are required
    const minSalaryValid = validateSalary(data.minSalary, 'minSalary');
    const maxSalaryValid = validateSalary(data.maxSalary, 'maxSalary');
    
    if (!minSalaryValid || !maxSalaryValid) {
      toast.error('Please fill in both salary fields with valid amounts before continuing');
      return;
    }

    setLoading(true);
    try {
      const payload = mapStep6DataToApi(data);
      const res = await fetch(`${apiBase}/api/profile/step/work-preferences`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'include'
      });

      if (!res.ok) {
        const errorMessage = await handleApiError(res, 'Failed to save work preferences');
        toast.error(errorMessage);
        return;
      }
      toast.success('Work preferences saved successfully');
      onNext();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save work preferences');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="text-center mb-6">
        <h3 className="mb-2">Work Preferences</h3>
        <p className="text-muted-foreground">
          Help us understand your career goals and work preferences to match you with the right opportunities.
        </p>
      </div>

      {/* Roles Interested In */}
      <div>
        <Label htmlFor="rolesInterested">Roles You're Interested In</Label>
        <div className="mt-2">
          <div className="flex flex-wrap gap-2 mb-2">
            {getRolesArray(data.rolesInterested).map((role, idx) => (
              <span key={`${role}-${idx}`} className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-sm">
                {role}
                <button type="button" aria-label="Remove role" onClick={() => removeRole(idx)} className="hover:text-destructive/80">
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              id="rolesInterested"
              value={roleInput}
              onChange={(e) => setRoleInput(e.target.value)}
              onKeyDown={handleRoleKeyDown}
              placeholder="e.g., Software Engineer, Product Manager, UX Designer..."
              className="flex-1"
            />
            <Button
              type="button"
              onClick={() => addRole(roleInput)}
              disabled={!roleInput.trim()}
              variant="outline"
              className="border-[#07A3D1]/30 hover:bg-[#07A3D1]/10 hover:border-[#07A3D1]"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Expected Compensation */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="minSalary">Minimum Annual Compensation <span className="text-red-500">*</span></Label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
            <Input
              id="minSalary"
              type="number"
              min={1}
              step={1}
              value={data.minSalary || ''}
              onChange={(e) => handleSalaryChange(e.target.value, 'minSalary')}
              onBlur={(e) => validateSalary(e.target.value, 'minSalary')}
              placeholder="75000"
              className={`pl-8 ${salaryErrors.minSalary ? 'border-red-500' : ''}`}
            />
          </div>
          {salaryErrors.minSalary && (
            <p className="text-sm text-red-500 mt-1">{salaryErrors.minSalary}</p>
          )}
        </div>
        <div>
          <Label htmlFor="maxSalary">Preferred Annual Compensation <span className="text-red-500">*</span></Label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
            <Input
              id="maxSalary"
              type="number"
              min={1}
              step={1}
              value={data.maxSalary || ''}
              onChange={(e) => handleSalaryChange(e.target.value, 'maxSalary')}
              onBlur={(e) => validateSalary(e.target.value, 'maxSalary')}
              placeholder="100000"
              className={`pl-8 ${salaryErrors.maxSalary ? 'border-red-500' : ''}`}
            />
          </div>
          {salaryErrors.maxSalary && (
            <p className="text-sm text-red-500 mt-1">{salaryErrors.maxSalary}</p>
          )}
        </div>
      </div>

      {/* Work Engagement Types */}
      <div>
        <Label className="mb-3 block">Types of Work Engagement</Label>
        <div className="space-y-3">
          {[
            { key: 'fullTime', label: 'Full-time Employment' },
            { key: 'partTime', label: 'Part-time Employment' },
            { key: 'contract', label: 'Contract Work' },
            { key: 'freelance', label: 'Freelance/Consulting' },
            { key: 'remote', label: 'Remote Work' },
            { key: 'hybrid', label: 'Hybrid Work' },
            { key: 'onsite', label: 'On-site Work' },
            { key: 'internship', label: 'Internship' }
          ].map((type) => (
            <div key={type.key} className="flex items-center space-x-2">
              <Checkbox
                id={type.key}
                checked={data.workTypes?.[type.key] || false}
                onCheckedChange={(checked:boolean) => updateWorkTypes(type.key, checked as boolean)}
              />
              <Label htmlFor={type.key}>{type.label}</Label>
            </div>
          ))}
        </div>
      </div>

      {/* Travel and Mobility Preferences */}
      <div>
        <Label className="mb-3 block">Travel & Mobility Preferences</Label>
        <div className="space-y-3">
          {[
            { key: 'noTravel', label: 'No travel required' },
            { key: 'localTravel', label: 'Local travel (same city/region)' },
            { key: 'domesticTravel', label: 'Domestic travel (within country)' },
            { key: 'internationalTravel', label: 'International travel' },
            { key: 'frequentTravel', label: 'Frequent travel (25%+ of time)' },
            { key: 'relocation', label: 'Open to relocation' },
            { key: 'temporaryAssignments', label: 'Temporary assignments/projects' }
          ].map((type) => (
            <div key={type.key} className="flex items-center space-x-2">
              <Checkbox
                id={type.key}
                checked={data.travelPreferences?.[type.key] || false}
                onCheckedChange={(checked:boolean) => updateTravelPreferences(type.key, checked as boolean)}
              />
              <Label htmlFor={type.key}>{type.label}</Label>
            </div>
          ))}
        </div>
      </div>

      {/* Preferred Work Environment */}
      <div>
        <Label className="mb-3 block">Preferred Work Environment (Select All That Apply)</Label>
        <div className="space-y-3">
          {[
            { key: 'startup', label: 'Startup (fast-paced, innovative)' },
            { key: 'corporate', label: 'Large Corporation (structured, stable)' },
            { key: 'midsize', label: 'Mid-size Company' },
            { key: 'nonprofit', label: 'Non-profit Organization' },
            { key: 'government', label: 'Government/Public Sector' },
            { key: 'consulting', label: 'Consulting Firm' },
            { key: 'agency', label: 'Agency (Marketing, Creative, etc.)' },
            { key: 'academic', label: 'Academic/Research Institution' },
          ].map((env) => (
            <div key={env.key} className="flex items-center space-x-2">
              <Checkbox
                id={env.key}
                checked={data.workEnvironments?.[env.key] || false}
                onCheckedChange={(checked:boolean) => updateWorkEnvironments(env.key, checked as boolean)}
              />
              <Label htmlFor={env.key}>{env.label}</Label>
            </div>
          ))}
        </div>
      </div>

      {/* Industry Preferences */}
      <div>
        <Label htmlFor="industryPreferences">Industry Preferences (Optional)</Label>
        <Textarea
          id="industryPreferences"
          value={data.industryPreferences || ''}
          onChange={(e) => updateData({ ...data, industryPreferences: capitalizeFirst(e.target.value) })}
          placeholder="List specific industries you're interested in or want to avoid (e.g., technology, healthcare, finance, education, etc.)"
          rows={3}
        />
      </div>

      <div className="flex space-x-4">
        <Button onClick={onBack} variant="outline" className="flex-1" disabled={returnToProfile}>
          Back
        </Button>
        <Button onClick={handleSubmit} className="flex-1" disabled={loading}>
          {loading ? 'Saving...' : 'Save & Continue'}
        </Button>
      </div>
    </div>
  );
}