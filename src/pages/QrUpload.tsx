import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';

export function QrUpload() {
  const { uploadId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [showSuccessModal, setShowSuccessModal] = React.useState(false);
  const [uploadedFileName, setUploadedFileName] = React.useState('');
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [inputResetKey, setInputResetKey] = React.useState(0);
  const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || 'https://myndq-profile-backend.vercel.app';
  const searchParams = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
  const userIdFromQuery = searchParams.get('userId') || '';

  const getAuthToken = () => {
    try {
      return (
        localStorage.getItem('access_token') ||
        sessionStorage.getItem('access_token') ||
        ''
      );
    } catch {
      return '';
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadId) {
      toast.error('Missing upload ID');
      return;
    }
    if (!selectedFile) {
      toast.error('Please choose a file');
      return;
    }
    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append('document', selectedFile, selectedFile.name);
      // Include identifiers for QR authorization on backend
      if (uploadId) formData.append('uploadId', uploadId);
      if (userIdFromQuery) formData.append('userId', userIdFromQuery);

      const headers: Record<string, string> = {};
      const token = getAuthToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;

      // Backend provided unified document endpoint
      const endpointQuery = new URLSearchParams();
      if (uploadId) endpointQuery.set('uploadId', uploadId);
      if (userIdFromQuery) endpointQuery.set('userId', userIdFromQuery);
      const endpoint = `${API_BASE_URL}/api/profile/step/professional-connections/document${endpointQuery.toString() ? `?${endpointQuery.toString()}` : ''}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: formData,
      });

      if (!res.ok) {
        let message = 'Upload failed';
        try {
          const err = await res.json();
          message = err?.error || err?.message || message;
        } catch {}
        throw new Error(message);
      }

      toast.success('Uploaded successfully.');
      setUploadedFileName(selectedFile.name);
      setSelectedFile(null);
      try { fileInputRef.current && (fileInputRef.current.value = ''); } catch {}
      setInputResetKey((k) => k + 1);
      setShowSuccessModal(true);
    } catch (err: any) {
      toast.error(typeof err?.message === 'string' ? err.message : 'Upload failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md border rounded-lg p-6">
        <h1 className="text-xl mb-2">Upload Document</h1>
        <p className="text-sm text-muted-foreground mb-4">Upload ID: {uploadId}</p>

        {showSuccessModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-[2px] flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
              <h3 className="text-lg font-semibold mb-2">Document uploaded successfully</h3>
              {uploadedFileName && (
                <p className="text-sm text-muted-foreground mb-4">{uploadedFileName}</p>
              )}
              <p className="text-sm text-muted-foreground mb-4">
                You can go back to your device and refresh to see the document.
              </p>
              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowSuccessModal(false);
                    // Clear any previous selection and reset the input element
                    setSelectedFile(null);
                    try { if (fileInputRef.current) { fileInputRef.current.value = ''; } } catch {}
                    setInputResetKey((k) => k + 1);
                    try { fileInputRef.current?.focus(); } catch {}
                  }}
                >
                  Add another
                </Button>
                <Button
                  onClick={() => {
                    setShowSuccessModal(false);
                    // if (user) {
                    //   navigate('/dashboard', { replace: true });
                    // } else {
                    //   navigate('/?step=5', { replace: true });
                    // }
                  }}
                >
                  Done
                </Button>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <Label className="mb-2 block">Choose file</Label>
            <Input
              key={inputResetKey}
              type="file"
              accept=".pdf,.doc,.docx,.txt"
              ref={fileInputRef}
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
            />
          </div>

          <div className="flex gap-2">
            <Button type="submit" disabled={submitting} className="flex-1">
              {submitting ? 'Uploading…' : 'Upload'}
            </Button>
            <Button type="button" variant="outline" onClick={() => console.log('cancel')} className="flex-1">
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default QrUpload;


