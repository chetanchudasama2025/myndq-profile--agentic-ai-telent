import React from 'react';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';

type NullableRecord = Record<string, any> | null | undefined;

export interface UserDataPdfProps {
  data: Record<string, any>;
}

const styles = StyleSheet.create({
  page: {
    paddingTop: 24,
    paddingBottom: 24,
    paddingHorizontal: 28,
    fontSize: 11,
  },
  header: {
    fontSize: 18,
    marginBottom: 10,
  },
  subHeader: {
    fontSize: 13,
    marginTop: 14,
    marginBottom: 6,
  },
  section: {
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    marginBottom: 3,
  },
  key: {
    width: 160,
    color: '#333333',
  },
  value: {
    flex: 1,
    color: '#111111',
  },
});

function renderRow(label: string, value: any) {
  const display = value === null || value === undefined || value === ''
    ? '-'
    : Array.isArray(value)
      ? JSON.stringify(value)
      : typeof value === 'object'
        ? JSON.stringify(value)
        : String(value);
  return (
    <View style={styles.row} key={label}>
      <Text style={styles.key}>{label}</Text>
      <Text style={styles.value}>{display}</Text>
    </View>
  );
}

function Section({ title, entries }: { title: string; entries: [string, any][] }) {
  return (
    <View style={styles.section} wrap={false}>
      <Text style={styles.subHeader}>{title}</Text>
      {entries.map(([k, v]) => renderRow(k, v))}
    </View>
  );
}

function safe(obj: NullableRecord): Record<string, any> {
  return (obj && typeof obj === 'object') ? obj as Record<string, any> : {};
}

export const UserDataPdf: React.FC<UserDataPdfProps> = ({ data }) => {
  const identity = {
    'Legal First Name': data.legalFirstName,
    'Legal Middle Name': data.legalMiddleName,
    'Legal Last Name': data.legalLastName,
    'Preferred Name': data.preferredName,
    'Previous Names': data.previousNames,
    'Username': data.username,
    'Email': data.email,
    'Additional Emails': data.additionalEmails,
    'Cell Number': data.cellNumber,
    'Address': data.address,
    'Email Verified': data.emailVerified,
    'Phone Verified': data.phoneVerified,
    'ID.me Verified': data.idMeVerified,
    'ID.me Verification Date': data.idMeVerificationDate,
  };

  const employment = {
    'SSN Masked': data.ssnMasked,
    'Date of Birth': data.dateOfBirth,
    'Document Type': data.documentType,
    'Document Number': data.documentNumber,
    'Work Authorization Status': data.workAuthStatus,
    'Authorization Expiry Date': data.authExpiryDate,
    'Selected Document Option': data.selectedDocumentOption,
    'Selected Document Description': data.selectedDocumentDescription,
    'Security Clearance': data.securityClearance,
    'I-9 Verified': data.i9Verified,
    'I-9 Status': data.i9Status,
    'I-9 Verification Date': data.i9VerificationDate,
    'Background Check Consent': data.consentBackgroundCheck,
    'Consent Date': data.consentDate,
  };

  const demographics = {
    'Gender At Birth': data.genderAtBirth,
    'Current Gender': data.currentGender,
    'Veteran Status': data.veteranStatus,
    'Disability Status': data.disabilityStatus,
    'Race/Ethnicity': data.raceEthnicity,
    'Age Range': data.ageRange,
  };

  const narratives = {
    'Accomplishments': data.accomplishments,
    'Personal Interests': data.personalInterests,
    'Professional Philosophy': data.professionalPhilosophy,
    'Additional Stories': data.additionalStories,
  };

  const workPreferences = {
    'Roles Interested': data.rolesInterested,
    'Min Salary': data.minSalary,
    'Max Salary': data.maxSalary,
    'Industry Preferences': data.industryPreferences,
    'Work Types': data.workTypes,
    'Travel Preferences': data.travelPreferences,
    'Work Environments': data.workEnvironments,
  };

  const professional = {
    'Professional Connections': data.professionalConnections,
    'Custom URLs': data.customUrls,
    'Uploaded Documents': data.uploadedDocuments,
  };

  const interview = {
    'Practice Sessions Used': data.practiceSessionsUsed,
    'Behavioral Interview Scheduled': data.behavioralInterviewScheduled,
    'Behavioral Interview Booking Id': data.behavioralInterviewBookingId,
    'Behavioral Interview Date': data.behavioralInterviewDate,
    'Technical Interview Scheduled': data.technicalInterviewScheduled,
    'Technical Interview Booking Id': data.technicalInterviewBookingId,
    'Technical Interview Date': data.technicalInterviewDate,
    'Additional Interview Info': data.additionalInterviewInfo,
  };

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.header}>myndQ - My Data Export</Text>
        <Section title="Identity" entries={Object.entries(safe(identity))} />
        <Section title="Employment" entries={Object.entries(safe(employment))} />
        <Section title="Education" entries={[
          ['Education Items', data.education],
          ['Work Experience', data.workExperience],
        ]} />
        <Section title="Work Preferences" entries={Object.entries(safe(workPreferences))} />
        <Section title="Demographics" entries={Object.entries(safe(demographics))} />
        <Section title="Narratives" entries={Object.entries(safe(narratives))} />
        <Section title="Professional" entries={Object.entries(safe(professional))} />
        <Section title="Interview" entries={Object.entries(safe(interview))} />
      </Page>
    </Document>
  );
};

export default UserDataPdf;


