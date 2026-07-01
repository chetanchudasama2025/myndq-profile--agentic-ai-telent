import React, { useState, useRef } from 'react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Label } from './ui/label';
import { Upload, FileText, Loader2, CheckCircle2, AlertCircle, X, ExternalLink, RefreshCw } from 'lucide-react';

interface ResumeUploadProps {
  onParsed: (data: { education: any[]; workExperience: any[] }) => void;
  onFileSelected?: (file: File | null) => void;
  existingResumeUrl?: string;
}

export function ResumeUpload({ onParsed, onFileSelected, existingResumeUrl }: ResumeUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {

      const validTypes = [
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword',
        'text/plain'
      ];

      if (!validTypes.includes(selectedFile.type)) {
        setError('Please upload a PDF, Word document, or text file');
        return;
      }

      if (selectedFile.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB');
        return;
      }

      setFile(selectedFile);
      if (onFileSelected) onFileSelected(selectedFile);
      setError(null);
      setSuccess(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (!droppedFile) return;
    const validTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
      'text/plain'
    ];
    if (!validTypes.includes(droppedFile.type)) {
      setError('Please upload a PDF, Word document, or text file');
      return;
    }
    if (droppedFile.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB');
      return;
    }
    setFile(droppedFile);
    if (onFileSelected) onFileSelected(droppedFile);
    setError(null);
    setSuccess(false);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setError(null);
    setSuccess(false);

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const dataUrl = e.target?.result as string;
        const base64Data = typeof dataUrl === 'string' ? (dataUrl.split(',')[1] || dataUrl) : '';

        try {
          const GEMINI_API_KEY = (import.meta as any).env?.VITE_GEMINI_API_KEY || 'AIzaSyCXjXCkQjwraFvXM2NzPqYAibffcIpDsUU';
          const MODEL_NAME = "gemini-2.0-flash";

          const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${GEMINI_API_KEY}`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                contents: [
                  {
                    parts: [
                      {
                        inlineData: {
                          mimeType: file.type || 'application/octet-stream',
                          data: base64Data,
                        },
                      },
                      {
                        text: `You are a resume parser. Extract data ONLY from the attached resume file and return EXACTLY valid JSON whose field names MATCH the frontend data model used by the app.

Return ONLY this JSON structure (no markdown, no commentary):
{
  "education": [
    {
      "organization": "string",           // university/institution name
      "location": "string",               // city, state/country if present
      "courseType": "string",             // Use: "bachelor", "master", "doctorate", "associate", "certificate", "high_school", or "other"
      "topics": "string",                 // field of study or major(s)
      "yearCompleted": "string",          // 4-digit year like "2020" when known
      "narrative": "string",              // optional; can be empty
      "status": "In Progress" | "Completed" | ""  // optional; can be empty
    }
  ],
  "workExperience": [
    {
      "company": "string",
      "title": "string",                 // job title/position
      "location": "string",
      "startDate": "string",             // ISO-like date yyyy or yyyy-mm when known
      "endDate": "string",               // ISO-like date or empty if current
      "summary": "string",               // responsibilities/achievements in prose
      "isCurrent": true | false            // true if currently employed in this role
    }
  ]
}

Strict rules:
- Output ONLY raw JSON.
- Use the exact property names and casing above.
- If a field is missing in the resume, return an empty string, false, or an empty array as appropriate.
- For courseType, use these exact values: "bachelor", "master", "doctorate", "associate", "certificate", "high_school", or "other"
- Derive yearCompleted from graduation/completion dates when possible (use just the year).
- Derive isCurrent=true when there is no end date or the role is marked as present/current.
- For dates, use YYYY-MM-DD format when possible, or YYYY-MM if only month/year is available.
- Prefer concise prose for summary over bullet lists. If bullets are present, join them with semicolons.`
                      },
                    ],
                  },
                ],
                generationConfig: {
                  temperature: 0.7,
                  topK: 40,
                  topP: 0.95,
                  maxOutputTokens: 4000,
                },
              })
            }
          );

          if (!response.ok) {
            let errorData;
            try {
              errorData = await response.json();
            } catch (e) {
              console.error('Gemini API error: Failed to parse error response', e);
              throw new Error(`Failed to parse resume: ${response.status}`);
            }
            console.error('Gemini API error:', errorData);
            throw new Error(errorData.error?.message || `Failed to parse resume: ${response.status}`);
          }

          const result = await response.json();
          console.log(result);

          const responseText = result.candidates?.[0]?.content?.parts?.[0]?.text;
          if (!responseText) {
            throw new Error('No response from Gemini API');
          }

          let parsedData;
          try {
            const jsonMatch = responseText.match(/\{[\s\S]*\}/);
            const jsonString = jsonMatch ? jsonMatch[0] : responseText;
            parsedData = JSON.parse(jsonString);
          } catch (parseError) {
            console.error('Failed to parse JSON response:', parseError);
            throw new Error('Failed to parse JSON response from Gemini API');
          }


          // Prefer new schema that already matches Step3Demographics.tsx
          const hasNewEducationSchema = Array.isArray(parsedData?.education) && parsedData.education.some((e: any) => 'organization' in (e || {}));
          const hasNewWorkSchema = Array.isArray(parsedData?.workExperience);

          const mappedEducation = hasNewEducationSchema
            ? parsedData.education.map((edu: any) => {
              // Map courseType to match Step3Demographics component values
              const mapCourseType = (courseType: string) => {
                if (!courseType) return '';
                const lower = courseType.toLowerCase();
                if (lower.includes('bachelor') || lower.includes('b.tech') || lower.includes('b.e') || lower.includes('bsc') || lower.includes('ba')) {
                  return 'bachelor';
                }
                if (lower.includes('master') || lower.includes('m.tech') || lower.includes('m.e') || lower.includes('msc') || lower.includes('ma')) {
                  return 'master';
                }
                if (lower.includes('doctorate') || lower.includes('phd') || lower.includes('ph.d')) {
                  return 'doctorate';
                }
                if (lower.includes('associate') || lower.includes('diploma')) {
                  return 'associate';
                }
                if (lower.includes('certificate') || lower.includes('cert')) {
                  return 'certificate';
                }
                if (lower.includes('high school') || lower.includes('secondary')) {
                  return 'high_school';
                }
                return 'other';
              };

              return {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                organization: edu?.organization || '',
                location: edu?.location || '',
                courseType: mapCourseType(edu?.courseType || ''),
                topics: edu?.topics || '',
                yearCompleted: (edu?.yearCompleted || '').toString().slice(0, 4),
                narrative: edu?.narrative || '',
                status: edu?.status || undefined,
              };
            })
            : (Array.isArray(parsedData?.education)
              ? parsedData.education.map((edu: any) => ({
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                organization: edu?.institution || '',
                location: '',
                courseType: edu?.degree || '',
                topics: edu?.field || '',
                yearCompleted: (edu?.graduationDate || '').toString().slice(0, 4),
                narrative: '',
                status: undefined,
              }))
              : []);

          const mappedWork = hasNewWorkSchema
            ? parsedData.workExperience.map((exp: any) => {
              // Convert date formats to proper date strings for date inputs
              const formatDate = (dateStr: string) => {
                if (!dateStr) return '';
                // Handle formats like "2023-01", "2023-01-15", "2023"
                if (dateStr.includes('-')) {
                  const parts = dateStr.split('-');
                  if (parts.length === 2) {
                    // "2023-01" -> "2023-01-01"
                    return `${dateStr}-01`;
                  }
                  // Already has day, return as is
                  return dateStr;
                }
                if (dateStr.length === 4) {
                  // "2023" -> "2023-01-01"
                  return `${dateStr}-01-01`;
                }
                return dateStr;
              };

              return {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                company: exp?.company || '',
                title: exp?.title || '',
                location: exp?.location || '',
                startDate: formatDate(exp?.startDate || ''),
                endDate: formatDate(exp?.endDate || ''),
                summary: exp?.summary || '',
                isCurrent: typeof exp?.isCurrent === 'boolean' ? !!exp.isCurrent : !exp?.endDate,
              };
            })
            : (Array.isArray(parsedData?.experience)
              ? parsedData.experience.map((exp: any) => ({
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                company: exp?.company || '',
                title: exp?.position || '',
                location: '',
                startDate: exp?.startDate || '',
                endDate: exp?.endDate || '',
                summary: Array.isArray(exp?.responsibilities) ? exp.responsibilities.join('; ') : '',
                isCurrent: !exp?.endDate,
              }))
              : []);

          onParsed({ education: mappedEducation, workExperience: mappedWork });
          setSuccess(true);
          setUploading(false);

          // Show success message for longer to let user see the data was added
          // setTimeout(() => {
          //   setFile(null);
          //   setSuccess(false);
          //   if (fileInputRef.current) {
          //     fileInputRef.current.value = '';
          //   }
          // }, 4000);

        } catch (err) {
          console.error('Resume parsing error:', err);
          setError(err instanceof Error ? err.message : 'Failed to parse resume');
          setUploading(false);
        }
      };

      reader.onerror = () => {
        setError('Failed to read file');
        setUploading(false);
      };

      reader.readAsDataURL(file);

    } catch (err) {
      console.error('File upload error:', err);
      setError(err instanceof Error ? err.message : 'Failed to upload file');
      setUploading(false);
    }
  };

  const handleRemoveFile = () => {
    setFile(null);
    if (onFileSelected) onFileSelected(null);
    setError(null);
    setSuccess(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <Card
      className={`p-3 border-2 border-dashed transition-colors bg-gradient-to-br from-[#FF7900]/5 to-[#07A3D1]/5 ${isDragging ? 'border-[#07A3D1] bg-[#07A3D1]/5' : 'border-[#07A3D1]/30 hover:border-[#07A3D1]/50'
        }`}
      onDragEnter={handleDragOver}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Header + Dropzone */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-[#FF7900]/10 to-[#07A3D1]/10 flex items-center justify-center">
            <Upload className="w-4 h-4 text-[#07A3D1]" />
          </div>
          <div className="flex-1 min-w-0">
            <Label className="text-sm mb-0 block">Upload Resume</Label>
            <p className="text-xs text-muted-foreground">
              {existingResumeUrl
                ? "Resume uploaded - click replace to upload a new one"
                : "Drag & drop, or choose a PDF/Word/Text file (max 5MB)"
              }
            </p>
          </div>
          {!file && !existingResumeUrl && (
            <div className="flex-shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                className="border-[#07A3D1]/30 hover:border-[#07A3D1] hover:bg-[#07A3D1]/5"
                aria-label="Choose resume file"
              >
                <FileText className="w-4 h-4 mr-1.5" />
                Choose File
              </Button>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx,.txt"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* Existing Resume Display */}
        {existingResumeUrl && !file && (
          <div className="flex items-center gap-3 px-3 py-2 rounded border border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-800">
            <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-500 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-green-700 dark:text-green-400">Resume already uploaded</p>
              <p className="text-[10px] text-green-600 dark:text-green-500 truncate">
                {existingResumeUrl.split('/').pop() || 'Resume file'}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => window.open(existingResumeUrl, '_blank')}
                className="h-6 w-6 p-0 text-green-600 hover:text-green-700 hover:bg-green-100"
                aria-label="View resume"
              >
                <ExternalLink className="w-3 h-3" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  // Clear any existing file and trigger file selection
                  setFile(null);
                  setError(null);
                  setSuccess(false);
                  if (onFileSelected) onFileSelected(null);
                  fileInputRef.current?.click();
                }}
                className="h-6 w-6 p-0 text-green-600 hover:text-green-700 hover:bg-green-100"
                aria-label="Replace resume"
              >
                <RefreshCw className="w-3 h-3" />
              </Button>
            </div>
          </div>
        )}

        {/* Drop surface */}
        {!file && !existingResumeUrl && (
          <div
            className={`w-full rounded-md border p-4 text-center text-xs transition-colors ${isDragging ? 'border-[#07A3D1] bg-[#07A3D1]/10' : 'border-[#07A3D1]/20'
              }`}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
          >
            <div className="mx-auto w-8 h-8 mb-2 rounded-full bg-[#07A3D1]/10 flex items-center justify-center">
              <Upload className="w-4 h-4 text-[#07A3D1]" />
            </div>
            <div className="text-muted-foreground">Drop your file here, or click to browse</div>
          </div>
        )}

        {/* Selected file preview + actions */}
        {file && (
          <div className="flex flex-col sm:flex-row items-center gap-2">
            <div className="flex items-center gap-3 flex-1 min-w-0 px-3 py-2 rounded border border-[#07A3D1]/20 bg-background">
              <FileText className="w-4 h-4 text-[#07A3D1] flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs truncate font-medium">{file.name}</p>
                <p className="text-[10px] text-muted-foreground truncate">{(file.size / 1024 / 1024).toFixed(2)} MB • {file.type || 'unknown type'}</p>
              </div>
              {!uploading && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleRemoveFile}
                  className="h-6 w-6 p-0 flex-shrink-0"
                  aria-label="Remove selected file"
                >
                  <X className="w-3 h-3" />
                </Button>
              )}
            </div>
            <Button
              onClick={handleUpload}
              disabled={uploading}
              size="sm"
              className="flex-shrink-0 bg-gradient-to-r from-[#FF7900] to-[#07A3D1] hover:opacity-90 transition-opacity"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                  Parsing...
                </>
              ) : (
                <>
                  <Upload className="w-3 h-3 mr-1" />
                  Parse
                </>
              )}
            </Button>
          </div>
        )}

        {/* Success Indicator */}
        {success && (
          <div className="flex items-center gap-2 px-3 py-2 rounded bg-green-100 dark:bg-green-900/30 border border-green-200 dark:border-green-800">
            <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-500 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-xs font-medium text-green-700 dark:text-green-400">Resume parsed successfully!</p>
              <p className="text-[10px] text-green-600 dark:text-green-500">Data has been added to your profile</p>
            </div>
          </div>
        )}
      </div>

      {/* Error Message (only if present) */}
      {error && (
        <div className="flex items-center gap-2 mt-2 p-2 rounded bg-destructive/10 border border-destructive/20">
          <AlertCircle className="w-4 h-4 text-destructive flex-shrink-0" />
          <p className="text-xs text-destructive">{error}</p>
        </div>
      )}
    </Card>
  );
}
