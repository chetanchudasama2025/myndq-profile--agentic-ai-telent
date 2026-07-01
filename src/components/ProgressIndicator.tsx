import React from "react";

interface ProgressIndicatorProps {
  currentStep: number;
  totalSteps: number;
  stepTitles: string;
}

export function ProgressIndicator({ currentStep, totalSteps, stepTitles }: ProgressIndicatorProps) {
  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm text-muted-foreground">
          Step {currentStep} of {totalSteps}
        </span>
        <span className="text-sm text-muted-foreground">
          {Math.round((currentStep / totalSteps) * 100)}% Complete
        </span>
      </div>
      
      <div className="w-full bg-muted rounded-full h-2 mb-4 overflow-hidden">
        <div
          className="h-2 rounded-full transition-all duration-500 ease-out bg-gradient-to-r from-[#FF7900] to-[#07A3D1]"
          style={{ width: `${(currentStep / totalSteps) * 100}%` }}
        />
      </div>

      <h2 className="text-xl mb-2">{stepTitles}</h2>
    </div>
  );
}