import React, { useState } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Textarea } from '../ui/textarea';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Badge } from '../ui/badge';
import { FileText, Link2, Upload, Download, Loader2, Sparkles, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { projectId, publicAnonKey } from '../../utils/supabase/info';

interface ResumeGeneratorProps {
  userData: any;
}

export function ResumeGenerator({ userData }: ResumeGeneratorProps) {
  const [inputMethod, setInputMethod] = useState<'paste' | 'link' | 'upload'>('paste');
  const [jobDescription, setJobDescription] = useState('');
  const [jobUrl, setJobUrl] = useState('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedResume, setGeneratedResume] = useState<string | null>(null);
  const [resumeFormat, setResumeFormat] = useState<'txt' | 'pdf'>('txt');

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const validTypes = ['text/plain', 'application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      if (!validTypes.includes(file.type)) {
        toast.error('Please upload a valid file (TXT, PDF, or DOCX)');
        return;
      }
      setUploadedFile(file);
      toast.success(`File "${file.name}" uploaded successfully`);
    }
  };

  const extractJobDescription = async (): Promise<string> => {
    if (inputMethod === 'paste') {
      return jobDescription;
    } else if (inputMethod === 'link') {
      if (!jobUrl) {
        throw new Error('Please enter a job posting URL');
      }
      // In a real implementation, this would fetch and parse the URL
      // For now, we'll use a placeholder
      toast.info('Fetching job description from URL...');
      return `Job description from: ${jobUrl}`;
    } else if (inputMethod === 'upload') {
      if (!uploadedFile) {
        throw new Error('Please upload a file');
      }
      // Read file content
      const text = await uploadedFile.text();
      return text;
    }
    return '';
  };

  const generateResume = async () => {
    try {
      setIsGenerating(true);

      // Extract job description based on input method
      const jobDesc = await extractJobDescription();

      if (!jobDesc || jobDesc.trim().length < 50) {
        toast.error('Please provide a valid job description (at least 50 characters)');
        setIsGenerating(false);
        return;
      }

      // Call backend API to generate resume
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/server/make-server-1237c7bc/generate-resume`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            jobDescription: jobDesc,
            userData: userData,
            format: resumeFormat,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate resume');
      }

      const data = await response.json();
      setGeneratedResume(data.resume);
      toast.success('Resume generated successfully!');
    } catch (error: any) {
      console.error('Resume generation error:', error);
      toast.error(error.message || 'Failed to generate resume');
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadResume = () => {
    if (!generatedResume) return;

    const blob = new Blob([generatedResume], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `resume_${userData.firstName}_${userData.lastName}_${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Resume downloaded!');
  };

  return (
    <Card className="max-w-4xl">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-[#FF7900] to-[#07A3D1] flex items-center justify-center">
              <FileText className="h-4 w-4 text-white" />
            </div>
            <div>
              <CardTitle className="text-base">AI Resume Generator</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">Create tailored resumes for job opportunities</p>
            </div>
          </div>
          {generatedResume && (
            <Badge variant="secondary" className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800">
              <CheckCircle className="h-3 w-3 mr-1" />
              Generated
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Input Method Tabs */}
        <Tabs value={inputMethod} onValueChange={(v) => setInputMethod(v as any)} className="w-full">
          <TabsList className="grid w-full grid-cols-3 h-8">
            <TabsTrigger value="paste" className="text-xs">
              <FileText className="h-3 w-3 mr-1" />
              Paste
            </TabsTrigger>
            <TabsTrigger value="link" className="text-xs">
              <Link2 className="h-3 w-3 mr-1" />
              Link
            </TabsTrigger>
            <TabsTrigger value="upload" className="text-xs">
              <Upload className="h-3 w-3 mr-1" />
              Upload
            </TabsTrigger>
          </TabsList>

          <TabsContent value="paste" className="space-y-2 mt-3">
            <Label htmlFor="job-desc" className="text-xs">Job Description</Label>
            <Textarea
              id="job-desc"
              placeholder="Paste the full job description here..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              className="min-h-[100px] text-sm resize-none"
            />
            <p className="text-xs text-muted-foreground">
              {jobDescription.length} characters
            </p>
          </TabsContent>

          <TabsContent value="link" className="space-y-2 mt-3">
            <Label htmlFor="job-url" className="text-xs">Job Posting URL</Label>
            <Input
              id="job-url"
              type="url"
              placeholder="https://example.com/job-posting"
              value={jobUrl}
              onChange={(e) => setJobUrl(e.target.value)}
              className="text-sm"
            />
            <p className="text-xs text-muted-foreground">
              Enter the URL of the job posting to extract the description
            </p>
          </TabsContent>

          <TabsContent value="upload" className="space-y-2 mt-3">
            <Label htmlFor="job-file" className="text-xs">Upload Job Description</Label>
            <div className="flex items-center gap-2">
              <Input
                id="job-file"
                type="file"
                accept=".txt,.pdf,.docx"
                onChange={handleFileUpload}
                className="text-sm"
              />
            </div>
            {uploadedFile && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <CheckCircle className="h-3 w-3 text-green-600" />
                {uploadedFile.name} ({(uploadedFile.size / 1024).toFixed(1)} KB)
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Supported formats: TXT, PDF, DOCX
            </p>
          </TabsContent>
        </Tabs>

        {/* Generate Button */}
        <div className="flex items-center gap-2 pt-2">
          <Button
            onClick={generateResume}
            disabled={isGenerating}
            className="flex-1 bg-gradient-to-r from-[#FF7900] to-[#07A3D1] hover:from-[#E56A00] hover:to-[#0689B3] text-white"
            size="sm"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 mr-2" />
                Generate Resume
              </>
            )}
          </Button>

          {generatedResume && (
            <Button
              onClick={downloadResume}
              variant="outline"
              size="sm"
              className="border-[#07A3D1] text-[#07A3D1] hover:bg-[#07A3D1]/10"
            >
              <Download className="h-3.5 w-3.5 mr-2" />
              Download
            </Button>
          )}
        </div>

        {/* Generated Resume Preview */}
        {generatedResume && (
          <div className="mt-3 p-3 border border-border rounded-md bg-muted/30">
            <p className="text-xs text-muted-foreground mb-2">Preview:</p>
            <div className="text-xs bg-background p-2 rounded border border-border max-h-[120px] overflow-y-auto whitespace-pre-wrap">
              {generatedResume.slice(0, 500)}...
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
