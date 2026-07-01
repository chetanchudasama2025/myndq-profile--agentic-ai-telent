import { ImageCarousel } from './components/ImageCarousel';
import { SignupFlow } from './components/SignupFlow';
import { useAuth } from './contexts/AuthContext';
import { Toaster } from './components/ui/sonner';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

export default function App() {
  const [showTitle, setShowTitle] = useState(false);
  const { user, loading } = useAuth();

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Panel - Image Carousel */}
      <div className="hidden lg:flex lg:w-[25%] xl:w-[25%]">
        <ImageCarousel />
      </div>

      {/* Right Panel - Signup Form */}
      <div className="flex-1 lg:w-[75%] xl:w-[75%]">
        <div className="h-full overflow-y-auto">
          <div className="container mx-auto px-6 py-8 lg:px-12 lg:py-12">
            {/* Header */}
            <div className="mb-8">
              <div className="flex items-center mb-6">
                <div className="w-8 h-8 bg-gradient-to-br from-[#FF7900] to-[#07A3D1] rounded-lg mr-3 flex items-center justify-center">
                  <div className="w-4 h-4 bg-white rounded-sm opacity-90"></div>
                </div>
                <h1 className="text-xl">
                  <span className="bg-gradient-to-r from-[#FF7900] to-[#07A3D1] bg-clip-text text-transparent font-semibold">
                    myndQ
                  </span>
                  <span className="text-foreground">Profile</span>
                </h1>
              </div>
              {showTitle && <div className="mb-4">
                <h2 className="text-3xl mb-2">Create Your Professional Profile</h2>
                <p className="text-muted-foreground">
                  Build a comprehensive, verified profile that showcases your expertise
                  and connects you with the right opportunities.
                </p>
              </div>}
            </div>

            {/* Mobile Carousel Preview */}
            {/*<div className="lg:hidden mb-8 h-48 rounded-lg overflow-hidden">
              <ImageCarousel />
            </div>*/}

            {/* Signup Flow */}
            <SignupFlow setShowTitle={setShowTitle} />

            {/* Footer */}
            {!loading && !user && <div className="mt-12 pt-8 border-t border-border">
              <div className="flex flex-col sm:flex-row justify-between items-center text-sm text-muted-foreground">
                <div className="flex items-center space-x-6 mb-4 sm:mb-0">
                  <a href="#" className="hover:text-foreground transition-colors">Privacy Policy</a>
                  <a href="#" className="hover:text-foreground transition-colors">Terms of Service</a>
                  <a href="#" className="hover:text-foreground transition-colors">Support</a>
                </div>
                <div className="flex items-center space-x-4">
                  <span>Already have an account?</span>
                  <Link to="" state={{ method: 'email', mode: 'signin' }} className="text-primary hover:underline">Sign In</Link>
                </div>
              </div>
            </div>}
          </div>
        </div>
      </div>
      <Toaster position="top-right" />
    </div>
  );
}