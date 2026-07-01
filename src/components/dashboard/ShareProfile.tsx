import React,{ useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';  
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Switch } from '../ui/switch';
import { Separator } from '../ui/separator';
import { Alert, AlertDescription } from '../ui/alert';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, Check, Share2, Eye, Download, ExternalLink, Linkedin, Twitter, Facebook, Mail } from 'lucide-react';

interface ShareProfileProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profileId: string;
  isPublic: boolean;
  onTogglePublic: (isPublic: boolean) => void;
  userData?: any; // Optional: user data for preview
}

export function ShareProfile({ 
  open, 
  onOpenChange, 
  profileId,
  isPublic,
  onTogglePublic,
  userData
}: ShareProfileProps) {
  const [copied, setCopied] = useState(false);
  // Include user email in the profile URL if available
  const userEmail = userData?.email || '';
  const profileUrl = userEmail 
    ? `${window.location.origin}/profile/${profileId}?email=${encodeURIComponent(userEmail)}`
    : `${window.location.origin}/profile/${profileId}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const handleDownloadQR = () => {
    const canvas = document.getElementById('qr-code-canvas') as HTMLCanvasElement;
    if (canvas) {
      const svg = canvas.querySelector('svg');
      if (svg) {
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
      }
    }
  };

  const handlePreview = () => {
    // Store profile data in sessionStorage for preview
    if (userData) {
      const fullName = `${userData.firstName || ''} ${userData.lastName || ''}`.trim();
      const preferredRole = userData.preferredRoles?.[0] || userData.currentRole || 'Professional';
      
      const profileData = {
        name: fullName || 'Professional',
        title: preferredRole,
        location: userData.address || userData.city || '',
        email: isPublic && userData.showEmail ? userData.email : undefined,
        phone: isPublic && userData.showPhone ? (userData.cellNumber || userData.phone) : undefined,
        avatar: userData.avatar || '',
        bio: userData.narratives?.accomplishments || userData.bio || '',
        education: userData.education || [],
        experience: userData.workExperience || [],
        skills: userData.skills || [],
        workPreferences: {
          roles: userData.preferredRoles || [],
          compensation: userData.desiredCompensation || '',
          engagementTypes: userData.workEngagementTypes || []
        },
        linkedinUrl: userData.linkedinUrl,
        githubUrl: userData.githubUrl
      };
      
      sessionStorage.setItem(`profile-preview-${profileId}`, JSON.stringify(profileData));
    }
    
    window.open(profileUrl, '_blank');
  };

  const handleSocialShare = (platform: 'linkedin' | 'twitter' | 'facebook' | 'email') => {
    const encodedUrl = encodeURIComponent(profileUrl);
    const title = 'Check out my professional profile on MyndQ';
    const encodedTitle = encodeURIComponent(title);
    
    let shareUrl = '';
    
    switch (platform) {
      case 'linkedin':
        // LinkedIn share URL
        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;
        break;
      case 'twitter':
        // Twitter/X share URL
        shareUrl = `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`;
        break;
      case 'facebook':
        // Facebook share URL
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
        break;
      case 'email':
        // Email share
        shareUrl = `mailto:?subject=${encodedTitle}&body=I'd like to share my professional profile with you: ${encodedUrl}`;
        break;
    }
    
    if (shareUrl) {
      window.open(shareUrl, '_blank', 'width=600,height=400');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="h-5 w-5" />
            Share Your Profile
          </DialogTitle>
          <DialogDescription>
            Share your professional profile with potential employers, clients, or collaborators
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Public Toggle */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="space-y-1">
              <Label htmlFor="public-toggle" className="text-base">Make Profile Public</Label>
              <p className="text-sm text-muted-foreground">
                Allow anyone with the link to view your profile
              </p>
            </div>
            <Switch
              id="public-toggle"
              checked={isPublic}
              onCheckedChange={onTogglePublic}
            />
          </div>

          {!isPublic && (
            <Alert>
              <AlertDescription>
                Your profile is currently private. Enable "Make Profile Public" to share it with others.
              </AlertDescription>
            </Alert>
          )}

          {isPublic && (
            <>
              {/* Profile URL */}
              <div className="space-y-2">
                <Label>Profile URL</Label>
                <div className="flex gap-2">
                  <Input
                    value={profileUrl}
                    readOnly
                    className="flex-1 font-mono text-sm"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleCopy}
                    title="Copy URL"
                  >
                    {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handlePreview}
                    title="Preview Profile"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
                {copied && (
                  <p className="text-sm text-green-600 dark:text-green-400">URL copied to clipboard!</p>
                )}
              </div>

              <Separator />

              {/* QR Code */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>QR Code</Label>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadQR}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download QR Code
                  </Button>
                </div>
                
                <div id="qr-code-canvas" className="flex justify-center p-8 bg-white rounded-lg border">
                  <QRCodeSVG
                    value={profileUrl}
                    size={200}
                    level="H"
                    includeMargin={true}
                    fgColor="#000000"
                  />
                </div>
                
                <p className="text-sm text-muted-foreground text-center">
                  Scan this QR code to view the profile on any device
                </p>
              </div>

              <Separator />

              {/* Social Sharing */}
              <div className="space-y-4">
                <Label>Share on Social Media</Label>
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    variant="outline"
                    onClick={() => handleSocialShare('linkedin')}
                    className="flex items-center justify-center gap-2 hover:bg-[#0A66C2] hover:text-white transition-colors"
                  >
                    <Linkedin className="h-5 w-5" />
                    <span>LinkedIn</span>
                  </Button>
                  
                  <Button
                    variant="outline"
                    onClick={() => handleSocialShare('twitter')}
                    className="flex items-center justify-center gap-2 hover:bg-[#1DA1F2] hover:text-white transition-colors"
                  >
                    <Twitter className="h-5 w-5" />
                    <span>Twitter</span>
                  </Button>
                  
                  <Button
                    variant="outline"
                    onClick={() => handleSocialShare('facebook')}
                    className="flex items-center justify-center gap-2 hover:bg-[#1877F2] hover:text-white transition-colors"
                  >
                    <Facebook className="h-5 w-5" />
                    <span>Facebook</span>
                  </Button>
                  
                  <Button
                    variant="outline"
                    onClick={() => handleSocialShare('email')}
                    className="flex items-center justify-center gap-2 hover:bg-gradient-to-r hover:from-[#FF7900] hover:to-[#07A3D1] hover:text-white transition-colors"
                  >
                    <Mail className="h-5 w-5" />
                    <span>Email</span>
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground text-center">
                  Share your profile with your network
                </p>
              </div>

              <Separator />

              {/* Preview Button */}
              <div className="flex justify-center">
                <Button
                  variant="outline"
                  onClick={handlePreview}
                  className="w-full"
                >
                  <Eye className="h-4 w-4 mr-2" />
                  Preview Public Profile
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
